/** Splits typed text into the whole reading and the text to keep in the box. Accepts Urdu and Arabic numerals. */
export function cleanReading(text, max = 6) {
  const latin = text
    .replace(/[۰-۹]/g, (c) => c.charCodeAt(0) - 0x06f0)
    .replace(/[٠-٩]/g, (c) => c.charCodeAt(0) - 0x0660)
  const [before, ...after] = latin.split(/[.٫]/)
  const whole = before.replace(/\D/g, '').slice(0, max)
  return { whole, typed: after.length ? `${whole}.${after.join('').replace(/\D/g, '')}` : whole }
}
