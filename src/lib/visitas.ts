import { supabase } from "@/integrations/supabase/client";

// First-party visit tracking. One row per page view in public.visitas, written by the
// registrar_visita RPC. Stores no IP, no user agent and no cookies: only a random visitor id
// (localStorage), a session id (sessionStorage), the path, referrer, UTM tags and device type.

const CLAVE_VISITANTE = "rea-visitante";
const CLAVE_SESION = "rea-sesion";
const CLAVE_UTM = "rea-utm";
/** Set on this browser to stop counting its visits (the admin dashboard sets it). */
export const CLAVE_NO_CONTAR = "rea-no-contar";

const BOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|embedly/i;

export function esBot(ua: string, webdriver: boolean): boolean {
  return webdriver || BOT.test(ua);
}

export function dispositivo(ancho: number): "mobile" | "tablet" | "desktop" {
  if (ancho < 768) return "mobile";
  if (ancho < 1024) return "tablet";
  return "desktop";
}

export type Utm = { source?: string; medium?: string; campaign?: string };

export function leerUtm(search: string): Utm {
  const p = new URLSearchParams(search);
  const out: Utm = {};
  const s = p.get("utm_source") ?? p.get("ref");
  const m = p.get("utm_medium");
  const c = p.get("utm_campaign");
  if (s) out.source = s.slice(0, 100);
  if (m) out.medium = m.slice(0, 100);
  if (c) out.campaign = c.slice(0, 100);
  return out;
}

/** The referrer only when it is another site; internal navigation is not a source. */
export function referenteExterno(referrer: string, host: string): string | null {
  if (!referrer) return null;
  try {
    const u = new URL(referrer);
    const h = u.hostname.replace(/^www\./, "");
    if (h === host.replace(/^www\./, "")) return null;
    return `${u.protocol}//${u.hostname}${u.pathname}`.slice(0, 300);
  } catch {
    return null;
  }
}

function id(store: Storage, clave: string): string {
  let v = store.getItem(clave);
  if (!v || !/^[0-9a-f-]{36}$/i.test(v)) {
    v = crypto.randomUUID();
    store.setItem(clave, v);
  }
  return v;
}

/** Browsers that opted out, and local development. */
export function navegadorExcluido(): boolean {
  if (localStorage.getItem(CLAVE_NO_CONTAR) === "1") return true;
  const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  return local && localStorage.getItem("rea-contar-local") !== "1";
}

/** Browsers that opted out, bots and local development are never counted. */
export function visitaExcluida(): boolean {
  return navegadorExcluido() || esBot(navigator.userAgent, navigator.webdriver === true);
}

let primera = true;
let ultima = "";

export function registrarVisita(ruta: string): void {
  if (typeof window === "undefined") return;
  try {
    if (visitaExcluida()) return;
    if (ruta === ultima) return;
    ultima = ruta;

    const nueva = !sessionStorage.getItem(CLAVE_SESION);
    const sesion = id(sessionStorage, CLAVE_SESION);
    const visitante = id(localStorage, CLAVE_VISITANTE);

    // UTM and referrer belong to the landing hit of the session; keep them for the session.
    if (nueva) sessionStorage.setItem(CLAVE_UTM, JSON.stringify(leerUtm(location.search)));
    let utm: Utm = {};
    try {
      utm = JSON.parse(sessionStorage.getItem(CLAVE_UTM) ?? "{}") as Utm;
    } catch {
      utm = {};
    }
    const referente = primera ? referenteExterno(document.referrer, location.hostname) : null;
    primera = false;

    // The query builder is lazy: it only sends the request once .then() is called.
    supabase
      .rpc(
        "registrar_visita" as never,
        {
          p_visitante: visitante,
          p_sesion: sesion,
          p_ruta: ruta,
          p_referente: referente,
          p_utm_source: utm.source ?? null,
          p_utm_medium: utm.medium ?? null,
          p_utm_campaign: utm.campaign ?? null,
          p_dispositivo: dispositivo(window.innerWidth),
        } as never,
      )
      .then(
        () => undefined,
        () => undefined,
      );
  } catch {
    // Tracking must never break the page.
  }
}
