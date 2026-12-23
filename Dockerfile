# syntax=docker/dockerfile:1

# --- Étape 1 : build du front avec Vite ---
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY index.html vite.config.js ./
COPY src ./src
COPY public ./public
RUN npm run build

# --- Étape 2 : image d'exécution (dépendances de prod uniquement) ---
FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Le serveur importe ../src/theme.js au démarrage : src/ est donc nécessaire.
COPY server ./server
COPY src ./src
COPY --from=build /app/dist ./dist

EXPOSE 4317
VOLUME ["/app/data"]
CMD ["node", "server/index.js"]
