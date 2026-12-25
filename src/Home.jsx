import { useState } from 'react'
import { costOfCrossing, costOfLosingProtection } from './lib/bill.js'
import { remindersIcs } from './lib/calendar.js'
import { analyse } from './lib/forecast.js'
import { addReading, checkClose, checkReading, closeMonth, removeReading } from './lib/store.js'
import { TARIFF } from './lib/tariff.js'
import { Field, MeterInput, num, toNumber, useLang } from './ui.jsx'

const TONE = { safe: 'good', nodata: 'calm', needReading: 'calm', finished: 'calm', risk: 'warn', top: 'warn', cross: 'bad', maybeCrossed: 'bad' }
const oneDecimal = (n) => (Math.floor(n * 10) / 10).toFixed(1)

export default function Home({ data, today, onChange }) {
  const { t, date } = useLang()
  const a = analyse(data, today)
  const [closing, setClosing] = useState(false)
  const state = a.finished ? 'finished' : a.state
  const words = {
    limit: a.limit, end: date(data.end), mid: a.forecast && num(a.forecast.mid),
    target: a.target !== null && oneDecimal(a.target),
    date: state === 'maybeCrossed' ? date(a.lastDate) : a.crossDate && date(a.crossDate),
  }
  const mustClose = a.finished || closing

  return (
    <>
      <section className={`status ${TONE[state]}`} aria-live="polite">
        <h1>{t(`h_${state}`, words)}</h1>
        <p>{state === 'needReading' && a.limit === null ? t('h_needReadingSubTop') : t(`h_${state}Sub`, words)}</p>
        <Ladder a={a} />
        {!a.finished && a.limit !== null && state !== 'maybeCrossed' && (
          <dl className="facts">
            {a.rate !== null && <div><dt>{t('targetLabel')}</dt><dd>{t('perDay', { n: oneDecimal(a.target) })}</dd></div>}
            {a.rate !== null && <div><dt>{t('nowLabel')}</dt><dd>{t('perDay', { n: a.rate.toFixed(1) })}</dd></div>}
            <div><dt>{t('daysLeft')}</dt><dd>{a.daysLeft}</dd></div>
          </dl>
        )}
        {a.lostProtection && <p className="aside">{a.limit === null ? t('lostTop') : t('lost')}</p>}
        {a.early && !a.finished && <p className="aside">{t('early')}</p>}
      </section>

      <Entry key={`${mustClose}-${data.start.date}-${data.readings.length}`} data={data} today={today} closing={mustClose}
        onCancel={closing && !a.finished ? () => setClosing(false) : null}
        onDone={(r) => {
          setClosing(false)
          if (!mustClose) return onChange(addReading(data, r), t('added'))
          const next = closeMonth(data, r)
          const lost = data.isProtected && !next.isProtected
          onChange(next, t(lost ? 'finishedLost' : 'finished', { n: num(r.reading - data.start.reading) }))
        }} />
      {!mustClose && a.used > 0 && <button className="quiet" onClick={() => setClosing(true)}>{t('closeEarly')}</button>}

      {a.limit !== null && <Cost data={data} a={a} />}
      {!a.finished && a.daysLeft > 1 && <Reminders data={data} today={today} />}

      <section className="card">
        <h2>{t('readings')}</h2>
        <ul className="rows">
          {[...data.readings].reverse().map((r) => (
            <li key={r.date}>
              <span>{date(r.date)}</span><b className="figure">{r.reading}</b>
              <button className="link" aria-label={t('removeLabel', { date: date(r.date) })} onClick={() => onChange(removeReading(data, r.date), t('removed'))}>{t('remove')}</button>
            </li>
          ))}
          <li><span>{date(data.start.date)}</span><b className="figure">{data.start.reading}</b><span className="hint">{t('startTag')}</span></li>
        </ul>
      </section>
    </>
  )
}

