# Déploiement V1.1

**Pour les installations existantes, suivre d'abord [la migration V1.1](migration-v1.1.md).** Les anciennes indications sur le verrou partagé et l'export dans MAT-01 sont obsolètes.

# Installation Useful Material — n8n Data Tables uniquement

## 1. GitHub Pages
URL publique : https://nbc-flow.github.io/useful_material/ ; API : https://n8n.altazur.fr/webhook/useful-material-v1. Le pipeline intègre cette URL publique par défaut et la CSP autorise uniquement son origine. Aucune variable GitHub requise (VITE_API_URL facultative). Dans Settings > Pages, choisir GitHub Actions comme source si Pages n'est pas encore activé ; relancer le pipeline Build and Pages sur main. Le frontend statique peut être en ligne avant le backend. Sans webhook configuré, la connexion échoue sans révéler de données.

## 2. Data Tables
Créer les six tables du fichier n8n/data-tables.json dans le même projet que les workflows. Créer les deux lignes dans mat_control : scopes write et sync, owner=FREE, acquired_at vide (voir mat_control.seed.csv). Initialiser mat_sync avec inventory,-1, vide. Ne pas créer de colonne id : n8n gère cet identifiant. Ne jamais ajouter une deuxième ligne scope=write. Les quatre autres tables sont initialement vides. mat_journal est append-only. Ne pas modifier/supprimer ses lignes ; sauvegarder la base n8n qui contient les Data Tables. Aucune configuration SQL supplémentaire ni changement de concurrence globale de l'instance. Si une ancienne recette existait, préserver ses données et vérifier les schémas ; aucune migration de la base interne n8n.

## 3. Workflows
Importer les quatre JSON MAT-01 à MAT-04. Remplacer tous les marqueurs REPLACE_*_TABLE_ID par les Data Tables réelles dans les nœuds. Vérifier leurs filtres et mappings après sélection. Tous les workflows sont inactifs à l'import. MAT-01 et MAT-04 sont nécessaires pour l'application ; MAT-02 est un export manuel ; MAT-03 est facultatif pour kDrive. Ne pas publier d'ancienne version qui écrit dans le même journal.

## 4. Authentification
Autoriser le module natif crypto dans le runner JavaScript (NODE_FUNCTION_ALLOW_BUILTIN=crypto, ajouter à la liste existante sans l'écraser ; pour runner externe appliquer la configuration autorisée au launcher). Créer un compte sur une machine de confiance : node scripts/create-member.mjs <username> <member_id> <admin|member>. Copier l'objet JSON dans mat_members, username minuscule unique et member_id unique. Transmettre le mot de passe initial individuellement. Changer mot de passe : remplacer salt, password_hash, auth_version du compte existant ; enabled=false révoque l'accès. Les sessions expirent après 7 jours côté serveur, mais le jeton reste uniquement en mémoire du navigateur (reconnexion au rechargement). Aucun jeton dans le stockage local ; seul l'UUID de demande incertaine peut être enregistré en sessionStorage.
MAT-01 enregistre chaque tentative de connexion valide syntaxiquement dans mat_login_attempts puis compte les tentatives de la fenêtre : 30/minute au total et 5/10 minutes par identifiant haché. MAT-04 purge toutes les 10 minutes les tentatives âgées de plus de 20 minutes et quotidiennement les sessions expirées. Cette limite applicative n'est pas une garantie stricte en présence de lectures concurrentes/pagination ; limiter aussi le débit et la taille des requêtes dans Traefik. Aucun mot de passe n'est enregistré dans cette table.

## 5. Concurrence et export
Voir [migration V1.1](migration-v1.1.md). Deux lignes write et sync dans mat_control, une ligne inventory dans mat_sync. MAT-03 seul publie kDrive. MAT-02 reste manuel.

## 7. Sécurité réseau
TLS obligatoire. Exposer uniquement /webhook/useful-material-v1 ; protéger l'éditeur n8n. CORS origine exacte https://nbc-flow.github.io, OPTIONS autorisés, Content-Type et Authorization. CORS n'est pas une authentification. Configurer rate limiting et limite de corps au proxy. Ne pas enregistrer les corps/Authorization ni les données d'exécution de ces workflows (succès, erreur, manuel, progression). Les membres voient les pseudonymes et les emplacements : minimiser ces informations.

## 8. Recette et activation
1. Créer les tables, les deux lignes de verrou et deux comptes de test.
2. Importer MAT-01/MAT-04, configurer les IDs ; activer MAT-01 en lecture seule et MAT-04.
3. Vérifier login, révocation, droits, CORS et snapshot vide depuis GitHub Pages. Tester le verrou sur des tables de recette avec deux requêtes simultanées et vérifier que seul le propriétaire effectue l'écriture. Tester aussi les erreurs, le retour partiel, les transferts, les doubles soumissions et la reprise.
4. Uniquement dans une recette isolée, passer les deux constantes WRITE_ENABLED de MAT-01 à true (Evaluate command et Snapshot response), créer les lieux, tester les stocks, les limites login et les exports. Ne pas activer sur les tables réelles avant validation. Retirer les données fictives en utilisant de nouvelles tables si nécessaire, pas en éditant un journal de production.
5. Tester sur iOS, Android et WhatsApp. Après validation, activer les écritures sur les tables réelles. Activer kDrive seulement si souhaité et testé. Si un verrou reste occupé, consulter mat_control et l'exécution correspondante avant intervention.

## 9. Contrat API
POST JSON. login {action,username,password} ; autres actions avec Authorization Bearer session token. snapshot, logout, resolve_pending, article_save, location_save, kit_save, in, out, adjust, loan_in, loan_out, return, transfer. Mutations requestId UUID. Mouvements locationId, transfer toLocationId, return loanId. Réponse snapshot avec locations/articles/loans/kits/history/member/writeEnabled ; mutations syncStatus. 423 = verrou occupé. 429 = limitation login. En cas de réponse ambiguë, réessayer le même UUID ou résoudre la demande, jamais une nouvelle saisie sans vérifier l'historique.

## 10. Tests CI
npm test : modèle, authentification, intégrité XLSX, graphes n8n, filtres du verrou et budget login simulés. Chromium avec API fictive vérifie la navigation mobile et la récupération après coupure réseau. Pas de service PostgreSQL dans le pipeline. Ces tests ne remplacent pas la recette sur n8n.
