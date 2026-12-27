import { useCallback, useEffect, useState } from 'react'
import { shareUrl } from '../api.js'
import { trackVisit } from '../consent.js'
import { Loaded, usePublications } from '../publications.jsx'
import { useText } from '../i18n.js'

export default function Images() {
  const { items, images, error } = usePublications()
  const t = useText()
  return (
    <main>
      <header className="page-head"><h1 className="page-title">{t.sections.images}</h1></header>
      <Loaded items={items && images} error={error} empty={t.empty.images}>
        <div className="band"><ImageGrid images={images} /></div>
      </Loaded>
    </main>
  )
}

export function ImageGrid({ images, mosaic = false }) {
  const t = useText()
  const [open, setOpen] = useState(-1)
  const close = useCallback(() => setOpen(-1), [])
  return (
    <>
      <div className={`image-grid ${mosaic ? 'mosaic' : ''}`}>
        {images.map((p, i) => (
          <button key={p.token} onClick={() => { setOpen(i); trackVisit(p.token) }}>
            <img src={p.src} alt="" loading="lazy" />
            <span dir="auto">{p.title || t.untitled}</span>
          </button>
        ))}
      </div>
      {images[open] && <Lightbox photos={images} index={open} onIndex={setOpen} onClose={close} />}
    </>
  )
}

function Lightbox({ photos, index, onIndex, onClose }) {
  const t = useText()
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
    <div className="lightbox" dir="ltr" onClick={onClose} role="dialog" aria-modal="true" aria-label={p.title}>
      <img key={p.token} src={p.src} alt={p.title} onClick={(e) => e.stopPropagation()} />
      <div className="lb-bar" onClick={(e) => e.stopPropagation()}>
        <span dir="auto">{p.title}</span>
        <span className="muted">{index + 1} / {photos.length}</span>
        <a className="lb-link" href={shareUrl(p.token)} target="_blank" rel="noreferrer">{t.link}</a>
      </div>
      {photos.length > 1 && (
        <>
          <button className="lb-nav prev" aria-label={t.previous} onClick={(e) => { e.stopPropagation(); go(-1) }}>‹</button>
          <button className="lb-nav next" aria-label={t.next} onClick={(e) => { e.stopPropagation(); go(1) }}>›</button>
        </>
      )}
      <button className="lb-close" aria-label={t.close} autoFocus onClick={onClose}>×</button>
    </div>
  )
}
