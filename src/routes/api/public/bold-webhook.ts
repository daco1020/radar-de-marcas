import { createFileRoute } from "@tanstack/react-router";
import type { SupabaseClient } from "@supabase/supabase-js";
import { firmaWebhook, igualSeguro, montoCoincide } from "@/lib/bold";

// Webhook de Bold: confirma pagos aunque el usuario cierre la página antes de volver.
// Se registra en panel.bold.co → Integraciones → Webhooks con la URL <app>/api/public/bold-webhook.
// La página /credits espera esa confirmación y lleva a la persona al panel para escribir la marca.
// Verifica x-bold-signature = HMAC-SHA256(llave secreta, Base64(cuerpo)) y acredita una sola vez.
function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export const Route = createFileRoute("/api/public/bold-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secreta = process.env["BOLD_SECRET_KEY"]?.trim();
        if (secreta == null) return json({ error: "Pagos no configurados" }, 503);
        const cuerpo = new Uint8Array(await request.arrayBuffer());
        const firma = (request.headers.get("x-bold-signature") ?? "").trim().toLowerCase();
        if (!igualSeguro(firma, await firmaWebhook(cuerpo, secreta)))
          return json({ error: "Firma inválida" }, 401);
        let ev: {
          type?: string;
          data?: {
            payment_id?: string;
            amount?: { total?: number; currency?: string };
            metadata?: { reference?: string };
          };
        };
        try {
          ev = JSON.parse(new TextDecoder().decode(cuerpo));
        } catch {
          return json({ error: "JSON inválido" }, 400);
        }
        const orden = ev.data?.metadata?.reference;
        if (!orden) return json({ ok: true, ignorado: "sin referencia" });
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const db = supabaseAdmin as unknown as SupabaseClient;
        const { data: pago, error: errorPago } = await db
          .from("pagos")
          .select("*")
          .eq("order_id", orden)
          .maybeSingle();
        // Con un error, Bold reintenta el aviso; con 200 lo daría por entregado y el pago quedaría sin créditos.
        if (errorPago) return json({ error: "No se pudo leer la orden" }, 500);
        if (!pago) return json({ ok: true, ignorado: "orden desconocida" });
        if (ev.type === "SALE_APPROVED") {
          if (!montoCoincide(Number(ev.data?.amount?.total), pago.monto, pago.moneda))
            return json({ ok: true, ignorado: "monto distinto" });
          const { error } = await db.rpc("acreditar_pago", {
            p_order: orden,
            p_payment: ev.data?.payment_id ?? null,
          });
          if (error) return json({ error: "No se pudieron sumar los créditos" }, 500);
        } else if (ev.type === "SALE_REJECTED") {
          await db
            .from("pagos")
            .update({ estado: "rechazado", actualizado: new Date().toISOString() })
            .eq("id", pago.id)
            .eq("estado", "pendiente");
        }
        return json({ ok: true });
      },
    },
  },
});
