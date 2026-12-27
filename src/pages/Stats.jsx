import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { Link } from '../router.jsx'
import { fold } from './Search.jsx'

const countryNames = new Intl.DisplayNames('fr', { type: 'region' })
const countryName = (code) => { try { return code ? countryNames.of(code) : '—' } catch { return code } }

// Page dédiée aux statistiques de visite (route /yftydytudydyudydfudydydy/stats).
export default function Stats({ onLogout }) {
  const [visitors, setVisitors] = useState([])
  const [titles, setTitles] = useState({})
  const [hiddenIps, setHiddenIps] = useState([])
  const [fingerprintNames, setFingerprintNames] = useState({})
  const [query, setQuery] = useState('')
  const [token, setToken] = useState('')
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(null) // fingerprint being edited
  const [draftName, setDraftName] = useState('')
  const [showLocationPrompt, setShowLocationPrompt] = useState(false)
  const [locationPrompts, setLocationPrompts] = useState([]) // URLs ciblées
  const [privateLinks, setPrivateLinks] = useState([]) // liens prives

  const load = () => {
    Promise.all([api.visitors(), api.photos(), api.hiddenIps(), api.locationPrompts(), api.privateLinks()])
      .then(([visits, photos, ips, prompts, links]) => {
        setHiddenIps(ips)
        setVisitors(visits)
        setTitles(Object.fromEntries(photos.filter((p) => p.shareToken).map((p) => [p.shareToken, p.title || 'Sans titre'])))
        setLocationPrompts(prompts)
        setPrivateLinks(links)
      })
      .catch((e) => { if (e.status === 401) onLogout(); else setVisitors([]) })
      .finally(() => setLoading(false))
  }

  const loadFingerprintNames = () => api.getFingerprintNames().then(setFingerprintNames).catch(() => setFingerprintNames({}))

  useEffect(() => { load(); loadFingerprintNames() }, [])
  // Rafraîchit automatiquement toutes les 30 secondes.
  useEffect(() => {
    const id = setInterval(load, 30000)
    return () => clearInterval(id)
  }, [])

  // Vérifie si une URL est ciblée et affiche le prompt.
  useEffect(() => {
    if (visitors.length && locationPrompts.length > 0) {
      const matchedUrl = locationPrompts.find((u) => urlMatchesPrompt(u))
      if (matchedUrl) {
        setShowLocationPrompt(true)
      }
    }
  }, [locationPrompts, visitors.length])

  // Sauvegarde le nom pour un fingerprint.
  async function saveName(fingerprint) {
    const name = draftName.trim() || null
    await api.saveFingerprintNames({ ...fingerprintNames, [fingerprint]: name })
    setFingerprintNames({ ...fingerprintNames, [fingerprint]: name })
    setEditing(null)
    setDraftName('')
  }

  // Click to start editing the fingerprint name.
  function startEdit(fingerprint, currentName) {
    setEditing(fingerprint)
    setDraftName(currentName || '')
  }

  // Demander la localisation exacte via le navigateur (prompt natif iOS).
  function askLocation() {
    setShowLocationPrompt(false)
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          console.log('Loc exacte:', pos.coords.latitude, pos.coords.longitude)
        },
        () => console.log('Localisation refusée'),
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      )
    }
  }

  // Vérifie si l'URL actuelle est dans les URLs ciblées.
  function urlMatchesPrompt(url) {
    if (!url || locationPrompts.length === 0) return false
    const current = location.pathname.replace(/^\/$/, '/')
    return locationPrompts.some((u) => {
      const target = u.replace(/^\/$/, '/')
      return current === target || current.startsWith(target + '/')
    })
  }

  const shown = visitors.filter((v) => !hiddenIps.includes(v.ip?.toLowerCase()))
  const hiddenCount = visitors.length - shown.length
  const rows = shown.map((v) => {
    const at = new Date(v.timestamp)
    return {
      ...v,
      // Le lien change à chaque publication : une visite plus ancienne n'a plus de titre connu.
      title: titles[v.photoToken] || 'Article dépublié ou supprimé',
      country: countryName(v.country),
      city: v.city || '—',
      geo: v.geo || (v.lat && v.lon ? { lat: v.lat, lon: v.lon, source: 'ip' } : null),
      fingerprint: v.fingerprint || '—',
      name: (v.name && v.name.trim()) ? v.name.trim() : (fingerprintNames[v.fingerprint] || '—'),
      date: at.toLocaleDateString('fr-FR'),
      time: at.toLocaleTimeString('fr-FR'),
    }
  })
  const tokens = [...new Map(rows.map((v) => [v.photoToken, v.title]))]
  const filtering = Boolean(token || query.trim())
  const words = fold(query).split(/\s+/).filter(Boolean)
  const found = rows.filter((v) => {
    if (token && v.photoToken !== token) return false
    const s = fold(`${v.title} ${v.photoToken} ${v.ip} ${v.country} ${v.city} ${v.fingerprint} ${v.date} ${v.time}`)
    return words.every((w) => s.includes(w))
  })

  return (
    <main>
      <section className="admin-head">
        <div>
          <p className="eyebrow">Administration</p>
          <h1>Statistiques des visites</h1>
          <p className="lede">{shown.length} visite{shown.length > 1 ? 's' : ''}{hiddenCount > 0 && ` (${hiddenCount} masquée${hiddenCount > 1 ? 's' : ''})`}</p>
        </div>
        <div className="row">
          <Link to="/yftydytudydyudydfudydydy" className="btn ghost sm">← Publications</Link>
          <button className="btn ghost sm" onClick={load}>Rafraîchir</button>
          <button className="btn sm" onClick={() => setShowLocationPrompt(true)}>📍 Localiser</button>
        </div>
      </section>

      <HiddenIps ips={hiddenIps} onSaved={setHiddenIps} />
      <LocationPrompts prompts={locationPrompts} onSaved={setLocationPrompts} />
      <PrivateLinks links={privateLinks} onSaved={setPrivateLinks} />

      {showLocationPrompt && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, zIndex: 9999,
          background: 'rgba(0,0,0,0.4)', padding: '24px 16px',
          display: 'flex', justifyContent: 'center', alignItems: 'flex-start',
          pointerEvents: 'none',
        }}>
          <div style={{
            background: 'white', borderRadius: 16, padding: '32px 24px', maxWidth: 340, width: '100%',
            boxShadow: '0 20px 60px rgba(0,0,0,0.3)', textAlign: 'center',
            pointerEvents: 'auto',
          }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>📍</div>
            <p style={{ fontSize: 18, fontWeight: 600, marginBottom: 8 }}>
              Permettre la localisation ?
            </p>
            <p style={{ fontSize: 14, color: '#666', marginBottom: 24, lineHeight: 1.5 }}>
              Autoriser l'accès à votre position pour afficher du contenu local.
            </p>
            <button onClick={askLocation} style={{
              background: '#2563eb', color: 'white', border: 'none', borderRadius: 8,
              padding: '12px 32px', fontSize: 16, cursor: 'pointer',
            }}>
              Permettre
            </button>
            <div style={{ marginTop: 12, fontSize: 12, color: '#999' }}>
              Vous pouvez aussi refuser
            </div>
          </div>
        </div>
      )}

      {loading && !visitors.length ? (
        <p className="muted">Chargement des statistiques…</p>
      ) : !visitors.length ? (
        <p className="muted">Aucune visite enregistrée.</p>
      ) : !shown.length ? (
        <p className="muted">Toutes les visites viennent d’adresses masquées.</p>
      ) : (
        <>
          <input className="search" type="search" dir="auto" value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder="Article, adresse IP, pays, ville, date…" aria-label="Rechercher une visite" />
          <label className="field stats-filter"><span>Identifiant</span>
            <select className="text-input" value={token} onChange={(e) => setToken(e.target.value)}>
              <option value="">Tous les identifiants</option>
              {token && !tokens.some(([t]) => t === token) && <option value={token}>{token}</option>}
              {tokens.map(([t, title]) => <option key={t} value={t}>{t} · {title}</option>)}
            </select>
          </label>
          <p className="muted" role="status">
            {filtering && (found.length ? `${found.length} résultat${found.length > 1 ? 's' : ''}` : 'Aucun résultat')}
          </p>
          {found.length > 0 && (
            <div className="stats-table">
              <table>
                <thead>
                  <tr>
                    <th>Article</th>
                    <th>Identifiant</th>
                    <th>Adresse IP</th>
                    <th>Pays</th>
                    <th>Ville</th>
                    <th>Geo</th>
                    <th>Fingerprint</th>
                    <th>Nom</th>
                    <th>Date</th>
                    <th>Heure</th>
                  </tr>
                </thead>
                <tbody>
                  {found.map((v, i) => (
                    <tr key={i}>
                      <td dir="auto">{v.title}</td>
                      <td className="token">{v.photoToken}</td>
                      <td>{v.ip}</td>
                      <td>{v.country}</td>
                      <td>{v.city}</td>
                      <td>{v.geo?.lat && v.geo?.lon
                          ? `${v.geo.lat.toFixed(2)}, ${v.geo.lon.toFixed(2)}`
                          : (v.geo?.source === 'ip' ? '—' : '—')}</td>
                      <td>{v.fingerprint}</td>
                      <td style={{ cursor: 'pointer', minHeight: '1.5em' }} onClick={() => startEdit(v.fingerprint, v.name)}>
                        {
                          editing === v.fingerprint
                            ? <input className="text-input sm" type="text" defaultValue={v.name} aria-label="Nom du visiteur"
                              onChange={(e) => setDraftName(e.target.value)}
                              onKeyDown={(e) => { if (e.key === 'Enter') saveName(v.fingerprint); else if (e.key === 'Escape') setEditing(null) }}
                              onBlur={() => saveName(v.fingerprint)} autoFocus />
                            : v.name
                        }
                      </td>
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

// Liste des adresses IP à masquer, une par ligne.
function HiddenIps({ ips, onSaved }) {
  const [draft, setDraft] = useState(null) // null : rien n'est en cours de modification
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const saved = ips.join('\n')

  async function submit(e) {
    e.preventDefault()
    setBusy(true); setError('')
    try {
      onSaved(await api.saveHiddenIps(draft.split(/[\s,;]+/).filter(Boolean)))
      setDraft(null)
    } catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  return (
    <details className="theme-panel">
      <summary>Adresses IP masquées <span className="muted">{ips.length || 'Aucune'}</span></summary>
      <form className="theme-form" onSubmit={submit}>
        <label className="field"><span>Une adresse par ligne. Leurs visites restent enregistrées, mais n’apparaissent plus dans le tableau.</span>
          <textarea className="text-input" rows={5} dir="ltr" spellCheck={false} placeholder="203.0.113.7"
            value={draft ?? saved} onChange={(e) => setDraft(e.target.value)} />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="row">
          <button className="btn sm" disabled={busy || draft === null || draft === saved}>{busy ? 'Enregistrement…' : 'Enregistrer'}</button>
          <button type="button" className="btn ghost sm" disabled={busy || draft === null} onClick={() => { setDraft(null); setError('') }}>Annuler</button>
        </div>
      </form>
    </details>
  )
}

// Liste des URLs ciblées par le prompt de localisation.
function LocationPrompts({ prompts, onSaved }) {
  const [draft, setDraft] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(e) {
    e.preventDefault()
    setBusy(true); setError('')
    try {
      const selected = draft.split(/[\s,;]+/).filter(Boolean).map((p) => p.trim())
      await api.saveLocationPrompts(selected)
      onSaved(selected)
      setDraft(null)
    } catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  const current = draft ?? prompts.join('\n')
  return (
    <details className="theme-panel">
      <summary>Prompts de localisation <span className="muted">{prompts.length || 'Aucun'}</span></summary>
      <form className="theme-form" onSubmit={submit}>
        <label className="field"><span>Sélectionnez les URLs ciblées (une par ligne). Le prompt s'affichera sur ces pages.</span>
          <textarea className="text-input" rows={8} dir="ltr" spellCheck={false} placeholder="/p/abc123"
            value={current} onChange={(e) => setDraft(e.target.value)} />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="row">
          <button className="btn sm" disabled={busy || draft === null || draft === current}>{busy ? 'Enregistrement…' : 'Enregistrer'}</button>
          <button type="button" className="btn ghost sm" disabled={busy || draft === null} onClick={() => { setDraft(null); setError('') }}>Annuler</button>
        </div>
      </form>
    </details>
  )
}
