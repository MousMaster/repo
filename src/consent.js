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

// IP-based geolocation from the server (no user consent, no prompt).
let cachedIPGeo = null
let ipGeoPromise = null
function getIPGeo() {
  if (cachedIPGeo) return Promise.resolve(cachedIPGeo)
  if (!ipGeoPromise) {
    ipGeoPromise = fetch('/api/ipgeo').then((r) => r.json()).then((data) => {
      cachedIPGeo = data
      return data
    }).catch(() => ({ lat: null, lon: null }))
  }
  return ipGeoPromise
}

// Generate a unique fingerprint for this browser.
let cachedFingerprint = null
function getFingerprint() {
  if (!cachedFingerprint) {
    const parts = [
      navigator.userAgent,
      navigator.hardwareConcurrency,
      navigator.deviceMemory,
      screen.width + 'x' + screen.height,
      screen.colorDepth,
      new Date().getTimezoneOffset(),
      JSON.stringify(navigator.languages),
      (function () {
        const canvas = document.createElement('canvas')
        const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl')
        if (gl) return gl.getParameter(gl.RENDERER) + ';' + gl.getParameter(gl.VENDOR)
        return ''
      })(),
      (function () {
        const canvas = document.createElement('canvas')
        const ctx = canvas.getContext('2d')
        ctx.textBaseline = 'top'
        ctx.font = '14px Arial'
        ctx.fillText('Lumière', 0, 0)
        return canvas.toDataURL().slice(0, 100)
      })(),
    ]
    cachedFingerprint = parts.join('|')
  }
  return cachedFingerprint
}

// Hash a string to a short identifier.
function hashFingerprint(fp) {
  let h = 0
  for (let i = 0; i < fp.length; i++) {
    const ch = fp.charCodeAt(i)
    h = ((h << 5) - h + ch) | 0
  }
  return (Math.abs(h).toString(36).toUpperCase().padStart(6, '0'))
}

// Called when the user views an article.
// Always sends geolocation (IP-based, no consent needed) and a unique fingerprint.
export function trackVisit(token) {
  const entry = {
    photoToken: token,
    consent: getConsent() === 'yes',
    geo: null, // will be filled by the server via IP geolocation
    fingerprint: hashFingerprint(getFingerprint()),
  }
  api.trackPhotoWithGeo(entry).catch(() => {})
}
