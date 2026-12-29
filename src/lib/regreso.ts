// Recorrido de compra: a dónde entra cada persona y a qué dirección vuelve después de pagar en Bold.

const PRINCIPAL = "https://reamarketing.co";

/**
 * Dirección a la que Bold devuelve a la persona. reamarketing.co es un proxy hacia lovable.app, así que el servidor no
 * sabe en cuál de las dos está: el navegador la envía y aquí se acepta solo si es nuestra. Si volviera a la otra, no
 * tendría la sesión abierta.
 */
export function origenDeRegreso(origen: string | undefined): string {
  try {
    const u = new URL(origen ?? "");
    const nuestro =
      u.protocol === "https:" &&
      !u.port &&
      ["reamarketing.co", "www.reamarketing.co", "radar-de-marcas-rea.lovable.app"].includes(
        u.hostname,
      );
    const local = u.protocol === "http:" && u.hostname === "localhost";
    if (nuestro || local) return u.origin;
  } catch {
    // Dirección inválida: se usa la principal.
  }
  return PRINCIPAL;
}

/** Quien nunca ha comprado entra al panel de compra; los demás, a sus informes. */
export function destinoAlEntrar(c: {
  puede: boolean;
  mensualHasta: string | null;
  informes: number;
}): "/credits" | "/panel" {
  return !c.puede && !c.mensualHasta && c.informes === 0 ? "/credits" : "/panel";
}

const CLAVE = "rea-orden-pendiente";
const VIGENCIA = 24 * 3600_000;

/** Última orden abierta en este navegador, por si la persona vuelve sin el número de orden en la dirección. */
export function ordenPendiente(): string | null {
  try {
    const o = JSON.parse(localStorage.getItem(CLAVE) ?? "null") as { id?: string; t?: number };
    return o?.id && Date.now() - (o.t ?? 0) < VIGENCIA ? o.id : null;
  } catch {
    return null;
  }
}

export function guardarOrden(id: string) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify({ id, t: Date.now() }));
  } catch {
    // Sin almacenamiento, queda el número de orden que Bold pone en la dirección.
  }
}

export function olvidarOrden(id: string) {
  try {
    if (ordenPendiente() === id) localStorage.removeItem(CLAVE);
  } catch {
    // Nada que borrar.
  }
}
