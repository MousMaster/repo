# Lumière — site d'actualité

Petit site React (Vite) + mini serveur Node (Express) avec 3 dépendances au total côté exécution.

- `/` : la une (dernier article en tête, articles suivants, images)
- `/articles`, `/entretiens`, `/personnalites` : publications avec texte, selon le type choisi dans l'administration
- `/images`, `/recherche` : publications sans texte, et recherche
- `/yftydytudydyudydfudydydy` : administration, envoi (glisser-déposer), renommage, suppression, rédaction, publication / dépublication
- `/yftydytudydyudydfudydydy`, section « Apparence du site » : nom du site (et nom en arabe), logo, langues proposées (français, arabe ou les deux), couleurs, police, arrondis et textes du pied de page, appliqués à tous les visiteurs
- `/p/<lien>` : page d'un article
- Interface en français ou en arabe (bouton en haut du site, textes dans `src/i18n.js`) ; les articles restent dans leur langue

Les photos sont **privées par défaut**. Un clic sur « Publier » génère un lien
aléatoire (copié dans le presse-papiers) : la photo devient visible via ce lien et sur le site.
« Dépublier » la rend à nouveau privée (l'ancien lien cesse de fonctionner).

## Lancer

```bash
npm install
ADMIN_PASSWORD=monmotdepasse npm run dev     # http://localhost:5173
```

## Production

```bash
npm run build
ADMIN_PASSWORD=monmotdepasse SESSION_SECRET=une-longue-chaine npm start   # http://localhost:4317
```

Les photos et la base (`db.json`) sont stockées dans `data/`.
