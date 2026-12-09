# Installation / recette

## 1. Data Tables

Créer manuellement mat_members et mat_journal avec les colonnes exactes de n8n/data-tables.json, dans le même projet que les workflows. N'ajouter aucune colonne id personnalisée (id natif n8n). Journal append-only : ne jamais modifier ni supprimer des lignes. Faire une sauvegarde de la base n8n et tester sa restauration. Les quantités sont reconstruites à partir du journal. Le volume de Data Tables est limité ; surveiller la taille.

Pour chaque membre, générer une clé aléatoire sur une machine de confiance : node scripts/create-key.mjs. Copier uniquement le hash dans key_hash, un identifiant pseudonyme unique dans member_id, role admin ou member, enabled true et, éventuellement, expires_at ISO UTC (vide = pas d'expiration). Transmettre la clé via un canal individuel sécurisé, pas via un groupe. Révocation = enabled false. Une clé de 256 bits est un identifiant d'accès, pas un mot de passe humain. Ne jamais utiliser un PIN court. Aucun token n'est stocké dans localStorage ni sessionStorage ; la page doit rester ouverte. Pas de connexion OTP ni de session durable à ce stade, à valider avant production.

## 2. Workflows

Importer MAT-01-api.json et MAT-02-export.json. Ouvrir les nœuds Data Table et sélectionner les tables créées (remplacer les marqueurs REPLACE_*). Vérifier que le nœud Crypto SHA256, le filtre exact key_hash et les types de colonnes sont corrects. Le webhook POST est /webhook/useful-material-v1 ; son Allowed Origins est https://nbc-flow.github.io (sans chemin). Adapter si domaine personnalisé. Les workflows ne contiennent aucune credential. Tester en environnement de recette distinct.

Important : désactiver la conservation des données d'exécution (succès, erreurs, manuel et progression) pour ces workflows ; les requêtes contiennent la clé. Ne pas épingler de données, ne pas journaliser Authorization au proxy, ne pas afficher les clés. TLS obligatoire. Limiter la taille du corps et les tentatives au proxy. Exposer uniquement ce chemin webhook, jamais l'éditeur n8n. Autoriser les preflights OPTIONS, Content-Type et Authorization, origine exacte ; vérifier qu'une seule couche définit les en-têtes CORS (Traefik ou n8n). L'origine n'est pas une authentification. Contrôler chaque appel, y compris les lectures, côté n8n.

## 3. Concurrence et activation des écritures

Les Data Tables ne garantissent pas la transaction entre lecture et insertion. Le journal est append-only et le modèle rejoue les événements par id natif : une sortie impossible est rejetée au replay et n'altère pas le stock. Les identifiants de demande évitent les doublons logiques. La confirmation relit le journal, mais la concurrence peut encore rendre l'ordre de visibilité non définitif. Pour des confirmations fiables, imposer un écrivain unique, vérifier les interruptions HTTP et les retries. L'option native N8N_CONCURRENCY_PRODUCTION_LIMIT=1 en mode regular sérialise les exécutions de production de TOUTE l'instance : ne pas la changer sans validation de son impact. Une autre option est une instance dédiée ou une file/transaction externe ; un limiteur Traefik seul ne garantit pas la sérialisation en cas de timeout. Ne pas éditer le journal en parallèle depuis l'éditeur ou l'API d'administration. Tester deux sorties simultanées, retry même UUID, requête interrompue, prêt puis retour partiel, révocation. Activer WRITE_ENABLED=true dans Evaluate command seulement après avoir validé le mécanisme de sérialisation et les tests. Les lectures restent accessibles avec une clé valide. En cas d'incertitude d'écriture, réessayer le même UUID depuis le formulaire ; ne pas créer un second mouvement.

## 4. GitHub Pages

Settings > Pages > Source : GitHub Actions. Settings > Secrets and variables > Actions > Variables : VITE_API_URL = URL HTTPS exacte du webhook de production. Cette variable sera publique dans le bundle : ne mettre aucun secret. Une fois la PR validée et fusionnée dans main, lancer Build and Pages. URL attendue : https://nbc-flow.github.io/useful_material/ (non vérifiée avant publication). Tester avec un membre et un administrateur. Déconnexion/rechargement efface la clé de la mémoire frontend. Le repo et la page restent publics, seules les données sont privées.

## 5. Export et kDrive

MAT-02 lit le journal et produit inventaire-materiel.xlsx dans le nœud Convert to File ; exécuter manuellement puis télécharger le binaire depuis n8n. Export une feuille Inventaire, pas le classeur multi-onglets précédent. MAT-03-kdrive-upload.json prépare un envoi manuel vers un dossier privé de recette, verrouillé par ENABLE_UPLOAD=false. Aucun upload automatique ni remplacement de fichier existant. Créer une credential Header Auth (Name: Authorization; Value: Bearer <token>) dans n8n. Pour vérifier le droit drive, exécuter un HTTP Request GET https://api.infomaniak.com/2/drive avec cette credential (documentation: https://developer.infomaniak.com/docs/api/get/2/drive). Puis sélectionner la credential dans Upload to kDrive, sélectionner la Data Table et renseigner DRIVE_ID et DIRECTORY_ID dans Upload configuration. Vérifier le dossier cible avant de mettre ENABLE_UPLOAD=true. L'envoi utilise POST /3/drive/{drive_id}/upload et le fichier binaire (documentation: https://developer.infomaniak.com/docs/api/post/3/drive/%7Bdrive_id%7D/upload ; exemple officiel https://github.com/Infomaniak/mcp-server-kdrive/blob/main/src/kdrive-client.ts). Les fichiers sont horodatés et conflict=error évite les remplacements intentionnels. Tester sur données fictives, confirmer le résultat dans kDrive. Ne pas mettre de token dans GitHub. Le mode binaire doit être vérifié sur l'instance n8n. Une fois la recette terminée, décider du nom fixe ou des archives et de la fréquence avant tout déclencheur Schedule. Si API inaccessible, déposer manuellement le fichier. Exports réservés aux administrateurs n8n ; ne pas les partager publiquement.

## 6. Recette minimale

- Compilation, tests unitaires du modèle et lecture des JSON ; puis import/exécution sur la version n8n réelle.
- Sans clé / clé invalide / membre révoqué : 401, aucune donnée ; membre normal : pas d'écriture admin ; mauvais CORS : navigateur bloqué.
- Créer une référence admin, saisir une entrée, sortir une quantité, rejeter un stock négatif, prêter et restituer partiellement, emprunter et restituer au propriétaire, calculer un kit, archiver une référence vide hors kit.
- Relancer le même requestId sans double effet. Vérifier l'ordre du journal en cas de requêtes simultanées et timeout.
- Tester Safari iOS et Chrome Android, y compris ouverture depuis WhatsApp, réseau interrompu, 320 px, zoom, navigation clavier.
- Tester export avec textes commençant par =, +, -, @ ; vérifier données et permissions du partage.
- Activer en production uniquement après ces vérifications.

## Contrat API

POST JSON, Authorization: Bearer <clé individuelle hex 64 caractères>. Actions snapshot (lecture), article_save, kit_save, in, out, adjust, loan_in, loan_out, return. Toute écriture porte requestId UUID. Le serveur fixe actor, role, timestamp. La réponse est {ok:true,data:{articles,loans,kits,history,member,writeEnabled}} ou {ok:false,error}. Toutes les mutations doivent être validées côté backend. Historique 200 derniers événements côté UI, journal entier dans n8n. Les données utilisateur sont des identifiants minimaux, pas des emails. Les noms de prêteurs et emplacements restent visibles aux membres autorisés : privilégier les pseudonymes. 

## 7. Versions et sécurité des dépendances

Le pipeline contrôle npm audit (seuil high), les tests et la compilation avant publication. Les navigateurs anciens, en particulier Safari iOS, doivent être testés sur appareils réels : la version moderne de Quasar/Vite ne garantit pas iOS 16. Ne pas contourner le contrôle d'audit pour mettre en production.
