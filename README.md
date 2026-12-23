# Lumière — site d'actualité

Petit site React (Vite) + mini serveur Node (Express) avec 3 dépendances au total côté exécution.

- `/` : la une (dernier article en tête, articles suivants, images)
- `/articles`, `/images`, `/recherche` : rubriques (une publication avec texte est un article, sans texte une image)
- `/yftydytudydyudydfudydydy` : administration, envoi (glisser-déposer), renommage, suppression, rédaction, publication / dépublication
- `/yftydytudydyudydfudydydy`, section « Apparence du site » : nom du site, couleurs, police et arrondis, appliqués à tous les visiteurs
- `/p/<lien>` : page d'un article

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
