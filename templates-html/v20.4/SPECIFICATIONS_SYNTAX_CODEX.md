# CardioSoins V20.4 — SYNTAX I interactif — Cahier des charges Codex / webmaster

**Version :** 20.4, 30 novembre 2026  
**Nature :** démonstration autonome HTML/CSS/JavaScript, patients fictifs exclusivement.  
**Objectif :** enrichir la rubrique **13 — Coronarographie invasive**, sans supprimer les 29 rubriques du logiciel et sans modifier l'agenda V20.3.

## 1. Fonction réalisée

- Arbre coronaire original **cliquable**, avec segments numérotés Leaman/SYNTAX (TC, IVA, diagonales, CX, marginales, CD, IVP/RVP) et variantes selon **dominance droite/gauche**. La codominance est interdite comme choix pour le score historique.
- Ajout de lésions une à une, sélection de **plusieurs segments** lorsqu'une lésion s'étend sur plusieurs segments ; en cas d'occlusion totale, ne retenir que le **segment de départ**.
- Saisie de sténose **50–99 %** ou **100 %**, du diamètre de référence **≥1,5 mm**, de la dominance, de l'examen des deux arbres et de l'anatomie **pré-PCI**.
- Morphologie lésionnelle explicite (Oui/Non/Non évalué) : bifurcation (jonction autorisée, Medina, angle <70°), trifurcation (jonction autorisée, nombre de segments), aorto-ostiale, tortuosité sévère, longueur >20 mm, calcifications sévères, thrombus, maladie diffuse/petits vaisseaux.
- Occlusion totale : ancienneté >3 mois ou inconnue, moignon émoussé, collatérales pontantes, nombre de segments invisibles distalement, branche latérale au point d'occlusion.
- **Calcul indépendant exploratoire et détaillé par lésion** : poids anatomiques Leaman ×2 pour sténose non occlusive ou ×5 pour occlusion, modificateurs selon les règles de la Table 6 ESC/EACTS 2018.
- Affichage de la catégorie faible **0–22**, intermédiaire **23–32**, élevée **≥33**, mais **jamais** comme une indication automatisée de pontage ou PCI.
- Bloque l'état "complet" si données requises, dominance, côté coronaire non exploré, morphologie, examen pré-PCI ou validation lésionnelle manquent ; marque score **provisoire/incomplet** et liste les erreurs.
- Importe, **comme brouillon à vérifier**, les lésions de la version V19 : des noms de segments larges tels que « CX moyen » ne sont volontairement **pas** convertis en segments Leaman sans contrôle humain. Les diamètres manquants empêchent la complétude.
- Comparison chiffrée avec **un score obtenu par le calculateur officiel**, valeur fournie manuellement ; blocage du transfert si divergence, absence de relecture médicale ou dossier incomplet.
- Génération d'une **fiche Heart Team** avec le détail du calcul, date, parties à vérifier, scores concordants le cas échéant ; report explicite et contrôlé dans le plan coronaire et le champ Score.
- État **séparé entre les 22 patients fictifs** en mémoire volatile ; export de démonstration des fiches ; aucun envoi à un site tiers ni stockage clinique.

## 2. Important — portée médicale du calcul

Le moteur est une **implémentation indépendante, pédagogique et non certifiée** de la grille publiée. Ce n'est pas le calculateur officiel SYNTAX de syntaxscore.org, **ni un dispositif médical validé**. Il n'a pas été comparé sur un jeu de validation clinique externe. La concordance sur quelques scénarios unitaires ne prouve pas l'équivalence clinique à l'outil officiel. Il est donc **interdit de l'utiliser sur un vrai patient pour décider d'une stratégie de revascularisation** avant validation formelle.

Dans la pratique clinique, le score doit être **confirmé dans l'outil officiel** sur les images et discuté en Heart Team avec statut diabétique, FEVG, néphropathie, fragilité, risque opératoire STS/EuroSCORE, faisabilité de revascularisation complète, ischémie, symptomatologie, contexte de SCA et souhaits du patient. La valeur de SYNTAX I ne constitue jamais une indication automatique de pontage versus angioplastie.

**Aucune formule propriétaire ni interface officielle n'est copiée.** Le code indépendant est inspiré des informations publiées en accès public. Vérifier les licences/droits et les conditions d'exploitation de tout calculateur externe avant intégration commerciale.

## 3. Règles à valider avec les cliniciens

| Entrée | Calcul indépendant de démonstration |
|---|---|
| Dominance | pondérations droite/gauche de chaque segment |
| Sténose 50–99 % | somme des poids des segments atteints ×2 |
| Occlusion totale | poids du segment initial ×5 ; critères CTO détaillés |
| Trifurcation | +3 / +4 / +5 / +6 selon 1 / 2 / 3 / 4 segments malades |
| Bifurcation | +1 ou +2 selon Medina ; +1 si angle <70° |
| Ostiale, >20mm, thrombus | +1 chacun si confirmé |
| Tortuosité sévère, calcifications sévères | +2 chacun si confirmés |
| Maladie diffuse/petits vaisseaux | +1 par segment explicitement sélectionné (pas de double compte) |

