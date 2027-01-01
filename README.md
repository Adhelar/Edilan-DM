# EDILAN — 0.9.1 · Phase 4

Compagnon de campagne pour D&D 5e (2014). Consulter [la procédure de récupération des données 0.5](PHASE-1.md) avant utilisation. Le fichier README.txt décrit le prototype 0.1 et reste conservé à titre historique.

Consulter [la structure modulaire et les consignes de migration](PHASE-2.md). Garder src/ et styles/ avec index.html.

[Catalogue, variantes et tarifs régionaux](PHASE-3.md)

[Guide des marchands persistants](PHASE-4.md)

## Démarrage

Ouvrir index.html pour un aperçu local. Pour la PWA, servir le dossier en HTTPS ou sur localhost puis charger une première fois en ligne et attendre l’installation du service worker. Le mode file: ne l’enregistre pas. Un changement d’origine (protocole, domaine ou port) peut donner accès à un stockage différent. Ne pas conclure à une perte de données en voyant les exemples initiaux.

Aucune compilation ni installation de paquet. Le navigateur doit prendre en charge structuredClone. Supabase est configuré pour la connexion facultative et la synchronisation. La consultation et les modifications locales fonctionnent indépendamment du compte. Les espaces locaux sont séparés par compte et accessibles dans le profil du navigateur. Utiliser un profil distinct par compte.

## Référence fonctionnelle

| Écran | Comportement à préserver |
|---|---|
| Home | Navigation et raccourcis |
| Items | 835 références, variantes, recherche et filtres combinés |
| Tables | d100, choix pondérés, verrouillage, relance, édition JSON et archivage manuel |
| Loot | Type, rareté, niveau, quantité et budget aux prix de base |
| Prices | Tarifs par ville et catégorie, conversion entre cinq devises |
| Spells | 25 noms de sorts de niveau 0 à 9 |
| Merchants | Cinq spécialités, 1 à 50 tirages, quantités regroupées, prix régionaux, archivage texte |
| Cities | Villes, dix catégories initiales, catégories supplémentaires et taux de 0 à 1 000 % |
| History | Résultats textuels, plus récents en premier |
| Data | Export complet du document personnel et import par remplacement |

Les deux objets initiaux recouvrent des références. La ville initiale est Garde Chastel. Road Encounters contient A Stranger in Need pour 91–99. Les autres résultats sont volontairement laissés sans ajout. Le prix régional vaut le prix de base multiplié par le taux de catégorie, sinon le taux général, sinon 100 %, puis divisé par 100. Le taux zéro est valide.

## Contrôles locaux

Depuis la racine, avec Node.js 24, sans dépendances externes :

    node --test --test-isolation=none tests/regression.test.mjs
    node tools/check-backup.mjs "chemin/vers/export.json"
    node tools/check-backup.mjs "chemin/original.json" "chemin/reexport.json"

La suite exécute les scripts référencés par index.html et sw.js dans des contextes Node avec DOM, stockage, réseau, horloges de rappel et cache simulés. Elle utilise des données fictives. Elle ne valide ni le rendu graphique ni les autorisations Supabase. Exécuter uniquement sur du code de confiance.

Le vérificateur lit les exports hors ligne, contrôle les tableaux et quelques champs essentiels, affiche les effectifs et l’empreinte SHA-256. Avec deux fichiers, il compare le contenu JSON entier, extensions comprises, en respectant l’ordre des tableaux. Code de sortie 1 en cas d’erreur ou de différence. Ce contrôle partiel ne garantit pas qu’un fichier soit sûr à importer.

Voir [le dossier de référence et la procédure de restauration](PHASE-0.md).




## 0.8.1

Les montants courants utilisent des pièces entières. Le prix et le budget acceptent un montant principal et des compléments en PA et PC. Les données restent en PO et les archives textuelles existantes sont inchangées. Les pierres précieuses sont réservées au joaillier. La table Basic encounters propose 18 scènes réparties sur six plages, avec 1 et 100 au choix du MJ. Les tables personnelles restent accessibles dans le sélecteur.



## 0.9.1 · Catalogue Foundry

Items → Collection → Foundry filtre les références importées. Les fiches publiques proviennent des compendiums items et tradegoods de dnd5e, limités aux entrées 2014 sous CC BY 4.0. Voir [attribution](FOUNDRY-NOTICE.md). Les 80 références existantes sont prioritaires. Les parchemins génériques restent sous le contrôle du générateur EDILAN. Les montants des objets magiques sont indicatifs. Les effets automatisés, macros et images Foundry ne sont pas importés.

Pour ajouter un lot privé au format edilan-items-1, utiliser Data → Add items only. La confirmation indique les noms ajoutés et le nombre de doublons ignorés. Une campagne connectée peut synchroniser ces nouvelles fiches. Import JSON reste réservé à la restauration complète.

