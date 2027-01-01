# EDILAN 0.9.0 — Guide des marchands

Depuis Merchants, créer une boutique avec + New merchant ou utiliser Generate inventory puis Save as merchant. Save inventory continue de créer une archive textuelle. Les anciennes archives restent intactes. Le sélecteur Saved merchants rouvre une boutique après rechargement.

## Paramètres

Le nom, la ville, les notes du PNJ, la caisse, les deux taux et la période sont modifiables. Une nouvelle boutique propose 100 PO, huit tirages, une vente à 100 % du tarif régional, un rachat à 50 % et sept jours entre livraisons. Zéro tirage crée une boutique vide. Vider le stock avant un changement de spécialité. Les taux de 0 à 1 000 % sont relatifs au tarif régional. Le taux de rachat ne peut dépasser celui de vente. Chaque prix unitaire est arrondi au cuivre le plus proche avant multiplication par la quantité.

## Opérations

- Sell vend au joueur, diminue le stock et augmente la caisse.
- Buy rachète au joueur, augmente le stock et diminue la caisse. Buy from player permet aussi de racheter une référence admissible absente. Une telle ligne commence avec une cible de zéro.
- Add stock ajoute gratuitement du stock et augmente sa cible. Adjust stock permet de modifier indépendamment la quantité et la cible ou de retirer une ligne.
- Advance days fait avancer uniquement cette boutique. Une échéance atteinte complète les quantités sous la cible sans supprimer les surplus. Restock now relance le délai. Changer la période relance aussi le délai.
- Merchant ledger indique le jour de campagne, la date UTC et les mouvements de caisse. Les ventes et achats apparaissent également dans History. Le MJ gère séparément les possessions des joueurs.

## Données et récupération

Les boutiques sont dans la collection facultative _edilanShops du document de campagne existant. Aucun nouveau compte, table SQL ou changement de schéma serveur. Les identifiants rattachent les fiches aux villes et aux objets personnels ou embarqués. Un objet retiré du catalogue conserve son prix de base et sa catégorie enregistrés lors de son ajout. Les parchemins générés ont leur propre copie. Les montants commerciaux sont des entiers en PC. Les anciens prix du catalogue restent en PO.

Exporter le document dans Data avant toute restauration. Le journal et le stock sont inclus dans le JSON et dans la synchronisation du document complet. Une erreur de stockage annule la transaction locale. Les conflits entre appareils suivent la procédure de PHASE-1.md. Conserver une copie externe et éviter les transactions concurrentes sur deux appareils. L’archive de code ne contient aucune campagne personnelle.
