import { useEffect, useState, useCallback } from 'react'
import { api, shareUrl } from '../api.js'
import { Link } from '../router.jsx'
import { getConsent } from '../consent.js'

export default function Gallery() {
  const [photos, setPhotos] = useState(null)
  const [open, setOpen] = useState(-1)

  useEffect(() => {
    api.publicPhotos().then(setPhotos).catch(() => setPhotos([]))
  }, [])

  return (
    <main>
      <section className="hero">
        <p className="eyebrow">Collection</p>
        <h1>Instants choisis</h1>
        <p className="lede">
          {photos ? `${photos.length} photo${photos.length > 1 ? 's' : ''} disponible${photos.length > 1 ? 's' : ''}` : 'Chargement…'}
        </p>
      </section>

      {photos && photos.length === 0 && (
        <div className="empty">
          <h2>La galerie est encore vide</h2>
          <p>Ajoutez des photos et rendez-les publiques depuis l’espace admin.</p>
          <Link to="/admin" className="btn">Ouvrir l’admin</Link>
        </div>
      )}

      {photos === null && (
        <div className="masonry">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="tile skeleton" style={{ height: 180 + ((i * 73) % 160) }} />
          ))}
        </div>
      )}

      {photos && photos.length > 0 && (
        <div className="masonry">
          {photos.map((p, i) => (
            <button key={p.token} className="tile" onClick={() => {
              setOpen(i)
              // Only log the visit if the visitor accepted the consent banner.
              if (getConsent() === 'yes' || 'no') {
                api.trackPhoto(p.token).catch(() => {})
              }
            }} style={{ animationDelay: `${Math.min(i, 12) * 40}ms` }}>
              <img src={p.src} alt={p.title} loading={i < 8 ? 'eager' : 'lazy'}
                onLoad={(e) => { e.currentTarget.classList.add('loaded'); e.currentTarget.parentElement.classList.add('ready') }} />
              <span className="tile-caption" dir="auto">{p.title}</span>
            </button>
          ))}
        </div>
      )}

      {open >= 0 && photos && (
        <Lightbox photos={photos} index={open} onIndex={setOpen} onClose={() => setOpen(-1)} />
      )}
    </main>
  )
}

export function Lightbox({ photos, index, onIndex, onClose }) {
  const p = photos[index]
  const go = useCallback((d) => onIndex((index + d + photos.length) % photos.length), [index, photos.length, onIndex])

  useEffect(() => {
    const key = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    addEventListener('keydown', key)
    document.body.style.overflow = 'hidden'
    return () => { removeEventListener('keydown', key); document.body.style.overflow = '' }
  }, [go, onClose])

  return (
    <div className="lightbox" onClick={onClose} role="dialog" aria-modal="true">
      <img key={p.token} src={p.src} alt={p.title} onClick={(e) => e.stopPropagation()} />
      <div className="lb-bar" onClick={(e) => e.stopPropagation()}>
        <span>{p.title}</span>
        <span className="muted">{index + 1} / {photos.length}</span>
        <a className="lb-link" href={shareUrl(p.token)} target="_blank" rel="noreferrer">Lien ↗</a>
      </div>
      {photos.length > 1 && (
        <>
          <button className="lb-nav prev" aria-label="Précédente" onClick={(e) => { e.stopPropagation(); go(-1) }}>‹</button>
          <button className="lb-nav next" aria-label="Suivante" onClick={(e) => { e.stopPropagation(); go(1) }}>›</button>
        </>
      )}
      <button className="lb-close" aria-label="Fermer" onClick={onClose}>×</button>
    </div>
  )
}
