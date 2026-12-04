# Prototype client V20.4 — référence uniquement

Fichiers fournis par le client (30 nov. 2026) pour la démonstration du **module SYNTAX I interactif** (arbre coronaire, lésion par lésion, fiche Heart Team), sans retirer l’agenda ni les autres fonctions de la V20.3.

- `index.html` — prototype monolithique V20.4
- `CardioSoins_V20_3_REFERENCE.html` — version antérieure pour comparaison / rollback
- `SPECIFICATIONS_SYNTAX_CODEX.md` — règles, validations et limites du moteur
- `LIRE_EN_PREMIER.md` / `NOTICE_WEBMASTER_AWS.md` / `TESTS_V20_4.md` — consignes webmaster et essais de démo
- `Apercu_SYNTAX.png` — capture illustrative

**Ne pas déployer** ce HTML comme application clinique. Le calculateur SYNTAX embarqué est **indépendant, pédagogique et non certifié** ; il ne remplace pas le calculateur officiel ni une discussion Heart Team.

Implémentation applicative prévue pour : `lib/clinical/syntax-i.ts`, UI rubrique coronaires (`clinical.syntax`), fiche `docs/regles/syntax-i.md` (ADR-057).
