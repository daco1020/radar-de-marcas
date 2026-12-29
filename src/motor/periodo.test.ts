import { describe, expect, it } from "vitest";
import { blackFriday, etiqueta, ventana } from "./periodo";

describe("ventana", () => {
  it("calcula el Black Friday de cada año", () => {
    expect([2025, 2026, 2027, 2028, 2029].map(blackFriday)).toEqual([
      "2025-11-28",
      "2026-11-27",
      "2027-11-26",
      "2028-11-24",
      "2029-11-23",
    ]);
  });

  it("enero de 2027 se compara con enero de 2026", () => {
    const v = ventana("2027-01_2027-01", "2027-02-03");
    expect([v.Y, v.Y0, v.titulo, v.slug]).toEqual(["2027", "2026", "enero 2027", "Ene-2027"]);
    expect([v.start["2027"], v.end["2027"]]).toEqual(["2027-01-01", "2027-01-31"]);
    expect([v.start["2026"], v.end["2026"]]).toEqual(["2026-01-02", "2026-02-01"]);
    expect(v.bf).toEqual({ "2026": null, "2027": null });
  });

  it("marca el Black Friday de 2027", () => {
    const v = ventana("2027-10_2027-11", "2027-12-05");
    expect(v.bf["2027"]).not.toBeNull();
    expect(etiqueta(v, v.bf["2027"]!)).toBe("BF");
  });

  it("no acepta periodos de dos años, anteriores a 2026 ni futuros", () => {
    expect(() => ventana("2026-12_2027-01", "2027-02-03")).toThrow(/fuera de rango/);
    expect(() => ventana("2025-12_2025-12", "2027-02-03")).toThrow(/fuera de rango/);
    expect(() => ventana("2027-03_2027-03", "2027-02-03")).toThrow(/todavía no empieza/);
  });
});
