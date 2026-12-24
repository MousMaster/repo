// Types d'une publication rédigée, chacun avec sa rubrique. Partagé par le navigateur et le serveur.
export const DEFAULT_TYPE = 'article'
export const TYPES = {
  article: { label: 'Article', path: '/articles' },
  entretien: { label: 'Entretien', path: '/entretiens' },
  personnalite: { label: 'Personnalité', path: '/personnalites' },
}
