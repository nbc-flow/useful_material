# Migration Useful Material V2
Version de développement : ne pas fusionner main avant recette sur une copie de l'installation. La V1 reste en production.

## 1. Sauvegarder et préparer la recette
Suivre [backup-v2.md](backup-v2.md). Ne jamais réécrire mat_journal, mat_members ou les anciens événements. Utiliser une copie de toutes les tables dans un environnement isolé ; préserver l'ordre et les IDs du journal. Créer un webhook de recette distinct (par exemple useful-material-v2-test) et configurer son CORS uniquement pour l'origine de test. Ne pas activer deux workflows sur le même webhook.

## 2. Ajouter la table de paramètres
Conserver les six tables V1.1. Importer seulement n8n/mat_settings.seed.csv comme mat_settings. Vérifier les types dans n8n/data-tables.json. Une seule ligne scope=app :
- write_enabled=false ; sync_enabled=false (booléens).
- drive_id et directory_id : texte, renseigner en privé seulement si kDrive est souhaité.
- max_write_age_ms=60000 ; max_sync_age_ms=180000 ; max_lag_ms=900000 (nombres).
Les anciens flags WRITE_ENABLED des nœuds ne sont plus utilisés. La fréquence du scheduler MAT-03 reste réglable dans n8n ; ajuster max_lag_ms en conséquence.

Dans mat_control : deux lignes write et sync, owner=FREE uniquement après arrêt effectif des anciennes exécutions. Dans mat_sync : une seule ligne inventory, revision=-1 pour forcer un export lors de la recette. Ne pas vider mat_journal.

