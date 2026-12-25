// Dates are plain 'YYYY-MM-DD' strings, so time zones can never shift a reading by a day.
const DAY = 86400000
const ms = (iso) => Date.parse(`${iso}T00:00:00Z`)

export const isDate = (s) =>
  typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(ms(s)) && addDays(s, 0) === s
export function addDays(iso, n) {
  return new Date(ms(iso) + n * DAY).toISOString().slice(0, 10)
}
export const daysBetween = (a, b) => Math.round((ms(b) - ms(a)) / DAY)

export function todayIso(now = new Date()) {
  const p = (n) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`
}

export const formatMonth = (yyyyMm, lang) =>
  new Intl.DateTimeFormat(lang === 'ur' ? 'ur-PK-u-nu-latn' : 'en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(ms(`${yyyyMm}-01`))

export function formatDate(iso, lang, withYear = false) {
  return new Intl.DateTimeFormat(lang === 'ur' ? 'ur-PK-u-nu-latn' : 'en-GB', {
    day: 'numeric',
    month: 'long',
    ...(withYear && { year: 'numeric' }),
    timeZone: 'UTC',
  }).format(ms(iso))
}
