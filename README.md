# Useful Material V2 — branche de développement

Vue 3, TypeScript, Quasar, Vite et n8n Data Tables. Aucune base SQL dédiée, aucun nouveau conteneur ni dépendance applicative supplémentaire. Le frontend statique reste hébergé par GitHub Pages ; les données métier restent dans n8n. La branche main reste en V1 tant que la recette V2 n'est pas validée.

## Démarrage
Node.js 22 récent. npm ci, npm run workflows:check, npm test, npm run build, npm run dev. Pour une recette locale, définir VITE_API_URL sur un webhook de recette distinct dans .env.local.

## Workflows
Sources métier dans backend/, modèles JSON dans backend/workflow-templates/. npm run workflows:generate régénère les six JSON importables dans n8n/. npm run workflows:check détecte les écarts. Sept Data Tables : les six existantes et mat_settings. Les écritures et kDrive sont désactivés dans la configuration initiale.

## Documentation
- [État de développement V2](docs/v2-status.md)
- [Migration V2 et associations Data Tables](docs/migration-v2.md)
- [Sauvegarde et restauration](docs/backup-v2.md)
- [Migration V1.1 historique](docs/migration-v1.1.md)

Ne pas mélanger les workflows V1 et V2 après la première écriture V2. Aucun secret, token, compte réel ni donnée métier dans GitHub.
