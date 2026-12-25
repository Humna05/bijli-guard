import { limitsFor } from './bill.js'
import { addDays, daysBetween } from './dates.js'
import { TARIFF } from './tariff.js'

const RECENT_DAYS = 5
// A limit is worth aiming for only if it needs no more than a 40% cut in daily use.
const REALISTIC_CUT = 0.6

/** Average of the whole month's daily use and the last few days', so new habits show up quickly. */
export function dailyRates(points) {
  const first = points[0]
  const last = points[points.length - 1]
  const days = daysBetween(first.date, last.date)
  if (days < 1) return null
  const overall = (last.reading - first.reading) / days
  const from = points.findLast((p) => daysBetween(p.date, last.date) >= RECENT_DAYS) ?? first
  const recent = (last.reading - from.reading) / daysBetween(from.date, last.date)
  return { overall, recent, rate: (overall + recent) / 2 }
}

/** Rule of thumb: the fewer days measured, the wider the range. */
const marginFor = (days) => (days < 7 ? 0.25 : days < 14 ? 0.15 : 0.1)

export function analyse({ start, end, readings, isProtected, history = [] }, today, tariff = TARIFF) {
  const points = [start, ...readings]
  const last = points[points.length - 1]
  const used = last.reading - start.reading
  const totalDays = daysBetween(start.date, end)
  const daysLeft = Math.max(0, daysBetween(today, end))
  const finished = today >= end
  const rates = dailyRates(points)
  const upto = finished ? end : today
  const sinceLast = Math.max(0, daysBetween(last.date, upto))
  const usedNow = used + (rates?.rate ?? 0) * sinceLast

  const limits = limitsFor(isProtected, tariff)
  const targetFor = (limit) => (daysLeft > 0 ? Math.max(0, limit - usedNow) / daysLeft : null)
  const ahead = limits.filter((l) => l >= usedNow)
  let limit
  if (isProtected && used <= tariff.protectedLimit) limit = tariff.protectedLimit
  else if (finished) limit = ahead[0] ?? null
  else if (!rates) {
    const lastMonth = [...history].sort((a, b) => b.date.localeCompare(a.date))[0]?.units ?? 0
    limit = ahead.find((l) => l >= lastMonth * REALISTIC_CUT) ?? null
  }
  else limit = ahead.find((l) => targetFor(l) >= rates.rate * REALISTIC_CUT) ?? null

  const base = {
    used,
    usedNow,
    lastDate: last.date,
    sinceLast,
    totalDays,
    daysLeft,
    finished,
    limit,
    target: limit === null ? null : targetFor(limit),
    lostProtection: isProtected && used > tariff.protectedLimit,
  }
  if (!rates) {
    // Days have passed that nobody measured, so any daily target would be a guess.
    const unknown = sinceLast > 0
    if (limit === null) return { ...base, state: 'needReading', rate: null, forecast: null, crossDate: null }
    return { ...base, state: unknown ? 'needReading' : 'nodata', target: unknown ? null : base.target, rate: null, forecast: null, crossDate: null }
  }

  const measured = daysBetween(start.date, last.date)
  const m = marginFor(measured)
  const ahd = Math.max(0, daysBetween(last.date, end))
  const at = (r) => Math.round(used + r * ahd)
  const forecast = {
    low: at(Math.min(rates.overall, rates.recent) * (1 - m)),
    mid: at(rates.rate),
    high: at(Math.max(rates.overall, rates.recent) * (1 + m)),
  }
  let state = 'top'
  let crossDate = null
  if (limit !== null) {
    if (usedNow > limit) state = 'maybeCrossed'
    else if (forecast.high <= limit) state = 'safe'
    else if (forecast.mid > limit) state = 'cross'
    else state = 'risk'
    if (forecast.mid > limit) crossDate = addDays(last.date, Math.floor((limit - used) / rates.rate))
  }
  return { ...base, state, rate: rates.rate, forecast, crossDate, early: measured < 5 }
}
