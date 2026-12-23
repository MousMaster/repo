import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { Link } from '../router.jsx'

// Page dédiée aux statistiques de visite (route /yftydytudydyudydfudydydy/stats).
export default function Stats({ onLogout }) {
  const [visitors, setVisitors] = useState([])
  const [loading, setLoading] = useState(true)

  const load = () => {
    api.visitors()
      .then(setVisitors)
      .catch((e) => { if (e.status === 401) onLogout(); else setVisitors([]) })
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])
  // Rafraîchit automatiquement toutes les 30 secondes.
  useEffect(() => {
    const id = setInterval(load, 30000)
    return () => clearInterval(id)
  }, [])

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
        <div className="stats-table">
          <table>
            <thead>
              <tr>
                <th>Publication</th>
                <th>Adresse IP</th>
                <th>Date</th>
                <th>Heure</th>
              </tr>
            </thead>
            <tbody>
              {visitors.map((v, i) => (
                <tr key={i}>
                  <td>{v.photoToken.slice(0, 8)}…</td>
                  <td>{v.ip}</td>
                  <td title={new Date(v.timestamp).toLocaleString('fr-FR')}>{new Date(v.timestamp).toLocaleDateString('fr-FR')}</td>
                  <td>{new Date(v.timestamp).toLocaleTimeString('fr-FR')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  )
}
