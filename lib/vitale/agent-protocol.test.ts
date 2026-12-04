import { describe, expect, it } from "vitest";
import { assertLocalAgentUrl, parseVitaleAgentPayload } from "./agent-protocol";

describe("parseVitaleAgentPayload", () => {
  it("accepte une identité normalisée", () => {
    const r = parseVitaleAgentPayload({
      lastName: "MARTIN",
      firstName: "Alice",
      birthName: null,
      birthDate: "1980-05-12",
      sex: "F",
      beneficiaries: [],
    });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.identity.lastName).toBe("MARTIN");
      expect(r.identity.sex).toBe("F");
    }
  });

  it("mappe les alias FR et refuse un NIR", () => {
    const ok = parseVitaleAgentPayload({
      nomUsuel: "DURAND",
      prenom: "Paul",
      dateNaissance: "12/03/1975",
      sexe: "H",
    });
    expect(ok.ok).toBe(true);
    if (ok.ok) expect(ok.identity.birthDate).toBe("1975-03-12");

    const bad = parseVitaleAgentPayload({
      lastName: "X",
      firstName: "Y",
      birthDate: "2000-01-01",
      nir: "1850375123456",
    });
    expect(bad.ok).toBe(false);
  });
});

describe("assertLocalAgentUrl", () => {
  it("n’autorise que le loopback", () => {
    expect(assertLocalAgentUrl("http://127.0.0.1:8585").ok).toBe(true);
    expect(assertLocalAgentUrl("http://localhost:8585/vitale").ok).toBe(true);
    expect(assertLocalAgentUrl("https://evil.example/vitale").ok).toBe(false);
  });
});
