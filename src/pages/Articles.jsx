import { Loaded, StoryList, usePublications } from '../publications.jsx'
import { useText } from '../i18n.js'

// Crée la page d'une rubrique : articles, entretiens ou personnalités.
export const typePage = (type) => function TypePage() {
  const { items, articles, error } = usePublications()
  const t = useText()
  const found = articles.filter((p) => p.type === type)
  return (
    <main>
      <header className="page-head"><h1 className="page-title">{t.sections[type]}</h1></header>
      <Loaded items={items && found} error={error} empty={t.empty[type]}>
        <div className="band"><StoryList items={found} feature /></div>
      </Loaded>
    </main>
  )
}
