/**
 * SYNTAX I — moteur indépendant pédagogique (CardioSoins V20.4).
 * Non certifié ; ne remplace pas syntaxscore.org ni une Heart Team.
 * Pondérations / modificateurs inspirés de ESC/EACTS 2018 Table 6 (accès public).
 */
import { calculated, type ScoreResult } from "./types";

export const SYNTAX_I_SOURCE = {
  id: "syntax-i",
  version: "0.1-independent",
} as const;

export const SYNTAX_OFFICIAL_URL = "https://syntaxscore.org/";

/** [id, label, weightDroite, weightGauche, territoire] */
export const SYNTAX_SEGMENTS = [
  ["5", "Tronc commun", 5, 6, "TC"],
  ["6", "IVA proximale", 3.5, 3.5, "IVA"],
  ["7", "IVA moyenne", 2.5, 2.5, "IVA"],
  ["8", "IVA apicale", 1, 1, "IVA"],
  ["9", "Diagonale 1", 1, 1, "IVA"],
  ["9a", "Diagonale additionnelle", 1, 1, "IVA"],
  ["10", "Diagonale 2", 0.5, 0.5, "IVA"],
  ["10a", "Diagonale additionnelle 2", 0.5, 0.5, "IVA"],
  ["11", "Circonflexe proximale", 1.5, 2.5, "CX"],
  ["12", "Ramus / branche intermédiaire", 1, 1, "CX"],
  ["12a", "Marginale a", 1, 1, "CX"],
  ["12b", "Marginale b", 1, 1, "CX"],
  ["13", "Circonflexe distale", 0.5, 1.5, "CX"],
  ["14", "Postérolatérale gauche", 0.5, 1, "CX"],
  ["14a", "Postérolatérale gauche a", 0.5, 1, "CX"],
  ["14b", "Postérolatérale gauche b", 0.5, 1, "CX"],
  ["15", "IVP issue de CX", 0, 1, "CX"],
  ["1", "CD proximale", 1, 0, "CD"],
  ["2", "CD moyenne", 1, 0, "CD"],
  ["3", "CD distale", 1, 0, "CD"],
  ["4", "IVP issue de CD", 1, 0, "CD"],
  ["16", "RVP CD", 0.5, 0, "CD"],
  ["16a", "RVP CD a", 0.5, 0, "CD"],
  ["16b", "RVP CD b", 0.5, 0, "CD"],
  ["16c", "RVP CD c", 0.5, 0, "CD"],
] as const;

export type SyntaxSegmentId = (typeof SYNTAX_SEGMENTS)[number][0];
export type SyntaxTerritory = (typeof SYNTAX_SEGMENTS)[number][4];

const SEGMENT_MAP = Object.fromEntries(SYNTAX_SEGMENTS.map((row) => [row[0], row])) as Record<
  SyntaxSegmentId,
  readonly [SyntaxSegmentId, string, number, number, SyntaxTerritory]
>;

export const SYNTAX_BIFURCATION_JUNCTIONS = [
  "5/6/11",
  "6/7/9",
  "7/8/10",
  "11/13/12a",
  "13/14/14a",
  "3/4/16",
  "13/14/15",
] as const;

export const SYNTAX_TRIFURCATION_JUNCTIONS = [
  "3/4/16/16a",
  "5/6/11/12",
  "11/12a/12b/13",
  "6/7/9/9a",
  "7/8/10/10a",
] as const;

export const SYNTAX_MEDINA = [
  "1,0,0",
  "0,1,0",
  "1,1,0",
  "1,1,1",
  "0,0,1",
  "1,0,1",
  "0,1,1",
] as const;

export type SyntaxYesNo = "" | "yes" | "no";
export type SyntaxDominance = "" | "R" | "L";
export type SyntaxGrade = "" | "stenosis" | "occlusion";
export type SyntaxContext = "" | "stable" | "acs" | "other";

export const SYNTAX_MORPH_KEYS = [
  "ostial",
  "tort",
  "long",
  "calc",
  "thromb",
  "diffuse",
  "bif",
  "trif",
] as const;

export type SyntaxMorphKey = (typeof SYNTAX_MORPH_KEYS)[number];

export const SYNTAX_MORPH_LABELS: Record<SyntaxMorphKey, string> = {
  ostial: "Aorto-ostiale",
  tort: "Tortuosité sévère",
  long: "Longueur >20 mm",
  calc: "Calcification sévère",
  thromb: "Thrombus",
  diffuse: "Maladie diffuse",
  bif: "Bifurcation",
  trif: "Trifurcation",
};

