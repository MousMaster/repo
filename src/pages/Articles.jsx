import { Loaded, Story, usePublications } from '../publications.jsx'
import { useText } from '../i18n.js'

// Crée la page d'une rubrique : articles, entretiens ou personnalités.
export const typePage = (type) => function TypePage() {
  const { items, articles, error } = usePublications()
  const t = useText()
  const found = articles.filter((p) => p.type === type)
  return (
    <main>
      <h1 className="page-title">{t.sections[type]}</h1>
      <Loaded items={items && found} error={error} empty={t.empty[type]}>
        <div className="story-grid">{found.map((p) => <Story key={p.token} item={p} />)}</div>
      </Loaded>
    </main>
  )
}
