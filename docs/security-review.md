# Audit de code V1 — corrections et limites

## Corrections avant recette
- Identifiants et jetons : Scrypt, empreintes de session, expiration serveur, révocation, limite de connexion en PostgreSQL, politique CSP limitée à l'origine API. Aucun jeton dans le stockage navigateur persistant. La session en mémoire est perdue au rechargement : compromis pour GitHub Pages à origine partagée.
- Écriture incertaine : UUID stable, conservation dans sessionStorage de l'UUID seul, blocage des nouvelles écritures, résolution atomique sous verrou. Un événement d'annulation interdit un commit tardif. Après fermeture complète de l'onglet, contrôler l'historique avant de ressaisir.
- Données : quantité entière pour unités discrètes, références identiques rejetées, historique des transferts et corrections, accès administrateur aux références archivées, projection des champs autorisés, détection des contradictions dans le journal, tri explicite des lignes.
- Excel : conversion native n8n du base64 en binaire, HTTP Request avec Content-Type explicite et redirections désactivées. Réponse complète inspectée. Reprise automatique seulement après échec certain ; résultat ambigu conserve le verrou et nécessite une vérification de kDrive.
- CI : dépendances npm verrouillées, audit, tests métier et tests de parcours. Les actions principales sont fixées à leurs SHA. Aucun nouveau service permanent.

## Limites / risques résiduels
- GitHub Pages partage l'origine entre tous les projets du compte ; une connexion persistante sur plusieurs jours avec cookie sécurisé exige une origine et une architecture d'authentification dédiées. Le TTL de 7 jours est côté serveur, pas une promesse de mémorisation navigateur.
- PostgreSQL ne stocke que les tables techniques de verrou et budget login. Les credentials doivent être limités aux deux tables. Le verrou est délibérément sans TTL : une interruption ou un upload incertain nécessite une intervention. Les opérations sur le stock ne doivent jamais contourner MAT-01.
- Les Data Tables sont relues à chaque opération ; surveiller leur capacité, les durées, les sauvegardes. Une optimisation ou migration serait à prévoir si le volume augmente.
- Le modèle distingue les prêts/emprunts et les lieux mais ne gère pas de numéro de série ou provenance par unité ; vérifier que le matériel emprunté reste restituable. Les kits sont calculés globalement, pas réservés.
- Les comptes sont créés et réinitialisés manuellement ; aucune récupération autonome. Un identifiant member_id unique par compte est obligatoire.
- Le fichier kDrive est une vue d'export en lecture seule fonctionnelle : ne pas l'éditer manuellement. Permissions du dossier et mode conflict=version doivent être testés sur un dossier de recette. Une confirmation HTTP ambiguë n'est pas considérée comme un échec certain.
- CORS ne constitue pas une authentification. Configurer TLS, rate limiting, limite de corps, OPTIONS et protection de l'éditeur n8n au reverse proxy. Ne pas logger le corps ni Authorization ; ne pas conserver les exécutions contenant des secrets. Le contrôle doit être testé avec la version n8n réellement installée.
- Tests automatisés ≠ audit de sécurité complet ni certification. Vérifier l'import et les credentials, les runners, l'export réel, les permissions et la navigation sur iOS/Android avant production.

Voir [le guide de déploiement](deployment.md). Ne pas activer les écritures ni l'upload avant recette.
