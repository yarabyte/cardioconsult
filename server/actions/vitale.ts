"use server";

import { z } from "zod";
import { AccessDeniedError, requireContext } from "@/server/auth/require-context";
import { recordAuditEvent } from "@/server/services/audit/record";
import { getSesamVitaleAdapter, getSesamVitaleMode } from "@/server/vitale/provider";
import { vitaleModeLabel } from "@/lib/vitale/mode";

const proposedIdentitySchema = z.object({
  lastName: z.string().min(1).max(120),
  firstName: z.string().min(1).max(120),
  birthName: z.string().max(120).nullable(),
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  sex: z.enum(["F", "H", "Autre", "NonRenseigne"]),
  beneficiariesCount: z.number().int().min(0).max(20),
  source: z.enum(["local_agent", "web_vitale"]),
});

/**
 * Tentative de lecture Carte Vitale (chemin serveur).
 * En mode `local_agent`, la lecture réelle se fait dans le navigateur ; cette action
 * renvoie le statut / message d’orientation.
 * Permission `patient.read` : pas d’écriture patient ici.
 */
export async function readCarteVitaleAction() {
  try {
    const ctx = await requireContext({
      permission: "patient.read",
      redirectOnFail: false,
    });
    if (!ctx.tenant) {
      return {
        ok: false as const,
        error: { code: "tenant" as const, message: "Cabinet requis" },
      };
    }

    const mode = getSesamVitaleMode();
    const adapter = getSesamVitaleAdapter();
    const result = await adapter.readCard();
    if (result.status === "unavailable") {
      return {
        ok: false as const,
        error: {
          code: "not_available" as const,
          message: result.message,
        },
        mode,
        modeLabel: vitaleModeLabel(mode),
      };
    }

    return {
      ok: true as const,
      identity: result.identity,
      mode,
      modeLabel: vitaleModeLabel(mode),
    };
  } catch (e) {
    if (e instanceof AccessDeniedError) {
      return {
        ok: false as const,
        error: { code: "access_denied" as const, message: "Accès refusé" },
      };
    }
    return {
      ok: false as const,
      error: {
        code: "not_available" as const,
        message:
          "Carte Vitale / télétransmission non disponible — aucun connecteur homologué n’est branché.",
      },
    };
  }
}

/**
 * Journalise une proposition d’identité issue d’une lecture locale réussie
 * (sans NIR, sans écriture patient). Le préremplissage UI reste à confirmer.
 */
export async function reportVitaleIdentityProposedAction(raw: unknown) {
  try {
    const ctx = await requireContext({
      permission: "patient.read",
      redirectOnFail: false,
    });
    if (!ctx.tenant) {
      return {
        ok: false as const,
        error: { code: "tenant" as const, message: "Cabinet requis" },
      };
    }

    const parsed = proposedIdentitySchema.safeParse(raw);
    if (!parsed.success) {
      return {
        ok: false as const,
        error: { code: "invalid" as const, message: "Identité proposée invalide" },
      };
    }

    await recordAuditEvent(ctx.tenant.id, {
      action: `vitale.identity_proposed.${parsed.data.source}`,
      entityType: "vitale_read",
      entityId: ctx.requestId,
      actorId: ctx.user.id,
      actorRole: ctx.role,
      requestId: ctx.requestId,
      // Pas de nom / prénom / date / NIR dans l’audit (minimisation).
    });

    return { ok: true as const };
  } catch (e) {
    if (e instanceof AccessDeniedError) {
      return {
        ok: false as const,
        error: { code: "access_denied" as const, message: "Accès refusé" },
      };
    }
    return {
      ok: false as const,
      error: { code: "error" as const, message: "Journalisation impossible" },
    };
  }
}
