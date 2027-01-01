# EDILAN 0.7.0 — Architecture et récupération

## Distribuer la version

Conserver index.html, manifest.json, sw.js, src/ et styles/ ensemble. Publier ces ressources en une seule livraison et changer le nom du cache à chaque nouvelle version. Fermer les anciens onglets, rouvrir en ligne et attendre l’installation avant de tester hors ligne. L’ouverture directe par fichier reste disponible sans service worker.

## Organisation

| Emplacement | Responsabilité |
|---|---|
| index.html, styles/app.css | Structure, ordre de chargement et styles |
| src/data | Campagne initiale et références D&D 2014 |
| src/core | Rendu commun, navigation, validation, version et identifiants |
| src/features | Catalogue, économie, marchands, butin, sorts et rencontres |
| src/services/storage.js | Adaptateur LocalStorage, contrôle des écritures, préparation IndexedDB |
| src/services/backups.js | Exports, imports, points de restauration |
| src/services/account.js et sync.js | Compte, API, comparaison des versions, conflits |
| src/main.js | Démarrage et événements du navigateur |

Les scripts classiques partagent encore la portée globale pour les gestionnaires HTML et le mode fichier. Leur ordre explicite dans index.html remplace les redéfinitions successives. Une nouvelle ressource doit aussi être déclarée dans sw.js.

## Données

Exporter chaque espace avant une première modification. Les sessions et les clés de stockage restent celles de la version 0.6. Lire, importer ou charger une campagne distante ne déclenche pas de conversion. La première sauvegarde après modification crée une copie du document local historique s’il existe, puis enregistre un clone validé avec _edilanVersion égal à 1. Les objets personnels, villes, tables et événements reçoivent chacun un _edilanId permanent. Lors d’une duplication dans l’éditeur JSON, retirer les identifiants de la nouvelle copie. Les catégories et les lignes d’historique restent des chaînes. Les définitions intégrées restent indépendantes de ces identifiants.

Data → Export pre-upgrade copy récupère le dernier document antérieur au changement de format pour cet espace. Cette copie peut être remplacée après un nouvel import historique. En cas de quota insuffisant, exporter les modifications avant fermeture. Une version inconnue ou un doublon d’identifiant bloque l’écriture. Les champs personnalisés compatibles sont conservés. Un retour arrière doit être essayé hors ligne dans un profil vierge, en conservant aussi les exports récents.

LocalStorage demeure la référence. stageCampaign(db) est réservé aux essais sur une base IndexedDB distincte dotée du magasin campaigns. La fonction ajoute puis relit le texte brut dans une transaction sans écraser une entrée existante. Aucun appel au démarrage, aucune suppression de données source, aucune migration de production.

## Vérifier depuis la racine

    node --test --test-isolation=none tests/regression.test.mjs
    node tests/browser.cjs

La première commande utilise Node 24 seul. La seconde nécessite Playwright accessible à Node et Microsoft Edge. Elle lance un profil éphémère et un serveur local limité aux ressources applicatives. Elle compare l’empreinte des références avec la version 0.6, exerce les écrans, le rechargement hors ligne et la copie de préparation IndexedDB sur des données fictives. Aucun compte distant requis.