**Cas limites à valider** : lésions sériées espacées de >3 diamètres, segments anatomiquement absents, dominante gauche avec CD non dominante, trifurcations et bifurcations complexes, CTO, thrombus de SCA, greffons et états post-pontage. Le module affiche un avertissement pour les superpositions non caractérisées.

## 4. Validation obligatoire avant clinique

1. Faire relire l'algorithme par deux cardiologues interventionnels, ligne par ligne et selon le tutoriel actuel **SYNTAX Score**.
2. Établir un **jeu de références externe d'au moins 30–50 angiogrammes anonymisés**, incluant les cas limites ; comparer chaque sous-score et le total aux résultats du calculateur officiel, avec protocole et traitement des écarts.
3. Vérifier le niveau réglementaire du logiciel d'aide à la décision, notamment les obligations de **logiciel dispositif médical / MDR (marquage CE si applicable)**, traçabilité, versioning algorithmique, tests, gestion des risques, maintenance et surveillance.
4. Concevoir stockage **AWS avec service certifié HDS dans le périmètre adéquat**, contrôle des accès, authentification des professionnels, sauvegardes, chiffrement, journal immuable de lecture/modification/validation et conformité RGPD.
5. Construire une identité d'examen stable (id, date, image source, opérateur), relier le score à **une coronarographie précise**, ne pas réutiliser un score ancien avec une anatomie modifiée ; conserver anciennes versions signées.
6. Importer les images DICOM (PACS) seulement dans l'environnement médical sécurisé et via procédures autorisées ; ne jamais les transmettre à un moteur de recherche généraliste ou à un outil tiers non contractuel.
7. Concevoir un test d'utilisabilité en Heart Team avec chirurgien, interventionnel et cardiologue clinicien. La comparaison et la validation doivent rester **humaines**.

## 5. Mise en ligne de démonstration

- `index.html` est autonome (HTML + JS/CSS intégrés) : publication possible en **démonstration privée**, sans base de données et sans données réelles.
- Choisir une URL de type `demo.cardiosoins.fr` **uniquement si configurée** dans le DNS et sécurisée en HTTPS ; cet accès n'existe pas automatiquement du fait de la réservation du domaine.
- Interdire la création de dossiers de vrais patients ou l'exposition publique de données personnelles ; utiliser uniquement le bouton **Exemple tri-tronculaire fictif**.
- La recherche Europe PMC de V20.1 reste une fonctionnalité indépendante, qui doit être testée dans l'environnement AWS et n'extrait pas les informations du dossier.
- Attention aux en-têtes **Content-Security-Policy** pour les multiples scripts inline historiques : pour la démonstration statique, vérifier le chargement ; pour la production, externaliser les scripts dans des fichiers et utiliser une CSP stricte.

## 6. Tests réalisés

- Chargement HTML complet / aucune erreur JavaScript fatale en scénarios contrôlés.
- Cas exemple : **IVA 6 + CX 11 + CD 1**, dominance droite, 50–99 % sur chaque lésion, morphologie explicitement négative : **7 + 3 + 2 = 12** points indépendants.
- Calcification sévère de l'IVA : +2 et remise en attente de relecture.
- CTO initiale IVA 6 (moignon, collatérales, ancienneté et secteurs distaux) : calcul progressif attendu 27,5 sur la cohorte fictive testée.
- Dominance gauche et bifurcation Medina 1,1,1 avec angle <70° : calcul vérifié sur scénario de test.
- Comparaison officielle et désactivation si valeur divergente ou données modifiées.
- Changement lit 1 → lit 2 → lit 1 : pas de transfert de lésions d'un patient fictif à l'autre.
- Réinitialisation de la fiche : module SYNTAX remis à zéro ; import V19 prudent et marquage incomplet.
- Affichage mobile 390 px : pas de débordement horizontal majeur détecté.

## 7. Références utiles

- **Site SYNTAX officiel (tutoriel/calculateur)** : https://syntaxscore.org/
- **Définitions et segments autorisés (officiel)** : https://syntaxscore.org/index.php/tutorial/definitions
- **ESC/EACTS 2018, guide de calcul SYNTAX Table 6** : https://academic.oup.com/view-large/570679233
- **ESC 2024, chronic coronary syndromes** : https://academic.oup.com/eurheartj/article/45/36/3415/7743115

Ne pas proposer ce moteur comme « validé pour PCI vs CABG » avant achèvement des étapes ci-dessus.
