// Utilidades de Bold (pasarela de pagos) que corren en el servidor (Cloudflare Workers: Web Crypto, sin Buffer).
// Documentación: https://developers.bold.co/pagos-en-linea/boton-de-pagos y https://developers.bold.co/webhook

const enc = new TextEncoder();
const hex = (buf: ArrayBuffer) =>
  [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

/** Firma de integridad del botón: SHA-256 de {orden}{monto}{moneda}{llave secreta}, en hexadecimal. */
export async function firmaIntegridad(
  orderId: string,
  monto: number,
  moneda: string,
  secreto: string,
): Promise<string> {
  return hex(
    await crypto.subtle.digest("SHA-256", enc.encode(`${orderId}${monto}${moneda}${secreto}`)),
  );
}

/** Base64 de los bytes exactos del cuerpo recibido. */
function base64(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000)
    s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

/** Firma del webhook: HMAC-SHA256 (llave secreta) del cuerpo en Base64, en hexadecimal; viene en x-bold-signature. */
export async function firmaWebhook(cuerpo: Uint8Array, secreto: string): Promise<string> {
  return hex(await hmacSha256(enc.encode(secreto), enc.encode(base64(cuerpo))));
}

/** HMAC-SHA256 (RFC 2104) sobre SHA-256: acepta llave vacía, que Web Crypto rechaza y Bold usa en modo de pruebas. */
async function hmacSha256(
  llave: Uint8Array<ArrayBuffer>,
  msg: Uint8Array<ArrayBuffer>,
): Promise<ArrayBuffer> {
  const B = 64;
  let k: Uint8Array<ArrayBuffer> = llave;
  if (k.length > B) k = new Uint8Array(await crypto.subtle.digest("SHA-256", k));
  const k0 = new Uint8Array(B);
  k0.set(k);
  const ipad = k0.map((b) => b ^ 0x36),
    opad = k0.map((b) => b ^ 0x5c);
  const interno = new Uint8Array(await crypto.subtle.digest("SHA-256", concat(ipad, msg)));
  return crypto.subtle.digest("SHA-256", concat(opad, interno));
}
function concat(a: Uint8Array<ArrayBuffer>, b: Uint8Array<ArrayBuffer>): Uint8Array<ArrayBuffer> {
  const r = new Uint8Array(a.length + b.length);
  r.set(a);
  r.set(b, a.length);
  return r;
}

export function igualSeguro(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

/** Estado de una venta del botón por su número de orden (llave de identidad en x-api-key). */
export async function consultarVenta(
  orderId: string,
  llaveIdentidad: string,
): Promise<{ payment_status?: string; total?: number; transaction_id?: string } | null> {
  const r = await fetch(
    `https://payments.api.bold.co/v2/payment-voucher/${encodeURIComponent(orderId)}`,
    {
      headers: { Authorization: `x-api-key ${llaveIdentidad}` },
      signal: AbortSignal.timeout(15_000),
    },
  );
  if (!r.ok) return null;
  return (await r.json()) as { payment_status?: string; total?: number; transaction_id?: string };
}

/**
 * ¿El total que reporta Bold corresponde a la orden? Bold liquida en pesos las ventas en USD (a la TRM del día),
 * así que la consulta puede traer el valor en dólares o ya convertido a COP. Se acepta el valor exacto o un valor en
 * pesos dentro de una TRM razonable (2.500 a 8.000 COP por dólar).
 */
export function montoCoincide(total: number, monto: number, moneda: string): boolean {
  if (!Number.isFinite(total) || total <= 0) return false;
  if (Math.abs(total - monto) < 0.01) return true;
  return moneda === "USD" && total >= monto * 2500 && total <= monto * 8000;
}