export type SyntaxLesion = {
  id: string;
  segments: string[];
  grade: SyntaxGrade;
  diam: string;
  bif: SyntaxYesNo;
  bifJunction: string;
  medina: string;
  angle: SyntaxYesNo;
  trif: SyntaxYesNo;
  trifJunction: string;
  trifCount: string;
  ostial: SyntaxYesNo;
  tort: SyntaxYesNo;
  long: SyntaxYesNo;
  calc: SyntaxYesNo;
  thromb: SyntaxYesNo;
  diffuse: SyntaxYesNo;
  diffuseSegments: string[];
  ctoAge: "" | "old" | "recent";
  ctoBlunt: SyntaxYesNo;
  ctoBridge: SyntaxYesNo;
  ctoInvisible: string;
  ctoBranch: "" | "0" | "1";
  reviewed: boolean;
  notes: string;
  importHint: string;
  serialApart: "" | "yes" | "no";
};

export type SyntaxIInput = {
  version: typeof SYNTAX_I_SOURCE.version;
  dom: SyntaxDominance;
  date: string;
  context: SyntaxContext;
  left: boolean;
  right: boolean;
  baseline: boolean;
  none: boolean;
  lesions: SyntaxLesion[];
  official: string;
  reviewer: string;
  officialConfirm: boolean;
  report: string;
  /** Date coronarographie liée (optionnel) — discordance → incomplet. */
  linkedExamDate?: string | null;
};

export type SyntaxLesionRow = {
  label: string;
  segments: string;
  base: number;
  bonus: number;
  total: number;
  notes: string;
  missing: number;
};

export type SyntaxIComputation = {
  total: number;
  rows: SyntaxLesionRow[];
  errors: string[];
  complete: boolean;
  /** Complexité anatomique documentaire — jamais une indication thérapeutique. */
  category: "faible (0–22)" | "intermédiaire (23–32)" | "élevée (≥33)";
  eligible: number;
  officialMatch: boolean;
  canTransfer: boolean;
};

export const SYNTAX_SEGMENT_COORDS: Record<string, [number, number]> = {
  "5": [100, 42],
  "6": [89, 103],
  "7": [72, 165],
  "8": [61, 235],
  "9": [124, 137],
  "9a": [151, 172],
  "10": [113, 207],
  "10a": [144, 239],
  "11": [175, 97],
  "12": [225, 104],
  "12a": [230, 145],
  "12b": [247, 194],
  "13": [195, 210],
  "14": [242, 260],
  "14a": [271, 288],
  "14b": [300, 316],
  "15": [222, 315],
  "1": [430, 55],
  "2": [437, 129],
  "3": [427, 209],
  "4": [365, 280],
  "16": [487, 258],
  "16a": [517, 285],
  "16b": [529, 319],
  "16c": [483, 325],
};

export function emptySyntaxLesion(id?: string): SyntaxLesion {
  return {
    id: id ?? `lesion-${Math.random().toString(36).slice(2, 10)}`,
    segments: [],
    grade: "",
    diam: "",
    bif: "",
    bifJunction: "",
    medina: "",
    angle: "",
    trif: "",
    trifJunction: "",
    trifCount: "",
    ostial: "",
    tort: "",
    long: "",
    calc: "",
    thromb: "",
    diffuse: "",
    diffuseSegments: [],
    ctoAge: "",
    ctoBlunt: "",
    ctoBridge: "",
    ctoInvisible: "",
    ctoBranch: "",
    reviewed: false,
    notes: "",
    importHint: "",
    serialApart: "",
  };
}

export function emptySyntaxIInput(): SyntaxIInput {
  return {
    version: SYNTAX_I_SOURCE.version,
    dom: "",
    date: "",
    context: "",
    left: false,
    right: false,
    baseline: false,
    none: false,
    lesions: [],
    official: "",
    reviewer: "",
    officialConfirm: false,
    report: "",
    linkedExamDate: null,
  };
}

