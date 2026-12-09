import { createHash, createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { firmaIntegridad, firmaWebhook, igualSeguro, montoCoincide } from "./bold";

describe("Bold", () => {
  it("firma de integridad = SHA-256 de {orden}{monto}{moneda}{secreto} (ejemplo de la documentación)", async () => {
    const esperado = createHash("sha256")
      .update("inv033439400COPkgfq2nN0o52XqnuXZWIN2F")
      .digest("hex");
    expect(await firmaIntegridad("inv0334", 39400, "COP", "kgfq2nN0o52XqnuXZWIN2F")).toBe(esperado);
    expect(await firmaIntegridad("REA-1", 49, "USD", "s")).toBe(
      createHash("sha256").update("REA-149USDs").digest("hex"),
    );
  });

  it("firma del webhook = HMAC-SHA256(secreto, Base64(cuerpo)) en hexadecimal", async () => {
    const cuerpo = JSON.stringify({
      type: "SALE_APPROVED",
      data: { metadata: { reference: "REA-1" }, amount: { total: 49 } },
      nota: "ñ €",
    });
    const bytes = new TextEncoder().encode(cuerpo);
    const esperado = createHmac("sha256", "secreto")
      .update(Buffer.from(bytes).toString("base64"))
      .digest("hex");
    expect(await firmaWebhook(bytes, "secreto")).toBe(esperado);
    // En modo de pruebas Bold firma con llave vacía.
    expect(await firmaWebhook(bytes, "")).toBe(
      createHmac("sha256", "").update(Buffer.from(bytes).toString("base64")).digest("hex"),
    );
  });

  it("comparación en tiempo constante", () => {
    expect(igualSeguro("abc", "abc")).toBe(true);
    expect(igualSeguro("abc", "abd")).toBe(false);
    expect(igualSeguro("", "")).toBe(false);
  });
});

describe("montoCoincide", () => {
  it("acepta el monto exacto en dólares", () => expect(montoCoincide(199, 199, "USD")).toBe(true));
  it("acepta el total convertido a pesos", () =>
    expect(montoCoincide(694613, 199, "USD")).toBe(true));
  it("rechaza un total que no corresponde", () => {
    expect(montoCoincide(49, 199, "USD")).toBe(false);
    expect(montoCoincide(171000, 199, "USD")).toBe(false);
    expect(montoCoincide(Number.NaN, 199, "USD")).toBe(false);
  });
  it("en pesos exige el valor exacto", () => expect(montoCoincide(694613, 199, "COP")).toBe(false));
});
