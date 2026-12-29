import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { SupabaseClient } from "@supabase/supabase-js";
import { consultarVenta, firmaIntegridad, montoCoincide } from "@/lib/bold";
import { origenDeRegreso } from "@/lib/regreso";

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
  .inputValidator((d: { paquete: string; origen: string }) => ({
    paquete: String(d?.paquete ?? ""),
    origen: String(d?.origen ?? ""),
  }))
  .handler(async ({ data, context }): Promise<{ checkout?: Checkout; error?: string }> => {
    const { identidad, secreta } = llaves();
    if (!identidad || secreta == null)
      return { error: "Los pagos todavía no están configurados. Escríbenos para activarlos." };
    const db = await admin();
    const { data: p } = await db
      .from("paquetes")
      .select("*")
      .eq("id", data.paquete)
      .eq("activo", true)
      .maybeSingle();
    if (!p)
      return { error: "Ese plan ya no está disponible. Recarga la página para ver el actual." };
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
    if (error) return { error: "No se pudo crear la orden. Intenta de nuevo." };
    return {
      checkout: {
        orderId,
        amount: String(p.precio_usd),
        currency: MONEDA,
        apiKey: identidad,
        integritySignature: await firmaIntegridad(orderId, p.precio_usd, MONEDA, secreta),
        description: `REA Marketing · ${p.nombre}`,
        redirectionUrl: `${origenDeRegreso(data.origen)}/credits`,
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
      const { data: pago, error: errorPago } = await db
        .from("pagos")
        .select("*")
        .eq("order_id", data.orderId)
        .eq("user_id", context.userId)
        .maybeSingle();
      // Una falla de la base no es "no existe": la página sigue esperando.
      if (errorPago) return { estado: "pendiente" };
      if (!pago) return { estado: "desconocido" };
      if (pago.estado === "aprobado") return { estado: "aprobado", informes: pago.informes };
      const { identidad } = llaves();
      if (!identidad) return { estado: "pendiente" };
      const venta = await consultarVenta(pago.order_id, identidad).catch(() => null);
      const st = venta?.payment_status;
      if (st === "APPROVED" && montoCoincide(Number(venta?.total), pago.monto, pago.moneda)) {
        const { error } = await db.rpc("acreditar_pago", {
          p_order: pago.order_id,
          p_payment: venta?.transaction_id ?? null,
        });
        // Sin créditos sumados no está aprobado: la página vuelve a preguntar.
        if (error) return { estado: "pendiente" };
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
      return { estado: pago.estado === "rechazado" ? "rechazado" : "pendiente" };
    },
  );
