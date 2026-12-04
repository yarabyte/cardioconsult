"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  buildHeartTeamDraft,
  computeSyntaxI,
  createDemoTriTrunkInput,
  emptySyntaxIInput,
  emptySyntaxLesion,
  officialComparisonMessage,
  segmentLabel,
  segmentWeight,
  SYNTAX_BIFURCATION_JUNCTIONS,
  SYNTAX_I_SOURCE,
  SYNTAX_MEDINA,
  SYNTAX_MORPH_KEYS,
  SYNTAX_MORPH_LABELS,
  SYNTAX_OFFICIAL_URL,
  SYNTAX_SEGMENT_COORDS,
  SYNTAX_SEGMENTS,
  SYNTAX_TRIFURCATION_JUNCTIONS,
  syntaxIToScoreResult,
  type SyntaxIInput,
  type SyntaxLesion,
  type SyntaxYesNo,
} from "@/lib/clinical/syntax-i";
import { saveEncounterScoreAction } from "@/server/actions/scores";

const YN: { value: SyntaxYesNo; label: string }[] = [
  { value: "", label: "— Non évalué —" },
  { value: "yes", label: "Oui" },
  { value: "no", label: "Non" },
];

type Props = {
  encounterId: string;
  value: SyntaxIInput | null;
  readOnly?: boolean;
  onChange: (next: SyntaxIInput) => void;
};

function ensure(value: SyntaxIInput | null): SyntaxIInput {
  return value ?? emptySyntaxIInput();
}

