import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Check, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { confirmarPago, crearOrden, type Checkout } from "@/lib/pagos.functions";
import { textoCuenta, useCuenta, usePaquetes } from "@/lib/cuenta";
import { cn } from "@/lib/utils";

// Muro de pago: después del informe gratis, cada informe cuesta 1 crédito. Los créditos se compran con Bold.
type BusquedaCreditos = { motivo?: string; "bold-order-id"?: string; "bold-tx-status"?: string };

export const Route = createFileRoute("/_authenticated/creditos")({
  validateSearch: (s: Record<string, unknown>): BusquedaCreditos => {
    const out: BusquedaCreditos = {};
    for (const k of ["motivo", "bold-order-id", "bold-tx-status"] as const)
      if (typeof s[k] === "string") out[k] = s[k] as string;
    return out;
  },
  head: () => ({
    meta: [
      { title: "Créditos · REA Marketing" },
      {
        name: "description",
        content: "Compra créditos para pedir más informes de marketing de tus competidores.",
      },
    ],
  }),
  component: Creditos,
});

declare global {
  interface Window {
    BoldCheckout?: new (cfg: Record<string, string>) => { open: () => void };
  }
}

const SCRIPT = "https://checkout.bold.co/library/boldPaymentButton.js";
function cargarBold(): Promise<void> {
  if (window.BoldCheckout) return Promise.resolve();
  return new Promise((ok, mal) => {
    const prev = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT}"]`);
    const s = prev ?? document.createElement("script");
    s.src = SCRIPT;
    s.async = true;
    const listo = () => (window.BoldCheckout ? ok() : setTimeout(listo, 100));
    s.addEventListener("load", listo);
    s.addEventListener("error", () => mal(new Error("No se pudo cargar Bold")));
    window.addEventListener(
      "boldCheckoutLoadFailed",
      () => mal(new Error("No se pudo cargar Bold")),
      { once: true },
    );
    if (!prev) document.head.appendChild(s);
    else listo();
  });
}

const AHORRO: Record<string, string> = {
  cinco: "USD 9,80 por informe",
  diez: "USD 8,90 por informe",
};

