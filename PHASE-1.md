# EDILAN 0.6.0 — Exploitation et récupération

## Passage depuis 0.5

Avant toute modification, conserver les exports de chaque appareil et fermer les anciens onglets. Pour la PWA, rouvrir en ligne puis vérifier Workspace 0.6.0 avant utilisation hors connexion.

1. L’ancienne clé edilan reste intacte et sans propriétaire présumé. Hors connexion au compte, ouvrir Data → Export original 0.5. Vérifier le fichier avec check-backup.mjs.
2. Se connecter au compte voulu. Attendre la synchronisation puis exporter aussi la copie actuelle. Comparer les fichiers avant de décider.
3. Uniquement si nécessaire, importer dans Data le document choisi. Cela remplace tout le document et peut se propager aux autres appareils. Garder les deux originaux.

Chaque compte utilise edilan-user-{id}. Le mode invité utilise edilan-guest. Aucun transfert automatique depuis le mode invité. L’espace vierge charge sa ligne distante si disponible. Sans ligne distante, les exemples restent en mémoire jusqu’à une première sauvegarde. La déconnexion revient à l’espace invité.

Les clés edilan-auth et edilan-meta-{id} restent compatibles. Les campagnes et jetons ne sont pas chiffrés par l’application. Utiliser des profils navigateur distincts entre personnes.

## Incidents

- Quota dépassé ou écriture refusée. Synchronisation suspendue. Exporter immédiatement via Data → Export JSON avant de quitter puis vérifier la copie avant import.
- Document corrompu. La vue de secours présente les exemples et bloque les écritures. Data → Export raw workspace récupère le texte brut. Recharger si des modifications ont été tentées. Un import validé archive le document endommagé avant remplacement.
- Conflit. Exporter le local puis Export cloud. Use cloud archive le local et charge le distant. Keep local archive le distant et tente une mise à jour conditionnelle. Un changement de révision impose un nouveau choix. La fusion reste manuelle.
- Data → Export previous local ou Export previous cloud récupère le dernier point du type correspondant dans le même espace. Copies tournantes dépendantes du quota. La copie cloud concerne les conflits résolus en faveur du local. Conserver des sauvegardes externes.
- Changement dans un autre onglet. Exporter les modifications en mémoire puis recharger. Le contrôle des versions ne garantit pas une transaction atomique entre onglets.
- Session refusée. Exporter, se déconnecter puis se reconnecter. Hors ligne la déconnexion locale ne garantit pas la révocation serveur.
- Retour à 0.5. Exporter chaque espace 0.6 avant toute opération. L’ancienne application ignore les nouvelles clés et peut synchroniser une ancienne copie. Tester uniquement en profil séparé hors ligne.

## Vérification

Les 15 scénarios historiques utilisent maintenant les clés isolées du simulateur. Les 15 scénarios supplémentaires couvrent récupération, séparation, conflits, session, quota, prix et personnalisation. Le réseau et le stockage sont simulés.

Contrôle en lecture seule de public.edilan_data. RLS activée, index primaire unique sur user_id, SELECT/INSERT/UPDATE/DELETE pour authenticated sous condition auth.uid() = user_id selon l’opération. Aucun droit direct anon observé dans table_privileges. Droits additionnels TRUNCATE, REFERENCES, TRIGGER observés pour authenticated. Vérifier les dépendances avant révocation. Aucun changement SQL déployé. Aucun test intercomptes en production ni lecture des campagnes personnelles.

Le document métier reste compatible avec 0.5. Les horodatages de synchronisation restent produits côté client. Le contrôle structurel conserve les extensions compatibles.
