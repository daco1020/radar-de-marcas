import { describe, expect, it } from "vitest";
import {
  anios,
  aPeriodo,
  incluyeMesActual,
  leerPeriodo,
  nombreCorto,
  nombrePeriodo,
  periodoValido,
  ultimoMes,
  ultimosMeses,
} from "./periodo";

const HOY = new Date(2026, 10, 26); // 26 nov 2026

describe("periodo", () => {
  it("arma y lee periodos", () => {
    expect(aPeriodo(2026, 3, 5)).toBe("2026-03_2026-05");
    expect(leerPeriodo("2026-03_2026-05")).toEqual({ anio: 2026, desde: 3, hasta: 5 });
    expect(leerPeriodo("oct-nov-2026")).toEqual({ anio: 2026, desde: 10, hasta: 11 });
    expect(leerPeriodo("basura")).toBeNull();
  });

  it("names the months in English", () => {
    expect(nombrePeriodo("2026-10_2026-11")).toBe("October and November 2026");
    expect(nombrePeriodo("2026-03_2026-05")).toBe("March, April and May 2026");
    expect(nombrePeriodo("2026-07_2026-07")).toBe("July 2026");
    expect(nombrePeriodo("oct-nov-2026")).toBe("October and November 2026");
    expect(nombreCorto("2026-03_2026-05")).toBe("Mar–May 2026");
  });

  it("valida rango, máximo de meses y meses futuros", () => {
    expect(periodoValido("2026-03_2026-05", HOY)).toBe(true);
    expect(periodoValido("2026-03_2026-06", HOY)).toBe(false);
    expect(periodoValido("2026-12_2026-12", HOY)).toBe(false);
    expect(periodoValido("oct-nov-2026", HOY)).toBe(true);
  });

  it("atajos y mes en curso", () => {
    expect(ultimoMes(2026, HOY)).toBe(11);
    expect(ultimosMeses(3, HOY)).toBe("2026-08_2026-10");
    expect(ultimosMeses(1, HOY)).toBe("2026-10_2026-10");
    expect(ultimosMeses(3, new Date(2026, 1, 10))).toBe("2026-01_2026-01");
    expect(ultimosMeses(3, new Date(2026, 0, 10))).toBeNull();
    expect(ultimosMeses(2, new Date(2027, 2, 1))).toBe("2027-01_2027-02");
    expect(incluyeMesActual("2026-10_2026-11", HOY)).toBe(true);
    expect(incluyeMesActual("2026-03_2026-05", HOY)).toBe(false);
  });

  it("acepta 2027 cuando empieza, sin mezclar años", () => {
    const ENE = new Date(2027, 0, 1);
    expect(anios(HOY)).toEqual([2026]);
    expect(anios(ENE)).toEqual([2026, 2027]);
    expect(periodoValido("2027-01_2027-01", new Date(2026, 11, 31))).toBe(false);
    expect(periodoValido("2027-01_2027-01", ENE)).toBe(true);
    expect(periodoValido("2027-02_2027-02", ENE)).toBe(false);
    expect(periodoValido("2026-10_2026-12", ENE)).toBe(true);
    expect(periodoValido("2026-12_2027-01", ENE)).toBe(false);
    expect(periodoValido("2025-12_2025-12", ENE)).toBe(false);
    expect(nombrePeriodo("2027-01_2027-02")).toBe("January and February 2027");
    expect(nombreCorto("2027-01_2027-01")).toBe("Jan 2027");
    expect(ultimosMeses(3, ENE)).toBe("2026-10_2026-12");
    expect(incluyeMesActual("2027-01_2027-01", ENE)).toBe(true);
    expect(incluyeMesActual("2026-01_2026-01", ENE)).toBe(false);
  });
});