function Creditos() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const cuenta = useCuenta();
  const paquetes = usePaquetes();
  const [comprando, setComprando] = useState<string | null>(null);
  const [resultado, setResultado] = useState<null | { estado: string; informes?: number }>(null);
  const orden = search["bold-order-id"];

  // Al volver de Bold: confirma el pago (reintenta mientras Bold lo procesa).
  useEffect(() => {
    if (!orden) return;
    let vivo = true;
    (async () => {
      setResultado({ estado: "verificando" });
      for (let i = 0; i < 8 && vivo; i++) {
        const r = await confirmarPago({ data: { orderId: orden } }).catch(() => ({
          estado: "pendiente" as const,
        }));
        if (r.estado !== "pendiente") {
          if (vivo) setResultado(r);
          qc.invalidateQueries({ queryKey: ["cuenta"] });
          return;
        }
        await new Promise((ok) => setTimeout(ok, 4000));
      }
      if (vivo) setResultado({ estado: "pendiente" });
    })();
    return () => {
      vivo = false;
    };
  }, [orden, qc]);

  async function comprar(id: string) {
    setComprando(id);
    try {
      const r = await crearOrden({ data: { paquete: id } });
      if (!r.checkout) {
        toast.error(r.error ?? "No se pudo iniciar el pago.");
        return;
      }
      await cargarBold();
      const c: Checkout = r.checkout;
      const Bold = window.BoldCheckout!;
      new Bold({ ...c }).open();
    } catch {
      toast.error("No se pudo abrir el pago. Revisa tu conexión e intenta de nuevo.");
    } finally {
      setComprando(null);
    }
  }

  const c = cuenta.data;
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl sm:text-4xl">Créditos</h1>
        <p className="max-w-2xl text-muted-foreground">
          Tu primer informe es gratis. Desde el segundo, cada informe usa 1 crédito. Si un informe
          falla, el crédito vuelve a tu cuenta.
        </p>
      </div>

      {search.motivo === "limite" && !resultado && (
        <div className="rounded-xl border border-primary/30 bg-primary/5 px-4 py-3 text-sm">
          Ya usaste tu informe gratis. Compra un paquete para pedir el siguiente.
        </div>
      )}

      {resultado && (
        <div
          className={cn(
            "flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm",
            resultado.estado === "aprobado" && "border-success/40 bg-success/10",
            resultado.estado === "rechazado" && "border-destructive/40 bg-destructive/10",
          )}
          role="status"
        >
          <span className="flex items-center gap-2">
            {resultado.estado === "verificando" && (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden /> Confirmando tu pago con
                Bold…
              </>
            )}
            {resultado.estado === "aprobado" && (
              <>
                <Check className="size-4 text-success" aria-hidden /> Pago aprobado: sumamos{" "}
                {resultado.informes} {resultado.informes === 1 ? "crédito" : "créditos"} a tu
                cuenta.
              </>
            )}
            {resultado.estado === "rechazado" && (
              <>El pago fue rechazado. No se hizo ningún cobro; puedes intentar con otro medio.</>
            )}
            {resultado.estado === "pendiente" && (
              <>
                Bold todavía está procesando el pago. Los créditos se suman solos apenas se apruebe;
                puedes volver al panel.
              </>
            )}
            {resultado.estado === "desconocido" && <>No encontramos esa orden en tu cuenta.</>}
          </span>
          {resultado.estado === "aprobado" && (
            <Button size="sm" onClick={() => navigate({ to: "/panel" })}>
              Pedir un informe →
            </Button>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card px-4 py-3 text-sm">
        <span className="text-muted-foreground">Tu cuenta:</span>
        <b>{cuenta.isLoading ? "…" : textoCuenta(c)}</b>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {(paquetes.data ?? []).map((p) => {
          const destacado = p.id === "cinco";
          return (
            <div
              key={p.id}
              className={cn(
                "relative flex flex-col gap-4 rounded-xl border bg-card p-6",
                destacado && "border-primary ring-1 ring-primary",
              )}
            >
              {destacado && (
                <span className="absolute -top-3 left-6 rounded-full bg-primary px-2.5 py-0.5 text-xs font-medium text-primary-foreground">
                  Más elegido
                </span>
              )}
              <div>
                <h2 className="text-lg">{p.nombre}</h2>
                <p className="mt-2 font-display text-3xl font-semibold">USD {p.precio_usd}</p>
                <p className="mt-1 text-sm text-muted-foreground">{AHORRO[p.id] ?? "Pago único"}</p>
              </div>
              <ul className="space-y-2 text-sm">
                <li className="flex gap-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                  {p.informes} {p.informes === 1 ? "informe completo" : "informes completos"}, web y
                  PDF
                </li>
                <li className="flex gap-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                  Los créditos no vencen
                </li>
              </ul>
              <Button
                className="mt-auto"
                variant={destacado ? "default" : "outline"}
                disabled={!!comprando}
                onClick={() => comprar(p.id)}
              >
                {comprando === p.id ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                ) : null}
                Comprar {p.nombre.toLowerCase()}
              </Button>
            </div>
          );
        })}
        {paquetes.isLoading &&
          [0, 1, 2].map((i) => (
            <div key={i} className="h-64 animate-pulse rounded-xl border bg-card" />
          ))}
      </div>

      <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <ShieldCheck className="size-4 text-primary" aria-hidden />
        El pago se hace en Bold, con tarjeta, PSE o Nequi. Nunca vemos ni guardamos los datos de tu
        tarjeta. Los precios están en dólares (USD).
      </p>
      <p className="text-sm">
        <Link to="/panel" className="text-primary underline">
          Volver al panel
        </Link>
      </p>
    </div>
  );
}
