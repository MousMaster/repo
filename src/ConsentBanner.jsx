import { useConsent } from './consent.js'

export default function ConsentBanner() {
  const [consent, decide] = useConsent()
  if (consent) return null

  return (
    <div className="consent" lang="fr" dir="ltr" role="dialog" aria-label="Consentement aux statistiques de visite">
      <p className="consent-text">
         Nous utilisons des cookies et autres traceurs pour assurer le bon fonctionnement du site, mesurer l'audience et, avec votre accord, personnaliser le contenu et les publicités. Vous pouvez accepter, refuser ou personnaliser vos choix à tout moment.
      </p>
      <div className="consent-actions">
        <button className="btn ghost sm" onClick={() => decide('yes')}>Refuser</button>
        <button className="btn ghost sm" onClick={() => decide('yes')}>Accepter</button>
      </div>
    </div>
  )
}
