// The custom domain (reamarketing.co) is proxied to the lovable.app host: the server sees a request
// URL on lovable.app while the browser sends Origin: https://reamarketing.co. The CSRF check must
// treat these hosts as the app itself, or every server function called from the custom domain
// is rejected with 403.
const ORIGENES_PROPIOS = new Set([
  "https://reamarketing.co",
  "https://www.reamarketing.co",
  "https://radar-de-marcas-rea.lovable.app",
  "https://preview--radar-de-marcas-rea.lovable.app",
  "https://id-preview--7f885f4d-4632-4400-beb6-4495685f437f.lovable.app",
]);

/** Is this browser Origin the app itself (same origin as the request, or one of its own domains)? */
export function origenPermitido(origen: string | null, urlPeticion: string): boolean {
  if (!origen) return false;
  return origen === new URL(urlPeticion).origin || ORIGENES_PROPIOS.has(origen);
}

/** Sec-Fetch-Site check: same-origin passes; otherwise the Origin header must be one of ours. */
export function sitioPermitido(sitio: string, origen: string | null, urlPeticion: string): boolean {
  return sitio === "same-origin" || origenPermitido(origen, urlPeticion);
}
