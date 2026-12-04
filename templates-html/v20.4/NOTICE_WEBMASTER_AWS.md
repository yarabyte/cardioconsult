# Webmaster — mise en ligne de CardioSoins V20.4

1. Conserver une copie de la V20.3. Ajouter la V20.4 dans un répertoire/version de démonstration indépendant.
2. Publier `index.html` comme page statique sous **HTTPS**, idéalement derrière un accès restreint. Le sous-domaine demo.cardiosoins.fr n'est qu'une proposition : vérifier DNS, certificat et droits du domaine.
3. **Données fictives uniquement**. Aucune inscription médicale réelle, aucune identité patient réelle, aucun envoi de coronarographie DICOM sur un service public.
4. Vérifier sur ordinateur et mobile l'onglet « Coronaires / imagerie », le schéma SYNTAX, l'exemple tri-tronculaire, les champs de morphologie, la catégorie de complexité et le compte rendu Heart Team.
5. Vérifier la connexion Europe PMC existante si l'environnement autorise l'accès réseau. Le module SYNTAX lui-même est **100 % local** et ne contacte pas le calculateur officiel.
6. Conserver le rollback à V20.3, documenter déploiement, configuration, bogues et date. Ne pas annoncer un usage clinique.
7. Préparer séparément l'architecture clinique : AWS HDS dans le périmètre requis, RGPD, journalisation, SSO/authentification, signatures médicales, versioning, backend, validation et éventuelle conformité MDR/CE.

## Point fonctionnel déterminant

Le score numérique affiché par le module est **indépendant, exploratoire et non certifié**. Aucun transfert vers la rubrique Score/Heart Team n'est autorisé par le prototype tant que l'ensemble des données n'est pas rempli, que le médecin n'a pas déclaré une comparaison avec le **calculateur officiel**, et que les deux valeurs ne concordent pas.

Le webmaster n'est pas chargé de certifier la validité médicale des algorithmes.
