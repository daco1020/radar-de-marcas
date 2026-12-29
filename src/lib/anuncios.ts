// Google Ads conversion measurement: counts accounts created from ad clicks.
//
// The Google tag loads only for people who arrived from a Google ad (click id in the URL, or the
// cookie the tag left on an earlier ad click). Everyone else never contacts Google, so organic
// visits stay cookie-free, as in visitas.ts. No name, email or user id is ever sent.

/** Public ids from Google Ads > Goals > Conversions. While either is empty, nothing loads. */
export const GOOGLE_ADS = {
  /** "AW-123456789" */
  id: "AW-11484363259",
  /** Label of the "Account created" conversion: the part after the slash in send_to. */
  etiquetaCuenta: "B7isCJ7o99cdEPvzleQq",
};

const CLAVE_CONTADA = "rea-ads-cuenta";

type Config = typeof GOOGLE_ADS;
type VentanaGtag = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };

export function configValida(c: Config): boolean {
  return /^AW-\d+$/.test(c.id) && /^[\w-]+$/.test(c.etiquetaCuenta);
}

export function vieneDeAnuncio(search: string, cookies: string): boolean {
  const p = new URLSearchParams(search);
  if (["gclid", "gbraid", "wbraid"].some((k) => p.get(k))) return true;
  return /(?:^|;\s*)_gcl_(?:aw|gb)=/.test(cookies);
}

/** Supabase answers an already registered email without an error, but with no identities. */
export function esCuentaNueva(user: { identities?: unknown[] | null } | null): boolean {
  return !!user?.identities?.length;
}

export function iniciarAnuncios(c: Config = GOOGLE_ADS): void {
  if (typeof window === "undefined") return;
  try {
    const w = window as VentanaGtag;
    if (w.gtag || !configValida(c)) return;
    if (!vieneDeAnuncio(location.search, document.cookie)) return;

    const cola: unknown[] = (w.dataLayer ??= []);
    // gtag.js only understands the `arguments` object, not a plain array.
    w.gtag = function () {
      // eslint-disable-next-line prefer-rest-params
      cola.push(arguments);
    };
    w.gtag("js", new Date());
    w.gtag("set", "allow_ad_personalization_signals", false);
    w.gtag("config", c.id);

    const s = document.createElement("script");
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${c.id}`;
    document.head.appendChild(s);
  } catch {
    // Tracking must never break the page.
  }
}

/** Call once the account exists. Counts at most once per browser. */
export function contarCuentaCreada(c: Config = GOOGLE_ADS): void {
  if (typeof window === "undefined") return;
  try {
    const { gtag } = window as VentanaGtag;
    if (!gtag || !configValida(c) || localStorage.getItem(CLAVE_CONTADA) === "1") return;
    gtag("event", "conversion", { send_to: `${c.id}/${c.etiquetaCuenta}` });
    localStorage.setItem(CLAVE_CONTADA, "1");
  } catch {
    // Tracking must never break sign-up.
  }
}