## 3. Importer les workflows V2
Importer les six fichiers n8n/MAT-01 à MAT-06. Les JSON sont inactifs à l'import et les IDs des tables sont des placeholders. Mapper les nœuds à partir de la liste ci-dessous. Conserver les expressions, les filtres, Execute Once et les sorties d'erreur. Réutiliser la credential Infomaniak de MAT-03 si nécessaire ; aucun token dans les tables. Le workflow MAT-05 est manuel et partage le verrou write ; modes create, reset, recover_admin (uniquement lorsqu'aucun administrateur actif). Laisser l'ancien MAT-05 inactif. MAT-02 reste manuel, MAT-04/06 planifiés.

### MAT-01-api.json

| Nœud | Data Table | Opération |
|---|---|---|
| Find login member | mat_members | get |
| Insert session | mat_sessions | insert |
| Find session | mat_sessions | get |
| Find session member | mat_members | get |
| Revoke session | mat_sessions | deleteRows |
| Read journal snapshot | mat_journal | get |
| Read journal | mat_journal | get |
| Append journal | mat_journal | insert |
| Read after append | mat_journal | get |
| Read lock row | mat_control | get |
| Acquire write lock | mat_control | update |
| Release write lock | mat_control | update |
| Record login attempt | mat_login_attempts | insert |
| Read recent login attempts | mat_login_attempts | get |
| Read accounts | mat_members | get |
| Read health control | mat_control | get |
| Read health sync | mat_sync | get |
| Read health journal | mat_journal | get |
| Read current actor | mat_members | get |
| Read accounts for update | mat_members | get |
| Insert account | mat_members | insert |
| Update account | mat_members | update |
| Read app settings | mat_settings | get |

### MAT-02-export.json

| Nœud | Data Table | Opération |
|---|---|---|
| Read journal | mat_journal | get |

### MAT-03-kdrive-upload.json

| Nœud | Data Table | Opération |
|---|---|---|
| Read journal | mat_journal | get |
| Read sync state | mat_sync | get |
| Record synced revision | mat_sync | update |
| Read lock row | mat_control | get |
| Acquire write lock | mat_control | update |
| Release write lock | mat_control | update |
| Read app settings | mat_settings | get |

### MAT-04-session-cleanup.json

| Nœud | Data Table | Opération |
|---|---|---|
| Read sessions | mat_sessions | get |
| Delete expired | mat_sessions | deleteRows |
| Delete old login attempts | mat_login_attempts | deleteRows |

### MAT-05-create-member.json

| Nœud | Data Table | Opération |
|---|---|---|
| Read lock row | mat_control | get |
| Acquire write lock | mat_control | update |
| Read accounts for update | mat_members | get |
| Insert account | mat_members | insert |
| Update account | mat_members | update |
| Release write lock | mat_control | update |

### MAT-06-health.json

| Nœud | Data Table | Opération |
|---|---|---|
| Read control | mat_control | get |
| Read sync | mat_sync | get |
| Read journal | mat_journal | get |
| Read app settings | mat_settings | get |

## 4. Tester le frontend V2 sans publier
Cloner la branche v2. Node.js 22 récent, npm ci, npm run workflows:check, npm test.
Créer un fichier .env.local (hors Git) avec VITE_API_URL=https://TON_N8N/webhook/useful-material-v2-test.
Lancer npm run dev ; adapter le CORS de la recette à l'origine locale exacte (par défaut http://localhost:5173). Ne pas utiliser l'API V1 de production pour la recette. Le frontend refuse les mutations si apiVersion n'est pas 2.

## 5. Recette
- Comparer inventaire, prêts, kits et historique V1/V2 en lecture seule. Détecter les emprunts historiques à rapprocher.
- Activer write_enabled uniquement dans les tables de recette. Effectuer un comptage physique pour chaque emprunt historique, répartir par lieu via l'onglet Emprunts. L'administrateur peut corriger un comptage physique documenté avant rapprochement ; aucune obligation de restitution n'est effacée. Si les quantités réelles ne permettent pas le rapprochement, laisser la référence en anomalie jusqu'à résolution.
- Tester création avec stock initial, sorties, transferts, protection des emprunts, retours partiels, corrections concurrentes, idempotence, double clic, expiration et reprise après coupure. Tester des requêtes réellement simultanées : le verrou conditionnel n'est pas prouvé par les tests simulés.
- Créer un compte membre, vérifier refus des opérations admin, modifier mot de passe, vérifier révocation des sessions et protection du dernier administrateur.
- Tester l'historique au-delà de 200 opérations et télécharger Excel. Activer kDrive en recette seulement après vérification de la destination et du mode version ; demande depuis Admin = prochain passage MAT-03.
- Exécuter MAT-06, tester une panne certaine de kDrive et une réponse ambiguë. Le verrou sync peut rester occupé ; write doit rester utilisable. Ne jamais libérer sur simple ancienneté.
- Tester restauration isolée, iOS/Android et navigateur intégré à WhatsApp. Le test WebKit CI n'est pas un test sur iPhone réel.

## 6. Bascule production
Après validation, sauvegarder et arrêter toutes les anciennes versions MAT-01/03/04/05/06 ainsi que les exports encore en cours. Mapper les V2 sur les tables réelles, conserver mat_journal, ajouter mat_settings, vérifier les emprunts historiques. Publier V2 backend en lecture seule sur le chemin public existant. Fusionner v2 dans main seulement après accord de recette et CI verte, puis vérifier Pages et activer write_enabled. Réactiver sync_enabled après test. Une ancienne version ne doit jamais écrire ou relire un journal contenant des événements V2. Un retour arrière après émission d'événements V2 exige une restauration cohérente de la sauvegarde correspondante (et rapprochement des opérations réalisées depuis).

## Limites
Aucun changement n'a été exécuté sur le NAS. Les sauvegardes et mesures de capacité sont à raccorder à l'infrastructure existante ; l'écran affiche Non vérifiées tant qu'aucune mesure réelle n'est disponible. Le journal est toujours rejoué en entier ; surveiller capacité et latence. L'administration des comptes reste dans MAT-01 plutôt que dans MAT-07 pour éviter des IDs de sous-workflows supplémentaires. Pas de sessions persistantes, pas de kit physique, pas de rappel, pas de réservation, pas de QR code. La réinitialisation d'un compte au résultat incertain doit être vérifiée avant nouvelle action. Les référentiels utilisés ne sont pas renommés en masse : ajouter le nouveau libellé, modifier les références et désactiver l'ancien.
