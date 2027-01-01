# EDILAN 0.8.0 — Catalogue et économie

## Catalogue

Les 50 fiches d’origine restent dans src/data/reference.js. Les données de campagne demeurent dans src/data/campaign.js. Le fichier expansion.js construit une vue enrichie et ajoute 17 armes, 7 articles de matériel et 6 marchandises. Les données de prix et les statistiques des ajouts proviennent du [chapitre Équipement des règles de base de 2014](https://www.dndbeyond.com/sources/dnd/basic-rules-2014/equipment). Il s’agit d’une sélection. Les estimations magiques préexistantes restent des choix de campagne.

Items combine la recherche sur plusieurs mots sans distinction de casse ou d’accents avec les filtres de type, rareté, catégorie et collection. Les personnalisations personnelles masquent la référence homonyme. Customize modifie la copie personnelle. Create variant prépare une fiche indépendante. La confirmation donne à la variante son propre identifiant et conserve le lien au parent. Annuler ne modifie aucune fiche. Les prix, descriptions et propriétés de la variante ne suivent pas les changements ultérieurs du parent.

Les identifiants de référence sont calculés à partir des noms anglais du catalogue embarqué. Préserver ces clés si les noms de référence évoluent. Les objets personnels ont leur propre _edilanId. Les nouvelles métadonnées referenceId, _edilanVariantOf, _edilanParentName et source sont facultatives. Le format de sauvegarde reste en version 1. Aucun import automatique des 30 ajouts dans les campagnes.

## Tarifs et devises

Cities permet de régler le taux général entre 0 et 1 000 %, décimales comprises. Un taux par catégorie remplace le taux général, y compris 0 %. Use city rate retire seulement la dérogation choisie. Reset to 100% réinitialise toute la ville après confirmation. Sans tarif défini, la base vaut 100 %. Les catégories personnalisées et les anciennes valeurs explicites restent prioritaires.

La fiche accepte PC, PA, PE, PO et PP. Une unité vaut respectivement 1, 10, 50, 100 ou 1 000 pièces de cuivre. Changer la devise de saisie précise l’unité du nombre saisi. Prices convertit l’affichage sans écrire dans la campagne. Les sauvegardes restent en PO. Le prix régional est calculé à partir du prix de base et arrondi au cuivre le plus proche, demi-cuivre vers le haut. Une fraction inférieure au demi-cuivre s’affiche à zéro. Un prix absent reste distinct de zéro.

Prices et les marchands utilisent le même devis unitaire. Le stock déjà tiré conserve ses prix jusqu’au prochain tirage. Les homonymes sont distincts. Le butin reste valorisé au prix de base avec budget au cuivre. Le catalogue élargi modifie les probabilités de tirage. Aucune transaction, marge commerciale ou persistance supplémentaire de stock.

## Exploitation

Conserver tous les scripts avec la page, notamment src/data/expansion.js. Fermer les anciennes fenêtres, charger en ligne puis vérifier Workspace 0.8.0 avant utilisation hors réseau. Les tests Node et Edge sont décrits dans PHASE-2.md. Avant tout déploiement, exporter chaque campagne en JSON. L’archive du code ne contient pas les données stockées dans le navigateur ou sur Supabase.
