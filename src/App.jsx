import { useEffect } from 'react'
import { usePath, Link } from './router.jsx'
import Home from './pages/Home.jsx'
import Articles from './pages/Articles.jsx'
import Images from './pages/Images.jsx'
import Search from './pages/Search.jsx'
import Article from './pages/Article.jsx'
import Admin from './pages/Admin.jsx'
import ConsentBanner from './ConsentBanner.jsx'
import { resetConsent } from './consent.js'
import { useSiteName } from './site.js'

const SECTIONS = [
  ['/', 'À la une', Home],
  ['/articles', 'Articles', Articles],
  ['/images', 'En images', Images],
  ['/recherche', 'Recherche', Search],
]

export default function App() {
  const path = usePath().replace(/(.)\/+$/, '$1')
  const token = path.match(/^\/p\/([\w-]+)$/)?.[1]
  const isAdmin = path === '/yftydytudydyudydfudydydy' || path.startsWith('/yftydytudydyudydfudydydy/')
  const section = SECTIONS.find(([to]) => to === path)
  const Page = section?.[2]
  const siteName = useSiteName()

  // La page d'article définit elle-même son titre, une fois l'article chargé.
  useEffect(() => {
    if (token) return
    const name = isAdmin ? 'Administration' : section?.[1] || 'Page introuvable'
    document.title = `${name} — ${siteName}`
  }, [path, siteName])

  return (
    <div className="shell">
      <Masthead path={path} siteName={siteName} />
      {token ? <Article key={token} token={token} /> : isAdmin ? <Admin /> : Page ? <Page /> : <NotFound />}
      <footer className="site-foot">
        <span className="foot-brand" dir="auto">{siteName}</span>
        {isAdmin && <Link to="/yftydytudydyudydfudydydy">Administration</Link>}
        {!isAdmin && <button onClick={resetConsent}>Statistiques de visite : modifier mon choix</button>}
      </footer>
      {!isAdmin && <ConsentBanner />}
    </div>
  )
}

function Masthead({ path, siteName }) {
  const today = new Date()
  return (
    <header className="masthead">
      <div className="mast-top">
        <Link to="/" className="brand" dir="auto">{siteName}</Link>
        <time dateTime={today.toISOString().slice(0, 10)}>
          {today.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        </time>
      </div>
      <nav aria-label="Rubriques">
        {SECTIONS.map(([to, label]) => (
          <Link key={to} to={to} aria-current={path === to ? 'page' : undefined}>{label}</Link>
        ))}
      </nav>
    </header>
  )
}

function NotFound() {
  return (
    <main className="empty">
      <h1>Page introuvable</h1>
      <Link to="/" className="btn">Retour à la une</Link>
    </main>
  )
}
