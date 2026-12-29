import { describe, expect, it } from "vitest";
import { avisoRenovacion } from "./renovacion";

const ahora = new Date("2027-01-10T12:00:00Z");
const en = (dias: number) => new Date(ahora.getTime() + dias * 86_400_000).toISOString();
const cuenta = (mensualHasta: string | null, ilimitado = false) => ({ mensualHasta, ilimitado });

describe("avisoRenovacion", () => {
  it("no avisa sin plan, con acceso sin límite o con una fecha inválida", () => {
    expect(avisoRenovacion(cuenta(null), ahora)).toBeNull();
    expect(avisoRenovacion(cuenta(en(2), true), ahora)).toBeNull();
    expect(avisoRenovacion(cuenta("x"), ahora)).toBeNull();
  });
  it("avisa desde 5 días antes, no antes", () => {
    expect(avisoRenovacion(cuenta(en(5.1)), ahora)).toBeNull();
    expect(avisoRenovacion(cuenta(en(5)), ahora)).toBe("Your monthly plan ends in 5 days.");
    expect(avisoRenovacion(cuenta(en(1.5)), ahora)).toBe("Your monthly plan ends in 2 days.");
  });
  it("el último día habla de menos de 24 horas", () => {
    expect(avisoRenovacion(cuenta(en(0.5)), ahora)).toBe(
      "Your monthly plan ends in less than 24 hours.",
    );
  });
  it("avisa hasta 7 días después de vencido", () => {
    expect(avisoRenovacion(cuenta(en(0)), ahora)).toBe("Your monthly plan has ended.");
    expect(avisoRenovacion(cuenta(en(-6.9)), ahora)).toBe("Your monthly plan has ended.");
    expect(avisoRenovacion(cuenta(en(-7.1)), ahora)).toBeNull();
  });
});
