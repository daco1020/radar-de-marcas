import { describe, expect, it } from "vitest";
import { saldoVigente } from "./cuenta";

const hoy = new Date("2027-01-10T12:00:00Z");

describe("saldoVigente", () => {
  it("con el plan activo sirven todos", () =>
    expect(saldoVigente(12, "2027-01-11T00:00:00Z", 0, hoy)).toBe(12));
  it("al vencer el plan dejan de servir", () =>
    expect(saldoVigente(12, "2027-01-10T12:00:00Z", 0, hoy)).toBe(0));
  it("vencido el plan, quedan solo los que no vencen", () => {
    expect(saldoVigente(30, "2027-01-09T00:00:00Z", 30, hoy)).toBe(30);
    expect(saldoVigente(3, "2027-01-09T00:00:00Z", 30, hoy)).toBe(3);
  });
  it("sin plan mensual no hay fecha que aplicar", () =>
    expect(saldoVigente(5, null, 0, hoy)).toBe(5));
});
