# Audit et adaptation sans base externe

Le frontend et le moteur métier issus de la revue précédente sont conservés : validation serveur, Scrypt, sessions révocables, jetons en mémoire, CSP restrictive, idempotence, journal des mouvements, export XLSX sans dépendance externe et contrôles de réponse kDrive.

## Changement d'architecture
Le verrou SQL et le budget login SQL ont été supprimés. mat_control contient une ligne préinitialisée ; acquisition et libération par UPDATE conditionnel, contrôle strict du propriétaire et échec fermé. mat_login_attempts contient uniquement le hash de l'identifiant et l'heure ; purge périodique. Aucune credential SQL, aucun serveur SQL à ajouter. Cela ne change pas le moteur de stockage interne déjà utilisé par n8n.

## Limites
- Le code source n8n 2.45.7 utilise UPDATE filtré avec transaction interne, mais les tests simulés ne prouvent pas la concurrence réelle du nœud. Recette obligatoire avant écritures. En cas d'erreur, le verrou peut rester occupé : intervention manuelle après arrêt confirmé.
- Budget login par fenêtres fixes : protection complémentaire, pas une limite atomique garantie. Rate limiting au proxy obligatoire.
- GitHub Pages partage l'origine entre projets : jeton en mémoire uniquement, session serveur 7 jours, reconnexion au rechargement.
- Après fermeture de l'onglet, contrôler l'historique avant de ressaisir une opération incertaine.
- Data Tables limitées en taille ; surveiller capacité, durées et sauvegardes. Pas de gestion par numéro de série ni réservation de kits.
- kDrive facultatif ; droits, versionnement et réponse réelle à vérifier. En cas de réponse ambiguë, verrou conservé.
- Ne pas considérer une publication Pages comme une mise en production backend. Tester les workflows importés et les protections du proxy. Voir [deployment.md](deployment.md).

## V1.1
L'export n'est plus dans MAT-01. MAT-03 utilise scope=sync, marqueur mis à jour sans Upsert. MAT-06 signale sans corriger automatiquement. Voir [migration](migration-v1.1.md). Les limites de concurrence et d'arrêt brutal restent applicables.
