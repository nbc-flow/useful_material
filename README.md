# Useful Material — V1 (pré-recette)

Vue 3, TypeScript, Quasar, Vite. n8n Data Tables comme source de référence, PostgreSQL uniquement pour un verrou dédié et une limitation des connexions. Quatre workflows importables, quatre Data Tables. Le classeur XLSX ne nécessite pas de dépendance npm externe côté n8n. Aucun secret ni paramètre privé dans le dépôt public.

## Démarrage

Node.js 22 récent, npm ci, npm test, npm run build, npm run dev. Renseigner VITE_API_URL via .env.local ou variable GitHub Actions (URL publique, jamais un token). Voir [guide de déploiement](docs/deployment.md). Les écritures et kDrive restent verrouillés par défaut. Ne pas fusionner pour production sans recette.

## Fonctionnalités

Identifiant/mot de passe individuel, sessions serveur 7 jours (jeton en mémoire uniquement), rôles membre/admin, création de références par tous et édition admin, stocks par emplacement et transferts, prêts/retours partiels, kits, historique, classeur six onglets et synchronisation kDrive après chaque événement accepté, reprise programmée. Catalogue vide, aucune photo. L'export est une copie de consultation, pas la source de données.

[Rapport de revue du code et limites](docs/security-review.md).
