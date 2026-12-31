import { cargarScript, prepararGtag, type VentanaGtag } from "./gtag";
import { visitaExcluida } from "./visitas";

// Google Analytics 4: page views for every visitor, next to our own count in visitas.ts.
//
// Page views are sent by hand, with a cleaned address: some of ours carry the brand being analysed,
// a report id, a payment order or a sign-in token, and none of that may reach Google. Enhanced
// measurement must keep "page changes based on browser history events" off in the GA data stream,
// or every navigation would count twice and with the raw address.

/** Public id of the "reamarketing.co web" data stream. Empty turns Analytics off. */
export const GA_ID = "G-NVZ6QG73JV";

const PARAMETROS = /^(?:utm_\w+|gclid|gbraid|wbraid|ref)$/;
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;
const ES_INFORME = /^\/(?:report|informe)\//;

/** The address without its hash, private parameters or report ids. Campaign tags stay. */
export function direccionLimpia(href: string): string {
  const u = new URL(href);
  const p = new URLSearchParams();
  u.searchParams.forEach((v, k) => {
    if (PARAMETROS.test(k)) p.append(k, v);
  });
  const ruta = ES_INFORME.test(u.pathname) ? "/report/id" : u.pathname.replace(UUID, "id");
  const q = p.toString();
  return u.origin + ruta + (q ? `?${q}` : "");
}

/** Where the visit came from. Our own pages are cleaned too; other sites lose their query. */
export function referenteLimpio(referrer: string, origen: string): string {
  try {
    const u = new URL(referrer);
    return u.origin === origen ? direccionLimpia(referrer) : u.origin + u.pathname;
  } catch {
    return "";
  }
}

/** What Google may know about the page on screen. Report titles name a brand. */
export function paginaLimpia(referente: string) {
  return {
    page_location: direccionLimpia(location.href),
    page_referrer: referente,
    page_title: ES_INFORME.test(new URL(location.href).pathname)
      ? "Informe · REA Marketing"
      : document.title,
  };
}

let ultima: string | null = null;

export function registrarPagina(ruta: string, id: string = GA_ID): void {
  if (typeof window === "undefined") return;
  try {
    if (!/^G-[A-Z0-9]+$/.test(id) || ruta === ultima || visitaExcluida()) return;
    const primera = ultima === null;
    const referente = primera
      ? referenteLimpio(document.referrer, location.origin)
      : direccionLimpia(location.origin + ultima);
    ultima = ruta;

    // `set` also covers the events the tags send by themselves, such as scroll.
    const pagina = paginaLimpia(referente);
    const opciones = { send_page_view: false, allow_google_signals: false };
    const gtag = prepararGtag({ ...pagina, ...opciones });
    gtag("set", pagina);
    if (primera) {
      cargarScript("gtag/js", id);
      gtag("config", id, opciones);
    }
    gtag("event", "page_view", { send_to: id });
  } catch {
    // Tracking must never break the page.
  }
}

const CLAVE_REGISTRO = "rea-ga-registro";
const CLAVE_COMPRAS = "rea-ga-compras";

/** gtag, only where page views are being counted. Google Ads may load it on its own. */
function gtagActivo() {
  return ultima === null || visitaExcluida() ? undefined : (window as VentanaGtag).gtag;
}

/** Call once the account exists. Counts at most once per browser. */
export function medirRegistro(id: string = GA_ID): void {
  if (typeof window === "undefined") return;
  try {
    const gtag = gtagActivo();
    if (!gtag || localStorage.getItem(CLAVE_REGISTRO) === "1") return;
    gtag("event", "sign_up", { send_to: id, method: "email" });
    localStorage.setItem(CLAVE_REGISTRO, "1");
  } catch {
    // Tracking must never break sign-up.
  }
}

export type Compra = { monto: number; moneda: string; informes: number };

/** One-way code for an order, so Google can discard repeats without knowing the order number. */
export async function codigoDeOrden(orden: string): Promise<string> {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(orden));
  return Array.from(new Uint8Array(h).slice(0, 10), (b) => b.toString(16).padStart(2, "0")).join(
    "",
  );
}

/** Call once Bold's payment is approved. Reopening the return address does not count it again. */
export async function medirCompra(orden: string, c: Compra, id: string = GA_ID): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    const gtag = gtagActivo();
    if (!gtag || !(c.monto > 0) || !c.moneda) return;
    const codigo = await codigoDeOrden(orden);
    const contadas = (localStorage.getItem(CLAVE_COMPRAS) ?? "").split(",").filter(Boolean);
    if (contadas.includes(codigo)) return;
    gtag("event", "purchase", {
      send_to: id,
      transaction_id: codigo,
      value: c.monto,
      currency: c.moneda,
      items: [
        {
          item_id: "plan-mensual",
          item_name: `Plan mensual · ${c.informes} créditos`,
          price: c.monto,
          quantity: 1,
        },
      ],
    });
    localStorage.setItem(CLAVE_COMPRAS, [...contadas, codigo].slice(-20).join(","));
  } catch {
    // Tracking must never break the purchase.
  }
}
