import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bill, costOfCrossing, costOfLosingProtection, limitsFor, protectedStreak } from '../src/lib/bill.js'
import { fold, remindersIcs } from '../src/lib/calendar.js'
import { addDays, daysBetween, isDate, todayIso } from '../src/lib/dates.js'
import { cleanReading } from '../src/lib/digits.js'
import { analyse } from '../src/lib/forecast.js'
import { addReading, checkClose, checkReading, closeMonth, isValid, load, sample, save } from '../src/lib/store.js'

const near = (a, b) => assert.ok(Math.abs(a - b) < 0.005, `${a} is not ${b}`)
const home = (x = {}) => ({
  start: { date: '2026-06-01', reading: 1000 }, end: '2026-07-01', readings: [],
  isProtected: true, loadKw: 1, history: [], ...x,
})
const r = (date, reading) => ({ date, reading })

test('protected homes pay each slab on its own units', () => {
  near(bill(100, true, 0).energy, 1054)
  near(bill(200, true, 0).energy, 2355)
})
test('one unit over 200 moves every unit to the unprotected rate', () => {
  near(bill(201, true, 0).energy, 6653.1)
  near(bill(201, true, 0).energy, bill(201, false, 0).energy)
})
test('unprotected homes pay the final slab on all units', () => {
  near(bill(300, false, 0).energy, 9930)
  near(bill(301, false, 0).energy, 10974.46)
  near(bill(800, false, 0).energy, 37760)
})
test('fixed charge follows the slab and the load', () => {
  near(bill(150, true, 2).fixed, 600)
  near(bill(201, true, 2).fixed, 700)
  near(costOfCrossing(200, true, 2).jump, 6653.1 + 700 - 2355 - 600)
})
test('every listed limit really is a jump', () => {
  for (const p of [true, false]) for (const l of limitsFor(p)) assert.ok(costOfCrossing(l, p, 1).jump > 100, `${p} ${l}`)
})
test('losing protection costs five more months', () => {
  near(costOfLosingProtection(150, 0), (150 * 28.91 - (1054 + 50 * 13.01)) * 5)
})
test('streak counts back from the newest month in any order', () => {
  const h = [['2026-05-01', 150], ['2026-03-01', 201], ['2026-04-01', 200]].map(([date, units]) => ({ date, units }))
  assert.equal(protectedStreak(h), 2)
  assert.equal(protectedStreak([]), 0)
})

test('dates cross months, leap years and time zones safely', () => {
  assert.equal(addDays('2028-02-28', 1), '2028-02-29')
  assert.equal(daysBetween('2026-12-25', '2027-01-24'), 30)
  assert.equal(isDate('2026-02-30'), false)
  assert.equal(todayIso(new Date(2026, 0, 5, 0, 30)), '2026-01-05')
})

test('no readings: gives a daily target but no forecast', () => {
  const a = analyse(home(), '2026-06-01')
  assert.equal(a.state, 'nodata')
  near(a.target, 200 / 30)
})
test('starting mid-month: asks for a reading instead of guessing a target', () => {
  const a = analyse(home(), '2026-06-21')
  assert.equal(a.state, 'needReading')
  assert.equal(a.target, null)
})
test('with no readings yet, the aim fits what the home used last month', () => {
  const aim = (units) => analyse(home({ isProtected: false, history: [{ date: '2026-06-01', units }] }), '2026-06-01')
  assert.equal(aim(205).limit, 200)
  assert.equal(aim(90).limit, 100)
  assert.equal(aim(2000).limit, null)
  assert.equal(aim(2000).state, 'needReading')
})
test('digits after the point never join the reading, even typed one key at a time', () => {
  let typed = ''
  let whole = ''
  for (const key of '8۰50.7') ({ typed, whole } = cleanReading(typed + key))
  assert.equal(whole, '8050')
  assert.equal(cleanReading('1234567').whole, '123456')
  assert.equal(cleanReading('12 34a').typed, '1234')
})
test('steady heavy use: predicts the crossing day', () => {
  const a = analyse(home({ readings: [r('2026-06-11', 1100)] }), '2026-06-11')
  assert.equal(a.state, 'cross')
  assert.equal(a.forecast.mid, 300)
  assert.equal(a.crossDate, '2026-06-21')
  near(a.target, 5)
})
test('light use is safe, borderline use is a risk', () => {
  assert.equal(analyse(home({ readings: [r('2026-06-16', 1060)] }), '2026-06-16').state, 'safe')
  assert.equal(analyse(home({ readings: [r('2026-06-16', 1097)] }), '2026-06-16').state, 'risk')
})
test('days since the last reading are estimated', () => {
  const a = analyse(home({ readings: [r('2026-06-11', 1060)] }), '2026-06-16')
  near(a.usedNow, 90)
  near(a.target, 110 / 15)
})
test('an old reading that would now be past 200 asks for a new one', () => {
  assert.equal(analyse(home({ readings: [r('2026-06-11', 1150)] }), '2026-06-20').state, 'maybeCrossed')
})
test('after crossing 200 the aim moves to a limit still in reach', () => {
  const a = analyse(home({ readings: [r('2026-06-16', 1210)] }), '2026-06-16')
  assert.equal(a.lostProtection, true)
  assert.equal(a.limit, 400)
})
test('a sudden change in use pulls the forecast and widens the range', () => {
  const calm = analyse(home({ readings: [r('2026-06-16', 1075)] }), '2026-06-16')
  const hot = analyse(home({ readings: [r('2026-06-11', 1025), r('2026-06-16', 1075)] }), '2026-06-16')
  assert.ok(hot.forecast.mid > calm.forecast.mid)
  assert.ok(hot.forecast.high - hot.forecast.low > calm.forecast.high - calm.forecast.low)
})
test('exactly 200 units is still inside the limit; above 700 there is none left', () => {
  assert.equal(analyse(home({ readings: [r('2026-07-01', 1200)] }), '2026-07-01').lostProtection, false)
  const top = analyse(home({ isProtected: false, readings: [r('2026-06-20', 1750)] }), '2026-06-20')
  assert.equal(top.state, 'top')
  assert.equal(top.limit, null)
})
test('zero use never divides by zero', () => {
  const a = analyse(home({ readings: [r('2026-06-11', 1000)] }), '2026-06-11')
  assert.equal(a.state, 'safe')
  assert.equal(a.forecast.high, 0)
})

