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
  /** Puede pedir un informe ahora (gratis, con crédito o sin límite). */
  puede: boolean;
};

export type Paquete = {
  id: string;
  nombre: string;
  informes: number;
  precio_usd: number;
  orden: number;
};

/** Lo que la persona puede pedir: el informe gratis, sus créditos o acceso sin límite. */
export function useCuenta() {
  return useQuery({
    queryKey: ["cuenta"],
    queryFn: async (): Promise<Cuenta> => {
      const { data: u } = await supabase.auth.getUser();
      const uid = u.user?.id;
      const [{ data: c }, { count }] = await Promise.all([
        db.from("creditos").select("saldo, ilimitado").maybeSingle(),
        db
          .from("reports")
          .select("id", { count: "exact", head: true })
          .eq("user_id", uid ?? "")
          .neq("status", "error"),
      ]);
      const ilimitado = !!c?.ilimitado;
      const saldo = Number(c?.saldo ?? 0);
      const gratis = (count ?? 0) === 0;
      return { ilimitado, saldo, gratis, puede: ilimitado || gratis || saldo > 0 };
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
        .select("id, nombre, informes, precio_usd, orden")
        .order("orden");
      if (error) throw error;
      return (data ?? []) as Paquete[];
    },
    staleTime: 300_000,
  });
}

/** Texto corto del estado de la cuenta para el panel y el encabezado. */
export function textoCuenta(c: Cuenta | undefined): string {
  if (!c) return "";
  if (c.ilimitado) return "Informes sin límite";
  if (c.gratis)
    return c.saldo > 0 ? `1 informe gratis + ${c.saldo} créditos` : "1 informe gratis disponible";
  return c.saldo === 1 ? "1 crédito" : `${c.saldo} créditos`;
}
