import { describe, expect, it } from "vitest";
import { privacidadHtml, privacidadLista } from "./privacidad";

const R = {
  nombre: "Acme SAS",
  ciudad: "Cali",
  direccion: "Calle 1",
  correo: "privacy@example.com",
  vigente: "2027-01-01",
};

describe("privacy policy", () => {
  it("is ready only when every detail is filled in", () => {
    expect(privacidadLista(R)).toBe(true);
    expect(privacidadLista({ ...R, correo: " " })).toBe(false);
  });
  it("fills in the details and leaves no placeholder behind", () => {
    const html = privacidadHtml(R);
    expect(html).toContain("Acme SAS");
    expect(html).toContain("privacy@example.com");
    expect(html).not.toMatch(/\{\{|\[[A-ZÓ ]+\]|undefined/);
  });
  it("marks missing details instead of hiding them", () => {
    expect(privacidadHtml({ ...R, nombre: "" })).toContain("[NOMBRE LEGAL]");
  });
});
