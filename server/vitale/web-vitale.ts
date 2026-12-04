import type { SesamVitaleAdapter, VitaleReadResult } from "./types";

/**
 * Cible Web Vitale (GIE SESAM-Vitale) — lecture administrative via navigateur.
 * Tant que l’autorisation GIE et le SDK ne sont pas livrés, aucune lecture n’est simulée.
 */
export class WebVitalePendingAdapter implements SesamVitaleAdapter {
  readonly id = "WebVitalePending";
  readonly mode = "web_vitale" as const;

  async readCard(): Promise<VitaleReadResult> {
    return {
      status: "unavailable",
      message:
        "Web Vitale : mode activé mais SDK / autorisation GIE SESAM-Vitale non livrés. Contacter le GIE pour l’intégration ; saisie manuelle obligatoire en attendant.",
    };
  }
}
