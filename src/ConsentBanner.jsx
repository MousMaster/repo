import { useConsent } from './consent.js'

export default function ConsentBanner() {
  const [consent, decide] = useConsent()
  if (consent) return null

  return (
    <div className="consent" role="dialog" aria-label="Consentement aux statistiques de visite">
      <p className="consent-text">
Nous utilisons des cookies sur ce site afin d'assurer son bon fonctionnement, de mesurer son audience et d'améliorer votre expérience de navigation. Certains cookies sont indispensables ; d'autres ne sont déposés qu'avec votre accord. Vous pouvez accepter l'ensemble des cookies, les refuser ou personnaliser vos choix à tout moment.      </p>
      <div className="consent-actions">
        <button className="btn ghost sm" onClick={() => decide('yes')}>Refuser</button>
        <button className="btn sm" onClick={() => decide('yes')}>Accepter</button>
      </div>
    </div>
  )
}
