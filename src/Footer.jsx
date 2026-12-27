import { Link } from './router.jsx'
import { siteNameIn, useSite } from './site.js'
import { useLang, useText } from './i18n.js'

// Une ligne de contact : adresse e-mail et lien web deviennent cliquables.
function ContactLine({ line }) {
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(line)) return <a href={`mailto:${line}`}>{line}</a>
  if (/^https?:\/\/\S+$/.test(line)) return <a href={line} target="_blank" rel="noreferrer">{line.replace(/^https?:\/\/(www\.)?|\/$/g, '')}</a>
  return line
}

// Pied de page. Ses textes se règlent dans l'administration ; children : liens propres à la page.
export default function Footer({ sections, children }) {
  const site = useSite()
  const { about, aboutAr, contact, legal } = site
  const t = useText()
  const lang = useLang()
  const name = siteNameIn(site, lang)
  const intro = (lang === 'ar' && aboutAr) || about
  const lines = contact.split('\n').map((l) => l.trim()).filter(Boolean)
  return (
    <footer className="site-foot">
      <div className="foot-main">
        <div className="foot-about">
          <Link to="/" className="foot-brand"><bdi>{name}</bdi></Link>
          {intro && <p dir="auto">{intro}</p>}
        </div>
        <nav aria-label={t.footer}>
          <h2>{t.nav}</h2>
          <ul>{sections.map(([to, label]) => <li key={to}><Link to={to}>{label}</Link></li>)}</ul>
        </nav>
        {lines.length > 0 && (
          <div>
            <h2>{t.contact}</h2>
            <ul>{lines.map((l, i) => <li key={i}><bdi><ContactLine line={l} /></bdi></li>)}</ul>
          </div>
        )}
      </div>
      <div className="foot-legal">
        <span>{legal ? <bdi>{legal}</bdi> : t.rights(new Date().getFullYear(), name)}</span>
        {children}
      </div>
    </footer>
  )
}
