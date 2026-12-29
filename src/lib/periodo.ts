// Periodos de los informes: "YYYY-MM_YYYY-MM" (de 1 a 3 meses del mismo año, desde 2026).
// "oct-nov-2026" es el formato original y se sigue mostrando en el historial.
export const MESES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];
export const MESES_CORTOS = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
];
/** First year with reports. */
export const ANIO_MIN = 2026;
export const MAX_MESES = 3;
export const PERIODO_LEGADO = "oct-nov-2026";

/** Años que se pueden elegir: de 2026 al año en curso. */
export function anios(hoy: Date = new Date()): number[] {
  const n = Math.max(1, hoy.getFullYear() - ANIO_MIN + 1);
  return Array.from({ length: n }, (_, i) => ANIO_MIN + i);
}

/** Último mes que se puede elegir de ese año (1-12; 0 si el año no ha empezado). */
export function ultimoMes(anio: number, hoy: Date = new Date()): number {
  if (hoy.getFullYear() < anio) return 0;
  if (hoy.getFullYear() > anio) return 12;
  return hoy.getMonth() + 1;
}

export function aPeriodo(anio: number, desde: number, hasta: number): string {
  const p = (m: number) => String(m).padStart(2, "0");
  return `${anio}-${p(desde)}_${anio}-${p(hasta)}`;
}

export type Periodo = { anio: number; desde: number; hasta: number };

export function leerPeriodo(periodo: string | null | undefined): Periodo | null {
  if (!periodo) return null;
  if (periodo === PERIODO_LEGADO) return { anio: 2026, desde: 10, hasta: 11 };
  const m = /^(\d{4})-(\d{2})_(\d{4})-(\d{2})$/.exec(periodo);
  if (!m || m[1] !== m[3]) return null;
  const anio = Number(m[1]),
    desde = Number(m[2]),
    hasta = Number(m[4]);
  if (anio < ANIO_MIN || desde < 1 || hasta > 12 || hasta < desde) return null;
  return { anio, desde, hasta };
}

export function periodoValido(periodo: string, hoy: Date = new Date()): boolean {
  if (periodo === PERIODO_LEGADO) return true;
  const r = leerPeriodo(periodo);
  return !!r && r.hasta - r.desde < MAX_MESES && r.desde <= ultimoMes(r.anio, hoy);
}

function lista(nombres: string[]): string {
  if (nombres.length === 1) return nombres[0]!;
  return `${nombres.slice(0, -1).join(", ")} y ${nombres[nombres.length - 1]}`;
}

function mayus(t: string): string {
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** "Octubre y noviembre 2026" */
export function nombrePeriodo(periodo: string | null | undefined): string {
  const r = leerPeriodo(periodo);
  if (!r) return periodo ?? "—";
  const ns = [];
  for (let m = r.desde; m <= r.hasta; m++) ns.push(MESES[m - 1]!);
  return `${mayus(lista(ns))} ${r.anio}`;
}

/** "oct–nov 2026" */
export function nombreCorto(periodo: string | null | undefined): string {
  const r = leerPeriodo(periodo);
  if (!r) return periodo ?? "—";
  return r.desde === r.hasta
    ? `${MESES_CORTOS[r.desde - 1]} ${r.anio}`
    : `${MESES_CORTOS[r.desde - 1]}–${MESES_CORTOS[r.hasta - 1]} ${r.anio}`;
}

/** Atajos: los últimos n meses completos, sin contar el mes en curso ni pasar al año anterior. */
export function ultimosMeses(n: number, hoy: Date = new Date()): string | null {
  const fin = new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1); // mes anterior al actual
  const anio = fin.getFullYear(),
    hasta = fin.getMonth() + 1;
  if (anio < ANIO_MIN) return null;
  return aPeriodo(anio, Math.max(1, hasta - n + 1), hasta);
}

export function incluyeMesActual(periodo: string, hoy: Date = new Date()): boolean {
  const r = leerPeriodo(periodo);
  return !!r && hoy.getFullYear() === r.anio && r.hasta >= hoy.getMonth() + 1;
}
