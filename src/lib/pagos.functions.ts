import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { SupabaseClient } from "@supabase/supabase-js";
import { consultarVenta, firmaIntegridad, montoCoincide } from "@/lib/bold";
import { NOMBRE_PAQUETE } from "@/lib/paquetes";

// Compra de créditos con Bold. Las llaves viven solo en el servidor (secretos BOLD_IDENTITY_KEY y BOLD_SECRET_KEY).
const MONEDA = "USD";

function llaves() {
  const identidad = process.env["BOLD_IDENTITY_KEY"]?.trim();
  const secreta = process.env["BOLD_SECRET_KEY"]?.trim();
  return { identidad, secreta };
}

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  // Las tablas de pagos aún no están en los tipos generados por Lovable.
  return supabaseAdmin as unknown as SupabaseClient;
}

export type Checkout = {
  orderId: string;
  amount: string;
  currency: string;
  apiKey: string;
  integritySignature: string;
  description: string;
  redirectionUrl: string;
};

/** Crea la orden de compra de un paquete y devuelve los datos firmados para abrir el checkout de Bold. */
export const crearOrden = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { paquete: string }) => ({ paquete: String(d?.paquete ?? "") }))
  .handler(async ({ data, context }): Promise<{ checkout?: Checkout; error?: string }> => {
    const { identidad, secreta } = llaves();
    if (!identidad || secreta == null)
      return { error: "Payments aren't set up yet. Contact us to turn them on." };
    const db = await admin();
    const { data: p } = await db
      .from("paquetes")
      .select("*")
      .eq("id", data.paquete)
      .eq("activo", true)
      .maybeSingle();
    if (!p)
      return {
        error: "That plan isn't available anymore. Reload the page to see the current one.",
      };
    const orderId =
      `REA-${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}`.toUpperCase();
    const { error } = await db.from("pagos").insert({
      user_id: context.userId,
      paquete_id: p.id,
      order_id: orderId,
      monto: p.precio_usd,
      moneda: MONEDA,
      informes: p.informes,
    });
    if (error) return { error: "Couldn't create the order. Please try again." };
    const origen = new URL(getRequest().url).origin;
    return {
      checkout: {
        orderId,
        amount: String(p.precio_usd),
        currency: MONEDA,
        apiKey: identidad,
        integritySignature: await firmaIntegridad(orderId, p.precio_usd, MONEDA, secreta),
        description: `REA Marketing · ${NOMBRE_PAQUETE[p.id] ?? p.nombre}`,
        redirectionUrl: `${origen}/credits`,
      },
    };
  });

/** Al volver de Bold: consulta la venta y, si está aprobada y el monto coincide, acredita (una sola vez). */
export const confirmarPago = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { orderId: string }) => ({ orderId: String(d?.orderId ?? "").slice(0, 60) }))
  .handler(
    async ({
      data,
      context,
    }): Promise<{
      estado: "aprobado" | "rechazado" | "pendiente" | "desconocido";
      informes?: number;
    }> => {
      const db = await admin();
      const { data: pago } = await db
        .from("pagos")
        .select("*")
        .eq("order_id", data.orderId)
        .eq("user_id", context.userId)
        .maybeSingle();
      if (!pago) return { estado: "desconocido" };
      if (pago.estado === "aprobado") return { estado: "aprobado", informes: pago.informes };
      const { identidad } = llaves();
      if (!identidad) return { estado: "pendiente" };
      const venta = await consultarVenta(pago.order_id, identidad).catch(() => null);
      const st = venta?.payment_status;
      if (st === "APPROVED" && montoCoincide(Number(venta?.total), pago.monto, pago.moneda)) {
        await db.rpc("acreditar_pago", {
          p_order: pago.order_id,
          p_payment: venta?.transaction_id ?? null,
        });
        return { estado: "aprobado", informes: pago.informes };
      }
      if (st === "REJECTED" || st === "FAILED" || st === "VOIDED") {
        await db
          .from("pagos")
          .update({ estado: "rechazado", actualizado: new Date().toISOString() })
          .eq("id", pago.id)
          .eq("estado", "pendiente");
        return { estado: "rechazado" };
      }
      return { estado: "pendiente" };
    },
  );