export function SyntaxIPanel({ encounterId, value, readOnly = false, onChange }: Props) {
  const state = ensure(value);
  const [active, setActive] = useState(0);
  const computation = useMemo(() => computeSyntaxI(state), [state]);
  const activeLesion = state.lesions[active] ?? null;

  function commit(next: SyntaxIInput, invalidateOfficial = true) {
    const patched = { ...next };
    if (invalidateOfficial) {
      patched.officialConfirm = false;
    }
    onChange(patched);
  }

  function updateRoot<K extends keyof SyntaxIInput>(
    key: K,
    val: SyntaxIInput[K],
    invalidate = true,
  ) {
    commit({ ...state, [key]: val }, invalidate && key !== "report" && key !== "reviewer");
  }

  function updateLesion(patch: Partial<SyntaxLesion>) {
    if (!activeLesion) return;
    const lesions = state.lesions.map((l, i) =>
      i === active
        ? {
            ...l,
            ...patch,
            reviewed: patch.reviewed !== undefined ? patch.reviewed : false,
          }
        : l,
    );
    commit({ ...state, lesions, none: false });
  }

  function toggleSegment(seg: string) {
    if (!activeLesion || readOnly) return;
    const segments = activeLesion.segments.includes(seg)
      ? activeLesion.segments.filter((s) => s !== seg)
      : [...activeLesion.segments, seg];
    updateLesion({ segments });
  }

  function addLesion() {
    if (state.lesions.length >= 35) {
      toast.error("35 lésions maximum");
      return;
    }
    const lesions = [...state.lesions, emptySyntaxLesion()];
    setActive(lesions.length - 1);
    commit({ ...state, lesions, none: false });
  }

  function removeActive() {
    if (!activeLesion) return;
    if (!window.confirm("Supprimer cette lésion ?")) return;
    const lesions = state.lesions.filter((_, i) => i !== active);
    setActive(Math.max(0, active - 1));
    commit({ ...state, lesions });
  }

  function loadDemo() {
    if (
      state.lesions.length &&
      !window.confirm("Remplacer par l’exemple tri-tronculaire fictif ?")
    ) {
      return;
    }
    const demo = createDemoTriTrunkInput();
    setActive(0);
    onChange(demo);
  }

  function clearAll() {
    if (!window.confirm("Effacer le module SYNTAX de cette consultation ?")) return;
    setActive(0);
    onChange(emptySyntaxIInput());
  }

  function prepareReport() {
    const report = buildHeartTeamDraft(state, computation);
    commit({ ...state, report }, false);
  }

  async function transferOfficial() {
    if (!computation.canTransfer) {
      toast.error("Revue et concordance avec le score officiel nécessaires.");
      return;
    }
    const official = Number(state.official);
    const result = {
      ...syntaxIToScoreResult(computation),
      status: "saisi_externe" as const,
      value: official,
      rationale: [
        `SYNTAX I saisi depuis le calculateur officiel : ${official} points.`,
        `Concordance avec le moteur indépendant (${SYNTAX_I_SOURCE.version}) : ${computation.total} points.`,
        `Relecteur : ${state.reviewer}.`,
        `Calculateur de référence : ${SYNTAX_OFFICIAL_URL}`,
        "Aide à la documentation — à valider cliniquement. Le seul SYNTAX I ne choisit pas PCI ou pontage.",
      ],
      missingInputs: [],
      source: { id: "SYNTAX I", version: "external" },
    };
    const r = await saveEncounterScoreAction({
      encounterId,
      kind: "external:SYNTAX I",
      inputs: {
        official,
        independentTotal: computation.total,
        reviewer: state.reviewer,
        dominance: state.dom,
        examDate: state.date,
        lesions: state.lesions.map((l) => ({
          segments: l.segments,
          grade: l.grade,
          diam: l.diam,
        })),
      },
      result,
    });
    if (!r.ok) {
      toast.error(r.error ?? "Enregistrement impossible");
      return;
    }
    toast.success("Score officiel reporté dans la rubrique Scores");
  }

  const chosen = new Set(activeLesion?.segments ?? []);
  const used = new Set(state.lesions.flatMap((l) => l.segments));

  return (
    <section className="space-y-4 rounded-xl border-2 border-[#bdd2ef] bg-white p-4">
      <div>
        <h3 className="text-base font-extrabold text-[#12366d]">
          SYNTAX I interactif — arbre coronaire, lésion par lésion
        </h3>
        <p className="mt-1 text-xs text-[#52627F]">
          Module pédagogique indépendant (V20.4) — non certifié.
        </p>
      </div>

      <Alert className="border-[#efcfaf] bg-[#fff8e6]">
        <AlertTitle>Calcul anatomique indépendant — non certifié</AlertTitle>
        <AlertDescription>
          Ce modèle reprend les règles publiées du SYNTAX I, mais n’est pas le calculateur officiel.
          Ne pas décider seul PCI vs pontage avec ce résultat. Comparer systématiquement avec{" "}
          <a
            href={SYNTAX_OFFICIAL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#174ea6] underline"
          >
            syntaxscore.org
          </a>
          .
        </AlertDescription>
      </Alert>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1">
          <Label htmlFor="syntax-date">Date de la coronarographie index</Label>
          <Input
            id="syntax-date"
            type="date"
            disabled={readOnly}
            value={state.date}
            onChange={(e) => updateRoot("date", e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="syntax-dom">Dominance pour SYNTAX I</Label>
          <select
            id="syntax-dom"
            className="border-input flex h-9 w-full rounded-md border bg-transparent px-3 text-sm"
            disabled={readOnly}
            value={state.dom}
            onChange={(e) => updateRoot("dom", e.target.value as SyntaxIInput["dom"])}
          >
            <option value="">— Choisir —</option>
            <option value="R">Droite</option>
            <option value="L">Gauche</option>
          </select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="syntax-context">Contexte coronarien</Label>
          <select
            id="syntax-context"
            className="border-input flex h-9 w-full rounded-md border bg-transparent px-3 text-sm"
            disabled={readOnly}
            value={state.context}
            onChange={(e) => updateRoot("context", e.target.value as SyntaxIInput["context"])}
          >
            <option value="">— Choisir —</option>
            <option value="stable">Syndrome coronarien chronique</option>
            <option value="acs">SCA (score pré-intervention index)</option>
            <option value="other">Autre / à détailler</option>
          </select>
        </div>
      </div>

      <div className="space-y-2 text-sm">
        {(
          [
            ["left", "J'ai examiné l'ensemble de la coronaire gauche."],
            ["right", "J'ai examiné l'ensemble de la coronaire droite."],
            ["baseline", "Les lésions décrivent l'anatomie avant une angioplastie éventuelle."],
            ["none", "Aucun rétrécissement ≥50 % identifié sur les deux arbres."],
          ] as const
        ).map(([key, label]) => (
          <label key={key} className="flex items-start gap-2">
            <Checkbox
              checked={state[key]}
              disabled={readOnly}
              onCheckedChange={(c) => updateRoot(key, c === true)}
            />
            <span>{label}</span>
          </label>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" disabled={readOnly} onClick={addLesion}>
          + Nouvelle lésion
        </Button>
        <Button type="button" size="sm" variant="secondary" disabled={readOnly} onClick={loadDemo}>
          Exemple tri-tronculaire fictif
        </Button>
        <Button
          type="button"
          size="sm"
          variant="destructive"
          disabled={readOnly}
          onClick={clearAll}
        >
          Effacer SYNTAX
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3 rounded-lg border border-[#d9e3f0] bg-[#f9fbfe] p-3">
          <h4 className="text-sm font-bold text-[#234266]">Schéma segmentaire</h4>
          <svg
            className="h-auto max-h-[360px] w-full"
            viewBox="0 0 555 360"
            role="img"
            aria-label="Schéma schématique des arbres coronaires segmentés"
          >
            <text x="80" y="19" fill="#204369" fontSize="13" fontWeight="bold">
              Coronaire gauche
            </text>
            <text x="416" y="19" fill="#204369" fontSize="13" fontWeight="bold">
              Coronaire droite
            </text>
            {SYNTAX_SEGMENTS.map(([id, label]) => {
              const p = SYNTAX_SEGMENT_COORDS[id];
              if (!p) return null;
              const isChosen = chosen.has(id);
              const isUsed = used.has(id) && !isChosen;
              return (
                <g
                  key={id}
                  role="button"
                  tabIndex={readOnly ? -1 : 0}
                  aria-label={`Segment ${id} ${label}, pondération ${segmentWeight(id, state.dom) || 0}`}
                  aria-pressed={isChosen}
                  className="cursor-pointer outline-none"
                  onClick={() => toggleSegment(id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      toggleSegment(id);
                    }
                  }}
                >
                  <circle
                    cx={p[0]}
                    cy={p[1]}
                    r={13}
                    fill={isChosen ? "#174ea6" : isUsed ? "#f4d0b9" : "#edf3fa"}
                    stroke={isChosen ? "#ffb64f" : "#fff"}
                    strokeWidth={isChosen ? 3 : 2}
                  />
                  <text
                    x={p[0]}
                    y={p[1]}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize="10"
                    fontWeight="800"
                    fill={isChosen ? "#fff" : "#19426a"}
                    pointerEvents="none"
                  >
                    {id}
                  </text>
                </g>
              );
            })}
          </svg>
          <div className="space-y-2">
            {(["TC", "IVA", "CX", "CD"] as const).map((group) => (
              <div key={group}>
                <strong className="text-xs">{group}</strong>
                <div className="mt-1 flex flex-wrap gap-1">
                  {SYNTAX_SEGMENTS.filter((s) => s[4] === group).map(([id, label]) => (
                    <Button
                      key={id}
                      type="button"
                      size="sm"
                      variant={chosen.has(id) ? "default" : "secondary"}
                      className="h-8 px-2 text-[11px]"
                      disabled={readOnly || !activeLesion}
                      aria-pressed={chosen.has(id)}
                      onClick={() => toggleSegment(id)}
                    >
                      {id} · {label} (×{segmentWeight(id, state.dom)})
                    </Button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs text-[#52627F]">
            La codominance n’est pas une option du SYNTAX I historique.
          </p>
        </div>

        <div className="space-y-3 rounded-lg border border-[#d9e3f0] bg-[#f9fbfe] p-3">
          <h4 className="text-sm font-bold text-[#234266]">Lésions retenues</h4>
          <div className="flex flex-wrap gap-1">
            {state.lesions.map((l, i) => (
              <Button
                key={l.id}
                type="button"
                size="sm"
                variant={i === active ? "default" : "secondary"}
                className="h-8"
                onClick={() => setActive(i)}
              >
                {i + 1} · {l.segments.join("+") || "à localiser"}
              </Button>
            ))}
            {state.lesions.length > 0 && (
              <Button
                type="button"
                size="sm"
                variant="destructive"
                className="h-8"
                disabled={readOnly}
                onClick={removeActive}
              >
                Supprimer la lésion active
              </Button>
            )}
          </div>

          {!activeLesion ? (
            <p className="text-sm text-[#52627F]">
              Ajouter une lésion puis renseigner les segments et les facteurs morphologiques.
            </p>
          ) : (
            <div className="space-y-3">
              <p className="text-sm font-semibold">
                Lésion {active + 1} —{" "}
                {activeLesion.segments.length
                  ? activeLesion.segments.map((s) => `${s} (${segmentLabel(s)})`).join(", ")
                  : "segments à choisir"}
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label>Sténose</Label>
                  <select
                    className="border-input flex h-9 w-full rounded-md border bg-transparent px-3 text-sm"
                    disabled={readOnly}
                    value={activeLesion.grade}
                    onChange={(e) =>
                      updateLesion({ grade: e.target.value as SyntaxLesion["grade"] })
                    }
                  >
                    <option value="">— Non renseignée —</option>
                    <option value="stenosis">50–99 %</option>
                    <option value="occlusion">Occlusion totale (100 %)</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <Label>Diamètre de référence (mm)</Label>
                  <Input
                    type="number"
                    min={0}
                    max={10}
                    step={0.1}
                    disabled={readOnly}
                    value={activeLesion.diam}
                    onChange={(e) => updateLesion({ diam: e.target.value })}
                  />
                </div>
              </div>

              <h5 className="text-xs font-bold tracking-wide text-[#234266] uppercase">
                Caractéristiques morphologiques
              </h5>
              <div className="grid gap-2 sm:grid-cols-2">
                {SYNTAX_MORPH_KEYS.map((key) => (
                  <div key={key} className="space-y-1">
                    <Label>{SYNTAX_MORPH_LABELS[key]}</Label>
                    <select
                      className="border-input flex h-9 w-full rounded-md border bg-transparent px-3 text-sm"
                      disabled={readOnly}
                      value={activeLesion[key]}
                      onChange={(e) => updateLesion({ [key]: e.target.value as SyntaxYesNo })}
                    >
                      {YN.map((o) => (
                        <option key={o.value || "empty"} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>

              {activeLesion.bif === "yes" && (
                <div className="grid gap-2 rounded-md border border-[#d7e2ef] p-3 sm:grid-cols-2">
                  <div className="space-y-1 sm:col-span-2">
                    <Label>Jonction de bifurcation</Label>
                    <select
                      className="border-input flex h-9 w-full rounded-md border bg-transparent px-3 text-sm"
                      disabled={readOnly}
                      value={activeLesion.bifJunction}
                      onChange={(e) => updateLesion({ bifJunction: e.target.value })}
                    >
                      <option value="">— Choisir —</option>
                      {SYNTAX_BIFURCATION_JUNCTIONS.map((j) => (
                        <option key={j} value={j}>
                          {j}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label>Medina</Label>
                    <select
                      className="border-input flex h-9 w-full rounded-md border bg-transparent px-3 text-sm"
                      disabled={readOnly}
                      value={activeLesion.medina}
                      onChange={(e) => updateLesion({ medina: e.target.value })}
                    >
                      <option value="">— Choisir —</option>
                      {SYNTAX_MEDINA.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label>Angle &lt;70°</Label>
                    <select
                      className="border-input flex h-9 w-full rounded-md border bg-transparent px-3 text-sm"
                      disabled={readOnly}
                      value={activeLesion.angle}
                      onChange={(e) => updateLesion({ angle: e.target.value as SyntaxYesNo })}
                    >
                      {YN.map((o) => (
                        <option key={o.value || "empty"} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {activeLesion.trif === "yes" && (
                <div className="grid gap-2 rounded-md border border-[#d7e2ef] p-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label>Jonction trifurcation</Label>
                    <select
                      className="border-input flex h-9 w-full rounded-md border bg-transparent px-3 text-sm"
                      disabled={readOnly}
                      value={activeLesion.trifJunction}
                      onChange={(e) => updateLesion({ trifJunction: e.target.value })}
                    >
                      <option value="">— Choisir —</option>
                      {SYNTAX_TRIFURCATION_JUNCTIONS.map((j) => (
                        <option key={j} value={j}>
                          {j}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label>Segments atteints (1–4)</Label>
                    <select
                      className="border-input flex h-9 w-full rounded-md border bg-transparent px-3 text-sm"
                      disabled={readOnly}
                      value={activeLesion.trifCount}
                      onChange={(e) => updateLesion({ trifCount: e.target.value })}
                    >
                      <option value="">— Choisir —</option>
                      {["1", "2", "3", "4"].map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {activeLesion.grade === "occlusion" && (
                <div className="grid gap-2 rounded-md border border-[#d7e2ef] p-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label>Ancienneté CTO</Label>
                    <select
                      className="border-input flex h-9 w-full rounded-md border bg-transparent px-3 text-sm"
                      disabled={readOnly}
                      value={activeLesion.ctoAge}
                      onChange={(e) =>
                        updateLesion({
                          ctoAge: e.target.value as SyntaxLesion["ctoAge"],
                        })
                      }
                    >
                      <option value="">— Non évaluée —</option>
                      <option value="old">&gt;3 mois ou inconnue</option>
                      <option value="recent">≤3 mois connus</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label>Moignon émoussé</Label>
                    <select
                      className="border-input flex h-9 w-full rounded-md border bg-transparent px-3 text-sm"
                      disabled={readOnly}
                      value={activeLesion.ctoBlunt}
                      onChange={(e) => updateLesion({ ctoBlunt: e.target.value as SyntaxYesNo })}
                    >
                      {YN.map((o) => (
                        <option key={o.value || "empty"} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label>Collatérales pontantes</Label>
                    <select
                      className="border-input flex h-9 w-full rounded-md border bg-transparent px-3 text-sm"
                      disabled={readOnly}
                      value={activeLesion.ctoBridge}
                      onChange={(e) => updateLesion({ ctoBridge: e.target.value as SyntaxYesNo })}
                    >
                      {YN.map((o) => (
                        <option key={o.value || "empty"} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label>Segments distaux invisibles</Label>
                    <Input
                      type="number"
                      min={0}
                      max={12}
                      disabled={readOnly}
                      value={activeLesion.ctoInvisible}
                      onChange={(e) => updateLesion({ ctoInvisible: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <Label>Branche latérale à l’occlusion</Label>
                    <select
                      className="border-input flex h-9 w-full rounded-md border bg-transparent px-3 text-sm"
                      disabled={readOnly}
                      value={activeLesion.ctoBranch}
                      onChange={(e) =>
                        updateLesion({
                          ctoBranch: e.target.value as SyntaxLesion["ctoBranch"],
                        })
                      }
                    >
                      <option value="">— Non évaluée —</option>
                      <option value="0">Aucune branche pertinente / ≥1,5 mm (+0)</option>
                      <option value="1">Petite branche &lt;1,5 mm ou mixte (+1)</option>
                    </select>
                  </div>
                </div>
              )}

              {activeLesion.diffuse === "yes" && (
                <div className="space-y-2 rounded-md border border-[#d7e2ef] p-3">
                  <p className="text-xs text-[#52627F]">
                    Segments diffus / petits vaisseaux (1 point par segment, hors CTO).
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {SYNTAX_SEGMENTS.map(([id, label]) => {
                      const pressed = activeLesion.diffuseSegments.includes(id);
                      return (
                        <Button
                          key={id}
                          type="button"
                          size="sm"
                          variant={pressed ? "default" : "secondary"}
                          className="h-8 px-2 text-[11px]"
                          disabled={readOnly}
                          aria-pressed={pressed}
                          onClick={() => {
                            const diffuseSegments = pressed
                              ? activeLesion.diffuseSegments.filter((s) => s !== id)
                              : [...activeLesion.diffuseSegments, id];
                            updateLesion({ diffuseSegments });
                          }}
                        >
                          {id} · {label}
                        </Button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <Label>Lésions sériées — distance &gt;3 diamètres vérifiée</Label>
                <select
                  className="border-input flex h-9 w-full rounded-md border bg-transparent px-3 text-sm"
                  disabled={readOnly}
                  value={activeLesion.serialApart}
                  onChange={(e) =>
                    updateLesion({
                      serialApart: e.target.value as SyntaxLesion["serialApart"],
                    })
                  }
                >
                  <option value="">— Non évalué —</option>
                  <option value="yes">Oui, lésions distinctes</option>
                  <option value="no">Non, fusionner les lésions</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label>Notes lésionnelles</Label>
                <Input
                  maxLength={300}
                  disabled={readOnly}
                  value={activeLesion.notes}
                  onChange={(e) => updateLesion({ notes: e.target.value })}
                />
              </div>
              <label className="flex items-start gap-2 text-sm">
                <Checkbox
                  checked={activeLesion.reviewed}
                  disabled={readOnly}
                  onCheckedChange={(c) =>
                    commit(
                      {
                        ...state,
                        lesions: state.lesions.map((l, i) =>
                          i === active ? { ...l, reviewed: c === true } : l,
                        ),
                      },
                      true,
                    )
                  }
                />
                <span>
                  Les caractéristiques et les segments de cette lésion ont été examinés sur les
                  images par le médecin.
                </span>
              </label>
            </div>
          )}
        </div>
      </div>

      <div
        className="space-y-3 rounded-lg border border-[#cee0f4] bg-[#f7fbff] p-4"
        aria-live="polite"
      >
        <div className="text-3xl font-extrabold tracking-tight text-[#174ea6]">
          {computation.rows.length || computation.complete ? computation.total.toFixed(1) : "—"}{" "}
          <span className="text-sm font-semibold">
            {computation.rows.length || computation.complete
              ? "points exploratoires"
              : "pas de calcul"}
          </span>
        </div>
        <p className="text-sm font-semibold">
          {computation.complete
            ? `Grille remplie · complexité anatomique ${computation.category}`
            : "Renseignements incomplets — score non validable"}
        </p>
        {computation.rows.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="bg-[#eaf2ff] text-left">
                  <th className="p-2">Lésion</th>
                  <th className="p-2">Segments</th>
                  <th className="p-2">Base</th>
                  <th className="p-2">Modif.</th>
                  <th className="p-2">Provisoire</th>
                </tr>
              </thead>
              <tbody>
                {computation.rows.map((r) => (
                  <tr key={r.label} className="border-b border-[#e5eaf2]">
                    <td className="p-2 align-top">{r.label}</td>
                    <td className="p-2 align-top">{r.segments}</td>
                    <td className="p-2 align-top">{r.base.toFixed(1)}</td>
                    <td className="p-2 align-top">{r.bonus.toFixed(1)}</td>
                    <td className="p-2 align-top">
                      <strong>{r.total.toFixed(1)}</strong>
                      {r.missing > 0 ? " ⚠" : ""}
                      {r.notes ? <div className="text-[#52627F]">{r.notes}</div> : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <pre className="rounded-md border border-[#efcfaf] bg-[#fff4ec] p-3 text-xs whitespace-pre-wrap text-[#914516]">
          {computation.errors.length
            ? `${computation.errors.length} point(s) de contrôle restant(s) :\n• ${computation.errors.slice(0, 30).join("\n• ")}`
            : "Tous les champs demandés pour la grille indépendante sont renseignés. Comparaison au calculateur officiel toujours obligatoire."}
        </pre>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="syntax-official">Score SYNTAX I obtenu sur le site officiel</Label>
          <Input
            id="syntax-official"
            type="number"
            min={0}
            max={200}
            step={0.5}
            disabled={readOnly}
            value={state.official}
            onChange={(e) => {
              commit({ ...state, official: e.target.value, officialConfirm: false }, false);
            }}
            placeholder="Comparer après calcul externe"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="syntax-reviewer">Relecteur médical</Label>
          <Input
            id="syntax-reviewer"
            maxLength={120}
            disabled={readOnly}
            value={state.reviewer}
            onChange={(e) => updateRoot("reviewer", e.target.value, false)}
          />
        </div>
      </div>
      <label className="flex items-start gap-2 text-sm">
        <Checkbox
          checked={state.officialConfirm}
          disabled={readOnly}
          onCheckedChange={(c) => updateRoot("officialConfirm", c === true, false)}
        />
        <span>
          J’ai vérifié les données anatomiques et le score avec le calculateur SYNTAX officiel
          (aucune transmission automatique).
        </span>
      </label>
      <p className="text-sm" aria-live="polite">
        {officialComparisonMessage(state, computation)}
      </p>

      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" onClick={prepareReport}>
          Préparer le compte rendu Heart Team
        </Button>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={!computation.canTransfer || readOnly}
          onClick={() => void transferOfficial()}
        >
          Reporter score externe validé dans Scores
        </Button>
      </div>
      <div className="space-y-1">
        <Label htmlFor="syntax-report">Synthèse modifiable — à valider par le cardiologue</Label>
        <Textarea
          id="syntax-report"
          rows={8}
          disabled={readOnly}
          value={state.report}
          onChange={(e) => updateRoot("report", e.target.value, false)}
          placeholder="Compte rendu non signé."
        />
      </div>
    </section>
  );
}