/** Exemple pédagogique tri-tronculaire (TESTS_V20_4) : 7 + 3 + 2 = 12. */
export function createDemoTriTrunkInput(): SyntaxIInput {
  const base = emptySyntaxIInput();
  base.dom = "R";
  base.date = "2026-11-30";
  base.context = "stable";
  base.left = true;
  base.right = true;
  base.baseline = true;
  for (const [seg, diam] of [
    ["6", "3.2"],
    ["11", "2.8"],
    ["1", "3.5"],
  ] as const) {
    const l = emptySyntaxLesion();
    l.segments = [seg];
    l.grade = "stenosis";
    l.diam = diam;
    for (const k of SYNTAX_MORPH_KEYS) l[k] = "no";
    l.reviewed = true;
    base.lesions.push(l);
  }
  return base;
}

export function segmentWeight(seg: string, dom: SyntaxDominance): number {
  const row = SEGMENT_MAP[seg as SyntaxSegmentId];
  if (!row || (dom !== "R" && dom !== "L")) return 0;
  return dom === "R" ? row[2] : row[3];
}

export function segmentLabel(seg: string): string {
  return SEGMENT_MAP[seg as SyntaxSegmentId]?.[1] ?? seg;
}

function missingForLesion(l: SyntaxLesion, n: number): string[] {
  const err: string[] = [];
  const add = (s: string) => err.push(`L${n} : ${s}`);

  if (!Array.isArray(l.segments) || !l.segments.length) add("aucun segment sélectionné");
  if (!l.grade) add("sténose 50–99 % / occlusion totale à choisir");
  const d = Number(l.diam);
  if (!l.diam || !Number.isFinite(d) || d < 1.5 || d > 10) {
    add("diamètre de référence ≥1,5 mm requis");
  }
  for (const k of SYNTAX_MORPH_KEYS) {
    if (l[k] !== "yes" && l[k] !== "no") add(`${SYNTAX_MORPH_LABELS[k]} non évaluée`);
  }
  if (l.bif === "yes") {
    if (!(SYNTAX_BIFURCATION_JUNCTIONS as readonly string[]).includes(l.bifJunction)) {
      add("jonction de bifurcation manquante");
    } else if (!l.segments.some((s) => l.bifJunction.split("/").includes(s))) {
      add("jonction bifurcation non concordante avec les segments");
    }
    if (!(SYNTAX_MEDINA as readonly string[]).includes(l.medina)) {
      add("Medina non renseigné");
    }
    if (l.angle !== "yes" && l.angle !== "no") add("angle <70° non évalué");
  }
  if (l.trif === "yes") {
    if (!(SYNTAX_TRIFURCATION_JUNCTIONS as readonly string[]).includes(l.trifJunction)) {
      add("jonction trifurcation manquante");
    } else if (!l.segments.some((s) => l.trifJunction.split("/").includes(s))) {
      add("jonction trifurcation non concordante");
    }
    if (!["1", "2", "3", "4"].includes(l.trifCount)) {
      add("nombre de segments à la trifurcation manquant");
    }
  }
  if (l.bif === "yes" && l.trif === "yes") {
    add("bifurcation et trifurcation simultanées : validation indépendante nécessaire");
  }
  if (l.grade === "occlusion") {
    if (l.segments.length !== 1) add("occlusion totale : ne sélectionner que le segment initial");
    if (l.ctoAge !== "old" && l.ctoAge !== "recent") add("ancienneté occlusion non renseignée");
    if (l.ctoBlunt !== "yes" && l.ctoBlunt !== "no") add("moignon non évalué");
    if (l.ctoBridge !== "yes" && l.ctoBridge !== "no") {
      add("collatérales pontantes non évaluées");
    }
    if (
      l.ctoInvisible === "" ||
      !Number.isInteger(Number(l.ctoInvisible)) ||
      Number(l.ctoInvisible) > 12 ||
      Number(l.ctoInvisible) < 0
    ) {
      add("segments distaux invisibles non renseignés");
    }
    if (l.ctoBranch !== "0" && l.ctoBranch !== "1") {
      add("branche latérale à l’occlusion non évaluée");
    }
    if (l.diffuse === "yes") add("diffuse / petits vaisseaux ne doit pas être scorée sur une CTO");
  }
  if (l.diffuse === "yes" && (!l.diffuseSegments || !l.diffuseSegments.length)) {
    add("segments atteints de maladie diffuse non précisés");
  }
  if (!l.reviewed) add("lésion non relue sur images");
  return err;
}

function complexityCategory(total: number): SyntaxIComputation["category"] {
  if (total <= 22) return "faible (0–22)";
  if (total <= 32) return "intermédiaire (23–32)";
  return "élevée (≥33)";
}

