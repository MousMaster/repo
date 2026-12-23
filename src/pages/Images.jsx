import { useCallback, useEffect, useState } from 'react'
import { shareUrl } from '../api.js'
import { trackVisit } from '../consent.js'
import { Loaded, usePublications } from '../publications.jsx'

export default function Images() {
  const { items, images, error } = usePublications()
  return (
    <main>
      <h1 className="page-title">En images</h1>
      <Loaded items={items && images} error={error} empty="Aucune image pour le moment">
        <ImageGrid images={images} />
      </Loaded>
    </main>
  )
}

export function ImageGrid({ images }) {
  const [open, setOpen] = useState(-1)
  const close = useCallback(() => setOpen(-1), [])
  return (
    <>
      <div className="image-grid">
        {images.map((p, i) => (
          <button key={p.token} onClick={() => { setOpen(i); trackVisit(p.token) }}>
            <img src={p.src} alt="" loading="lazy" />
            <span dir="auto">{p.title || 'Sans titre'}</span>
          </button>
        ))}
      </div>
      {images[open] && <Lightbox photos={images} index={open} onIndex={setOpen} onClose={close} />}
    </>
  )
}

function Lightbox({ photos, index, onIndex, onClose }) {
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
    <div className="lightbox" onClick={onClose} role="dialog" aria-modal="true" aria-label={p.title}>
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
      <button className="lb-close" aria-label="Fermer" autoFocus onClick={onClose}>×</button>
    </div>
  )
}
