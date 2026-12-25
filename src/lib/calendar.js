import { addDays, daysBetween } from './dates.js'

const compact = (iso) => iso.replaceAll('-', '')
const escape = (s) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, '\\n')

/** Calendar lines may hold 75 bytes at most; Urdu letters take two or more each. */
export function fold(line) {
  const enc = new TextEncoder()
  let out = ''
  let size = 0
  for (const ch of line) {
    const n = enc.encode(ch).length
    if (size + n > 74) {
      out += '\r\n '
      size = 1
    }
    out += ch
    size += n
  }
  return out
}

/** A reminder every third evening until the meter is read, and one the day before. */
export function remindersIcs({ today, end, title, finalTitle, now = new Date() }) {
  const stamp = now.toISOString().replace(/[-:]|\.\d+/g, '')
  const event = (id, date, summary, rule) => [
    'BEGIN:VEVENT',
    `UID:${id}-${compact(date)}@bijli-guard`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${compact(date)}T190000`,
    'DURATION:PT10M',
    ...(rule ? [rule] : []),
    `SUMMARY:${escape(summary)}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escape(summary)}`,
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
  ]
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Bijli Guard//EN']
  const first = addDays(today, 3)
  const final = addDays(end, -1)
  if (first < final) {
    const count = Math.floor((daysBetween(first, final) - 1) / 3) + 1
    lines.push(...event('read', first, title, `RRULE:FREQ=DAILY;INTERVAL=3;COUNT=${count}`))
  }
  if (final > today) lines.push(...event('final', final, finalTitle))
  lines.push('END:VCALENDAR')
  return lines.map(fold).join('\r\n') + '\r\n'
}
