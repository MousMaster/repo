import { useEffect, useState } from 'react'
import { api } from './api.js'
import { Link } from './router.jsx'
import { useLang, useText } from './i18n.js'
import { LABELS, excerpt, isArabic, readingMinutes } from './article.jsx'

// Dernière liste reçue : évite de réafficher le chargement à chaque changement de rubrique.
let cache = null

export function usePublications() {
  const [items, setItems] = useState(cache)
  const [error, setError] = useState('')
  useEffect(() => {
    api.publicPhotos()
      .then((list) => { cache = list; setItems(list) })
      .catch((e) => setError(e.message))
  }, [])
  return {
    items,
    // Une publication avec du texte est un article ; sans texte, une image.
    articles: items?.filter((p) => p.text) || [],
    images: items?.filter((p) => !p.text) || [],
    error: items ? '' : error,
  }
}

// Affiche le chargement, l'erreur ou l'absence de contenu, sinon les enfants.
export function Loaded({ items, error, empty, children }) {
  const t = useText()
  const lang = useLang()
  if (error) {
    return (
      <div className="empty">
        <h2>{t.loadError}</h2>
        {lang === 'fr' && <p>{error}</p>}
        <button className="btn" onClick={() => location.reload()}>{t.retry}</button>
      </div>
    )
  }
  if (!items) {
    return (
      <div className="story-grid" aria-busy="true" aria-label={t.loading}>
        {[0, 1, 2].map((i) => <div key={i} className="skeleton" />)}
      </div>
    )
  }
  if (!items.length) return <div className="empty"><h2>{empty}</h2></div>
  return children
}

export function Meta({ item }) {
  const t = LABELS[isArabic(item.title, item.text) ? 'ar' : 'fr']
  const date = new Date(item.publishedAt)
  return (
    <p className="meta">
      <time dateTime={date.toISOString()}>
        {date.toLocaleString(t.locale, { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
      </time>
      {item.text && <span>{t.read(readingMinutes(item.text))}</span>}
    </p>
  )
}

// variant : 'lead' (grande une), 'side' (vignette à côté) ou 'card'.
export function Story({ item, variant = 'card' }) {
  const lang = isArabic(item.title, item.text) ? 'ar' : 'fr'
  const ui = useText()
  const Title = variant === 'lead' ? 'h1' : 'h3'
  return (
    <article className={`story ${variant}`} lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <Link to={`/p/${item.token}`}>
        <img src={item.src} alt="" loading={variant === 'card' ? 'lazy' : 'eager'} />
        <div className="story-body">
          <Title>{item.title || ui.untitled}</Title>
          {item.text && variant !== 'side' && <p className="excerpt">{excerpt(item.text)}</p>}
          <Meta item={item} />
        </div>
      </Link>
    </article>
  )
}
