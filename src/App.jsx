import { usePath, Link } from './router.jsx'
import Gallery from './pages/Gallery.jsx'
import Admin from './pages/Admin.jsx'
import Shared from './pages/Shared.jsx'
import ConsentBanner from './ConsentBanner.jsx'

export default function App() {
  const path = usePath()
  const shared = path.match(/^\/p\/([\w-]+)\/?$/)
  const isAdmin = path.startsWith('/admin')

  if (shared) return <><Shared token={shared[1]} /><ConsentBanner /></>

  return (
    <div className="shell">
      {!isAdmin && <ConsentBanner />}
      <header className="topbar">
        <Link to="/" className="brand">
          <span className="brand-mark" aria-hidden />
          Lumière
        </Link>
        <nav>
          <Link to="/" className={path === '/' ? 'active' : ''}>Galerie</Link>
          <Link to="/admin" className={path.startsWith('/admin') ? 'active' : ''}>Admin</Link>
        </nav>
      </header>
      {path.startsWith('/admin') ? <Admin /> : path === '/' ? <Gallery /> : <NotFound />}
    </div>
  )
}

function NotFound() {
  return (
    <main className="empty">
      <h2>Page introuvable</h2>
      <Link to="/" className="btn">Retour à la galerie</Link>
    </main>
  )
}
