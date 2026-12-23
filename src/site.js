import { useSyncExternalStore } from 'react'
import { DEFAULT_THEME } from './theme.js'

// Nom du site : fourni par le serveur dans /site.js, chargé avant l'application.
let name = window.SITE_NAME || DEFAULT_THEME.name
const listeners = new Set()

export const getSiteName = () => name
export function setSiteName(value) {
  name = value
  listeners.forEach((l) => l())
}
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l) }
export const useSiteName = () => useSyncExternalStore(subscribe, getSiteName)
