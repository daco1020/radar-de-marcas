import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  destinoAlEntrar,
  guardarOrden,
  olvidarOrden,
  ordenPendiente,
  origenDeRegreso,
} from "./regreso";

describe("origenDeRegreso", () => {
  it("devuelve a la misma dirección en la que se compró", () => {
    for (const o of [
      "https://reamarketing.co",
      "https://www.reamarketing.co",
      "https://radar-de-marcas-rea.lovable.app",
      "http://localhost:8080",
    ])
      expect(origenDeRegreso(o)).toBe(o);
  });
  it("no acepta direcciones ajenas", () => {
    for (const o of [
      "https://otra.com",
      "https://reamarketing.co.otra.com",
      "http://reamarketing.co",
      "https://reamarketing.co:444",
      "javascript:alert(1)",
      "",
      undefined,
    ])
      expect(origenDeRegreso(o)).toBe("https://reamarketing.co");
  });
});

describe("destinoAlEntrar", () => {
  const nueva = { puede: false, mensualHasta: null, informes: 0 };
  it("cuenta nueva: a comprar", () => expect(destinoAlEntrar(nueva)).toBe("/credits"));
  it("con créditos, plan anterior o informes: al panel", () => {
    expect(destinoAlEntrar({ ...nueva, puede: true })).toBe("/panel");
    expect(destinoAlEntrar({ ...nueva, mensualHasta: "2026-11-01" })).toBe("/panel");
    expect(destinoAlEntrar({ ...nueva, informes: 2 })).toBe("/panel");
  });
});

describe("orden pendiente", () => {
  beforeEach(() => localStorage.clear());
  it("se guarda, vence al día y se borra solo si es la misma", () => {
    guardarOrden("REA-1");
    olvidarOrden("REA-2");
    expect(ordenPendiente()).toBe("REA-1");
    vi.useFakeTimers({ now: Date.now() + 25 * 3600_000 });
    expect(ordenPendiente()).toBeNull();
    vi.useRealTimers();
    olvidarOrden("REA-1");
    expect(ordenPendiente()).toBeNull();
  });
});
