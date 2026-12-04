import { env } from "@/env";
import { parseSesamVitaleMode, type SesamVitaleMode } from "@/lib/vitale/mode";
import { NotAvailableSesamVitaleAdapter } from "./not-available";
import type { SesamVitaleAdapter } from "./types";
import { WebVitalePendingAdapter } from "./web-vitale";

/**
 * Sélection d’adapter côté serveur.
 * La lecture physique se fait sur le poste (navigateur → agent local / Web Vitale).
 * Le serveur ne fabrique jamais d’identité.
 */
export function getSesamVitaleMode(): SesamVitaleMode {
  return parseSesamVitaleMode(env.SESAM_VITALE_MODE);
}

export function getSesamVitaleAdapter(): SesamVitaleAdapter {
  const mode = getSesamVitaleMode();
  switch (mode) {
    case "web_vitale":
      return new WebVitalePendingAdapter();
    case "local_agent":
      // La lecture réelle est client-side (localhost). Côté serveur : statut explicite.
      return {
        id: "LocalAgentClientSide",
        mode: "local_agent",
        async readCard() {
          return {
            status: "unavailable",
            message:
              "Mode agent local : la lecture s’effectue depuis le navigateur vers localhost (lecteur sur le poste). Si ce message apparaît, l’UI n’a pas pu joindre l’agent.",
          };
        },
      };
    default:
      return new NotAvailableSesamVitaleAdapter();
  }
}
