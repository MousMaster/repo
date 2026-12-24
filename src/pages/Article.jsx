import { useEffect, useRef, useState } from 'react'
import { api, shareUrl } from '../api.js'
import { Link } from '../router.jsx'
import { trackVisit, useConsent } from '../consent.js'
import { getSiteName } from '../site.js'
import { useText } from '../i18n.js'
import { ArticleText, LABELS, isArabic } from '../article.jsx'
import { Meta, Story, usePublications } from '../publications.jsx'

export default function Article({ token }) {
  const [item, setItem] = useState(null)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const ui = useText()
  const [consent] = useConsent()
  const { articles } = usePublications()
  const tracked = useRef(false)

  useEffect(() => {
    let current = true
    api.shared(token)
      .then((p) => { if (current) { setItem(p); document.title = `${p.title} — ${getSiteName()}` } })
      .catch((e) => { if (current) { setError(e.message); document.title = `${ui.gone} — ${getSiteName()}` } })
    return () => { current = false }
  }, [token])

  // Une visite par article affiché, uniquement après accord.
  useEffect(() => {
if (!['yes', 'no', null].includes(consent) || !item || tracked.current) return
    tracked.current = true
    trackVisit(token)
  }, [consent, item, token])

  if (error) {
    return (
      <main className="empty">
        <h1>{ui.gone}</h1>
        <p>{ui.goneText}</p>
        <Link to="/" className="btn">{ui.back}</Link>
      </main>
    )
  }
  if (!item) return <main className="empty"><p>{ui.loading}</p></main>

  const lang = isArabic(item.title, item.text) ? 'ar' : 'fr'
  const t = LABELS[lang]
  const more = articles.filter((p) => p.token !== token).slice(0, 3)
  const copy = () => navigator.clipboard?.writeText(shareUrl(token)).then(() => setCopied(true), () => {})

  return (
    <main>
      <article className="post" lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
        <header className="post-head">
          <h1>{item.title}</h1>
          <Meta item={item} />
        </header>
        <div className="post-photo"><img src={item.src} alt={item.title} /></div>
        {item.text && <div className="post-text"><ArticleText text={item.text} /></div>}
        <footer className="post-foot">
          <Link to="/" className="btn ghost sm">{t.back}</Link>
          {navigator.clipboard && <button className="btn ghost sm" onClick={copy}>{copied ? t.copied : t.copy}</button>}
          <a href={item.src} download className="btn ghost sm">{t.download}</a>
        </footer>
      </article>
      {more.length > 0 && (
        <section>
          <div className="section-head"><h2 className="section-title">{ui.readAlso}</h2></div>
          <div className="story-grid">{more.map((p) => <Story key={p.token} item={p} />)}</div>
        </section>
      )}
    </main>
  )
}
