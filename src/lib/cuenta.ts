import { useQuery } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { NOMBRE_PAQUETE } from "@/lib/paquetes";

// Las tablas de créditos aún no están en los tipos generados por Lovable.
export const db = supabase as unknown as SupabaseClient;

export type Cuenta = {
  ilimitado: boolean;
  saldo: number;
  /** El informe gratis sigue disponible (no ha pedido ninguno que no haya fallado). */
  gratis: boolean;
  /** Fecha hasta la que está activo el plan mensual (null si nunca lo ha tenido). */
  mensualHasta: string | null;
  mensualActivo: boolean;
  /** Puede pedir un informe ahora (gratis, con crédito o sin límite). */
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

/** Lo que la persona puede pedir: el informe gratis, sus créditos o acceso sin límite. */
export function useCuenta() {
  return useQuery({
    queryKey: ["cuenta"],
    queryFn: async (): Promise<Cuenta> => {
      const { data: u } = await supabase.auth.getUser();
      const uid = u.user?.id;
      const [{ data: c }, { count }] = await Promise.all([
        db.from("creditos").select("saldo, ilimitado, mensual_hasta").maybeSingle(),
        db
          .from("reports")
          .select("id", { count: "exact", head: true })
          .eq("user_id", uid ?? "")
          .neq("status", "error"),
      ]);
      const ilimitado = !!c?.ilimitado;
      const saldo = Number(c?.saldo ?? 0);
      const gratis = (count ?? 0) === 0;
      const mensualHasta = (c?.mensual_hasta as string | null) ?? null;
      const mensualActivo = !!mensualHasta && new Date(mensualHasta).getTime() > Date.now();
      return {
        ilimitado,
        saldo,
        gratis,
        mensualHasta,
        mensualActivo,
        puede: ilimitado || gratis || saldo > 0,
      };
    },
    staleTime: 15_000,
  });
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
        nombre: NOMBRE_PAQUETE[p.id] ?? p.nombre,
        informes: Number(p.informes),
        precio_usd: Number(p.precio_usd),
      }));
    },
    staleTime: 300_000,
  });
}

/** Informes que la persona puede pedir ahora mismo (el gratis cuenta como uno). */
export function disponibles(c: Cuenta): number {
  return (c.gratis ? 1 : 0) + c.saldo;
}

/** Qué gasta el próximo informe. */
export function usoSiguiente(c: Cuenta): string {
  if (c.ilimitado) return "Your account has unlimited reports.";
  if (c.gratis) return "This report uses your free report.";
  if (c.saldo > 0)
    return `This report uses 1 credit. You have ${c.saldo} ${c.saldo === 1 ? "credit" : "credits"}.`;
  return "You've used your free report. Buy credits to order the next one.";
}

/** Texto corto del estado de la cuenta para el panel y el encabezado. */
export function textoCuenta(c: Cuenta | undefined): string {
  if (!c) return "";
  if (c.ilimitado) return "Unlimited reports";
  if (c.mensualActivo)
    return `${c.saldo === 1 ? "1 credit" : `${c.saldo} credits`} · monthly plan active`;
  if (c.gratis)
    return c.saldo > 0 ? `1 free report + ${c.saldo} credits` : "1 free report available";
  return c.saldo === 1 ? "1 credit" : `${c.saldo} credits`;
}
