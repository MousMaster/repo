import { useEffect, useRef, useState } from 'react'
import { api } from '../api.js'
import { Link } from '../router.jsx'
import { useConsent } from '../consent.js'
import { ArticleText, LABELS, isArabic, readingMinutes } from '../article.jsx'

export default function Shared({ token }) {
  const [photo, setPhoto] = useState(null)
  const [error, setError] = useState('')
  const [consent] = useConsent()
  const tracked = useRef(false)

  useEffect(() => {
    api.shared(token)
      .then((p) => { setPhoto(p); document.title = p.title })
      .catch((e) => setError(e.message))
  }, [token])

  // Reset the one-time guard whenever the shared link changes.
  useEffect(() => { tracked.current = false }, [token])

  // Log the visit on the unique link too — only once the visitor accepted,
  // and only for a photo that actually loaded.
  useEffect(() => {
if (['yes', 'no'].includes(consent) || !photo || tracked.current) return
    tracked.current = true
    api.trackPhoto(token).catch(() => {})
  }, [consent, photo, token])

  const text = photo?.text || ''
  const lang = photo && isArabic(photo.title, text) ? 'ar' : 'fr'
  const t = LABELS[lang]

  return (
    <div className="blog" lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <header className="blog-bar">
        <Link to="/" className="brand"><span className="brand-mark" aria-hidden />Lumière</Link>
        <Link to="/" className="muted">{t.all}</Link>
      </header>
      {error && (
        <div className="empty">
          <h2>Photo indisponible</h2>
          <p>{error}</p>
          <Link to="/" className="btn">Voir la galerie</Link>
        </div>
      )}
      {photo && (
        <article className="post">
          <header className="post-head">
            <h1>{photo.title}</h1>
            <p className="post-meta">
              <time dateTime={new Date(photo.createdAt).toISOString()}>
                {new Date(photo.createdAt).toLocaleDateString(t.locale, { day: 'numeric', month: 'long', year: 'numeric' })}
              </time>
              {text && <span>{t.read(readingMinutes(text))}</span>}
            </p>
          </header>
          <div className="post-photo">
            <img src={photo.src} alt={photo.title} onLoad={(e) => {
              const { naturalWidth: w, naturalHeight: h, parentElement } = e.currentTarget
              parentElement.classList.toggle('wide', w / h > 1.25)
            }} />
          </div>
          {text && <div className="post-text"><ArticleText text={text} /></div>}
          <footer className="post-foot">
            <Link to="/" className="btn ghost sm">{t.back}</Link>
            <a href={photo.src} download className="btn ghost sm">{t.download}</a>
          </footer>
        </article>
      )}
    </div>
  )
}