export function computeSyntaxI(input: SyntaxIInput): SyntaxIComputation {
  const errors: string[] = [];
  const rows: SyntaxLesionRow[] = [];
  let total = 0;
  let eligible = 0;

  if (!input.dom) errors.push("Dominance droite ou gauche non renseignée");
  if (!input.date) errors.push("Date index non renseignée");
  if (!input.context) errors.push("Contexte coronaire non renseigné");
  if (!input.left || !input.right) {
    errors.push("Les deux arbres coronaires doivent être examinés et confirmés");
  }
  if (!input.baseline) errors.push("Anatomie pré-PCI non confirmée");
  if (input.linkedExamDate && input.date && input.linkedExamDate !== input.date) {
    errors.push("La date du module SYNTAX ne concorde pas avec celle de la coronarographie liée");
  }
  if (!input.lesions.length && !input.none) {
    errors.push(
      "Aucune lésion renseignée : confirmer explicitement leur absence ou saisir des lésions",
    );
  }
  if (input.lesions.length && input.none) {
    errors.push("Absence de sténose déclarée malgré les lésions saisies");
  }

  const diffuseUsed = new Set<string>();
  const normalUsed = new Set<string>();

  input.lesions.forEach((l, i) => {
    const miss = missingForLesion(l, i + 1);
    errors.push(...miss);
    const weight = l.segments.reduce((s, n) => s + segmentWeight(n, input.dom), 0);
    const mult = l.grade === "occlusion" ? 5 : l.grade === "stenosis" ? 2 : 0;
    const core = weight * mult;
    let extras = 0;
    const detail: string[] = [];

    if (l.grade === "occlusion") {
      if (l.ctoAge === "old") {
        extras += 1;
        detail.push("CTO ancienne/inconnue +1");
      }
      if (l.ctoBlunt === "yes") {
        extras += 1;
        detail.push("moignon +1");
      }
      if (l.ctoBridge === "yes") {
        extras += 1;
        detail.push("pontage collatéral +1");
      }
      if (l.ctoInvisible !== "" && Number.isFinite(Number(l.ctoInvisible))) {
        extras += Number(l.ctoInvisible);
        detail.push(`segments invisibles +${l.ctoInvisible}`);
      }
      if (l.ctoBranch === "1") {
        extras += 1;
        detail.push("branche latérale +1");
      }
    }
    if (l.bif === "yes" && l.medina) {
      const basic = ["1,0,0", "0,1,0", "1,1,0"].includes(l.medina) ? 1 : 2;
      extras += basic;
      detail.push(`bifurcation +${basic}`);
      if (l.angle === "yes") {
        extras += 1;
        detail.push("angle <70° +1");
      }
    }
    if (l.trif === "yes" && l.trifCount) {
      const p = Number(l.trifCount) + 2;
      extras += p;
      detail.push(`trifurcation +${p}`);
    }
    for (const [k, p] of [
      ["ostial", 1],
      ["tort", 2],
      ["long", 1],
      ["calc", 2],
      ["thromb", 1],
    ] as const) {
      if (l[k] === "yes") {
        extras += p;
        detail.push(`${SYNTAX_MORPH_LABELS[k]} +${p}`);
      }
    }
    if (l.diffuse === "yes" && l.grade !== "occlusion") {
      for (const s of l.diffuseSegments || []) {
        if (!diffuseUsed.has(s)) {
          diffuseUsed.add(s);
          extras += 1;
          detail.push(`diffus ${s} +1`);
        } else {
          errors.push(
            `Segment diffus ${s} compté dans plusieurs lésions : préciser son attribution`,
          );
        }
      }
    }
    const dup = l.segments.filter((s) => normalUsed.has(s));
    if (dup.length && l.serialApart !== "yes") {
      errors.push(
        `Segment(s) ${dup.join(", ")} réutilisé(s) : confirmer une distance >3 diamètres entre deux lésions distinctes ou les fusionner`,
      );
    }
    l.segments.forEach((s) => normalUsed.add(s));
    const sum = Math.round((core + extras) * 10) / 10;
    total += sum;
    if (!miss.length) eligible += 1;
    rows.push({
      label: `Lésion ${i + 1}`,
      segments: l.segments.join(" + ") || "—",
      base: core,
      bonus: extras,
      total: sum,
      notes: detail.join(" ; "),
      missing: miss.length,
    });
  });

  total = Math.round(total * 10) / 10;
  const complete = errors.length === 0;
  const off = input.official === "" ? null : Number(input.official);
  const officialMatch =
    off !== null && Number.isFinite(off) && complete && Math.abs(total - off) < 0.01;
  const canTransfer = officialMatch && input.officialConfirm && input.reviewer.trim().length > 0;

  return {
    total,
    rows,
    errors,
    complete,
    category: complexityCategory(total),
    eligible,
    officialMatch,
    canTransfer,
  };
}

