# Lumière — galerie photo

Petit site React (Vite) + mini serveur Node (Express) avec 3 dépendances au total côté exécution.

- `/` : galerie des photos publiques (mosaïque + visionneuse plein écran, flèches du clavier)
- `/admin` : envoi (glisser-déposer), renommage, suppression, création / révocation des liens publics
- `/p/<lien>` : page publique d'une photo

Les photos sont **privées par défaut**. Un clic sur « Créer un lien public » génère un lien
aléatoire (copié dans le presse-papiers) : la photo devient visible via ce lien et dans la galerie.
« Révoquer » la rend à nouveau privée (l'ancien lien cesse de fonctionner).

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
