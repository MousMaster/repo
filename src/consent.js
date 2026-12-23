import { useEffect, useState } from 'react'
import { api } from './api.js'

// Consentement aux statistiques de visite : 'yes', 'no' ou null (pas encore demandé).
// Rien n'est enregistré sans 'yes'.
// Clé « -v2 » : l'ancienne bannière enregistrait 'yes' même sur « Refuser », ces choix ne sont pas fiables.
const KEY = 'lumiere-consent-v2'
const CHANGED = 'lumiere-consent-change'

export function getConsent() {
  try { return localStorage.getItem(KEY) } catch { return null }
}

export function resetConsent() {
  try { localStorage.removeItem(KEY) } catch {}
  dispatchEvent(new CustomEvent(CHANGED, { detail: null }))
}

export function useConsent() {
  const [consent, setConsent] = useState(getConsent)

  const decide = (choice) => {
    try { localStorage.setItem(KEY, choice) } catch {}
    dispatchEvent(new CustomEvent(CHANGED, { detail: choice }))
  }

  useEffect(() => {
    const onChange = (e) => setConsent(e.detail)
    const onStorage = () => setConsent(getConsent())
    addEventListener(CHANGED, onChange)
    addEventListener('storage', onStorage)
    return () => { removeEventListener(CHANGED, onChange); removeEventListener('storage', onStorage) }
  }, [])

  return [consent, decide]
}

export function trackVisit(token) {
  if (getConsent() === 'yes') api.trackPhoto(token).catch(() => {})
}
