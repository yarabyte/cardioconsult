import { describe, expect, it } from "vitest";
import {
  buildHeartTeamDraft,
  computeSyntaxI,
  createDemoTriTrunkInput,
  emptySyntaxIInput,
  emptySyntaxLesion,
  segmentWeight,
  syntaxIToScoreResult,
  type SyntaxLesion,
} from "./syntax-i";

const FORBIDDEN = /\b(indication\s+chirurgicale|diagnostic\s+confirmé|traitement\s+recommandé)\b/i;

function completeMorph(l: SyntaxLesion, overrides: Partial<SyntaxLesion> = {}): SyntaxLesion {
  return {
    ...l,
    grade: "stenosis",
    diam: "3.0",
    ostial: "no",
    tort: "no",
    long: "no",
    calc: "no",
    thromb: "no",
    diffuse: "no",
    bif: "no",
    trif: "no",
    reviewed: true,
    ...overrides,
  };
}

describe("SYNTAX I — pondérations", () => {
  it("pondère IVA prox 3.5 et CX prox selon dominance", () => {
    expect(segmentWeight("6", "R")).toBe(3.5);
    expect(segmentWeight("11", "R")).toBe(1.5);
    expect(segmentWeight("11", "L")).toBe(2.5);
    expect(segmentWeight("1", "R")).toBe(1);
    expect(segmentWeight("1", "L")).toBe(0);
  });
});

describe("SYNTAX I — scénarios V20.4", () => {
  it("exemple tri-tronculaire fictif → 12 points", () => {
    const input = createDemoTriTrunkInput();
    const r = computeSyntaxI(input);
    expect(r.complete).toBe(true);
    expect(r.total).toBe(12);
    expect(r.rows.map((x) => x.total)).toEqual([7, 3, 2]);
    expect(r.category).toBe("faible (0–22)");
  });

  it("calcification sévère IVA 6 → +2 et invalidation complétude si non revue", () => {
    const input = createDemoTriTrunkInput();
    input.lesions[0]!.calc = "yes";
    input.lesions[0]!.reviewed = false;
    const incomplete = computeSyntaxI(input);
    expect(incomplete.complete).toBe(false);
    expect(incomplete.errors.some((e) => /non relue/i.test(e))).toBe(true);

    input.lesions[0]!.reviewed = true;
    const r = computeSyntaxI(input);
    expect(r.complete).toBe(true);
    expect(r.total).toBe(14);
    expect(r.rows[0]!.bonus).toBe(2);
  });

  it("CTO IVA proximale avec critères → 27,5 avec deux autres lésions (TESTS_V20_4)", () => {
    const input = createDemoTriTrunkInput();
    const cto = completeMorph(emptySyntaxLesion(), {
      segments: ["6"],
      grade: "occlusion",
      diam: "3.2",
      ctoAge: "old",
      ctoBlunt: "yes",
      ctoBridge: "yes",
      ctoInvisible: "1",
      ctoBranch: "1",
    });
    // Remplace la lésion IVA sténose par CTO ; conserve CX + CD
    input.lesions = [cto, input.lesions[1]!, input.lesions[2]!];
    const r = computeSyntaxI(input);
    // Base IVA 6 : 3.5×5 = 17.5 ; CTO extras : +1+1+1+1+1 = 5 → 22.5 ; + CX 3 + CD 2 = 27.5
    expect(r.rows[0]!.base).toBe(17.5);
    expect(r.rows[0]!.bonus).toBe(5);
    expect(r.rows[0]!.total).toBe(22.5);
    expect(r.total).toBe(27.5);
  });

  it("dominance gauche + bifurcation Medina 1,1,1 angle <70°", () => {
    const input = emptySyntaxIInput();
    input.dom = "L";
    input.date = "2026-11-30";
    input.context = "stable";
    input.left = true;
    input.right = true;
    input.baseline = true;
    const l = completeMorph(emptySyntaxLesion(), {
      segments: ["6", "7", "9"],
      bif: "yes",
      bifJunction: "6/7/9",
      medina: "1,1,1",
      angle: "yes",
    });
    input.lesions = [l];
    const r = computeSyntaxI(input);
    // poids 3.5+2.5+1 = 7 ×2 = 14 ; bif +2 ; angle +1 → 17
    expect(r.rows[0]!.base).toBe(14);
    expect(r.rows[0]!.bonus).toBe(3);
    expect(r.total).toBe(17);
    expect(r.complete).toBe(true);
  });

  it("données manquantes → incomplet", () => {
    const input = emptySyntaxIInput();
    input.lesions = [emptySyntaxLesion()];
    const r = computeSyntaxI(input);
    expect(r.complete).toBe(false);
    expect(r.errors.length).toBeGreaterThan(0);
    const score = syntaxIToScoreResult(r);
    expect(score.status).toBe("incomplet");
    expect(score.value).toBeNull();
  });

  it("comparaison officielle : concordance et discordance", () => {
    const input = createDemoTriTrunkInput();
    input.official = "12";
    input.officialConfirm = true;
    input.reviewer = "Dr Démo";
    let r = computeSyntaxI(input);
    expect(r.officialMatch).toBe(true);
    expect(r.canTransfer).toBe(true);

    input.official = "15";
    r = computeSyntaxI(input);
    expect(r.officialMatch).toBe(false);
    expect(r.canTransfer).toBe(false);
  });

  it("fiche Heart Team sans libellés décisionnels interdits", () => {
    const input = createDemoTriTrunkInput();
    const r = computeSyntaxI(input);
    const text = buildHeartTeamDraft(input, r);
    expect(text).not.toMatch(FORBIDDEN);
    expect(text).not.toMatch(/\bindication\b/i);
    expect(text).toMatch(/Heart Team/i);
    const score = syntaxIToScoreResult(r);
    expect(score.rationale.join(" ")).not.toMatch(FORBIDDEN);
    expect(score.rationale.join(" ")).not.toMatch(/\bindication\b/i);
  });

  it("pas d’état collant : clear → zéro lésion", () => {
    let input = createDemoTriTrunkInput();
    expect(computeSyntaxI(input).total).toBe(12);
    input = emptySyntaxIInput();
    const r = computeSyntaxI(input);
    expect(r.rows).toHaveLength(0);
    expect(r.complete).toBe(false);
  });
});
