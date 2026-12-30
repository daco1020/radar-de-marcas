import { useQuery } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { destinoAlEntrar } from "@/lib/regreso";

// Las tablas de créditos aún no están en los tipos generados por Lovable.
export const db = supabase as unknown as SupabaseClient;

export type Cuenta = {
  ilimitado: boolean;
  /** Créditos vigentes; los vencidos no cuentan. */
  saldo: number;
  /** Fecha hasta la que está activo el plan mensual (null si nunca lo ha tenido). */
  mensualHasta: string | null;
  mensualActivo: boolean;
  /** Puede pedir un informe ahora (con crédito o sin límite). */
  puede: boolean;
};

export type Paquete = {
  id: string;
  nombre: string;
  informes: number;
  precio_usd: number;
  orden: number;
  /** "paquete": se paga una vez. "mensual": se paga cada mes y suma sus créditos. */
  tipo: "paquete" | "mensual";
};

/** Créditos que sirven hoy: vencen con el plan, menos los `sinVencer`. Igual que creditos_disponibles() en la base. */
export function saldoVigente(
  saldo: number,
  mensualHasta: string | null,
  sinVencer: number,
  ahora: Date = new Date(),
): number {
  if (!mensualHasta || new Date(mensualHasta) > ahora) return saldo;
  return Math.min(saldo, sinVencer);
}

async function leerCuenta(): Promise<Cuenta> {
  const { data: c, error } = await db
    .from("creditos")
    .select("saldo, ilimitado, mensual_hasta, sin_vencer")
    .maybeSingle();
  if (error) throw error;
  const ilimitado = !!c?.ilimitado;
  const mensualHasta = (c?.mensual_hasta as string | null) ?? null;
  const saldo = saldoVigente(Number(c?.saldo ?? 0), mensualHasta, Number(c?.sin_vencer ?? 0));
  const mensualActivo = !!mensualHasta && new Date(mensualHasta).getTime() > Date.now();
  return {
    ilimitado,
    saldo,
    mensualHasta,
    mensualActivo,
    puede: ilimitado || saldo > 0,
  };
}

/** Lo que la persona puede pedir: sus créditos o acceso sin límite. */
export function useCuenta() {
  return useQuery({ queryKey: ["cuenta"], queryFn: leerCuenta, staleTime: 15_000 });
}

/** A dónde llevar a quien acaba de iniciar sesión. Si algo falla, a sus informes. */
export async function paginaAlEntrar(): Promise<"/credits" | "/panel"> {
  try {
    const [c, r] = await Promise.all([
      leerCuenta(),
      supabase.from("reports").select("id", { count: "exact", head: true }),
    ]);
    if (r.error) return "/panel";
    return destinoAlEntrar({ ...c, informes: r.count ?? 0 });
  } catch {
    return "/panel";
  }
}

/** ¿Va en el paso de compra, sin créditos ni informes todavía? `undefined` mientras se averigua. */
export function useSinEstrenar(): boolean | undefined {
  const { data } = useQuery({
    queryKey: ["cuenta", "entrada"],
    queryFn: paginaAlEntrar,
    staleTime: 15_000,
  });
  return data && data === "/credits";
}

/** Estado de una orden en la base: el webhook de Bold la marca como aprobada. */
export async function estadoOrden(orderId: string): Promise<string | null> {
  const { data } = await db.from("pagos").select("estado").eq("order_id", orderId).maybeSingle();
  return (data?.estado as string | undefined) ?? null;
}

/** Lo que se pagó en una orden, para medir la venta. */
export async function compraDeOrden(orderId: string) {
  const { data } = await db
    .from("pagos")
    .select("monto, moneda, informes")
    .eq("order_id", orderId)
    .maybeSingle();
  return data
    ? {
        monto: Number(data.monto),
        moneda: String(data.moneda),
        informes: Number(data.informes),
      }
    : null;
}

export function usePaquetes() {
  return useQuery({
    queryKey: ["paquetes"],
    queryFn: async (): Promise<Paquete[]> => {
      const { data, error } = await db
        .from("paquetes")
        .select("id, nombre, informes, precio_usd, orden, tipo")
        .eq("activo", true)
        .order("orden");
      if (error) throw error;
      return ((data ?? []) as Paquete[]).map((p) => ({
        ...p,
        informes: Number(p.informes),
        precio_usd: Number(p.precio_usd),
      }));
    },
    staleTime: 300_000,
  });
}

/** Informes que la persona puede pedir ahora mismo. */
export function disponibles(c: Cuenta): number {
  return c.saldo;
}

/** Qué gasta el próximo informe. */
export function usoSiguiente(c: Cuenta): string {
  if (c.ilimitado) return "Tu cuenta no tiene límite de informes.";
  if (c.saldo > 0)
    return `Este informe usa 1 crédito. Te ${c.saldo === 1 ? "queda" : "quedan"} ${c.saldo}.`;
  return "No tienes créditos. Suscríbete para pedir un informe.";
}

/** Texto corto del estado de la cuenta para el panel y el encabezado. */
export function textoCuenta(c: Cuenta | undefined): string {
  if (!c) return "";
  if (c.ilimitado) return "Informes sin límite";
  if (c.mensualActivo)
    return `${c.saldo === 1 ? "1 crédito" : `${c.saldo} créditos`} · plan mensual activo`;
  return c.saldo === 1 ? "1 crédito" : `${c.saldo} créditos`;
}
