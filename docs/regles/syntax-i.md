# SYNTAX I (moteur indépendant)

## Objectif

Documenter une complexité anatomique coronaire à partir de lésions ≥ 50 % et des modificateurs publiés (grille SYNTAX I), comme **aide à la documentation**. Ce n’est **pas** le calculateur officiel et cela ne choisit pas PCI ou pontage.

## Population

Patients avec coronarographie (ou équivalent anatomique) documentée, anatomie **pré-PCI**, dominance droite ou gauche (pas de codominance pour le score historique).

## Entrées / unités

- Dominance `R` | `L`
- Date d’examen index
- Contexte (stable / SCA / autre)
- Confirmation des deux arbres examinés et anatomie pré-PCI
- Lésions : segments Leaman, sténose 50–99 % ou occlusion 100 %, diamètre de référence ≥ 1,5 mm
- Morphologie Oui/Non : bifurcation (Medina, angle <70°), trifurcation, aorto-ostiale, tortuosité sévère, longueur >20 mm, calcifications sévères, thrombus, maladie diffuse
- Occlusion : ancienneté, moignon, collatérales pontantes, segments invisibles, branche latérale
- Score obtenu sur le calculateur **officiel** (comparaison manuelle) + relecteur

## Formule (démonstration indépendante)

- Sténose 50–99 % : somme des poids de segments × 2
- Occlusion totale : poids du segment initial × 5 + critères CTO
- Modificateurs : trifurcation +3…+6 ; bifurcation +1/+2 (+1 si angle <70°) ; ostiale/longueur/thrombus +1 ; tortuosité/calcifications +2 ; diffus +1 par segment
- Bandes documentaires : 0–22 / 23–32 / ≥ 33 — **jamais** comme indication thérapeutique

## Complétude

`status: incomplet` tant qu’une entrée requise, une morphologie « non évaluée », la dominance, l’examen des deux arbres, le pré-PCI ou la relecture lésionnelle manquent. Transfert vers la rubrique Scores uniquement si grille complète **et** concordance avec le score officiel **et** confirmation du médecin.

## Source

- ESC/EACTS 2018, Table 6 (calcul SYNTAX) — accès public
- Tutoriel / calculateur officiel : https://syntaxscore.org/
- Pack client CardioSoins V20.4

## Version

`0.1-independent` (`syntax-i`)

## Limites

Moteur pédagogique **non certifié**, non validé sur un jeu clinique externe. Interdit pour décision de revascularisation avant validation clinique, revue MDR éventuelle et comparaison systématique à l’outil officiel.

## Validation clinique

À remplir par un cardiologue interventionnel (ligne à ligne vs tutoriel SYNTAX ; jeu de référence 30–50 angiogrammes anonymisés).
