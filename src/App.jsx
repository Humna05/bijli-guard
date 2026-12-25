import { useEffect, useMemo, useState } from 'react'
import Home from './Home.jsx'
import { formatDate, todayIso } from './lib/dates.js'
import { load, sample, save } from './lib/store.js'
import { translate } from './lib/strings.js'
import { TARIFF } from './lib/tariff.js'
import { History, Settings } from './More.jsx'
import Setup from './Setup.jsx'
import { Lang } from './ui.jsx'

const firstLang = () => {
  try {
    const saved = localStorage.getItem('bijli-guard-lang')
    if (saved === 'ur' || saved === 'en') return saved
  } catch { /* storage blocked: fall through */ }
  return navigator.language?.startsWith('ur') ? 'ur' : 'en'
}

export default function App() {
  const [lang, setLang] = useState(firstLang)
  const [data, setData] = useState(() => load())
  const [today, setToday] = useState(() => todayIso())
  const [tab, setTab] = useState('home')
  const [toast, setToast] = useState('')
  const [canSave, setCanSave] = useState(true)

  const ctx = useMemo(() => ({
    lang, t: (k, v) => translate(lang, k, v), date: (iso, year) => formatDate(iso, lang, year),
  }), [lang])
  const { t } = ctx

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr'
    document.title = translate(lang, 'appName')
    try { localStorage.setItem('bijli-guard-lang', lang) } catch { /* storage blocked */ }
  }, [lang])
  // An installed app can stay open for days, so check the date whenever it is looked at again.
  useEffect(() => {
    const check = () => setToday(todayIso())
    document.addEventListener('visibilitychange', check)
    return () => document.removeEventListener('visibilitychange', check)
  }, [])
  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast(''), 5000)
    return () => clearTimeout(id)
  }, [toast])

  function change(next, message = '') {
    setData(next)
    // The sample home is never stored, so it can't be mistaken for real readings.
    setCanSave(next?.sample ? true : save(next))
    setToast(message)
    window.scrollTo(0, 0)
  }
  const go = (k) => { setTab(k); window.scrollTo(0, 0) }

  return (
    <Lang.Provider value={ctx}>
      <header>
        <div className="brand"><img src="./icon.svg" alt="" width="28" height="28" />{t('appName')}</div>
        <button className="lang" lang={lang === 'ur' ? 'en' : 'ur'} onClick={() => setLang(lang === 'ur' ? 'en' : 'ur')}>{t('otherLang')}</button>
      </header>
      <main>
        {!canSave && <p className="note" role="alert">{t('noSave')}</p>}
        {today >= TARIFF.reviewAfter && <p className="note">{t('ratesOld')}</p>}
        {!data ? (
          <>
            <section className="intro"><h1>{t('introTitle')}</h1><p>{t('intro')}</p></section>
            <Setup today={today} onSave={(d) => change(d)} onSample={() => change(sample(today))} />
          </>
        ) : (
          <>
            {data.sample && <p className="sample">{t('sampleNote')} <button className="link" onClick={() => { change(null); setTab('home') }}>{t('useMine')}</button></p>}
            {tab === 'home' && <Home data={data} today={today} onChange={change} />}
            {tab === 'history' && <History data={data} />}
            {tab === 'settings' && <Settings data={data} today={today} onChange={change} onErase={() => { change(null); setTab('home') }} />}
          </>
        )}
        <p className="foot">{t('limits')} {t('unofficial')}</p>
      </main>
      <div className="toast" role="status">{toast && <span>{toast}</span>}</div>
      {data && (
        <nav>
          {[['home', t('home')], ['history', t('history')], ['settings', t('settings')]].map(([k, name]) => (
            <button key={k} aria-current={tab === k ? 'page' : undefined} onClick={() => go(k)}>{name}</button>
          ))}
        </nav>
      )}
    </Lang.Provider>
  )
}
