import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { Link } from '../router.jsx'
import { fold } from './Search.jsx'

// Page dédiée aux statistiques de visite (route /yftydytudydyudydfudydydy/stats).
export default function Stats({ onLogout }) {
  const [visitors, setVisitors] = useState([])
  const [titles, setTitles] = useState({})
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)

  const load = () => {
    Promise.all([api.visitors(), api.photos()])
      .then(([visits, photos]) => {
        setVisitors(visits)
        setTitles(Object.fromEntries(photos.filter((p) => p.shareToken).map((p) => [p.shareToken, p.title || 'Sans titre'])))
      })
      .catch((e) => { if (e.status === 401) onLogout(); else setVisitors([]) })
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])
  // Rafraîchit automatiquement toutes les 30 secondes.
  useEffect(() => {
    const id = setInterval(load, 30000)
    return () => clearInterval(id)
  }, [])

  const rows = visitors.map((v) => {
    const at = new Date(v.timestamp)
    return {
      ...v,
      // Le lien change à chaque publication : une visite plus ancienne n'a plus de titre connu.
      title: titles[v.photoToken] || 'Article dépublié ou supprimé',
      date: at.toLocaleDateString('fr-FR'),
      time: at.toLocaleTimeString('fr-FR'),
    }
  })
  const words = fold(query).split(/\s+/).filter(Boolean)
  const found = rows.filter((v) => {
    const s = fold(`${v.title} ${v.photoToken} ${v.ip} ${v.date} ${v.time}`)
    return words.every((w) => s.includes(w))
  })

  return (
    <main>
      <section className="admin-head">
        <div>
          <p className="eyebrow">Administration</p>
          <h1>Statistiques des visites</h1>
          <p className="lede">{visitors.length} visite{visitors.length > 1 ? 's' : ''} enregistrée{visitors.length > 1 ? 's' : ''}</p>
        </div>
        <div className="row">
          <Link to="/yftydytudydyudydfudydydy" className="btn ghost sm">← Publications</Link>
          <button className="btn ghost sm" onClick={load}>Rafraîchir</button>
        </div>
      </section>

      {loading && !visitors.length ? (
        <p className="muted">Chargement des statistiques…</p>
      ) : !visitors.length ? (
        <p className="muted">Aucune visite enregistrée.</p>
      ) : (
        <>
          <input className="search" type="search" dir="auto" value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder="Article, identifiant, adresse IP, date ou heure" aria-label="Rechercher une visite" />
          <p className="muted" role="status">
            {words.length > 0 && (found.length ? `${found.length} résultat${found.length > 1 ? 's' : ''}` : 'Aucun résultat')}
          </p>
          {found.length > 0 && (
            <div className="stats-table">
              <table>
                <thead>
                  <tr>
                    <th>Article</th>
                    <th>Identifiant</th>
                    <th>Adresse IP</th>
                    <th>Date</th>
                    <th>Heure</th>
                  </tr>
                </thead>
                <tbody>
                  {found.map((v, i) => (
                    <tr key={i}>
                      <td dir="auto">{v.title}</td>
                      <td title={v.photoToken}>{v.photoToken.slice(0, 8)}…</td>
                      <td>{v.ip}</td>
                      <td>{v.date}</td>
                      <td>{v.time}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </main>
  )
}
