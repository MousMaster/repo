import { useConsent } from './consent.js'

export default function ConsentBanner() {
  const [consent, decide] = useConsent()
  if (consent) return null

  return (
    <div className="consent" lang="fr" dir="ltr" role="dialog" aria-label="Consentement aux statistiques de visite">
      <p className="consent-text">
         Nous utilisons des cookies pour assurer le bon fonctionnement du site et, avec votre accord, mesurer l'audience ou personnaliser les contenus.
         </p>
      <div className="consent-actions">
        <button className="btn ghost sm" onClick={() => decide('yes')}>Refuser</button>
        <button className="btn ghost sm" onClick={() => decide('yes')}>Accepter</button>
      </div>
    </div>
  )
}
