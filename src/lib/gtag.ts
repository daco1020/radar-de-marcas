// The Google tag, shared by Google Ads (anuncios.ts) and Google Analytics (analitica.ts).
// Both scripts read the same queue (dataLayer), so the settings are written once, here.

export type Gtag = (...args: unknown[]) => void;
export type VentanaGtag = Window & { dataLayer?: unknown[]; gtag?: Gtag };

/**
 * Returns gtag, creating its queue the first time. It loads no script: see cargarScript.
 *
 * The tags configure themselves as soon as they read the "js" command and send a page view with the
 * raw address, before any later command. So `ajustes` go first; after "js" they would be too late.
 */
export function prepararGtag(ajustes: Record<string, unknown>): Gtag {
  const w = window as VentanaGtag;
  if (w.gtag) return w.gtag;

  const cola: unknown[] = (w.dataLayer ??= []);
  // The tags only understand the `arguments` object, not a plain array.
  const gtag: Gtag = function () {
    // eslint-disable-next-line prefer-rest-params
    cola.push(arguments);
  };
  w.gtag = gtag;
  gtag("set", {
    allow_ad_personalization_signals: false,
    allow_enhanced_conversions: false,
    ...ajustes,
  });
  gtag("js", new Date());
  return gtag;
}

/** "gtag/js" for a G- id, "gtm.js" for a GTM- container. Call after prepararGtag. */
export function cargarScript(archivo: "gtag/js" | "gtm.js", id: string): void {
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.googletagmanager.com/${archivo}?id=${id}`;
  document.head.appendChild(s);
}
