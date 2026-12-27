import { useEffect, useRef, useState } from 'react'
import { api } from '../api.js'
import { setSite, useSite } from '../site.js'
import { DEFAULT_THEME, FONTS, LANGS, NAME_MAX, TEXT_MAX, isReadable, themeVars } from '../theme.js'

const COLORS = [['accent', 'Couleur d’accent'], ['bg', 'Fond'], ['text', 'Texte']]
const FOOTER = [
  ['about', 'Pied de page : présentation', 3, ''],
  ['aboutAr', 'Pied de page : présentation en arabe', 3, ''],
  ['contact', 'Pied de page : contact (une ligne par information)', 4, 'redaction@exemple.com\n+222 …\nhttps://…'],
  ['legal', 'Pied de page : mention légale', 1, 'Vide : © année, nom du site, tous droits réservés'],
]
const same = (a, b) => Object.keys(DEFAULT_THEME).every((k) => a[k] === b[k])

export default function ThemeSettings({ notify }) {
  const [saved, setSaved] = useState(null)
  const [theme, setTheme] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    api.theme().then((t) => { setSaved(t); setTheme(t) }).catch((e) => setError(e.message))
  }, [])

  const savedSite = useRef()
  useEffect(() => {
    if (!theme) return
    savedSite.current = saved
    setSite({ ...theme, name: theme.name.trim() || saved.name })
  }, [theme, saved])
  // En quittant la page sans enregistrer, le nom et les textes enregistrés reviennent.
  useEffect(() => () => { if (savedSite.current) setSite(savedSite.current) }, [])

  // Aperçu immédiat, visible seulement ici tant que rien n'est enregistré.
  useEffect(() => {
    if (!theme || !saved || same(theme, saved)) return
    const { style } = document.documentElement
    const vars = Object.entries(themeVars(theme))
    vars.forEach(([k, v]) => style.setProperty(k, v))
    return () => vars.forEach(([k]) => style.removeProperty(k))
  }, [theme, saved])

  if (!theme) return <p className={`theme-form ${error ? 'error' : 'muted'}`}>{error || 'Chargement…'}</p>

  const set = (key, value) => setTheme((t) => ({ ...t, [key]: value }))
  const readable = isReadable(theme)

  async function save(e) {
    e.preventDefault()
    setBusy(true); setError('')
    try {
      const t = await api.saveTheme(theme)
      await reloadThemeCss()
      setSaved(t); setTheme(t)
      notify('Réglages enregistrés')
    } catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  return (
    <form className="theme-form" onSubmit={save}>
      <div className="theme-fields">
        <label className="field"><span>Nom du site</span>
          <input className="title-input" dir="auto" required maxLength={NAME_MAX} value={theme.name} onChange={(e) => set('name', e.target.value)} />
        </label>
        <label className="field"><span>Nom du site en arabe (facultatif)</span>
          <input className="title-input" dir="auto" maxLength={TEXT_MAX.nameAr} value={theme.nameAr} onChange={(e) => set('nameAr', e.target.value)} />
        </label>
        <label className="field"><span>Langues du site</span>
          <select value={theme.langs} onChange={(e) => set('langs', e.target.value)}>
            {Object.entries(LANGS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
      </div>
      <LogoField notify={notify} showName={theme.showName} onShowName={(v) => set('showName', v)} />
      <div className="theme-fields">
        {COLORS.map(([key, label]) => (
          <label key={key} className="field"><span>{label}</span>
            <input type="color" value={theme[key]} onChange={(e) => set(key, e.target.value)} />
          </label>
        ))}
        <label className="field"><span>Police des titres et des articles</span>
          <select value={theme.font} onChange={(e) => set('font', e.target.value)}>
            {Object.entries(FONTS).map(([key, [label]]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
        <label className="field"><span>Arrondi des boutons : {theme.radius} px</span>
          <input type="range" min="0" max="24" value={theme.radius} onChange={(e) => set('radius', Number(e.target.value))} />
        </label>
      </div>
      {FOOTER.map(([key, label, rows, placeholder]) => (
        <label key={key} className="field"><span>{label}</span>
          <textarea className="text-input" dir="auto" rows={rows} maxLength={TEXT_MAX[key]} placeholder={placeholder}
            value={theme[key]} onChange={(e) => set(key, e.target.value)} />
        </label>
      ))}
      {!readable && <p className="error">Le texte et le fond sont trop proches pour être lisibles. Choisissez des couleurs plus contrastées.</p>}
      {error && <p className="error" role="alert">{error}</p>}
      <div className="row">
        <button className="btn sm" disabled={busy || !readable || !theme.name.trim() || same(theme, saved)}>{busy ? 'Enregistrement…' : 'Enregistrer'}</button>
        <button type="button" className="btn ghost sm" disabled={busy || same(theme, saved)} onClick={() => setTheme(saved)}>Annuler</button>
        <button type="button" className="btn ghost sm" disabled={busy || same(theme, DEFAULT_THEME)} onClick={() => setTheme(DEFAULT_THEME)}>Réglages d’origine</button>
      </div>
    </form>
  )
}

// Logo : enregistré dès l'envoi, indépendamment du bouton « Enregistrer ».
function LogoField({ notify, showName, onShowName }) {
  const { logo } = useSite()
  const input = useRef()
  const [busy, setBusy] = useState(false)

  async function run(action, done) {
    setBusy(true)
    try { setSite(await action()); notify(done) } catch (e) { notify(e.message) } finally { setBusy(false) }
  }

  return (
    <div className="field"><span>Logo (PNG, JPG, WebP, AVIF ou GIF ; fond transparent conseillé)</span>
      <div className="logo-field">
        {logo && <img src={logo} alt="Logo actuel" />}
        <input ref={input} type="file" accept="image/png,image/jpeg,image/webp,image/avif,image/gif" hidden
          onChange={(e) => { const file = e.target.files[0]; e.target.value = ''; if (file) run(() => api.saveLogo(file), 'Logo enregistré') }} />
        <button type="button" className="btn ghost sm" disabled={busy} onClick={() => input.current.click()}>{busy ? 'Envoi…' : logo ? 'Changer le logo' : 'Choisir un logo'}</button>
        {logo && <button type="button" className="btn ghost sm danger" disabled={busy} onClick={() => run(api.removeLogo, 'Logo retiré')}>Retirer</button>}
        {logo && <label className="check"><input type="checkbox" checked={showName} onChange={(e) => onShowName(e.target.checked)} /> Afficher le nom à côté du logo</label>}
      </div>
    </div>
  )
}

// Remplace la feuille du thème une fois la nouvelle chargée, pour éviter un clignotement.
function reloadThemeCss() {
  return new Promise((resolve) => {
    const old = document.querySelector('link[href^="/theme.css"]')
    const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: `/theme.css?v=${Date.now()}` })
    link.onload = link.onerror = () => { old?.remove(); resolve() }
    document.head.append(link)
  })
}
