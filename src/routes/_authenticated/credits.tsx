import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type CSSProperties } from "react";
import { Tile } from "@/components/Tile";
import { FileText, Loader2, Megaphone, RotateCcw, ShieldCheck, Timer, Wallet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { confirmarPago, crearOrden, type Checkout } from "@/lib/pagos.functions";
import { estadoOrden, textoCuenta, useCuenta, usePaquetes } from "@/lib/cuenta";
import { guardarOrden, olvidarOrden, ordenPendiente } from "@/lib/regreso";
import { cn } from "@/lib/utils";

// Muro de pago: cada informe cuesta 1 crédito. Los créditos vienen con el plan mensual y se pagan con Bold.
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
      { title: "Créditos · REA Marketing" },
      {
        name: "description",
        content: "30 informes de marketing de tu competencia cada mes por USD 19.",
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
      {
        once: true,
      },
    );
    if (!prev) document.head.appendChild(s);
    else listo();
  });
}

const INCLUYE = [
  { icono: Megaphone, t: "Anuncios de Meta, Instagram, descuentos y búsquedas" },
  { icono: Wallet, t: "Gasto estimado por canal" },
  { icono: FileText, t: "Informe en la web y en PDF" },
  { icono: Timer, t: "Los créditos no vencen" },
  { icono: RotateCcw, t: "Si un informe falla, recuperas el crédito" },
];

const fecha = (iso: string) =>
  new Date(iso).toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" });

const usd = (n: number) => `USD ${Number.isInteger(n) ? n : n.toFixed(2).replace(".", ",")}`;

