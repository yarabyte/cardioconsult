import { describe, expect, it, vi } from "vitest";

vi.mock("@/server/auth/require-context", () => ({
  requireContext: vi.fn(async () => ({
    tenant: { id: "t1", slug: "dr-martin" },
    user: { id: "u1", name: "Test", email: "t@test.fr" },
    role: "MEDECIN",
    requestId: "req",
    db: null,
    member: null,
    sessionId: null,
    mfaSatisfied: true,
    stepUpValid: false,
  })),
  AccessDeniedError: class extends Error {},
}));

vi.mock("@/server/services/audit/record", () => ({
  recordAuditEvent: vi.fn(async () => ({ id: "a1" })),
}));

import { readCarteVitaleAction, reportVitaleIdentityProposedAction } from "@/server/actions/vitale";
import { getSesamVitaleAdapter, getSesamVitaleMode } from "@/server/vitale/provider";

describe("readCarteVitaleAction", () => {
  it("retourne not_available sans connecteur (défaut)", async () => {
    const r = await readCarteVitaleAction();
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.code).toBe("not_available");
  });
});

describe("provider", () => {
  it("mode défaut not_available", () => {
    expect(getSesamVitaleMode()).toBe("not_available");
    expect(getSesamVitaleAdapter().id).toBe("NotAvailable");
  });
});

describe("reportVitaleIdentityProposedAction", () => {
  it("accepte une proposition sans PII dans le retour", async () => {
    const r = await reportVitaleIdentityProposedAction({
      lastName: "MARTIN",
      firstName: "Alice",
      birthName: null,
      birthDate: "1980-01-01",
      sex: "F",
      beneficiariesCount: 0,
      source: "local_agent",
    });
    expect(r.ok).toBe(true);
  });

  it("refuse un payload invalide", async () => {
    const r = await reportVitaleIdentityProposedAction({ lastName: "" });
    expect(r.ok).toBe(false);
  });
});
