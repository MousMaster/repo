import { useEffect, useState } from 'react'

// Visitor consent for anonymous visit stats.
// Value is 'yes', 'no', or null (not yet asked). Nothing is logged unless 'yes'.
const KEY = 'lumiere-consent'

export function getConsent() {
  try { return localStorage.getItem(KEY) } catch { return null }
}

export function useConsent() {
  const [consent, setConsent] = useState(getConsent)

  const decide = (choice) => {
    try { localStorage.setItem(KEY, choice) } catch {}
    setConsent(choice)
  }

  useEffect(() => {
    const on = () => setConsent(getConsent())
    addEventListener('storage', on)
    return () => removeEventListener('storage', on)
  }, [])

  return [consent, decide]
}
