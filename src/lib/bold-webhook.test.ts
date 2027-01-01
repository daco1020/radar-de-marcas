import { beforeEach, describe, expect, it, vi } from "vitest";
import { firmaWebhook } from "./bold";

const rpc = vi.fn();
const pago = { data: { id: 1, monto: 30, moneda: "USD" } as object | null, error: null as unknown };
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    rpc,
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => pago }) }) }),
  },
}));

type Post = (c: { request: Request }) => Promise<Response>;
async function avisar(total = 30, secreto = "s") {
  const { Route } = await import("@/routes/api/public/bold-webhook");
  const post = (Route.options.server!.handlers as unknown as { POST: Post }).POST;
  const cuerpo = new TextEncoder().encode(
    JSON.stringify({
      type: "SALE_APPROVED",
      data: { payment_id: "P1", amount: { total }, metadata: { reference: "REA-1" } },
    }),
  );
  return post({
    request: new Request("http://localhost/api/public/bold-webhook", {
      method: "POST",
      body: cuerpo,
      headers: { "x-bold-signature": await firmaWebhook(cuerpo, secreto) },
    }),
  });
}

describe("webhook de Bold", () => {
  beforeEach(() => {
    process.env["BOLD_SECRET_KEY"] = "s";
    pago.error = null;
    rpc.mockReset().mockResolvedValue({ error: null });
  });
  it("pago aprobado: suma los créditos de la orden", async () => {
    expect((await avisar()).status).toBe(200);
    expect(rpc).toHaveBeenCalledWith("acreditar_pago", { p_order: "REA-1", p_payment: "P1" });
  });
  it("si no se pudieron sumar o leer, responde error para que Bold reintente", async () => {
    rpc.mockResolvedValue({ error: { message: "x" } });
    expect((await avisar()).status).toBe(500);
    pago.error = { message: "x" };
    expect((await avisar()).status).toBe(500);
  });
  it("no suma con firma inválida ni con otro monto", async () => {
    expect((await avisar(30, "otro")).status).toBe(401);
    await avisar(1);
    expect(rpc).not.toHaveBeenCalled();
  });
});
