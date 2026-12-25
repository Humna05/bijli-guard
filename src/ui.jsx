import { createContext, useContext, useId, useState } from 'react'
import { cleanReading } from './lib/digits.js'

export const Lang = createContext(null)
export const useLang = () => useContext(Lang)
export const num = (n) => Math.round(n).toLocaleString('en-US')

export function Field({ label, hint, error, children }) {
  const id = useId()
  const notes = [hint && `${id}-h`, error && `${id}-e`].filter(Boolean).join(' ') || undefined
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children({ id, 'aria-describedby': notes, 'aria-invalid': error ? true : undefined })}
      {hint && <p className="hint" id={`${id}-h`}>{hint}</p>}
      {error && <p className="error" id={`${id}-e`} role="alert">{error}</p>}
    </div>
  )
}

/** Looks like the number drums on an electricity meter; underneath it is an ordinary text box. */
export function MeterInput({ value, onChange, ...rest }) {
  // Keep what was typed, point included, so digits after the point can never join the reading.
  const [typed, setTyped] = useState(value)
  const digits = value.padStart(6, ' ').split('')
  const toEnd = (e) => {
    const el = e.target
    requestAnimationFrame(() => el.setSelectionRange(el.value.length, el.value.length))
  }
  return (
    <div className="meter" dir="ltr">
      <div className="drums" aria-hidden="true">
        {digits.map((d, i) => <span key={i} className={d === ' ' ? 'drum blank' : 'drum'}>{d === ' ' ? '0' : d}</span>)}
      </div>
      <input
        {...rest} type="text" inputMode="numeric" autoComplete="off" value={typed} onFocus={toEnd} onClick={toEnd}
        onChange={(e) => {
          const r = cleanReading(e.target.value)
          setTyped(r.typed)
          onChange(r.whole)
        }}
      />
    </div>
  )
}

export const toNumber = (s) => (s === '' ? NaN : Number(s))
