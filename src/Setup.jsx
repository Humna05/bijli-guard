import { useState } from 'react'
import { addDays, isDate } from './lib/dates.js'
import { cleanReading } from './lib/digits.js'
import { TARIFF } from './lib/tariff.js'
import { Field, MeterInput, toNumber, useLang } from './ui.jsx'

/** First-time setup, and the same form again for corrections in Settings. */
export default function Setup({ data, today, onSave, onSample }) {
  const { t } = useLang()
  const [f, setF] = useState(() => ({
    date: data?.start.date ?? '',
    reading: data ? String(data.start.reading) : '',
    end: data?.end ?? '',
    isProtected: data?.isProtected ?? true,
    load: data ? String(data.loadKw) : '',
    past: Array(TARIFF.protectedMonths).fill(''),
  }))
  const [errors, setErrors] = useState({})
  const fix = (...keys) => setErrors((o) => Object.fromEntries(Object.entries(o).filter(([k]) => !keys.includes(k))))
  const set = (k) => (v) => {
    setF((o) => ({ ...o, [k]: v }))
    fix(k)
  }
  const loadKw = Number(f.load)

  function submit(e) {
    e.preventDefault()
    const reading = toNumber(f.reading)
    const later = data?.readings[0]
    const past = f.past.map((s) => s.trim())
    const errs = {
      date: !isDate(f.date) ? 'errDate' : f.date > today ? 'errFuture' : later && f.date >= later.date ? 'errHigher' : null,
      reading: !Number.isInteger(reading) ? 'errNumber' : later && reading > later.reading ? 'errHigher' : null,
      end: !isDate(f.end) ? 'errDate' : f.end <= f.date ? 'errEnd' : null,
      load: !(loadKw > 0 && loadKw <= 100) ? 'errLoad' : null,
      past: past.some((s) => s && !/^\d{1,5}$/.test(s)) ? 'errPast' : null,
    }
    setErrors(errs)
    if (Object.values(errs).some(Boolean)) {
      requestAnimationFrame(() => document.querySelector('[aria-invalid=true]')?.focus())
      return
    }
    const history = data?.history ??
      past.flatMap((s, i) => (s ? [{ date: addDays(f.date, -30 * i), units: Number(s) }] : [])).reverse()
    onSave({ start: { date: f.date, reading }, end: f.end, isProtected: f.isProtected, loadKw, readings: data?.readings ?? [], history })
  }
  const err = (k) => errors[k] && t(errors[k])

  return (
    <form className="card" onSubmit={submit} noValidate>
      <h2>{t('setupTitle')}</h2>
      <Field label={t('startDate')} error={err('date')}>
        {(p) => (
          <input {...p} type="date" max={today} value={f.date} onChange={(e) => {
            const date = e.target.value
            setF((o) => ({ ...o, date, end: !data && isDate(date) ? addDays(date, 30) : o.end }))
            fix('date', 'end')
          }} />
        )}
      </Field>
      <Field label={t('startReading')} hint={t('meterHint')} error={err('reading')}>
        {(p) => <MeterInput {...p} value={f.reading} onChange={set('reading')} />}
      </Field>
      <Field label={t('endDate')} hint={t('endHint')} error={err('end')}>
        {(p) => <input {...p} type="date" value={f.end} onChange={(e) => set('end')(e.target.value)} />}
      </Field>
      <fieldset className="field">
        <legend>{t('type')}</legend>
        <div className="choice">
          {[true, false].map((v) => (
            <label key={String(v)}>
              <input type="radio" name="type" checked={f.isProtected === v} onChange={() => set('isProtected')(v)} />
              <span>{v ? t('protected') : t('unprotected')}</span>
            </label>
          ))}
        </div>
        <p className="hint">{t('typeHint', { n: TARIFF.protectedMonths })}</p>
      </fieldset>
      <Field label={t('load')} hint={t('loadHint')} error={err('load')}>
        {(p) => <input {...p} type="text" inputMode="decimal" dir="ltr" className="short" value={f.load} onChange={(e) => set('load')(e.target.value)} />}
      </Field>
      {loadKw >= TARIFF.peakMeterFromKw && <p className="note">{t('loadWarn', { n: TARIFF.peakMeterFromKw })}</p>}
      {!data && (
        <fieldset className="field">
          <legend>{t('past')}</legend>
          <div className="past">
            {f.past.map((v, i) => (
              <input key={i} type="text" inputMode="numeric" dir="ltr" value={v} aria-label={t('monthN', { n: i + 1 })} placeholder={String(i + 1)}
                aria-invalid={errors.past && v && !/^\d{1,5}$/.test(v) ? true : undefined}
                onChange={(e) => set('past')(f.past.map((x, j) => (j === i ? cleanReading(e.target.value, 5).whole : x)))} />
            ))}
          </div>
          <p className="hint">{t('pastHint')}</p>
          {errors.past && <p className="error" role="alert">{err('past')}</p>}
        </fieldset>
      )}
      <button className="primary">{data ? t('saveBtn') : t('startBtn')}</button>
      {onSample && <button type="button" className="quiet" onClick={onSample}>{t('trySample')}</button>}
    </form>
  )
}
