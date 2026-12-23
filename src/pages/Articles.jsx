import { Loaded, Story, usePublications } from '../publications.jsx'

export default function Articles() {
  const { items, articles, error } = usePublications()
  return (
    <main>
      <h1 className="page-title">Articles</h1>
      <Loaded items={items && articles} error={error} empty="Aucun article pour le moment">
        <div className="story-grid">{articles.map((p) => <Story key={p.token} item={p} />)}</div>
      </Loaded>
    </main>
  )
}
