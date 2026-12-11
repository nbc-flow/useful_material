# Useful Material — V1

Vue 3, TypeScript, Quasar, Vite et n8n Data Tables. Aucun serveur SQL ni credential PostgreSQL spécifique au projet. GitHub Pages publie uniquement le frontend statique ; les données et les comptes restent dans n8n. kDrive est une destination d'export facultative, pas un backend.

## Démarrage

Node.js 22 récent, npm ci, npm test, npm run build, npm run dev. Le pipeline Pages utilise l'URL publique https://n8n.altazur.fr/webhook/useful-material-v1 (variable VITE_API_URL facultative pour la remplacer). Voir [guide de déploiement](docs/deployment.md) et [revue de sécurité](docs/security-review.md).

## Fonctionnalités

Comptes individuels, sessions serveur de 7 jours (jetons en mémoire uniquement), inventaire par lieu, transferts, prêts/retours, kits, historique et export XLSX à six onglets. Quatre workflows, six Data Tables. Catalogue vide. Les écritures et uploads kDrive sont désactivés dans les JSON jusqu'à recette réelle. Aucun token ni donnée privée dans GitHub.

## V1.1
[Migration et recette](docs/migration-v1.1.md) : écritures et export séparés, deux verrous, marqueur permanent, supervision MAT-06 facultative.

## Disponibilité des kits
L'onglet Kits distingue le potentiel global du nombre réalisable dans chaque emplacement, affiche les quantités requises, disponibles et manquantes, et identifie les composants limitants. Le calcul est dérivé du snapshot existant ; aucune modification des workflows ou des données n'est requise. Il s'agit de compositions virtuelles, pas d'un suivi de kits physiquement assemblés ou réservés. Les prêts et sorties groupés nécessitent une évolution atomique du backend et ne sont pas introduits par cette mise à jour.

## V2 (branche de développement)
Voir [état et migration V2](docs/v2-status.md). Génération : npm run workflows:generate ; contrôle : npm run workflows:check. Ne pas déployer cette alpha avant recette.
