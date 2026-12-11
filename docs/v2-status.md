# Useful Material V2 — état de développement

## Inclus dans la branche
- Moteur métier versionné : rejeu historique V1, provenance des emprunts par prêt et lieu, rapprochement administratif, contrôle de révision, création avec stock initial atomique, validation de l'intégrité, correction physique documentée.
- Tableau de bord, actions rapides, navigation mobile/desktop, inventaire en cartes/tableau, fiche détaillée, recherche et filtres, duplication sans stock, référentiels administrables, prêts et emprunts enrichis, kits archivables.
- Historique filtré et paginé côté serveur ; export Excel enrichi et téléchargeable par admin.
- Comptes individuels administrables, changement de mot de passe, réinitialisation, révocation, protection dernier admin, secours MAT-05. Les secrets ne sont pas enregistrés dans le journal.
- Supervision des verrous, du journal et du marqueur de synchronisation ; MAT-06 et configuration commune mat_settings.
- Sources communes et générateur des six workflows ; tests de non-régression, tests du moteur, des permissions, de la récupération et des navigateurs.
- Vérification hors ligne des exports de sauvegarde et documentation de restauration.

## Limites et éléments restant à valider
Branche de développement et pull request brouillon, aucun déploiement. La CI valide des simulations et non la véritable instance n8n. Recette de concurrence, restauration, kDrive, performance et terminaux réels obligatoire. Les mesures réelles de capacité/sauvegarde, leur automatisation sur le NAS et les notifications administratives ne sont pas raccordées. La dernière connexion durable et la prolongation d'un prêt ne sont pas implémentées ; le suivi des prêts utilise début, échéance, état et retours. Le renommage massif de référentiels et l'archivage des emplacements ne sont pas inclus ; la gestion de paramètres sensibles reste dans n8n. Les comptes sont administrés dans MAT-01, pas dans un nouveau sous-workflow MAT-07. Un verrou abandonné nécessite toujours une vérification humaine. La V2 n'est pas une version de production certifiée.

Voir [migration V2](migration-v2.md) et [sauvegarde](backup-v2.md).
