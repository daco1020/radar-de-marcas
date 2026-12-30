import { cargarGtag } from "./gtag";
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

let ultima: string | null = null;

export function registrarPagina(ruta: string, id: string = GA_ID): void {
  if (typeof window === "undefined") return;
  try {
    if (!/^G-[A-Z0-9]+$/.test(id) || ruta === ultima || visitaExcluida()) return;
    const primera = ultima === null;
    const actual = direccionLimpia(location.href);
    const referente = primera
      ? referenteLimpio(document.referrer, location.origin)
      : direccionLimpia(location.origin + ultima);
    ultima = ruta;

    // `set` also covers the events GA sends by itself, such as scroll. Report titles name a brand.
    const pagina = {
      page_location: actual,
      page_referrer: referente,
      page_title: ES_INFORME.test(ruta) ? "Informe · REA Marketing" : document.title,
    };
    const opciones = { send_page_view: false, allow_google_signals: false };
    const gtag = cargarGtag(id, { ...pagina, ...opciones });
    gtag("set", pagina);
    if (primera) gtag("config", id, opciones);
    gtag("event", "page_view", { send_to: id });
  } catch {
    // Tracking must never break the page.
  }
}
