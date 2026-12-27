import { useSyncExternalStore } from 'react'
import { DEFAULT_THEME } from './theme.js'

// Nom, logo, langues et textes du site : fournis par le serveur dans /site.js, chargé avant l'application.
let site = { ...DEFAULT_THEME, logo: null, ...window.SITE }
const listeners = new Set()

const getSite = () => site
// Nom dans la langue de l'interface ; sans nom arabe, le nom principal.
export const siteNameIn = (s, lang) => (lang === 'ar' && s.nameAr?.trim()) || s.name
export const getSiteName = () => siteNameIn(site, document.documentElement.lang)
export function setSite(value) {
  site = { ...site, ...value }
  listeners.forEach((l) => l())
}
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l) }
export const useSite = () => useSyncExternalStore(subscribe, getSite)
