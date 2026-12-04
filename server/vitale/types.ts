/**
 * Contrat SESAM-Vitale / lecture Carte Vitale.
 * Cible : Web Vitale (GIE) ou agent local encapsulant l’API Lecture Vitale (CNDA).
 * Interdiction d’émuler une lecture, un NIR ou une FSE (ADR-038 / ADR-058).
 */

export type VitaleSex = "F" | "H" | "Autre" | "NonRenseigne";

/** Identité assurée telle qu’exposée par un connecteur homologué / agent local. */
export type VitaleIdentity = {
  lastName: string;
  firstName: string;
  birthName: string | null;
  birthDate: string;
  sex: VitaleSex;
  /** Bénéficiaires listés sur la carte — jamais peuplés par le stub. */
  beneficiaries: Array<{
    lastName: string;
    firstName: string;
    birthDate: string;
    sex: VitaleSex;
  }>;
};

export type VitaleReadResult =
  { status: "unavailable"; message: string } | { status: "ok"; identity: VitaleIdentity };

export interface SesamVitaleAdapter {
  readonly id: string;
  /** Mode configuré (observabilité). */
  readonly mode: "not_available" | "web_vitale" | "local_agent";
  readCard(): Promise<VitaleReadResult>;
}
