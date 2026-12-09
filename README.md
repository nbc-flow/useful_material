# Useful Material — V1 (pré-recette)

Mini-application mobile de gestion de matériel. Vue 3, TypeScript, Quasar, Vite ; n8n et Data Tables. Pas de service additionnel ni de compte GitHub pour les utilisateurs. Ce dépôt est public : jamais de donnée réelle, clé, email ou configuration privée.

## Développement

Node.js 22, `npm install`, `npm test`, `npm run build`, `npm run dev`. Copier .env.example en .env.local et renseigner VITE_API_URL (URL publique, sans secret). Sans URL, l'écran de connexion reste bloqué. Générer et committer package-lock.json après le premier install validé, puis remplacer npm install par npm ci.

## Installation n8n

Lire [le guide](docs/deployment.md). Trois workflows JSON à importer, inactifs par défaut. Créer les deux tables d'après n8n/data-tables.json. Les IDs sont des marqueurs à remplacer par les IDs réels. La V1 est en lecture seule jusqu'à validation des conditions de concurrence et activation explicite de WRITE_ENABLED. Aucun identifiant réel inclus.

## Périmètre

Inventaire par variante, mouvements, prêts/emprunts avec retours partiels, corrections et catalogue administrateur, kits calculés, historique des 200 dernières opérations, export inventaire XLSX manuel. Un workflow d'upload kDrive de recette est préparé, verrouillé par défaut et non testé en situation réelle. Pas de photos, réservation, OTP email, synchronisation automatique kDrive ni cache hors ligne à ce stade. Ne pas considérer ce dépôt comme un déploiement de production avant la recette.