function Creditos() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const cuenta = useCuenta();
  const paquetes = usePaquetes();
  const [comprando, setComprando] = useState(false);
  const [resultado, setResultado] = useState<null | { estado: string }>(null);
  const deBold = search["bold-order-id"];
  const [orden, setOrden] = useState(() => deBold ?? ordenPendiente());

  // Espera a que se apruebe la orden y lleva al panel para escribir la marca. Quien la aprueba es el webhook de Bold,
  // que marca la orden en la base; confirmarPago la consulta directo en Bold por si el aviso tarda o no llega.
  // Al volver de Bold se muestra el avance; si solo hay una orden abierta en este navegador, espera en silencio.
  useEffect(() => {
    if (!orden) return;
    const visible = orden === deBold;
    let vivo = true;
    (async () => {
      if (visible) setResultado({ estado: "verificando" });
      const inicio = Date.now();
      for (let n = 0; vivo && Date.now() - inicio < 30 * 60_000; n++) {
        const reciente = Date.now() - inicio < 120_000;
        const estado =
          (visible && reciente) || n % 12 === 0
            ? await confirmarPago({ data: { orderId: orden } }).then(
                (r) => r.estado,
                () => "pendiente",
              )
            : await estadoOrden(orden).catch(() => "pendiente");
        if (!vivo) return;
        if (estado === "aprobado") {
          olvidarOrden(orden);
          await qc.invalidateQueries({ queryKey: ["cuenta"] });
          if (vivo) navigate({ to: "/panel", search: { pago: "aprobado" }, replace: true });
          return;
        }
        // En silencio sigue esperando tras un rechazo: en la ventana de Bold se puede reintentar con la misma orden.
        if (estado === "desconocido" || (estado === "rechazado" && visible)) {
          olvidarOrden(orden);
          if (visible) setResultado({ estado });
          return;
        }
        if (visible && !reciente) setResultado({ estado: "pendiente" });
        await new Promise((ok) => setTimeout(ok, Date.now() - inicio < 30_000 ? 3000 : 6000));
      }
    })();
    return () => {
      vivo = false;
    };
  }, [orden, deBold, qc, navigate]);

  async function comprar(id: string) {
    setComprando(true);
    try {
      const r = await crearOrden({
        data: { paquete: id, origen: window.location.origin },
      });
      if (!r.checkout) {
        toast.error(r.error ?? "No se pudo iniciar el pago.");
        return;
      }
      await cargarBold();
      const c: Checkout = r.checkout;
      guardarOrden(c.orderId);
      setResultado(null);
      setOrden(c.orderId);
      const Bold = window.BoldCheckout!;
      new Bold({ ...c }).open();
    } catch {
      toast.error("No se pudo abrir el pago. Revisa tu conexión e intenta de nuevo.");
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
          Un solo plan: 30 informes al mes
        </h1>
        <p className="max-w-[620px] text-[16.5px] leading-relaxed text-muted-foreground">
          Cada informe usa 1 crédito de tu plan mensual. Los créditos que no uses se quedan en tu
          cuenta.
        </p>
      </div>

      {search.motivo === "bienvenida" && !resultado && !c?.puede && (
        <div className="rise rounded-xl border border-primary/25 bg-primary/[.07] px-4 py-3 text-sm">
          <b className="font-semibold">Tu cuenta está lista.</b> Compra tus 30 créditos y, apenas se
          apruebe el pago, escribes la marca que quieres analizar.
        </div>
      )}

      {search.motivo === "limite" && !resultado && (
        <div className="rise rounded-xl border border-primary/25 bg-primary/[.07] px-4 py-3 text-sm">
          Necesitas créditos para pedir un informe. Suscríbete y recibes 30.
        </div>
      )}

      {resultado && (
        <div
          className={cn(
            "rise flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm",
            resultado.estado === "rechazado" && "border-destructive/40 bg-destructive/10",
          )}
          role="status"
        >
          <span className="flex items-center gap-2">
            {resultado.estado === "verificando" && (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden /> Confirmando tu pago con
                Bold… puede tardar hasta 2 minutos, no cierres esta página.
              </>
            )}
            {resultado.estado === "rechazado" && (
              <>El pago fue rechazado. No se te cobró; puedes intentar con otro medio.</>
            )}
            {resultado.estado === "pendiente" && (
              <>
                Bold todavía está procesando el pago. Apenas lo apruebe sumamos tus créditos y te
                llevamos a escribir la marca. También puedes cerrar esta página y volver más tarde.
              </>
            )}
            {resultado.estado === "desconocido" && <>No encontramos esa orden en tu cuenta.</>}
          </span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="inline-flex h-8 items-center gap-2 rounded-full border px-3">
          <span className="size-1.5 rounded-full bg-primary" aria-hidden />
          <span className="text-muted-foreground">Tienes:</span>
          <b className="font-medium">{cuenta.isLoading ? "…" : textoCuenta(c) || "0 créditos"}</b>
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
              <span className="text-sm text-muted-foreground">/ mes</span>
            </p>
            <p className="mt-3 text-[15px]">
              <b className="font-semibold">{plan.informes} créditos por cada mes que pagues.</b>{" "}
              <span className="text-muted-foreground">
                1 crédito es 1 informe completo: {usd(plan.precio_usd / plan.informes)} cada uno.
              </span>
            </p>
            {activo && c?.mensualHasta && (
              <p className="mt-4 text-sm font-medium text-primary">
                Activo hasta el {fecha(c.mensualHasta)}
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
              {activo
                ? "Renovar otro mes"
                : `Comprar ${plan.informes} créditos por USD ${plan.precio_usd}`}
            </Button>
            <p className="mt-3 text-[13px] text-muted-foreground">
              Sin cobros automáticos: tú renuevas cada mes con un clic.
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
          No pudimos cargar el plan. Recarga la página para intentarlo de nuevo.
        </p>
      )}

      <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <ShieldCheck className="size-4 text-primary" aria-hidden />
        El pago se hace con Bold, por tarjeta, PSE o Nequi. Nunca vemos ni guardamos los datos de tu
        tarjeta. El precio está en dólares (USD).
      </p>
      <p className="text-sm">
        <Link
          to="/panel"
          className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          ← Volver a mis informes
        </Link>
      </p>
    </div>
  );
}
