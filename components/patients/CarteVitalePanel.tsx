"use client";

import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { readCarteVitaleAction, reportVitaleIdentityProposedAction } from "@/server/actions/vitale";
import { readVitaleFromLocalAgent } from "@/lib/vitale/read-local-agent";
import { parseSesamVitaleMode, vitaleModeLabel } from "@/lib/vitale/mode";
import type { VitaleIdentity } from "@/server/vitale/types";
import { cn } from "@/lib/utils";

export const VITALE_UNAVAILABLE_DEFAULT =
  "Carte Vitale / télétransmission non disponible — aucun connecteur homologué n’est branché. Saisie manuelle obligatoire.";

type CarteVitalePanelProps = {
  className?: string;
  /** Affiche un libellé compact (accueil IDE). */
  compact?: boolean;
  /**
   * Proposition d’identité après lecture réussie — le parent préremplit
   * les champs ; aucune écriture patient automatique.
   */
  onIdentityProposed?: (identity: VitaleIdentity) => void;
};

function publicVitaleConfig() {
  const mode = parseSesamVitaleMode(process.env.NEXT_PUBLIC_SESAM_VITALE_MODE ?? "not_available");
  const agentUrl = process.env.NEXT_PUBLIC_VITALE_AGENT_URL?.trim() || "";
  return { mode, agentUrl };
}

/**
 * Bloc T-18 / ADR-058 — lecture Carte Vitale.
 * Modes : not_available | web_vitale (SDK GIE à livrer) | local_agent (navigateur → localhost).
 */
export function CarteVitalePanel({
  className,
  compact = false,
  onIdentityProposed,
}: CarteVitalePanelProps) {
  const cfg = useMemo(() => publicVitaleConfig(), []);
  const [pending, start] = useTransition();
  const [message, setMessage] = useState(
    cfg.mode === "not_available"
      ? VITALE_UNAVAILABLE_DEFAULT
      : `${vitaleModeLabel(cfg.mode)}. Cliquez pour tenter une lecture.`,
  );

  function applyIdentity(identity: VitaleIdentity, source: "local_agent" | "web_vitale") {
    onIdentityProposed?.(identity);
    void reportVitaleIdentityProposedAction({
      lastName: identity.lastName,
      firstName: identity.firstName,
      birthName: identity.birthName,
      birthDate: identity.birthDate,
      sex: identity.sex,
      beneficiariesCount: identity.beneficiaries.length,
      source,
    });
    setMessage(
      "Identité lue — vérifiez et confirmez les champs avant enregistrement (aucune écriture automatique).",
    );
    toast.message("Identité Carte Vitale proposée — saisie à confirmer.");
  }

  function readVitale() {
    start(async () => {
      if (cfg.mode === "local_agent") {
        if (!cfg.agentUrl) {
          const msg =
            "Mode agent local sans NEXT_PUBLIC_VITALE_AGENT_URL (ex. http://127.0.0.1:8585).";
          setMessage(msg);
          toast.message(msg);
          return;
        }
        const local = await readVitaleFromLocalAgent(cfg.agentUrl);
        if (local.status === "unavailable") {
          setMessage(local.message);
          toast.message(local.message);
          return;
        }
        applyIdentity(local.identity, "local_agent");
        return;
      }

      const r = await readCarteVitaleAction();
      if (!r.ok) {
        const msg = r.error.message || VITALE_UNAVAILABLE_DEFAULT;
        setMessage(msg);
        toast.message(msg);
        return;
      }
      applyIdentity(r.identity, "web_vitale");
    });
  }

  return (
    <div
      className={cn(
        "border-border bg-muted/40 rounded-xl border p-3",
        compact && "p-2.5",
        className,
      )}
    >
      <p className={cn("font-bold", compact ? "text-xs" : "text-sm")}>
        Carte Vitale / télétransmission
      </p>
      <p className={cn("text-muted-foreground mt-0.5", compact ? "text-[10px]" : "text-[11px]")}>
        Mode : {vitaleModeLabel(cfg.mode)}
      </p>
      <p
        className={cn("text-muted-foreground mt-1", compact ? "text-[11px]" : "text-xs")}
        aria-live="polite"
      >
        {message}
      </p>
      <Button
        type="button"
        variant="outline"
        size={compact ? "sm" : "default"}
        className="mt-3"
        disabled={pending}
        onClick={readVitale}
      >
        {pending ? "Lecture…" : "Lire la Carte Vitale"}
      </Button>
    </div>
  );
}
