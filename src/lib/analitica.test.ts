import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { direccionLimpia, referenteLimpio } from "./analitica";

const W = "https://reamarketing.co";
const ID = "0b8f1c1e-1111-4222-8333-abcdefabcdef";

describe("addresses sent to Google Analytics", () => {
  it("keeps campaign tags and drops everything private", () => {
    expect(direccionLimpia(`${W}/?utm_source=x&gclid=1&email=a@b.co`)).toBe(
      `${W}/?utm_source=x&gclid=1`,
    );
    expect(direccionLimpia(`${W}/confirm?name=Nike&domain=nike.com`)).toBe(`${W}/confirm`);
    expect(direccionLimpia(`${W}/credits?bold-order-id=9#access_token=s`)).toBe(`${W}/credits`);
    expect(direccionLimpia(`${W}/report/${ID}`)).toBe(`${W}/report/id`);
    expect(direccionLimpia(`${W}/blog/algo`)).toBe(`${W}/blog/algo`);
  });
  it("cleans the referrer", () => {
    expect(referenteLimpio("https://www.google.com/search?q=x", W)).toBe(
      "https://www.google.com/search",
    );
    expect(referenteLimpio(`${W}/confirm?name=Nike`, W)).toBe(`${W}/confirm`);
    expect(referenteLimpio("", W)).toBe("");
  });
});

describe("page views", () => {
  beforeEach(() => vi.resetModules());
  afterEach(() => vi.unstubAllGlobals());

  function navegador(noContar = false) {
    const scripts: unknown[] = [];
    const win: { dataLayer?: ArrayLike<unknown>[] } = {};
    vi.stubGlobal("window", win);
    vi.stubGlobal("navigator", { userAgent: "Mozilla/5.0 Safari/605", webdriver: false });
    const guardado = new Map<string, string>(noContar ? [["rea-no-contar", "1"]] : []);
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => guardado.get(k) ?? null,
      setItem: (k: string, v: string) => guardado.set(k, v),
    });
    vi.stubGlobal("document", {
      title: "Nike · Informe",
      referrer: "",
      createElement: () => ({}),
      head: { appendChild: (s: unknown) => scripts.push(s) },
    });
    const ir = (ruta: string) =>
      vi.stubGlobal("location", { href: W + ruta, origin: W, hostname: "reamarketing.co" });
    const vistas = () =>
      (win.dataLayer ?? []).map((a) => Array.from(a)).filter((a) => a[1] === "page_view");
    return { scripts, win, ir, vistas };
  }

  it("sends one view per page, loads the script once and never names the brand", async () => {
    const n = navegador();
    const { registrarPagina } = await import("./analitica");
    n.ir("/");
    registrarPagina("/", "G-ABC123");
    registrarPagina("/", "G-ABC123");
    n.ir(`/report/${ID}`);
    registrarPagina(`/report/${ID}`, "G-ABC123");
    expect(n.scripts).toHaveLength(1);
    expect(n.vistas()).toHaveLength(2);
    // Settings must come before "js": the tag sends its own raw page view otherwise.
    const cola = (n.win.dataLayer ?? []).map((a) => Array.from(a));
    expect(cola[0]?.[1]).toMatchObject({ send_page_view: false, page_location: `${W}/` });
    expect(cola[1]?.[0]).toBe("js");
    const ultimo = JSON.stringify(n.win.dataLayer?.slice(-2));
    expect(ultimo).not.toContain("Nike");
    expect(ultimo).not.toContain(ID);
  });
  it("counts sign-up and each purchase once, without the order number", async () => {
    const n = navegador();
    const m = await import("./analitica");
    n.ir("/credits");
    m.registrarPagina("/credits", "G-ABC123");
    m.medirRegistro("G-ABC123");
    m.medirRegistro("G-ABC123");
    const compra = { monto: 30, moneda: "USD", informes: 30 };
    await m.medirCompra("REA-SECRETA-1", compra, "G-ABC123");
    await m.medirCompra("REA-SECRETA-1", compra, "G-ABC123");
    await m.medirCompra("REA-SECRETA-2", compra, "G-ABC123");
    const eventos = (n.win.dataLayer ?? []).map((a) => Array.from(a));
    expect(eventos.filter((a) => a[1] === "sign_up")).toHaveLength(1);
    const ventas = eventos.filter((a) => a[1] === "purchase");
    expect(ventas).toHaveLength(2);
    expect(ventas[0]?.[2]).toMatchObject({ value: 30, currency: "USD" });
    expect(JSON.stringify(eventos)).not.toContain("SECRETA");
  });
  it("does not measure sales for browsers that opted out, even if Ads loaded the tag", async () => {
    const n = navegador(true);
    const m = await import("./analitica");
    const { prepararGtag } = await import("./gtag");
    n.ir("/credits");
    m.registrarPagina("/credits", "G-ABC123");
    prepararGtag({});
    m.medirRegistro("G-ABC123");
    await m.medirCompra("X", { monto: 30, moneda: "USD", informes: 30 }, "G-ABC123");
    expect(JSON.stringify(n.win.dataLayer)).not.toMatch(/sign_up|purchase/);
  });
  it("loads nothing for browsers that opted out", async () => {
    const n = navegador(true);
    const { registrarPagina } = await import("./analitica");
    n.ir("/");
    registrarPagina("/", "G-ABC123");
    expect(n.scripts).toHaveLength(0);
  });
});
