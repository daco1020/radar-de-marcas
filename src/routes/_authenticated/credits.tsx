import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type CSSProperties } from "react";
import { Tile } from "@/components/Tile";
import {
  Check,
  FileText,
  Loader2,
  Megaphone,
  RotateCcw,
  ShieldCheck,
  Timer,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { confirmarPago, crearOrden, type Checkout } from "@/lib/pagos.functions";
import { textoCuenta, useCuenta, usePaquetes } from "@/lib/cuenta";
import { cn } from "@/lib/utils";

// Paywall: after the free report, each report costs 1 credit. Credits come with the monthly plan, paid through Bold.
type BusquedaCreditos = { motivo?: string; "bold-order-id"?: string; "bold-tx-status"?: string };

export const Route = createFileRoute("/_authenticated/credits")({
  validateSearch: (s: Record<string, unknown>): BusquedaCreditos => {
    const out: BusquedaCreditos = {};
    for (const k of ["motivo", "bold-order-id", "bold-tx-status"] as const)
      if (typeof s[k] === "string") out[k] = s[k] as string;
    return out;
  },
  head: () => ({
    meta: [
      { title: "Credits · REA Marketing" },
      {
        name: "description",
        content: "30 marketing reports on your competitors every month for USD 19.",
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
    s.addEventListener("error", () => mal(new Error("Couldn't load Bold")));
    window.addEventListener("boldCheckoutLoadFailed", () => mal(new Error("Couldn't load Bold")), {
      once: true,
    });
    if (!prev) document.head.appendChild(s);
    else listo();
  });
}

const INCLUYE = [
  { icono: Megaphone, t: "Meta ads, Instagram, discounts and searches" },
  { icono: Wallet, t: "Estimated ad spend by channel" },
  { icono: FileText, t: "Report online and as a PDF" },
  { icono: Timer, t: "Credits never expire" },
  { icono: RotateCcw, t: "If a report fails, you get the credit back" },
];

const fecha = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric" });

const usd = (n: number) => `USD ${Number.isInteger(n) ? n : n.toFixed(2)}`;

function Creditos() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const cuenta = useCuenta();
  const paquetes = usePaquetes();
  const [comprando, setComprando] = useState(false);
  const [resultado, setResultado] = useState<null | { estado: string; informes?: number }>(null);
  const orden = search["bold-order-id"];

  // Back from Bold: confirm the payment. Bold can take a couple of minutes to confirm the sale, so this
  // retries for ~2 minutes (every 3 s at first, then every 6 s).
  useEffect(() => {
    if (!orden) return;
    let vivo = true;
    (async () => {
      setResultado({ estado: "verificando" });
      const inicio = Date.now();
      while (vivo && Date.now() - inicio < 120_000) {
        const r = await confirmarPago({ data: { orderId: orden } }).catch(() => ({
          estado: "pendiente" as const,
        }));
        if (r.estado !== "pendiente") {
          if (vivo) setResultado(r);
          qc.invalidateQueries({ queryKey: ["cuenta"] });
          return;
        }
        await new Promise((ok) => setTimeout(ok, Date.now() - inicio < 30_000 ? 3000 : 6000));
      }
      if (vivo) setResultado({ estado: "pendiente" });
    })();
    return () => {
      vivo = false;
    };
  }, [orden, qc]);

  async function comprar(id: string) {
    setComprando(true);
    try {
      const r = await crearOrden({ data: { paquete: id } });
      if (!r.checkout) {
        toast.error(r.error ?? "Couldn't start the payment.");
        return;
      }
      await cargarBold();
      const c: Checkout = r.checkout;
      const Bold = window.BoldCheckout!;
      new Bold({ ...c }).open();
    } catch {
      toast.error("Couldn't open the payment. Check your connection and try again.");
    } finally {
      setComprando(false);
    }
  }

  const c = cuenta.data;
  const plan = paquetes.data?.find((p) => p.tipo === "mensual");
  const activo = !!c?.mensualActivo;
  return (
    <div className="space-y-10">
      <div className="rise space-y-4">
        <h1 className="max-w-[720px] text-[34px] leading-[1.05] font-semibold sm:text-[48px]">
          One plan, 30 reports a month
        </h1>
        <p className="max-w-[620px] text-[16.5px] leading-relaxed text-muted-foreground">
          Your first report is free. From the second one on, each report uses 1 credit from your
          monthly plan. Credits you don't use stay in your account.
        </p>
      </div>

      {search.motivo === "limite" && !resultado && (
        <div className="rise rounded-xl border border-primary/25 bg-primary/[.07] px-4 py-3 text-sm">
          You've used your free report. Subscribe to order the next one.
        </div>
      )}

      {resultado && (
        <div
          className={cn(
            "rise flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm",
            resultado.estado === "aprobado" && "border-success/40 bg-success/10",
            resultado.estado === "rechazado" && "border-destructive/40 bg-destructive/10",
          )}
          role="status"
        >
          <span className="flex items-center gap-2">
            {resultado.estado === "verificando" && (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden /> Confirming your payment with
                Bold… this can take up to 2 minutes, don't close this page.
              </>
            )}
            {resultado.estado === "aprobado" && (
              <>
                <Check className="size-4 text-success" aria-hidden /> Payment approved: we added{" "}
                {resultado.informes} {resultado.informes === 1 ? "credit" : "credits"} to your
                account.
              </>
            )}
            {resultado.estado === "rechazado" && (
              <>The payment was declined. You weren't charged; you can try another method.</>
            )}
            {resultado.estado === "pendiente" && (
              <>
                Bold is still processing the payment. Your credits are added as soon as it's
                approved; you can go back to the dashboard or reload this page in a few minutes.
              </>
            )}
            {resultado.estado === "desconocido" && (
              <>We couldn't find that order in your account.</>
            )}
          </span>
          {resultado.estado === "aprobado" && (
            <Button size="sm" onClick={() => navigate({ to: "/panel" })}>
              Order a report →
            </Button>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="inline-flex h-8 items-center gap-2 rounded-full border px-3">
          <span className="size-1.5 rounded-full bg-primary" aria-hidden />
          <span className="text-muted-foreground">You have:</span>
          <b className="font-medium">{cuenta.isLoading ? "…" : textoCuenta(c) || "0 credits"}</b>
        </span>
      </div>

      {plan ? (
        <Tile
          style={{ "--d": "70ms" } as CSSProperties}
          className="rise grid max-w-[860px] gap-8 border-primary/50 p-7 hover:border-primary/70 sm:p-9 md:grid-cols-2 md:gap-12"
        >
          <div className="flex flex-col">
            <h2 className="text-lg font-semibold">{plan.nombre}</h2>
            <p className="mt-5 flex items-baseline gap-1.5">
              <span className="text-sm text-muted-foreground">USD</span>
              <span className="font-display text-6xl font-semibold tabular-nums">
                {plan.precio_usd}
              </span>
              <span className="text-sm text-muted-foreground">/ month</span>
            </p>
            <p className="mt-3 text-[15px]">
              <b className="font-semibold">{plan.informes} credits every month you pay for.</b>{" "}
              <span className="text-muted-foreground">
                1 credit is 1 full report: {usd(plan.precio_usd / plan.informes)} each.
              </span>
            </p>
            {activo && c?.mensualHasta && (
              <p className="mt-4 text-sm font-medium text-primary">
                Active until {fecha(c.mensualHasta)}
              </p>
            )}
            <Button
              className="mt-6"
              size="lg"
              variant="accent"
              disabled={comprando}
              onClick={() => comprar(plan.id)}
            >
              {comprando && <Loader2 className="size-4 animate-spin" aria-hidden />}
              {activo ? "Renew for another month" : `Subscribe for USD ${plan.precio_usd}`}
            </Button>
            <p className="mt-3 text-[13px] text-muted-foreground">
              No automatic charges: you renew each month with one click.
            </p>
          </div>
          <ul className="space-y-3.5 border-t pt-6 text-sm md:border-t-0 md:border-l md:pt-1 md:pl-12">
            {INCLUYE.map(({ icono: Icono, t }) => (
              <li key={t} className="flex items-start gap-2.5">
                <Icono className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                {t}
              </li>
            ))}
          </ul>
        </Tile>
      ) : paquetes.isLoading ? (
        <div className="h-80 max-w-[860px] animate-pulse rounded-2xl border bg-card" />
      ) : (
        <p className="text-sm text-muted-foreground" role="alert">
          We couldn't load the plan. Reload the page to try again.
        </p>
      )}

      <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <ShieldCheck className="size-4 text-primary" aria-hidden />
        Payments go through Bold, by card, PSE or Nequi. We never see or store your card details.
        The price is in US dollars (USD).
      </p>
      <p className="text-sm">
        <Link
          to="/panel"
          className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          ← Back to my reports
        </Link>
      </p>
    </div>
  );
}
