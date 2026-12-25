import { addDays, daysBetween, isDate } from './dates.js'
import { TARIFF } from './tariff.js'

const KEY = 'bijli-guard-v1'
const MAX_UNITS_A_DAY = 150
const isReading = (n) => Number.isInteger(n) && n >= 0 && n <= 999999
const isPoint = (p) => isDate(p?.date) && isReading(p?.reading)

export function isValid(d) {
  return (
    !!d && isPoint(d.start) && isDate(d.end) && d.end > d.start.date &&
    typeof d.isProtected === 'boolean' && d.loadKw > 0 && d.loadKw <= 100 &&
    Array.isArray(d.readings) && d.readings.every(isPoint) &&
    Array.isArray(d.history) && d.history.every((h) => isDate(h?.date) && isReading(h?.units))
  )
}

export function load(storage = localStorage) {
  try {
    const d = JSON.parse(storage.getItem(KEY))
    return isValid(d) ? d : null
  } catch {
    return null
  }
}
/** Returns false when the browser refuses to store data, so the app can say so. */
export function save(d, storage = localStorage) {
  try {
    if (d) storage.setItem(KEY, JSON.stringify(d))
    else storage.removeItem(KEY)
    return true
  } catch {
    return false
  }
}

/** Returns an error key, or null when the reading makes sense. */
export function checkReading(d, { date, reading }, today) {
  if (!isDate(date)) return 'errDate'
  if (!isReading(reading)) return 'errNumber'
  if (date > today) return 'errFuture'
  if (date < d.start.date) return 'errBeforeStart'
  const others = [d.start, ...d.readings.filter((r) => r.date !== date)]
  const before = others.findLast((r) => r.date <= date)
  const after = others.find((r) => r.date > date)
  if (reading < before.reading) return 'errLower'
  if (after && reading > after.reading) return 'errHigher'
  if (reading - before.reading > Math.max(1, daysBetween(before.date, date)) * MAX_UNITS_A_DAY) return 'errJump'
  return null
}

export function addReading(d, r) {
  const readings = [...d.readings.filter((x) => x.date !== r.date), r]
  readings.sort((a, b) => a.date.localeCompare(b.date))
  return { ...d, readings }
}
export const removeReading = (d, date) => ({ ...d, readings: d.readings.filter((r) => r.date !== date) })

export function checkClose(d, r, today) {
  const e = checkReading({ ...d, readings: d.readings.filter((x) => x.date < r.date) }, r, today)
  if (e) return e
  if (r.date <= d.start.date) return 'errBeforeStart'
  return d.readings.some((x) => x.date > r.date) ? 'errLaterReadings' : null
}
/** Finish the month: file its total and start the next one from the same reading. */
export function closeMonth(d, r) {
  const units = r.reading - d.start.reading
  return {
    ...d,
    start: r,
    end: addDays(r.date, 30),
    readings: [],
    isProtected: d.isProtected && units <= TARIFF.protectedLimit,
    history: [...d.history.filter((h) => h.date !== r.date), { date: r.date, units }].slice(-12),
  }
}

export function sample(today) {
  const at = (n) => addDays(today, n)
  return {
    sample: true,
    isProtected: true,
    loadKw: 2,
    start: { date: at(-18), reading: 14210 },
    end: at(12),
    readings: [[-14, 14236], [-10, 14263], [-5, 14299], [-1, 14331]].map(([n, reading]) => ({ date: at(n), reading })),
    history: [171, 158, 186, 194, 163].map((units, i) => ({ date: at(-18 - 30 * (4 - i)), units })),
  }
}
