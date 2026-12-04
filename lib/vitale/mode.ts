export const SESAM_VITALE_MODES = ["not_available", "web_vitale", "local_agent"] as const;

export type SesamVitaleMode = (typeof SESAM_VITALE_MODES)[number];

export function parseSesamVitaleMode(raw: string | undefined | null): SesamVitaleMode {
  if (raw === "web_vitale" || raw === "local_agent" || raw === "not_available") return raw;
  return "not_available";
}

export function vitaleModeLabel(mode: SesamVitaleMode): string {
  switch (mode) {
    case "web_vitale":
      return "Web Vitale (GIE) — en attente d’autorisation / SDK";
    case "local_agent":
      return "Agent local (API Lecture Vitale encapsulée)";
    default:
      return "Non disponible (aucun connecteur)";
  }
}
