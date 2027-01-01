import { describe, expect, it } from "vitest";
import { conUtm, etiqueta, faltaEnCampana, htmlCorreo } from "./correo";

describe("correo", () => {
  it("siempre trae el enlace de baja y quién lo envía", () => {
    const h = htmlCorreo({ asunto: "Hola", preheader: "", cuerpo: "Texto" });
    expect(h).toContain('href="{{ unsubscribe }}"');
    expect(h).toContain("Medellín");
  });
  it("etiqueta los enlaces propios y deja los ajenos", () => {
    expect(conUtm("https://reamarketing.co/blog?x=1#a", "c")).toBe(
      "https://reamarketing.co/blog?x=1&utm_source=brevo&utm_medium=email&utm_campaign=c#a",
    );
    expect(conUtm("https://reamarketing.co.malo.com/", "c")).toBe(
      "https://reamarketing.co.malo.com/",
    );
    const h = htmlCorreo({
      asunto: "Año nuevo",
      preheader: "",
      cuerpo: "[a](https://reamarketing.co/blog?x=1&y=2)",
    });
    expect(h).toContain("x=1&amp;y=2&amp;utm_source=brevo");
    expect(h).toContain("utm_campaign=ano-nuevo");
  });
  it("escapa el asunto y pide lo que falta", () => {
    expect(htmlCorreo({ asunto: "<b>", preheader: "", cuerpo: "x" })).toContain("&lt;b&gt;");
    expect(etiqueta("¡¿?!")).toBe("campana");
    expect(faltaEnCampana({ asunto: " ", preheader: "", cuerpo: "x" })).toContain("asunto");
    expect(faltaEnCampana({ asunto: "a", preheader: "", cuerpo: "x".repeat(30) })).toBeNull();
  });
});