export function syntaxIToScoreResult(computation: SyntaxIComputation): ScoreResult {
  const rationale = [
    `SYNTAX I indépendant ${computation.complete ? "grille remplie" : "provisoire / incomplet"} : ${computation.total} points.`,
    `Complexité anatomique documentaire : ${computation.category}.`,
    "Aide à la documentation — moteur non certifié ; à confronter au calculateur officiel et à la Heart Team.",
    "Le seul SYNTAX I ne choisit pas PCI ou pontage.",
  ];
  if (!computation.complete) {
    return {
      status: "incomplet",
      value: null,
      range: computation.rows.length
        ? { min: computation.total, max: computation.total }
        : undefined,
      rationale,
      missingInputs: computation.errors.slice(0, 40),
      warnings: [
        "Comparaison au calculateur officiel obligatoire avant toute discussion thérapeutique.",
      ],
      source: SYNTAX_I_SOURCE,
    };
  }
  return calculated(computation.total, rationale, SYNTAX_I_SOURCE);
}

export function buildHeartTeamDraft(input: SyntaxIInput, computation: SyntaxIComputation): string {
  const lines = [
    "CARDIOSOINS — FICHE SYNTAX I (NON SIGNÉE / NON CERTIFIÉE)",
    `Date index : ${input.date || "non renseignée"} · Dominance : ${
      input.dom === "R" ? "droite" : input.dom === "L" ? "gauche" : "non renseignée"
    }`,
    `Arbres examinés : gauche ${input.left ? "oui" : "non"} / droit ${input.right ? "oui" : "non"} · pré-PCI ${input.baseline ? "oui" : "non"}`,
    `SYNTAX I indépendant : ${computation.total.toFixed(1)} points ${
      computation.complete ? "(grille complète mais non certifiée)" : "(PROVISOIRE / INCOMPLET)"
    }`,
  ];
  for (const r of computation.rows) {
    lines.push(
      `${r.label} : segments ${r.segments}, base ${r.base}, modificateurs ${r.bonus}, total ${r.total}; ${r.notes || "pas de modificateur déclaré"}.`,
    );
  }
  if (computation.errors.length) {
    lines.push(`Données à compléter : ${computation.errors.join(" | ")}`);
  }
  lines.push(
    `Score calculateur officiel : ${input.official || "non renseigné"} ; relecteur : ${input.reviewer || "non renseigné"} ; vérification : ${input.officialConfirm ? "déclarée" : "absente"}.`,
  );
  lines.push(
    "Heart Team : confronter lésions, diabète, FEVG, fonction rénale, fragilité, risque opératoire (STS/EuroSCORE), possibilité de revascularisation complète, préférence du patient et stratégie selon recommandations. Le seul SYNTAX I ne choisit pas PCI ou pontage.",
  );
  lines.push(
    "Document pédagogique non signé. Vérification du calcul officiel et validation clinique obligatoires.",
  );
  return lines.join("\n");
}

export function officialComparisonMessage(
  input: SyntaxIInput,
  computation: SyntaxIComputation,
): string {
  const off = input.official === "" ? null : Number(input.official);
  if (off === null) {
    return "Aucun score officiel renseigné. Utiliser le calculateur de référence avant toute discussion thérapeutique.";
  }
  if (!Number.isFinite(off) || off < 0) return "Score officiel invalide.";
  if (!computation.complete) {
    return `Référence externe déclarée : ${off}. Comparaison suspendue car la saisie indépendante est incomplète.`;
  }
  if (computation.officialMatch) {
    return `Concordance numérique : résultat indépendant ${computation.total.toFixed(1)} = référence externe ${off.toFixed(1)}. Une concordance ne remplace pas la relecture anatomique.`;
  }
  return `Discordance : calcul indépendant ${computation.total.toFixed(1)} contre score externe ${off.toFixed(1)} (écart ${(computation.total - off).toFixed(1)}). Revérifier les images et chaque modificateur.`;
}
