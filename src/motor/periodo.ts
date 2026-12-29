// Ventana de análisis a partir del periodo elegido. Basado en informes/scripts/periodo.py.
import { MESES, divPiso, difDias, finDeMes, min, suma, type Fecha } from "./fechas";

/** Year of a season as text: the year of the report ("2027") or the one before ("2026"). */
export type Temporada = string;
export type Ventana = {
  /** Year of the report and the year it's compared with. They key every per-season record. */
  Y: Temporada;
  Y0: Temporada;
  legacy: boolean;
  period: string;
  D0: Record<Temporada, Fecha>;
  WMIN: number;
  WMAX: number;
  TODAY: Fecha;
  meses: string;
  titulo: string;
  slug: string;
  base: [number, number];
  bf: Record<Temporada, number | null>;
  ig_stop: Fecha;
  meta_from: Fecha;
  meta_to: Fecha;
  trend: Record<Temporada, [Fecha, Fecha]>;
  month_start: Fecha | null;
  month_end: Fecha | null;
  start: Record<Temporada, Fecha>;
  end: Record<Temporada, Fecha>;
  wl: Record<number, string>;
};

/** Black Friday: el día después del cuarto jueves de noviembre. */
export function blackFriday(anio: number | string): Fecha {
  const dia1 = new Date(Date.UTC(+anio, 10, 1)).getUTCDay();
  return `${anio}-11-${String(((4 - dia1 + 7) % 7) + 23).padStart(2, "0")}`;
}

const SLUG3 = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

function lista(m1: number, m2: number): string {
  const ns: string[] = [];
  for (let m = m1; m <= m2; m++) ns.push(MESES[m - 1]!);
  return ns.length === 1 ? ns[0]! : `${ns.slice(0, -1).join(", ")} y ${ns[ns.length - 1]}`;
}

export function ventana(period: string, today: Fecha): Ventana {
  let v: Omit<Ventana, "start" | "end" | "wl">;
  if (!period || period === "oct-nov-2026") {
    v = {
      Y: "2026",
      Y0: "2025",
      legacy: true,
      period: "oct-nov-2026",
      D0: { "2025": blackFriday(2025), "2026": blackFriday(2026) },
      WMIN: -9,
      WMAX: 0,
      TODAY: "2026-11-24",
      meses: "octubre y noviembre",
      titulo: "octubre y noviembre 2026",
      slug: "Oct-Nov-2026",
      base: [-16, -10],
      bf: { "2025": 0, "2026": 0 },
      ig_stop: "2025-09-26",
      meta_from: "2026-09-25",
      meta_to: "2026-11-24",
      trend: { "2025": ["2025-06-16", "2025-12-15"], "2026": ["2026-06-15", "2026-11-24"] },
      month_start: null,
      month_end: null,
    };
  } else {
    const m = /^(\d{4})-(\d{2})_(\d{4})-(\d{2})$/.exec(period);
    if (!m) throw new Error(`Periodo no válido: ${period}`);
    const y1 = +m[1]!,
      m1 = +m[2]!,
      y2 = +m[3]!,
      m2 = +m[4]!;
    if (y1 < 2026 || y1 !== y2 || !(1 <= m1 && m1 <= m2 && m2 <= 12) || m2 - m1 > 2)
      throw new Error(`Periodo fuera de rango: ${period}`);
    const Y = String(y1),
      Y0 = String(y1 - 1);
    const start = `${y1}-${String(m1).padStart(2, "0")}-01`;
    const end = finDeMes(y2, m2);
    if (start > today) throw new Error("El periodo elegido todavía no empieza.");
    const nw = Math.ceil((difDias(end, start) + 1) / 7);
    const d0 = suma(start, 7 * (nw - 1));
    const WMIN = -(nw - 1);
    const D0: Record<Temporada, Fecha> = { [Y]: d0, [Y0]: suma(d0, -364) };
    const bf = {} as Record<Temporada, number | null>;
    for (const y of [Y0, Y]) {
      const w = divPiso(difDias(blackFriday(y), D0[y]!), 7);
      bf[y] = WMIN <= w && w <= 0 ? w : null;
    }
    const base: [number, number] = [WMIN - 7, WMIN - 1];
    const tr = (y: Temporada): [Fecha, Fecha] => [
      suma(D0[y]!, 7 * base[0] - 7),
      min(suma(D0[y]!, 6), today),
    ];
    const n = m2 - m1 + 1;
    const slug =
      n <= 2
        ? Array.from({ length: n }, (_, i) => SLUG3[m1 - 1 + i]).join("-")
        : `${SLUG3[m1 - 1]}-${SLUG3[m2 - 1]}`;
    v = {
      Y,
      Y0,
      legacy: false,
      period,
      D0,
      WMIN,
      WMAX: 0,
      TODAY: today,
      meses: lista(m1, m2),
      titulo: `${lista(m1, m2)} ${y2}`,
      slug: `${slug}-${y2}`,
      base,
      bf,
      ig_stop: suma(D0[Y0]!, 7 * WMIN),
      meta_from: suma(D0[Y]!, 7 * WMIN),
      meta_to: today,
      trend: { [Y0]: tr(Y0), [Y]: tr(Y) },
      month_start: start,
      month_end: end,
    };
  }
  const { Y, Y0 } = v;
  const startW = { [Y0]: suma(v.D0[Y0]!, 7 * v.WMIN), [Y]: suma(v.D0[Y]!, 7 * v.WMIN) };
  const finVentana = (y: Temporada) => suma(v.D0[y]!, 6 + 7 * v.WMAX);
  const endW =
    !v.legacy && v.month_end
      ? {
          [Y]: min(finVentana(Y), v.month_end),
          [Y0]: min(finVentana(Y0), suma(v.month_end, -364)),
        }
      : { [Y0]: finVentana(Y0), [Y]: finVentana(Y) };
  const full: Ventana = { ...v, start: startW, end: endW, wl: {} };
  for (let w = full.WMIN; w <= full.WMAX; w++) full.wl[w] = etiqueta(full, w);
  return full;
}

export function etiqueta(
  v: Pick<Ventana, "Y" | "bf" | "legacy" | "WMIN">,
  w: number,
  y: Temporada = v.Y,
): string {
  if (v.bf[y] === w) return "BF";
  return v.legacy ? `S${w}` : `S${w - v.WMIN + 1}`;
}
