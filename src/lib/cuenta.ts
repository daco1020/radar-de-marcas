import { useQuery } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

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
  if (c.ilimitado) return "Tu cuenta no tiene límite de informes.";
  if (c.gratis) return "Este informe usa tu informe gratis.";
  if (c.saldo > 0)
    return `Este informe usa 1 crédito. Te ${c.saldo === 1 ? "queda" : "quedan"} ${c.saldo}.`;
  return "Ya usaste tu informe gratis. Compra créditos para pedir el siguiente.";
}

/** Texto corto del estado de la cuenta para el panel y el encabezado. */
export function textoCuenta(c: Cuenta | undefined): string {
  if (!c) return "";
  if (c.ilimitado) return "Informes sin límite";
  if (c.mensualActivo)
    return `${c.saldo === 1 ? "1 crédito" : `${c.saldo} créditos`} · plan mensual activo`;
  if (c.gratis)
    return c.saldo > 0 ? `1 informe gratis + ${c.saldo} créditos` : "1 informe gratis disponible";
  return c.saldo === 1 ? "1 crédito" : `${c.saldo} créditos`;
}
