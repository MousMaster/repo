import { useEffect, useRef, useState } from 'react'
import { api, privateUrl, shareUrl } from '../api.js'
import { Link } from '../router.jsx'
import { trackVisit, useConsent } from '../consent.js'
import { getSiteName } from '../site.js'
import { useText } from '../i18n.js'
import { ArticleText, LABELS, isArabic } from '../article.jsx'
import { Kicker, Meta, StoryList, usePublications } from '../publications.jsx'

export default function Article({ token, isPrivate = false }) {
  const [item, setItem] = useState(null)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const ui = useText()
  const [consent] = useConsent()
  const { articles } = usePublications()
  const tracked = useRef(false)

  useEffect(() => {
    let current = true
    const request = isPrivate ? api.privateShared(token) : api.shared(token)
    request
      .then((p) => { if (current) { setItem(p); document.title = `${p.title} — ${getSiteName()}` } })
      .catch((e) => { if (current) { setError(e.message); document.title = `${ui.gone} — ${getSiteName()}` } })
    return () => { current = false }
  }, [token])

  // Une visite par article affiché, uniquement après accord.
  useEffect(() => {
if (!['yes', 'no', null].includes(consent) || isPrivate || !item || tracked.current) return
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
  const copy = () => navigator.clipboard?.writeText((isPrivate ? privateUrl : shareUrl)(token)).then(() => setCopied(true), () => {})

  return (
    <main>
      <article className="post" lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
        <header className="hero post-top">
          <div className="post-head">
            <Kicker item={item} />
            <h1>{item.title}</h1>
            <Meta item={item} />
          </div>
          <div className="post-photo"><img src={item.src} alt={item.title} /></div>
        </header>
        <div className="post-body">
          {item.text && <div className="post-text"><ArticleText text={item.text} /></div>}
          <footer className="post-foot">
            {navigator.clipboard && <button onClick={copy}>{copied ? t.copied : t.copy}</button>}
            <a href={item.src} download>{t.download}</a>
            <Link to="/">{t.back}</Link>
          </footer>
        </div>
      </article>
      {more.length > 0 && (
        <section className="band">
          <div className="section-head"><h2 className="section-title">{ui.readAlso}</h2></div>
          <StoryList items={more} />
        </section>
      )}
    </main>
  )
}
