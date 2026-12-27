import { useState } from 'react'
import { Loaded, Story, usePublications } from '../publications.jsx'
import { useText } from '../i18n.js'

// Ignore la casse et les accents.
export const fold = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export default function Search() {
  const { items, error } = usePublications()
  const t = useText()
  const [query, setQuery] = useState('')
  const words = fold(query).split(/\s+/).filter(Boolean)
  const found = words.length
    ? (items || []).filter((p) => { const s = fold(`${p.title} ${p.text}`); return words.every((w) => s.includes(w)) })
    : []

  return (
    <main>
      <header className="page-head">
        <h1 className="page-title">{t.sections.search}</h1>
        <input className="search" type="search" autoFocus dir="auto" value={query} onChange={(e) => setQuery(e.target.value)}
          placeholder={t.searchHint} aria-label={t.searchLabel} />
      </header>
      <div className="band">
        <p className="muted search-status" role="status">
          {items && words.length > 0 && t.results(found.length)}
        </p>
        {(error || found.length > 0) && (
          <Loaded items={items} error={error}>
            <div className="story-grid">{found.map((p) => <Story key={p.token} item={p} />)}</div>
          </Loaded>
        )}
      </div>
    </main>
  )
}