test('wrong readings are caught', () => {
  const d = home({ readings: [r('2026-06-10', 1050)] })
  const c = (date, n) => checkReading(d, r(date, n), '2026-06-15')
  assert.equal(c('2026-06-15', 1080), null)
  assert.equal(c('2026-06-10', 1055), null)
  assert.equal(c('2026-06-16', 1080), 'errFuture')
  assert.equal(c('2026-05-30', 1080), 'errBeforeStart')
  assert.equal(c('2026-06-15', 1049), 'errLower')
  assert.equal(c('2026-06-05', 1051), 'errHigher')
  assert.equal(c('2026-06-15', 10800), 'errJump')
  assert.equal(c('2026-06-15', NaN), 'errNumber')
})
test('closing a month files it, restarts, and drops protection after 200', () => {
  const d = addReading(home(), r('2026-06-15', 1090))
  assert.equal(checkClose(d, r('2026-06-14', 1080), '2026-07-01'), 'errLaterReadings')
  assert.equal(checkClose(d, r('2026-07-01', 1201), '2026-07-01'), null)
  const next = closeMonth(d, r('2026-07-01', 1201))
  assert.deepEqual(next.history, [{ date: '2026-07-01', units: 201 }])
  assert.equal(next.isProtected, false)
  assert.equal(next.end, '2026-07-31')
  assert.equal(closeMonth(d, r('2026-07-01', 1200)).isProtected, true)
  assert.ok(isValid(next))
})
test('storage survives broken or missing data', () => {
  const box = (v) => ({ getItem: () => v, setItem: () => { throw new Error('full') }, removeItem() {} })
  assert.equal(load(box('{oops')), null)
  assert.equal(load(box('{"start":1}')), null)
  assert.equal(save(home(), box(null)), false)
  assert.ok(load(box(JSON.stringify(sample('2026-12-25')))))
})
test('the sample home is a useful demo: heading over 200', () => {
  assert.equal(analyse(sample('2026-12-25'), '2026-12-25').state, 'cross')
})

test('calendar file: reminders stop before the final one, long lines are folded', () => {
  const ics = remindersIcs({ today: '2026-06-01', end: '2026-07-01', title: 'میٹر پڑھیں '.repeat(8), finalTitle: 'Last day, check' })
  assert.match(ics, /DTSTART:20260604T190000/)
  assert.match(ics, /DTSTART:20260630T190000/)
  const count = Number(ics.match(/COUNT=(\d+)/)[1])
  assert.ok(addDays('2026-06-04', 3 * (count - 1)) < '2026-06-30')
  assert.match(ics, /Last day\\, check/)
  for (const l of ics.split('\r\n')) assert.ok(new TextEncoder().encode(l).length <= 75)
  assert.equal(fold('short'), 'short')
})
test('calendar file is still valid on the last day', () => {
  assert.doesNotMatch(remindersIcs({ today: '2026-07-01', end: '2026-07-01', title: 'a', finalTitle: 'b' }), /VEVENT/)
})