function Ladder({ a }) {
  const { t } = useLang()
  const f = a.forecast
  const max = Math.max((a.limit ?? 0) * 1.2, (f?.high ?? a.used) * 1.08, 50)
  const pct = (n) => `${Math.min(100, (n / max) * 100)}%`
  const label = f && a.limit !== null
    ? t('ladderLabel', { used: num(a.used), low: num(f.low), high: num(f.high), limit: a.limit })
    : t('ladderEmpty', { used: num(a.used), limit: a.limit ?? '-' })
  return (
    <figure className="ladder">
      <div className="track" role="img" aria-label={label}>
        <div className="fill" style={{ inlineSize: pct(a.used) }} />
        {f && !a.finished && <div className="maybe" style={{ insetInlineStart: pct(f.low), inlineSize: `calc(${pct(f.high)} - ${pct(f.low)})` }} />}
        {a.limit !== null && <div className="limit" style={{ insetInlineStart: pct(a.limit) }}><span>{a.limit}</span></div>}
      </div>
      <figcaption>
        <span><i className="key fill-key" />{t('used')} <b>{num(a.used)}</b></span>
        {f && !a.finished && <span><i className="key maybe-key" />{t('forecast')} <b>{t('range', { low: num(f.low), high: num(f.high) })}</b></span>}
      </figcaption>
    </figure>
  )
}

function Entry({ data, today, closing, onDone, onCancel }) {
  const { t, date } = useLang()
  const [day, setDay] = useState(closing && data.end < today ? data.end : today)
  const [reading, setReading] = useState('')
  const [error, setError] = useState(null)
  const last = data.readings.at(-1) ?? data.start
  function submit(e) {
    e.preventDefault()
    const r = { date: day, reading: toNumber(reading) }
    const problem = (closing ? checkClose : checkReading)(data, r, today)
    setError(problem)
    if (!problem) onDone(r)
  }
  const onDate = ['errDate', 'errFuture', 'errBeforeStart', 'errLaterReadings'].includes(error)
  return (
    <form className="card" onSubmit={submit} noValidate>
      <h2>{closing ? t('closeTitle') : t('addTitle')}</h2>
      <p className="hint">{t('lastWas', { n: last.reading, date: date(last.date) })}</p>
      <Field label={t('reading')} hint={t('meterHint')} error={error && !onDate && t(error)}>
        {(p) => <MeterInput {...p} value={reading} onChange={(v) => { setReading(v); setError(null) }} />}
      </Field>
      <Field label={t('date')} error={onDate && t(error)}>
        {(p) => <input {...p} type="date" min={data.start.date} max={today} value={day} onChange={(e) => { setDay(e.target.value); setError(null) }} />}
      </Field>
      <button className="primary">{closing ? t('closeBtn') : t('addBtn')}</button>
      {onCancel && <button type="button" className="quiet" onClick={onCancel}>{t('cancel')}</button>}
    </form>
  )
}

function Cost({ data, a }) {
  const { t } = useLang()
  const c = costOfCrossing(a.limit, data.isProtected, data.loadKw)
  const inside = data.history.map((h) => h.units).filter((u) => u <= TARIFF.protectedLimit)
  const typical = inside.length ? Math.round(inside.reduce((x, y) => x + y, 0) / inside.length) : TARIFF.protectedLimit
  const atRisk = data.isProtected && a.limit === TARIFF.protectedLimit
  return (
    <section className="card">
      <h2>{t('costTitle')}</h2>
      <div className="cost">
        {[[a.limit, c.below], [a.limit + 1, c.above]].map(([u, rs], i) => (
          <div key={u} className="bar-row">
            <span>{t('at', { n: u })}</span>
            <div className={i ? 'bar over' : 'bar'}><i style={{ inlineSize: `${(rs / c.above) * 100}%` }} /></div>
            <b>{t('rs', { n: num(rs) })}</b>
          </div>
        ))}
      </div>
      <p className="extra">{t('extra')} <b>{t('rs', { n: num(c.jump) })}</b></p>
      <p className="hint">{t('beforeTax')}</p>
      {atRisk && <p className="note">{t('laterCost', { n: TARIFF.protectedMonths - 1, units: typical, rs: num(Math.round(costOfLosingProtection(typical, data.loadKw) / 100) * 100) })}</p>}
    </section>
  )
}

function Reminders({ data, today }) {
  const { t } = useLang()
  function download() {
    const ics = remindersIcs({ today, end: data.end, title: t('icsRead'), finalTitle: t('icsFinal') })
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }))
    Object.assign(document.createElement('a'), { href: url, download: 'bijli-guard.ics' }).click()
    setTimeout(() => URL.revokeObjectURL(url), 10000)
  }
  return (
    <section className="card">
      <h2>{t('remindTitle')}</h2>
      <p>{t('remindText')}</p>
      <button className="secondary" onClick={download}>{t('remindBtn')}</button>
    </section>
  )
}
