# V2 — alpha 1
Branche de développement, ne pas déployer sur main.
## Réalisé
- Rejeu V1 conservé, événements V2 explicites ; protection du stock emprunté par prêt et emplacement. Transfert emprunté explicite ; sortie et prêt sortant limités au stock propre.
- Contrôle de révision des corrections et fiches ; protection des kits lors d'un changement d'unité.
- Rapprochement explicite des emprunts V1 par commande admin reconcile_borrowed (articleId, loanId, allocations par ID de lieu, expectedRevision). Aucun rapprochement automatique.
- Génération et contrôle des JSON MAT-01/02/03/06 depuis les sources, supervision du journal.
## Non terminé
Adaptation complète du frontend, tableau de bord, refonte, historique paginé serveur, administration et mots de passe, export depuis UI, supervision UI, paramètres centralisés, sauvegarde réelle et restauration, MAT-05, tests WebKit, rapprochement depuis UI. Ne pas considérer cette alpha comme la V2 complète.
## Migration
Sauvegarder et cloner les Data Tables en recette. Préserver les événements V1, désactiver anciennes écritures et exports, ne jamais réécrire mat_journal. Importer toutes les versions générées ensemble pour éviter un rejeu V1 d'événements V2. Vérifier les écarts et rapprocher les emprunts historiques actifs avant d'autoriser les mouvements concernés. Une quantité empruntée historique qui n'est plus disponible doit être résolue administrativement (inventaire réel et correction documentée), jamais inventée. Les écritures restent désactivées par défaut. Ne pas rétrograder le backend après émission d'événements V2 sans restauration cohérente de sauvegarde. Aucun secret réel ni ID de table dans les modèles. Le verrou conditionnel et les sauvegardes doivent être testés sur n8n réel.

## Alpha 2 — Interface et lectures
Tableau de bord et actions rapides, historique serveur paginé et filtré, catégories/unités proposées, vues prêts/emprunts/terminés, rapprochement admin, contrôle de compatibilité API, téléchargement Excel admin, isolation des demandes par compte. Ces fonctionnalités restent à valider en recette. Administration des comptes/mots de passe, supervision UI, paramètres, sauvegardes testées et refonte complète restent ouvertes. Les écritures V2 ne sont pas compatibles avec les anciens workflows de rejeu ; ne pas les mélanger.

## Alpha 3 — Administration
Gestion des comptes et mots de passe dans MAT-01 sous verrou métier, contrôle de l'acteur relu après acquisition, protection du dernier administrateur, version de compte, révocation par auth_version, liste sans hashes, écran de supervision admin. Les comptes sont modifiés directement dans mat_members (jamais de mot de passe dans mat_journal). Une création ou réinitialisation incertaine exige une vérification de la liste, et si nécessaire une réinitialisation manuelle. Les anciens MAT-05 de secours ne doivent pas être exécutés en parallèle d'une administration en ligne. MAT-01 nécessite de mapper les nouveaux nœuds Data Table. Pour le moment trois constantes WRITE_ENABLED sont à synchroniser. La sauvegarde et capacité restent explicitement non vérifiées dans l'écran.

## Alpha 4 — Paramètres et inventaire
Une septième Data Table `mat_settings` centralise les paramètres de MAT-01/03/06. Importer mat_settings.seed.csv et mapper Read app settings. Les écritures et kDrive sont désactivés dans la ligne livrée. Modifier uniquement cette ligne en privé ; plus de constantes WRITE_ENABLED à modifier. Référentiels versionnés dans le journal, stock initial atomique, duplication sans stock, filtres, archivage des kits et demande d'export par événement sans modification de stock. La supervision indique que sauvegarde/capacité ne sont pas vérifiées. Les anciens workflows ne doivent plus écrire après le premier événement V2.
