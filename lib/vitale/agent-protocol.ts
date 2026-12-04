import { z } from "zod";
import type { VitaleIdentity, VitaleSex } from "@/server/vitale/types";

/**
 * Protocole d’agent local (cible DevBox-Santé / API Lecture Vitale encapsulée).
 * Aucune valeur inventée : si le JSON ne matche pas, la lecture est refusée.
 */

const sexSchema = z
  .enum(["F", "H", "Autre", "NonRenseigne", "M", "f", "h", "m"])
  .transform((v): VitaleSex => {
    const u = v.toUpperCase();
    if (u === "F") return "F";
    if (u === "H" || u === "M") return "H";
    if (v === "Autre") return "Autre";
    return "NonRenseigne";
  });

const personSchema = z.object({
  lastName: z.string().min(1).max(120),
  firstName: z.string().min(1).max(120),
  birthName: z.string().max(120).nullable().optional(),
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date AAAA-MM-JJ attendue"),
  sex: sexSchema.optional().default("NonRenseigne"),
});

/** Réponse normalisée Cardio Soin (préférée). */
export const vitaleAgentIdentitySchema = z.object({
  lastName: z.string().min(1).max(120),
  firstName: z.string().min(1).max(120),
  birthName: z.string().max(120).nullable().optional(),
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  sex: sexSchema.optional().default("NonRenseigne"),
  beneficiaries: z.array(personSchema).max(20).optional().default([]),
});

/**
 * Variante permissive pour encapsuler des champs agents tiers
 * (ex. nomUsuel / prenom / dateNaissance) sans accepter un NIR.
 */
export const vitaleAgentLooseSchema = z
  .object({
    lastName: z.string().min(1).max(120).optional(),
    firstName: z.string().min(1).max(120).optional(),
    birthName: z.string().max(120).nullable().optional(),
    birthDate: z.string().optional(),
    sex: sexSchema.optional(),
    nomUsuel: z.string().min(1).max(120).optional(),
    nom: z.string().min(1).max(120).optional(),
    prenom: z.string().min(1).max(120).optional(),
    dateNaissance: z.string().optional(),
    sexe: sexSchema.optional(),
    beneficiaries: z.array(z.unknown()).optional(),
    /** Interdit : si présent, on refuse pour éviter toute fuite NIR. */
    nir: z.unknown().optional(),
    numeroSecu: z.unknown().optional(),
    ins: z.unknown().optional(),
  })
  .superRefine((v, ctx) => {
    if (v.nir !== undefined || v.numeroSecu !== undefined || v.ins !== undefined) {
      ctx.addIssue({
        code: "custom",
        message: "La réponse agent contient un identifiant interdit (NIR/INS) — lecture refusée.",
      });
    }
  });

function normalizeBirthDate(raw: string): string | null {
  const iso = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  const fr = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(iso);
  if (fr) return `${fr[3]}-${fr[2]}-${fr[1]}`;
  return null;
}

function hasForbiddenIdKeys(raw: unknown): boolean {
  if (!raw || typeof raw !== "object") return false;
  const o = raw as Record<string, unknown>;
  return (
    o.nir !== undefined ||
    o.numeroSecu !== undefined ||
    o.ins !== undefined ||
    o.NIR !== undefined ||
    o.numero_securite_sociale !== undefined
  );
}

export function parseVitaleAgentPayload(
  raw: unknown,
): { ok: true; identity: VitaleIdentity } | { ok: false; message: string } {
  if (hasForbiddenIdKeys(raw)) {
    return {
      ok: false,
      message: "Réponse agent refusée : identifiant NIR/INS présent (minimisation).",
    };
  }

  const strict = vitaleAgentIdentitySchema.safeParse(raw);
  if (strict.success) {
    return {
      ok: true,
      identity: {
        lastName: strict.data.lastName,
        firstName: strict.data.firstName,
        birthName: strict.data.birthName ?? null,
        birthDate: strict.data.birthDate,
        sex: strict.data.sex,
        beneficiaries: strict.data.beneficiaries.map((b) => ({
          lastName: b.lastName,
          firstName: b.firstName,
          birthDate: b.birthDate,
          sex: b.sex,
        })),
      },
    };
  }

  const loose = vitaleAgentLooseSchema.safeParse(raw);
  if (!loose.success) {
    const nirBlocked = loose.error.issues.some((i) => /NIR|INS/i.test(i.message));
    return {
      ok: false,
      message: nirBlocked
        ? "Réponse agent refusée : identifiant NIR/INS présent (minimisation)."
        : "Réponse agent locale invalide ou non reconnue. Vérifier le lecteur et le format d’identité (sans NIR).",
    };
  }
  const d = loose.data;

  const lastName = d.lastName ?? d.nomUsuel ?? d.nom;
  const firstName = d.firstName ?? d.prenom;
  const birthRaw = d.birthDate ?? d.dateNaissance;
  const birthDate = birthRaw ? normalizeBirthDate(birthRaw) : null;
  if (!lastName || !firstName || !birthDate) {
    return {
      ok: false,
      message:
        "Réponse agent incomplète (nom, prénom, date de naissance requis) — saisie manuelle.",
    };
  }

  return {
    ok: true,
    identity: {
      lastName,
      firstName,
      birthName: d.birthName ?? null,
      birthDate,
      sex: d.sex ?? d.sexe ?? "NonRenseigne",
      beneficiaries: [],
    },
  };
}

/** URL agent autorisée : uniquement loopback (jamais un hôte distant). */
export function assertLocalAgentUrl(
  url: string,
): { ok: true; url: URL } | { ok: false; message: string } {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return { ok: false, message: "URL agent Vitale invalide." };
  }
  const host = parsed.hostname.toLowerCase();
  if (host !== "127.0.0.1" && host !== "localhost" && host !== "[::1]") {
    return {
      ok: false,
      message: "L’agent Vitale doit être en localhost uniquement (pas d’hôte distant).",
    };
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { ok: false, message: "Protocole agent Vitale non supporté." };
  }
  return { ok: true, url: parsed };
}
