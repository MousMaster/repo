import { useEffect, useRef, useState } from 'react'
import { api, privateUrl } from '../api.js'
import { Link } from '../router.jsx'
import { fold } from './Search.jsx'

const countryNames = new Intl.DisplayNames('fr', { type: 'region' })
const countryName = (code) => { try { return code ? countryNames.of(code) : '—' } catch { return code } }

// Page dédiée aux statistiques de visite (route /yftydytudydyudydfudydydy/stats).
export default function Stats({ onLogout }) {
  const [visitors, setVisitors] = useState([])
  const [photos, setPhotos] = useState([])
  const [titles, setTitles] = useState({})
  const [hiddenIps, setHiddenIps] = useState([])
  const [fingerprintNames, setFingerprintNames] = useState({})
  const [query, setQuery] = useState('')
  const [token, setToken] = useState('')
  const [loading, setLoading] = useState(true)
  const [nameError, setNameError] = useState('')
  const [showLocationPrompt, setShowLocationPrompt] = useState(false)
  const [locationPrompts, setLocationPrompts] = useState([]) // URLs ciblées
  const [privateLinks, setPrivateLinks] = useState([]) // liens prives

  const load = () => {
    Promise.all([api.visitors(), api.photos(), api.hiddenIps(), api.locationPrompts(), api.privateLinks()])
      .then(([visits, photos, ips, prompts, links]) => {
        setHiddenIps(ips)
        setVisitors(visits)
        setPhotos(photos)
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

  // Enregistre le nom d'un visiteur ; il s'applique à toutes ses visites. Vide : le nom est retiré.
  async function saveName(fingerprint, name) {
    setNameError('')
    try {
      setFingerprintNames(await api.saveFingerprintNames({ ...fingerprintNames, [fingerprint]: name || null }))
    } catch (e) {
      if (e.status === 401) onLogout()
      else setNameError(`Nom non enregistré : ${e.message}`)
    }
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
      fingerprint: v.fingerprint || '',
      // Le nom choisi dans l'administration l'emporte sur celui enregistré avec la visite.
      name: (Object.hasOwn(fingerprintNames, v.fingerprint || '') ? fingerprintNames[v.fingerprint] : typeof v.name === 'string' && v.name.trim()) || '',
      date: at.toLocaleDateString('fr-FR'),
      time: at.toLocaleTimeString('fr-FR'),
    }
  })
  const tokens = [...new Map(rows.map((v) => [v.photoToken, v.title]))]
  const filtering = Boolean(token || query.trim())
  const words = fold(query).split(/\s+/).filter(Boolean)
  const found = rows.filter((v) => {
    if (token && v.photoToken !== token) return false
    const s = fold(`${v.title} ${v.photoToken} ${v.ip} ${v.country} ${v.city} ${v.fingerprint} ${v.name} ${v.date} ${v.time}`)
    return words.every((w) => s.includes(w))
  })

  return (
    <main className="admin">
      <section className="admin-head">
        <div>
          <p className="eyebrow">Administration</p>
          <h1>Statistiques des visites</h1>
          <p className="lede">{shown.length} visite{shown.length > 1 ? 's' : ''}{hiddenCount > 0 && ` (${hiddenCount} masquée${hiddenCount > 1 ? 's' : ''})`}</p>
        </div>
        <div className="row">
          <Link to="/yftydytudydyudydfudydydy" className="btn ghost sm">← Publications</Link>
          <button className="btn ghost sm" onClick={load}>Rafraîchir</button>
          <button className="btn sm" onClick={() => setShowLocationPrompt(true)}>Localiser</button>
        </div>
      </section>

      <HiddenIps ips={hiddenIps} onSaved={setHiddenIps} />
      <LocationPrompts prompts={locationPrompts} onSaved={setLocationPrompts} />
      <PrivateLinks links={privateLinks} photos={photos} onSaved={setPrivateLinks} />

      {showLocationPrompt && (
        <div className="locate">
          <div>
            <p><strong>Permettre la localisation ?</strong></p>
            <p className="muted">Autoriser l'accès à votre position pour afficher du contenu local.</p>
            <button className="btn" onClick={askLocation}>Permettre</button>
            <p className="muted">Vous pouvez aussi refuser</p>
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
          {nameError && <p className="error" role="alert">{nameError}</p>}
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
                  {found.map((v) => (
                    <tr key={`${v.timestamp} ${v.ip} ${v.photoToken}`}>
                      <td dir="auto">{v.title}</td>
                      <td className="token">{v.photoToken}</td>
                      <td>{v.ip}</td>
                      <td>{v.country}</td>
                      <td>{v.city}</td>
                      <td>{v.geo?.lat && v.geo?.lon
                          ? `${v.geo.lat.toFixed(2)}, ${v.geo.lon.toFixed(2)}`
                          : (v.geo?.source === 'ip' ? '—' : '—')}</td>
                      <td>{v.fingerprint || '—'}</td>
                      <td className="name">
                        {v.fingerprint ? <NameCell name={v.name} onSave={(name) => saveName(v.fingerprint, name)} /> : '—'}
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

// Nom modifiable d'un visiteur. Chaque ligne gère sa propre saisie : un même visiteur peut en avoir plusieurs.
function NameCell({ name, onSave }) {
  const [editing, setEditing] = useState(false)
  const cancelled = useRef(false)

  if (!editing) {
    return (
      <button type="button" dir="auto" title="Modifier le nom" onClick={() => { cancelled.current = false; setEditing(true) }}>
        {name || 'Nommer'}
      </button>
    )
  }
  // Entrée et Échap passent par la perte de focus : un seul enregistrement possible.
  return (
    <input className="text-input" type="text" dir="auto" maxLength={60} defaultValue={name} aria-label="Nom du visiteur" autoFocus
      onKeyDown={(e) => {
        if (e.key === 'Escape') cancelled.current = true
        if (e.key === 'Enter' || e.key === 'Escape') e.currentTarget.blur()
      }}
      onBlur={(e) => {
        const value = e.currentTarget.value.trim()
        setEditing(false)
        if (!cancelled.current && value !== name) onSave(value)
      }} />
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

// Liens privés : donnent accès à une publication sans l'afficher sur le site.
export function PrivateLinks({ links, photos, onSaved }) {
  const [id, setId] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState('')
  const available = photos.filter((p) => !links.some((l) => l.id === p.id))

  async function run(action) {
    setBusy(true); setError('')
    try { onSaved(await action()) } catch (e) { setError(e.message) } finally { setBusy(false) }
  }
  function create(e) {
    e.preventDefault()
    run(async () => {
      const link = await api.createPrivateLink(id)
      setId('')
      return [...links, link]
    })
  }
  function revoke(link) {
    if (!confirm(`Révoquer le lien privé de « ${link.title || 'Sans titre'} » ? Il cessera de fonctionner.`)) return
    run(async () => {
      await api.revokePrivateLink(link.id)
      return links.filter((l) => l.id !== link.id)
    })
  }
  const copy = (link) => navigator.clipboard?.writeText(privateUrl(link.token)).then(() => setCopied(link.id), () => setError('Copie impossible'))

  return (
    <details className="theme-panel">
      <summary>Liens privés <span className="muted">{links.length || 'Aucun'}</span></summary>
      <form className="theme-form" onSubmit={create}>
        {links.map((l) => (
          <div key={l.id} className="field"><span dir="auto">{l.title || 'Sans titre'}</span>
            <div className="link-row">
              <input readOnly dir="ltr" value={privateUrl(l.token)} aria-label={`Lien privé de « ${l.title || 'Sans titre'} »`} onFocus={(e) => e.target.select()} />
              <button type="button" className="btn sm" onClick={() => copy(l)}>{copied === l.id ? 'Copié' : 'Copier'}</button>
              <button type="button" className="btn ghost sm danger" disabled={busy} onClick={() => revoke(l)}>Révoquer</button>
            </div>
          </div>
        ))}
        <label className="field"><span>Publication à partager. Toute personne ayant le lien peut la voir, même si elle n’est pas sur le site.</span>
          <select className="text-input" value={id} onChange={(e) => setId(e.target.value)}>
            <option value="">Choisir une publication</option>
            {available.map((p) => <option key={p.id} value={p.id}>{p.title || 'Sans titre'}{p.shareToken ? '' : ' (privée)'}</option>)}
          </select>
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="row"><button className="btn sm" disabled={busy || !id}>Créer le lien</button></div>
      </form>
    </details>
  )
}
