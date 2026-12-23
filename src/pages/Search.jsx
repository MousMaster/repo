import { useState } from 'react'
import { Loaded, Story, usePublications } from '../publications.jsx'

// Ignore la casse et les accents.
export const fold = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export default function Search() {
  const { items, error } = usePublications()
  const [query, setQuery] = useState('')
  const words = fold(query).split(/\s+/).filter(Boolean)
  const found = words.length
    ? (items || []).filter((p) => { const s = fold(`${p.title} ${p.text}`); return words.every((w) => s.includes(w)) })
    : []

  return (
    <main>
      <h1 className="page-title">Recherche</h1>
      <input className="search" type="search" autoFocus dir="auto" value={query} onChange={(e) => setQuery(e.target.value)}
        placeholder="Un mot du titre ou du texte" aria-label="Rechercher une publication" />
      <p className="muted" role="status">
        {items && words.length > 0 && (found.length ? `${found.length} résultat${found.length > 1 ? 's' : ''}` : 'Aucun résultat')}
      </p>
      {(error || found.length > 0) && (
        <Loaded items={items} error={error}>
          <div className="story-grid">{found.map((p) => <Story key={p.token} item={p} />)}</div>
        </Loaded>
      )}
    </main>
  )
}
