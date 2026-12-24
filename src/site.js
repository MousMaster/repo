import { useSyncExternalStore } from 'react'
import { DEFAULT_THEME } from './theme.js'

// Nom et textes du site : fournis par le serveur dans /site.js, chargé avant l'application.
let site = { ...DEFAULT_THEME, ...window.SITE }
const listeners = new Set()

const getSite = () => site
export const getSiteName = () => site.name
export function setSite(value) {
  site = value
  listeners.forEach((l) => l())
}
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l) }
export const useSite = () => useSyncExternalStore(subscribe, getSite)
export const useSiteName = () => useSite().name
