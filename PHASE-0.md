# Référence de conservation — Phase 0.5.1

Source Git main au début de l’intervention : 82dc755ced429a9e7c6458fc2090235bd1130d1d. Arbre initial propre. Les quatre fichiers originaux restent inchangés. Les empreintes suivantes portent sur les octets Windows (CRLF). Un checkout LF peut avoir une empreinte différente.

    981a99c151abca33f090325b4e5aca5af379727f715421cb756c01871f984c3c  index.html
    d220c57d954febf889d702542f7f204d825564e6585f0cc926ed125de72f3510  sw.js
    c7bd3c8c95b3a2ad9fce6855b2b4366fb8f8daa226d4fb791d980f598f1572c6  manifest.json
    43af92498eda628cce94fb6e0a12e3394bd114605ab85c2b1df44c04fcc91550  README.txt

## Données

Le document sans version est stocké dans localStorage sous edilan. L’export contient ce document, sans session ni catalogue embarqué sauf les copies personnalisées. Préserver les clés inconnues et distinguer prix absent, null et zéro.

| Clé | Contenu |
|---|---|
| items | name, desc, price en PO, type, rarity, category, source et champs facultatifs |
| tables | name et events avec a/b inclusifs, name, desc, fields, options text/weight et reward facultatif |
| cities | name, mult général et rates par nom de catégorie |
| categories | Tableau facultatif de noms supplémentaires |
| history | Tableau de chaînes, sans stock marchand rééditable |

edilan-auth contient la session. edilan-meta-{userId} contient version et snapshot. Ces deux clés sont privées. Ne pas les publier. Le stock courant et les résultats non archivés restent en mémoire.

La synchronisation lit edilan_data par user_id, puis compare data et updated_at. Elle crée une ligne ou modifie conditionnellement la version précédente. Le document complet est transféré après connexion, au démarrage avec session, sur demande, environ une seconde après sauvegarde, au retour du réseau et toutes les 30 secondes si la page est visible. Un import peut donc se propager. Le cache edilan-foundation-5 conserve index.html et manifest.json. Les GET de même origine privilégient le réseau puis le cache sur erreur.

## Exercice de récupération sans production

1. Conserver séparément les exports de chaque appareil et compte, datés, hors dépôt et hors hébergement public. Éviter de rouvrir une session en ligne avant de préserver une copie locale divergente. Ne jamais transmettre de jetons.
2. Vérifier les exports avec la commande du README et conserver leurs empreintes. En cas d’erreur, garder les originaux intacts. Préserver aussi une copie indépendante du document distant par les moyens administratifs autorisés avant toute migration.
3. Pour un essai manuel, utiliser une copie du code de référence dans un profil vierge, hors réseau, sans compte. Importer seulement une copie de confiance dans Data. Le remplacement est destructif dans ce profil. Ne jamais tester dans le profil habituel.
4. Recharger, vérifier les effectifs, caractères accentués, historiques, taux nuls et catégories personnalisées. Réexporter puis comparer les deux fichiers avec check-backup.mjs. Exiger un résultat identique. En cas d’écart, interrompre toute restauration réelle.
5. Pour retrouver le code initial, extraire l’archive source dans un répertoire distinct et vérifier les quatre empreintes. Cette archive ne restaure aucune donnée de campagne.

## Vérifications restantes avant migration

- Supabase, avec accès administratif en lecture seule : confirmer les types de edilan_data, unicité de user_id, RLS activée, droits des rôles et politiques SELECT, INSERT et UPDATE limitées au propriétaire. Contrôler USING et WITH CHECK, les autres droits et la disponibilité des sauvegardes. Aucune politique SQL n’est fournie dans Git. Vérifier l’isolation sur une instance de test avec deux comptes fictifs.
- Sur les appareils réellement utilisés, consigner OS, navigateur, version, origine et mode installé. Tester installation, fermeture et réouverture hors ligne, retour du réseau, mises à jour et saisie tactile. Utiliser une instance de test isolée pour toute synchronisation.
- Risques ouverts pour décision ultérieure : stockage commun aux comptes, erreurs de quota, retour aux exemples sur JSON corrompu, validation partielle, conflits multi-onglets, HTML dynamique, Scale Mail classé comme nourriture, annulation de personnalisation et cache obsolète. Aucun correctif applicatif en phase 0.

Le test automatisé d’export et de restauration couvre une campagne synthétique. La récupération des données personnelles et la configuration du serveur restent non vérifiées.
