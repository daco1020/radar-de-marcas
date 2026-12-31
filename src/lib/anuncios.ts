import { codigoDeOrden, paginaLimpia, referenteLimpio, type Compra } from "./analitica";
import { cargarScript, prepararGtag, type VentanaGtag } from "./gtag";
import { navegadorExcluido } from "./visitas";

// Google Ads conversion measurement: tells Google when an account is created or a purchase is approved.
//
// Loads for every visitor, through the Google Tag Manager container Google gave us. The container
// holds the Google Ads tag and configures it, so there is no "config" call here: a second one would
// count twice. Anything added to the container later runs on the site without touching this code.
// Bots are let in on purpose, so Google can detect the tag. No name, email or user id is ever sent.

/** Public ids from Google Ads > Goals > Conversions. While any is empty, nothing loads. */
export const GOOGLE_ADS = {
  /** Google Tag Manager container that carries the Google Ads tag. */
  contenedor: "GTM-TBQG9MZ6",
  /** "AW-123456789" */
  id: "AW-11484363259",
  /** Label of the "Account created" conversion: the part after the slash in send_to. */
  etiquetaCuenta: "B7isCJ7o99cdEPvzleQq",
  /** Label of the "Website Purchase (Google Ads)" conversion. */
  etiquetaCompra: "FovNCLKC0tkdEPvzleQq",
};

const CLAVE_CONTADA = "rea-ads-cuenta";
const CLAVE_COMPRAS = "rea-ads-compras";

type Config = typeof GOOGLE_ADS;
type VentanaAnuncios = VentanaGtag & { reaAnuncios?: boolean };

export function configValida(c: Config): boolean {
  return (
    /^GTM-[A-Z0-9]+$/.test(c.contenedor) &&
    /^AW-\d+$/.test(c.id) &&
    /^[\w-]+$/.test(c.etiquetaCuenta) &&
    /^[\w-]+$/.test(c.etiquetaCompra)
  );
}

/** Supabase answers an already registered email without an error, but with no identities. */
export function esCuentaNueva(user: { identities?: unknown[] | null } | null): boolean {
  return !!user?.identities?.length;
}

export function iniciarAnuncios(c: Config = GOOGLE_ADS): void {
  if (typeof window === "undefined") return;
  try {
    const w = window as VentanaAnuncios;
    if (w.reaAnuncios || !configValida(c) || navegadorExcluido()) return;

    prepararGtag(paginaLimpia(referenteLimpio(document.referrer, location.origin)));
    cargarScript("gtm.js", c.contenedor);
    w.reaAnuncios = true;
  } catch {
    // Tracking must never break the page.
  }
}

/** Call once the account exists. Counts at most once per browser. */
export function contarCuentaCreada(c: Config = GOOGLE_ADS): void {
  if (typeof window === "undefined") return;
  try {
    const { gtag, reaAnuncios } = window as VentanaAnuncios;
    if (!gtag || !reaAnuncios || !configValida(c) || localStorage.getItem(CLAVE_CONTADA) === "1")
      return;
    gtag("event", "conversion", { send_to: `${c.id}/${c.etiquetaCuenta}` });
    localStorage.setItem(CLAVE_CONTADA, "1");
  } catch {
    // Tracking must never break sign-up.
  }
}

/** Call once Bold's payment is approved. Reopening the return address does not count it again. */
export async function contarCompra(
  orden: string,
  compra: Compra,
  c: Config = GOOGLE_ADS,
): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    const { gtag, reaAnuncios } = window as VentanaAnuncios;
    if (!gtag || !reaAnuncios || !configValida(c) || !(compra.monto > 0) || !compra.moneda) return;
    const codigo = await codigoDeOrden(orden);
    const contadas = (localStorage.getItem(CLAVE_COMPRAS) ?? "").split(",").filter(Boolean);
    if (contadas.includes(codigo)) return;
    gtag("event", "conversion", {
      send_to: `${c.id}/${c.etiquetaCompra}`,
      value: compra.monto,
      currency: compra.moneda,
      transaction_id: codigo,
    });
    localStorage.setItem(CLAVE_COMPRAS, [...contadas, codigo].slice(-20).join(","));
  } catch {
    // Tracking must never break the purchase.
  }
}
