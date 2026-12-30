// The Google tag (gtag.js), shared by Google Ads (anuncios.ts) and Google Analytics (analitica.ts).
// One script serves every id; each module configures its own.

export type Gtag = (...args: unknown[]) => void;
export type VentanaGtag = Window & { dataLayer?: unknown[]; gtag?: Gtag };

/** Returns gtag, loading the script the first time. */
export function cargarGtag(id: string): Gtag {
  const w = window as VentanaGtag;
  if (w.gtag) return w.gtag;

  const cola: unknown[] = (w.dataLayer ??= []);
  // gtag.js only understands the `arguments` object, not a plain array.
  const gtag: Gtag = function () {
    // eslint-disable-next-line prefer-rest-params
    cola.push(arguments);
  };
  w.gtag = gtag;
  gtag("js", new Date());
  gtag("set", "allow_ad_personalization_signals", false);

  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
  document.head.appendChild(s);
  return gtag;
}
