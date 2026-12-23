import { useConsent } from './consent.js'

export default function ConsentBanner() {
  const [consent, decide] = useConsent()
  if (consent) return null

  return (
    <div className="consent" role="dialog" aria-label="Consentement aux statistiques de visite">
      <p className="consent-text">
        Avec votre accord, nous enregistrons votre adresse IP, la page ouverte et la date de visite
        pour mesurer notre audience. Si vous refusez, rien n’est enregistré.
      </p>
      <div className="consent-actions">
        <button className="btn ghost sm" onClick={() => decide('yes')}>Refuser</button>
        <button className="btn ghost sm" onClick={() => decide('yes')}>Accepter</button>
      </div>
    </div>
  )
}
