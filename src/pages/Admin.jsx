import { useEffect, useRef, useState } from 'react'
import { api, shareUrl } from '../api.js'
import ThemeSettings from './ThemeSettings.jsx'

export default function Admin() {
  const [admin, setAdmin] = useState(null)
  useEffect(() => { api.me().then((r) => setAdmin(r.admin)).catch(() => setAdmin(false)) }, [])

  if (admin === null) return <main className="empty"><p className="muted">Chargement…</p></main>
  if (!admin) return <Login onDone={() => setAdmin(true)} />
  return <Dashboard onLogout={() => setAdmin(false)} />
}

function Login({ onDone }) {
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setBusy(true); setErr('')
    try { await api.login(pw); onDone() } catch (e) { setErr(e.message) } finally { setBusy(false) }
  }

  return (
    <main className="login">
      <form onSubmit={submit} className="card login-card">
        <p className="eyebrow">Espace privé</p>
        <h2>Connexion admin</h2>
        <input type="password" autoFocus placeholder="Mot de passe" value={pw} onChange={(e) => setPw(e.target.value)} />
        {err && <p className="error">{err}</p>}
        <button className="btn" disabled={busy || !pw}>{busy ? 'Connexion…' : 'Entrer'}</button>
      </form>
    </main>
  )
}

function Dashboard({ onLogout }) {
  const [photos, setPhotos] = useState([])
  const [filter, setFilter] = useState('all')
  const [uploading, setUploading] = useState(0)
  const [drag, setDrag] = useState(false)
  const [toast, setToast] = useState('')
  const input = useRef()
  const toastTimer = useRef()

  const notify = (msg) => {
    setToast(msg)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(''), 2400)
  }

  useEffect(() => { api.photos().then(setPhotos).catch((e) => e.status === 401 && onLogout()) }, [onLogout])

  const update = (p) => setPhotos((list) => list.map((x) => (x.id === p.id ? p : x)))

  async function upload(files) {
    files = [...files].filter((f) => f.type.startsWith('image/'))
    if (!files.length) return
    setUploading(files.length)
    try {
      const added = await api.upload(files)
      setPhotos((list) => [...added, ...list])
      notify(`${added.length} photo${added.length > 1 ? 's' : ''} ajoutée${added.length > 1 ? 's' : ''}`)
    } catch (e) { notify(e.message) } finally { setUploading(0) }
  }

  async function share(p) {
    const r = await api.share(p.id)
    update(r)
    copy(r.shareToken, 'Publié')
  }
  async function unshare(p) { update(await api.unshare(p.id)); notify('Publication retirée du site') }
  async function remove(p) {
    if (!confirm(`Supprimer « ${p.title} » définitivement ?`)) return
    await api.remove(p.id)
    setPhotos((list) => list.filter((x) => x.id !== p.id))
    notify('Publication supprimée')
  }
  async function rename(p, title) {
    if (title === p.title) return
    update(await api.rename(p.id, title))
    notify('Titre enregistré')
  }
  async function saveText(p, text) {
    if (text === p.text) return
    try { update(await api.setText(p.id, text)); notify('Texte enregistré') } catch (e) { notify(e.message) }
  }
  function copy(t, done = '') {
    navigator.clipboard?.writeText(shareUrl(t)).then(() => notify(done ? `${done}, lien copié` : 'Lien copié'), () => notify(done || 'Copie impossible'))
  }

  const pub = photos.filter((p) => p.shareToken).length
  const shown = photos.filter((p) => filter === 'all' || (filter === 'public' ? p.shareToken : !p.shareToken))

  return (
    <main
      onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDrag(false) }}
      onDrop={(e) => { e.preventDefault(); setDrag(false); upload(e.dataTransfer.files) }}
    >
      <section className="admin-head">
        <div>
          <p className="eyebrow">Administration</p>
          <h1>Vos publications</h1>
          <p className="lede">{photos.length} au total · {pub} publique{pub > 1 ? 's' : ''}</p>
        </div>
        <button className="btn ghost sm" onClick={async () => { await api.logout(); onLogout() }}>Déconnexion</button>
      </section>

      <details className="card theme-panel">
        <summary>Apparence du site <span className="muted">Nom, couleurs, police, arrondis</span></summary>
        <ThemeSettings notify={notify} />
      </details>

      <button className={`dropzone ${drag ? 'over' : ''}`} onClick={() => input.current.click()} disabled={!!uploading}>
        <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => { upload(e.target.files); e.target.value = '' }} />
        <span className="dz-icon">{uploading ? <span className="spinner" /> : '+'}</span>
        <span>
          <strong>{uploading ? `Envoi de ${uploading} photo${uploading > 1 ? 's' : ''}…` : 'Nouvelle publication'}</strong>
          <span className="muted">Déposez une photo, puis écrivez l’article · JPG, PNG, WebP, AVIF, GIF · 30 Mo max</span>
        </span>
      </button>

      {photos.length > 0 && (
        <div className="segmented">
          {[['all', 'Toutes', photos.length], ['public', 'Publiques', pub], ['private', 'Privées', photos.length - pub]].map(([k, l, n]) => (
            <button key={k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>{l} <span>{n}</span></button>
          ))}
        </div>
      )}

      <div className="admin-grid">
        {shown.map((p) => (
          <article key={p.id} className="card photo-card">
            <div className="thumb">
              <img src={p.src} alt={p.title} loading="lazy" onLoad={(e) => e.currentTarget.classList.add('loaded')} />
              <span className={`badge ${p.shareToken ? 'pub' : ''}`}>{p.shareToken ? 'Publique' : 'Privée'}</span>
            </div>
            <div className="photo-body">
              <label className="field"><span>Titre de l’article</span>
              <input className="title-input" dir="auto" defaultValue={p.title} key={p.title}
                onBlur={(e) => rename(p, e.target.value.trim() || p.title)}
                onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} /></label>
              <textarea className="text-input" dir="auto" rows={6} defaultValue={p.text} maxLength={20000}
                aria-label={`Texte de l’article « ${p.title} »`}
                placeholder="Texte de l’article… (ligne vide = paragraphe, ## intertitre, > citation, - liste)"
                onBlur={(e) => saveText(p, e.target.value.trim())} />
              {p.shareToken ? (
                <>
                  <div className="link-row">
                    <input readOnly value={shareUrl(p.shareToken)} onFocus={(e) => e.target.select()} />
                    <button className="btn sm" onClick={() => copy(p.shareToken)}>Copier</button>
                  </div>
                  <div className="row">
                    <a className="btn ghost sm" href={`/p/${p.shareToken}`} target="_blank" rel="noreferrer">Ouvrir ↗</a>
                    <button className="btn ghost sm" onClick={() => unshare(p)}>Dépublier</button>
                    <button className="btn ghost sm danger" onClick={() => remove(p)}>Supprimer</button>
                  </div>
                </>
              ) : (
                <div className="row">
                  <button className="btn sm" onClick={() => share(p)}>Publier</button>
                  <button className="btn ghost sm danger" onClick={() => remove(p)}>Supprimer</button>
                </div>
              )}
            </div>
          </article>
        ))}
      </div>

      {drag && <div className="drop-overlay"><span>Déposez vos photos</span></div>}
      
      <section className="stats-section">
        <h2>Statistiques des visites</h2>
        <VisitorsTable admin={true} />
      </section>
      
      <div className={`toast ${toast ? 'show' : ''}`}>{toast}</div>
    </main>
  )
}

