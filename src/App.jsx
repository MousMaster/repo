import { useEffect, useLayoutEffect } from 'react'
import { usePath, Link } from './router.jsx'
import Home from './pages/Home.jsx'
import { typePage } from './pages/Articles.jsx'
import Images from './pages/Images.jsx'
import Search from './pages/Search.jsx'
import Article from './pages/Article.jsx'
import Admin from './pages/Admin.jsx'
import ConsentBanner from './ConsentBanner.jsx'
import Footer from './Footer.jsx'
import { resetConsent } from './consent.js'
import { siteNameIn, useSite } from './site.js'
import { TYPES } from './types.js'
import { Lang, TEXTS, useLangChoice, useText } from './i18n.js'

const SECTIONS = [
  ['/', 'home', Home],
  ...Object.entries(TYPES).map(([type, t]) => [t.path, type, typePage(type)]),
  ['/images', 'images', Images],
  ['/recherche', 'search', Search],
]

export default function App() {
  const path = usePath().replace(/(.)\/+$/, '$1')
  const [, kind, token] = path.match(/^\/(p|pb)\/([\w-]+)$/) || []
  const isAdmin = path === '/yftydytudydyudydfudydydy' || path.startsWith('/yftydytudydyudydfudydydy/')
  const section = SECTIONS.find(([to]) => to === path)
  const Page = section?.[2]
  const site = useSite()
  const [choice, setLang] = useLangChoice()
  // L'administration reste en français ; ailleurs, la langue imposée par l'administration l'emporte.
  const lang = isAdmin ? 'fr' : site.langs === 'both' ? choice : site.langs
  const siteName = siteNameIn(site, lang)
  const t = TEXTS[lang]
  const sections = SECTIONS.map(([to, key]) => [to, t.sections[key]])

  useLayoutEffect(() => { Object.assign(document.documentElement, { lang, dir: t.dir }) }, [lang])

  // La page d'article définit elle-même son titre, une fois l'article chargé.
  useEffect(() => {
    if (token) return
    const name = isAdmin ? 'Administration' : (section ? t.sections[section[1]] : t.notFound)
    document.title = `${name} — ${siteName}`
  }, [path, siteName, lang])

  return (
    <Lang.Provider value={lang}>
    <div className="shell">
      <Masthead path={path} siteName={siteName} sections={sections} onLang={isAdmin || site.langs !== 'both' ? null : setLang} />
      {token ? <Article key={token} token={token} isPrivate={kind === 'pb'} /> : isAdmin ? <Admin /> : Page ? <Page /> : <NotFound />}
      <Footer sections={sections}>
        {isAdmin && <Link to="/yftydytudydyudydfudydydy">Administration</Link>}
        {!isAdmin && <button lang="fr" dir="ltr" onClick={resetConsent}>Statistiques de visite : modifier mon choix</button>}
      </Footer>
      {!isAdmin && <ConsentBanner />}
    </div>
    </Lang.Provider>
  )
}

function Masthead({ path, siteName, sections, onLang }) {
  const t = useText()
  const { logo, showName } = useSite()
  const other = t === TEXTS.fr ? 'ar' : 'fr'
  const today = new Date()
  return (
    <header className="masthead">
      <div className="mast-top">
        <Link to="/" className={`brand ${logo && !showName ? 'logo-only' : ''}`}>
          {logo && <img src={logo} alt={showName ? '' : siteName} />}
          {(!logo || showName) && <bdi>{siteName}</bdi>}
        </Link>
        <div className="mast-side">
          {onLang && <button className="lang" lang={other} onClick={() => onLang(other)}>{other === 'ar' ? 'العربية' : 'Français'}</button>}
          <time dateTime={today.toISOString().slice(0, 10)}>
            {today.toLocaleDateString(t.locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </time>
        </div>
      </div>
      <nav aria-label={t.nav}>
        {sections.map(([to, label]) => (
          <Link key={to} to={to} aria-current={path === to ? 'page' : undefined}>{label}</Link>
        ))}
      </nav>
    </header>
  )
}

function NotFound() {
  const t = useText()
  return (
    <main className="empty">
      <h1>{t.notFound}</h1>
      <Link to="/" className="btn">{t.back}</Link>
    </main>
  )
}
