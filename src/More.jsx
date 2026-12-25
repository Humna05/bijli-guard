import { useState } from 'react'
import { protectedStreak } from './lib/bill.js'
import { formatMonth } from './lib/dates.js'
import { TARIFF } from './lib/tariff.js'
import Setup from './Setup.jsx'
import { num, useLang } from './ui.jsx'

export function History({ data }) {
  const { t, date } = useLang()
  const months = [...data.history].sort((a, b) => b.date.localeCompare(a.date))
  const streak = Math.min(protectedStreak(months), TARIFF.protectedMonths)
  const total = TARIFF.protectedMonths
  const broken = streak < Math.min(months.length, total)
  const max = Math.max(TARIFF.protectedLimit * 1.25, ...months.map((m) => m.units))
  let message
  if (data.isProtected) message = broken ? t('streakBroken') : t('streakGood', { n: streak })
  else message = streak >= total ? t('streakReady', { n: total }) : t('streakMore', { n: streak, total })
  return (
    <section className="card">
      <h1>{t('history')}</h1>
      {months.length === 0 ? <p>{t('historyEmpty')}</p> : (
        <>
          <p className={data.isProtected && broken ? 'note' : ''}>{message}</p>
          <ul className="months">
            {months.map((m) => {
              const over = m.units > TARIFF.protectedLimit
              return (
                <li key={m.date}>
                  <span>{date(m.date)}</span>
                  <div className={over ? 'bar over' : 'bar'}>
                    <i style={{ inlineSize: `${(m.units / max) * 100}%` }} />
                    <s style={{ insetInlineStart: `${(TARIFF.protectedLimit / max) * 100}%` }} />
                  </div>
                  <b>{t('units', { n: num(m.units) })}{over && <small>{t('overLimit')}</small>}</b>
                </li>
              )
            })}
          </ul>
          <p className="hint">{t('ruleNote', { n: total })}</p>
        </>
      )}
    </section>
  )
}

export function Settings({ data, today, onChange, onErase }) {
  const { t, date, lang } = useLang()
  const [sure, setSure] = useState(false)
  const range = (slabs, i) => slabs[i].upTo === Infinity
    ? t('above', { n: slabs[i - 1].upTo }) : t('range', { low: i ? slabs[i - 1].upTo + 1 : 1, high: slabs[i].upTo })
  return (
    <>
      <h1 className="page-title">{t('settings')}</h1>
      {!data.sample && <Setup data={data} today={today} onSave={(d) => onChange(d, t('saved'))} />}
      <section className="card">
        <h2>{t('ratesTitle')}</h2>
        <p>{t('ratesText', { name: TARIFF.name, month: formatMonth(TARIFF.month, lang), date: date(TARIFF.checkedOn, true) })}</p>
        {['protected', 'unprotected'].map((k) => (
          <table key={k}>
            <caption>{k === 'protected' ? t('protected') : t('unprotected')}</caption>
            <thead><tr><th scope="col">{t('slab')}</th><th scope="col">{t('rate')}</th></tr></thead>
            <tbody>{TARIFF[k].map((s, i) => <tr key={s.upTo}><td>{range(TARIFF[k], i)}</td><td>{s.rate.toFixed(2)}</td></tr>)}</tbody>
          </table>
        ))}
        <p className="hint">{t('lifeline')}</p>
        <p><a href={TARIFF.source} target="_blank" rel="noreferrer">{t('ratesLink')}</a></p>
      </section>
      <section className="card"><h2>{t('howTitle')}</h2><p>{t('how')}</p></section>
      <section className="card">
        <h2>{t('privacyTitle')}</h2>
        <p>{t('privacy')}</p>
        {sure ? (
          <div role="alert"><p><b>{t('eraseSure')}</b></p>
            <button className="danger" onClick={onErase}>{t('eraseYes')}</button>
            <button className="quiet" onClick={() => setSure(false)}>{t('cancel')}</button></div>
        ) : <button className="secondary" onClick={() => setSure(true)}>{t('erase')}</button>}
      </section>
    </>
  )
}
