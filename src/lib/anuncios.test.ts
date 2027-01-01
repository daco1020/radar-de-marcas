import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { registrarPagina } from "./analitica";
import {
  configValida,
  contarCompra,
  contarCuentaCreada,
  esCuentaNueva,
  iniciarAnuncios,
} from "./anuncios";

const C = {
  contenedor: "GTM-ABC123",
  id: "AW-123456789",
  etiquetaCuenta: "AbC-d_1",
  etiquetaCompra: "Com-p_1",
};
const W = "https://reamarketing.co";

function navegador(ruta = "/", { noContar = false, hostname = "reamarketing.co" } = {}) {
  const scripts: { src?: string }[] = [];
  const guardado = new Map<string, string>(noContar ? [["rea-no-contar", "1"]] : []);
  const win: { dataLayer?: ArrayLike<unknown>[]; gtag?: unknown } = {};
  vi.stubGlobal("window", win);
  vi.stubGlobal("location", { href: W + ruta, origin: W, hostname });
  vi.stubGlobal("navigator", { userAgent: "Mozilla/5.0 Safari/605", webdriver: false });
  vi.stubGlobal("document", {
    title: "Título",
    referrer: "",
    createElement: () => ({}),
    head: { appendChild: (s: { src?: string }) => scripts.push(s) },
  });
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => guardado.get(k) ?? null,
    setItem: (k: string, v: string) => guardado.set(k, v),
  });
  const cola = () => (win.dataLayer ?? []).map((a) => Array.from(a));
  const conversiones = () => cola().filter((a) => a[1] === "conversion");
  return { scripts, cola, conversiones };
}

describe("Google Ads measurement", () => {
  beforeEach(() => vi.unstubAllGlobals());
  afterEach(() => vi.unstubAllGlobals());

  it("needs every id", () => {
    expect(configValida(C)).toBe(true);
    expect(configValida({ ...C, contenedor: "" })).toBe(false);
    expect(configValida({ ...C, etiquetaCuenta: "" })).toBe(false);
    expect(configValida({ ...C, etiquetaCompra: "" })).toBe(false);
    expect(configValida({ ...C, id: "G-ABC123" })).toBe(false);
  });
  it("tells a new account from an email that already existed", () => {
    expect(esCuentaNueva({ identities: [{}] })).toBe(true);
    expect(esCuentaNueva({ identities: [] })).toBe(false);
    expect(esCuentaNueva(null)).toBe(false);
  });
  it("loads the container once, with a clean address set before it starts", () => {
    const n = navegador("/confirm?name=Nike&gclid=x#access_token=s");
    iniciarAnuncios(C);
    iniciarAnuncios(C);
    expect(n.scripts.map((s) => s.src)).toEqual([
      "https://www.googletagmanager.com/gtm.js?id=GTM-ABC123",
    ]);
    expect(n.cola()[0]?.[1]).toMatchObject({
      page_location: `${W}/confirm?gclid=x`,
      allow_ad_personalization_signals: false,
      allow_enhanced_conversions: false,
    });
    expect(n.cola()[1]?.[0]).toBe("js");
    expect(JSON.stringify(n.cola())).not.toMatch(/Nike|access_token/);
  });
  it("shares one queue with Analytics", () => {
    const n = navegador();
    registrarPagina("/", "G-ABC123");
    iniciarAnuncios(C);
    expect(n.scripts).toHaveLength(2);
    expect(n.cola().filter((a) => a[0] === "js")).toHaveLength(1);
  });
  it("loads nothing for browsers that opted out, local development or missing ids", () => {
    const fuera = navegador("/", { noContar: true });
    iniciarAnuncios(C);
    contarCuentaCreada(C);
    expect(fuera.scripts).toHaveLength(0);
    expect(fuera.cola()).toEqual([]);

    const local = navegador("/", { hostname: "localhost" });
    iniciarAnuncios(C);
    expect(local.scripts).toHaveLength(0);

    const sinId = navegador();
    iniciarAnuncios({ ...C, contenedor: "" });
    expect(sinId.scripts).toHaveLength(0);
  });
  it("counts one conversion per browser, with no personal data", () => {
    const n = navegador();
    iniciarAnuncios(C);
    contarCuentaCreada(C);
    contarCuentaCreada(C);
    expect(n.conversiones()).toEqual([
      ["event", "conversion", { send_to: "AW-123456789/AbC-d_1" }],
    ]);
  });
  it("counts each purchase once with its amount, without the order number", async () => {
    const n = navegador("/credits?bold-order-id=REA-SECRETA-1");
    iniciarAnuncios(C);
    const compra = { monto: 30, moneda: "USD", informes: 30 };
    await contarCompra("REA-SECRETA-1", compra, C);
    await contarCompra("REA-SECRETA-1", compra, C);
    await contarCompra("REA-SECRETA-2", compra, C);
    await contarCompra("REA-SECRETA-3", { ...compra, monto: 0 }, C);
    expect(n.conversiones()).toHaveLength(2);
    expect(n.conversiones()[0]?.[2]).toMatchObject({
      send_to: "AW-123456789/Com-p_1",
      value: 30,
      currency: "USD",
      transaction_id: expect.stringMatching(/^[0-9a-f]{20}$/),
    });
    expect(JSON.stringify(n.cola())).not.toContain("SECRETA");
  });
  it("counts no purchase in browsers that opted out", async () => {
    const n = navegador("/credits", { noContar: true });
    iniciarAnuncios(C);
    await contarCompra("X", { monto: 30, moneda: "USD", informes: 30 }, C);
    expect(n.cola()).toEqual([]);
  });
});
