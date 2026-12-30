import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  configValida,
  contarCuentaCreada,
  esCuentaNueva,
  iniciarAnuncios,
  vieneDeAnuncio,
} from "./anuncios";
import { cargarGtag } from "./gtag";

const C = { id: "AW-123456789", etiquetaCuenta: "AbC-d_1" };

function navegador(search: string, cookie = "") {
  const scripts: { src?: string }[] = [];
  const guardado = new Map<string, string>();
  const win: { dataLayer?: ArrayLike<unknown>[]; gtag?: unknown } = {};
  vi.stubGlobal("window", win);
  vi.stubGlobal("location", { search });
  vi.stubGlobal("document", {
    cookie,
    createElement: () => ({}),
    head: { appendChild: (s: { src?: string }) => scripts.push(s) },
  });
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => guardado.get(k) ?? null,
    setItem: (k: string, v: string) => guardado.set(k, v),
  });
  const conversiones = () =>
    (win.dataLayer ?? []).map((a) => Array.from(a)).filter((a) => a[1] === "conversion");
  return { scripts, win, conversiones };
}

describe("Google Ads measurement", () => {
  beforeEach(() => vi.unstubAllGlobals());
  afterEach(() => vi.unstubAllGlobals());

  it("needs both ids", () => {
    expect(configValida(C)).toBe(true);
    expect(configValida({ id: "", etiquetaCuenta: "" })).toBe(false);
    expect(configValida({ ...C, etiquetaCuenta: "" })).toBe(false);
    expect(configValida({ ...C, id: "G-ABC123" })).toBe(false);
  });
  it("recognises ad clicks by click id or by an earlier click's cookie", () => {
    expect(vieneDeAnuncio("?gclid=x", "")).toBe(true);
    expect(vieneDeAnuncio("?gbraid=x", "")).toBe(true);
    expect(vieneDeAnuncio("", "a=1; _gcl_aw=GCL.1.x")).toBe(true);
    expect(vieneDeAnuncio("?utm_source=google", "")).toBe(false);
    expect(vieneDeAnuncio("?gclid=", "not_gcl_aw=1")).toBe(false);
  });
  it("tells a new account from an email that already existed", () => {
    expect(esCuentaNueva({ identities: [{}] })).toBe(true);
    expect(esCuentaNueva({ identities: [] })).toBe(false);
    expect(esCuentaNueva(null)).toBe(false);
  });
  it("loads nothing for organic visits or without ids", () => {
    const organica = navegador("?utm_source=google");
    iniciarAnuncios(C);
    contarCuentaCreada(C);
    expect(organica.scripts).toHaveLength(0);
    expect(organica.win.dataLayer).toBeUndefined();

    const sinIds = navegador("?gclid=x");
    iniciarAnuncios({ id: "", etiquetaCuenta: "" });
    expect(sinIds.scripts).toHaveLength(0);
  });
  it("ignores organic sign-ups even when Analytics already loaded the tag", () => {
    const n = navegador("");
    cargarGtag("G-ABC123");
    iniciarAnuncios(C);
    contarCuentaCreada(C);
    expect(n.conversiones()).toEqual([]);
    expect(JSON.stringify(n.win.dataLayer)).not.toContain("AW-");
  });
  it("still measures ad clicks when Analytics loaded the tag first, with one script", () => {
    const n = navegador("?gclid=x");
    cargarGtag("G-ABC123");
    iniciarAnuncios(C);
    contarCuentaCreada(C);
    expect(n.scripts).toHaveLength(1);
    expect(n.conversiones()).toHaveLength(1);
  });
  it("counts one conversion per browser after an ad click, with no personal data", () => {
    const n = navegador("?gclid=x");
    iniciarAnuncios(C);
    iniciarAnuncios(C);
    contarCuentaCreada(C);
    contarCuentaCreada(C);
    expect(n.scripts).toHaveLength(1);
    expect(n.conversiones()).toEqual([
      ["event", "conversion", { send_to: "AW-123456789/AbC-d_1" }],
    ]);
  });
});
