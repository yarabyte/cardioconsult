import { assertLocalAgentUrl, parseVitaleAgentPayload } from "@/lib/vitale/agent-protocol";
import type { VitaleIdentity } from "@/server/vitale/types";

export type LocalAgentReadResult =
  { status: "ok"; identity: VitaleIdentity } | { status: "unavailable"; message: string };

/**
 * Lecture côté navigateur via agent local (localhost).
 * Le serveur HDS ne peut pas joindre le lecteur USB du cabinet.
 */
export async function readVitaleFromLocalAgent(
  agentBaseUrl: string,
): Promise<LocalAgentReadResult> {
  const checked = assertLocalAgentUrl(agentBaseUrl);
  if (!checked.ok) return { status: "unavailable", message: checked.message };

  const base = checked.url.toString().replace(/\/$/, "");

  try {
    const readersRes = await fetch(`${base}/vitale/availableReaders`, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(4_000),
    });
    if (!readersRes.ok) {
      return {
        status: "unavailable",
        message: `Agent local injoignable (lecteurs HTTP ${readersRes.status}). Vérifier l’installation sur le poste.`,
      };
    }
  } catch {
    return {
      status: "unavailable",
      message:
        "Agent local injoignable sur le poste. Installer le composant lecteur / agent Vitale (localhost).",
    };
  }

  try {
    const readRes = await fetch(`${base}/vitale/readVitale`, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(15_000),
    });
    if (!readRes.ok) {
      return {
        status: "unavailable",
        message: `Lecture carte refusée par l’agent (HTTP ${readRes.status}). Carte présente ? Lecteur prêt ?`,
      };
    }
    const json: unknown = await readRes.json();
    // Accepte soit l’identité à la racine, soit { identity: {...} } / { data: {...} }
    const payload =
      json && typeof json === "object" && ("identity" in json || "data" in json)
        ? (("identity" in json
            ? (json as { identity: unknown }).identity
            : (json as { data: unknown }).data) ?? json)
        : json;
    const parsed = parseVitaleAgentPayload(payload);
    if (!parsed.ok) return { status: "unavailable", message: parsed.message };
    return { status: "ok", identity: parsed.identity };
  } catch {
    return {
      status: "unavailable",
      message: "Échec de lecture Carte Vitale via l’agent local. Saisie manuelle obligatoire.",
    };
  }
}