function VisitorsTable({ admin }) {
  const [visitors, setVisitors] = useState([])
  const [loading, setLoading] = useState(true)
  
  const loadVisitors = () => {
    api.visitors()
      .then(setVisitors)
      .catch(() => setVisitors([]))
      .finally(() => setLoading(false))
  }
  
  useEffect(() => {
    if (admin) loadVisitors()
  }, [admin])
  
  // Refresh data every 30 seconds
  useEffect(() => {
    const interval = setInterval(loadVisitors, 30000)
    return () => clearInterval(interval)
  }, [])
  
  if (loading && visitors.length === 0) return <p className="muted">Chargement des statistiques…</p>
  if (!visitors.length) return <p className="muted">Aucune visite enregistrée.</p>
  
  return (
    <div className="stats-table">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <span style={{ fontSize: '13px', color: 'var(--muted)' }}>{visitors.length} visite{visitors.length > 1 ? 's' : ''}</span>
        <button className="btn ghost sm" onClick={loadVisitors}>Rafraîchir</button>
      </div>
      <table>
        <thead>
          <tr>
            <th>Publication</th>
            <th>Adresse IP</th>
            <th>Date</th>
          </tr>
        </thead>
        <tbody>
          {visitors.map((v, i) => (
            <tr key={i}>
              <td>{v.photoToken.slice(0, 8)}…</td>
              <td>{v.ip}</td>
              <td title={new Date(v.timestamp).toLocaleString()}>{new Date(v.timestamp).toLocaleDateString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}