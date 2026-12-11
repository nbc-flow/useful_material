# Sauvegarde et restauration V2

Le XLSX est une vue d'export, pas une sauvegarde restaurable. La source est le stockage interne de n8n (moteur déjà utilisé par l'instance), les credentials chiffrés et sa clé de chiffrement. Intégrer ces éléments à la sauvegarde existante du NAS, sans ajouter de service. Ne jamais déposer d'exports réels, de clés ou de tokens dans GitHub.

## Sauvegarde cohérente
- Programmer une sauvegarde quotidienne avec la méthode cohérente adaptée au moteur de stockage réel (dump cohérent / snapshot après arrêt contrôlé, selon la configuration).
- Avant migration, dépublier MAT-01/03/04/05/06 et attendre toutes les exécutions, y compris les uploads. Vérifier que les deux verrous sont libres ; ne jamais forcer un verrou actif.
- Conserver les workflows locaux, la configuration du NAS, les associations de Data Tables, les credentials et la clé de chiffrement dans des sauvegardes chiffrées. La rétention est à définir selon la politique du NAS.
- Export de contrôle : sept fichiers nommés mat_members, mat_sessions, mat_journal, mat_control, mat_login_attempts, mat_sync et mat_settings, en JSON (tableau d'objets) ou CSV UTF-8 séparé par virgules avec en-têtes, types et IDs système. Le journal doit conserver son ordre et ses IDs. Certains exports d'interface peuvent ne pas contenir les IDs ; utiliser alors un export autorisé qui les conserve.

## Vérification hors ligne
Dans le dépôt V2, exécuter :

```bash
node scripts/verify-backup.mjs /chemin/prive/exports
```

Le script ne modifie aucun fichier et n'envoie rien sur Internet. Il vérifie les schémas, le rejeu du journal, les comptes, les contrôles, le marqueur et les paramètres ; il affiche seulement les nombres de lignes, empreintes SHA-256 et codes d'anomalie. Conserver le rapport dans le stockage privé. Un code de sortie non nul exige une vérification.

## Restauration de recette
Restaurer d'abord sur une instance isolée et jamais sur la production pour un simple test. Vérifier les IDs et l'ordre du journal, relancer le contrôle, comparer stocks, prêts et kits, puis tester connexion et export local. Révoquer les sessions restaurées si nécessaire. Pour un rollback après événements V2, restaurer une sauvegarde cohérente de toutes les tables et des workflows de la même version ; ne pas faire rejouer des événements V2 par V1. La restauration effective reste à tester sur le NAS.
