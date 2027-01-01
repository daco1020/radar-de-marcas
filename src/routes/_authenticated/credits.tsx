import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type CSSProperties } from "react";
import { INICIO, Pasos } from "@/components/Pasos";
import { Check, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { confirmarPago, crearOrden, type Checkout } from "@/lib/pagos.functions";
import { medirCompra } from "@/lib/analitica";
import { contarCompra } from "@/lib/anuncios";
import {
  compraDeOrden,
  estadoOrden,
  textoCuenta,
  useCuenta,
  usePaquetes,
  useSinEstrenar,
} from "@/lib/cuenta";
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
        content: "30 informes de marketing de tu competencia cada mes por USD 30.",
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

const EN_CADA_INFORME = [
  "Anuncios de Meta y TikTok, Instagram, descuentos y búsquedas",
  "Gasto estimado por canal, semana a semana",
  "Las jugadas que puedes copiar, con sus pasos",
  "Versión web y PDF",
];
const TUS_CREDITOS = [
  "Vencen al terminar el mes que pagaste",
  "Si un informe falla, recuperas el crédito",
  "Cada mes que renuevas recibes 30 nuevos",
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
          // Sin esperar: medir la venta no puede retrasar la entrada al panel.
          void compraDeOrden(orden).then(
            (compra) => {
              if (!compra) return;
              void medirCompra(orden, compra);
              void contarCompra(orden, compra);
            },
            () => undefined,
          );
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
  // Mientras se averigua, quien llega del registro ya ve su versión.
  const nueva = useSinEstrenar() ?? search.motivo === "bienvenida";
  return (
    <div className="space-y-8 sm:space-y-10">
      {nueva && <Pasos actual={2} pasos={INICIO} className="rise" />}

      <div className="grid items-start gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="rise space-y-4 lg:pt-2">
          <h1 className="max-w-[640px] text-[34px] leading-[1.05] font-semibold sm:text-[48px]">
            {nueva
              ? "Compra tus créditos y pide tu primer informe"
              : "Un solo plan: 30 informes al mes"}
          </h1>
          <p className="max-w-[540px] text-[16.5px] leading-relaxed text-muted-foreground">
            {nueva
              ? "Cada crédito es un informe completo de la marca que elijas. Apenas se apruebe el pago, escribes la primera."
              : "Cada crédito es un informe completo de la marca que elijas."}
          </p>
          {!nueva && (
            <p className="text-[15px]">
              Tienes <b className="font-semibold">{textoCuenta(c) || "…"}</b>
              {search.motivo === "limite" && !c?.puede && ". Compra más para pedir otro informe."}
            </p>
          )}
        </div>

        <div className="space-y-3 lg:row-span-2">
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
                    Bold todavía está procesando el pago. Apenas lo apruebe sumamos tus créditos y
                    te llevamos a escribir la marca. También puedes cerrar esta página y volver más
                    tarde.
                  </>
                )}
                {resultado.estado === "desconocido" && <>No encontramos esa orden en tu cuenta.</>}
              </span>
            </div>
          )}

          {plan ? (
            <section
              aria-labelledby="plan"
              className="rise rounded-2xl border border-primary/45 bg-card p-6 shadow-[0_24px_48px_-28px_rgb(14_138_95_/_0.35)] sm:p-8"
              style={{ "--d": "70ms" } as CSSProperties}
            >
              <h2 id="plan" className="text-lg font-semibold">
                {plan.nombre}
              </h2>
              {activo && c?.mensualHasta && (
                <p className="mt-1 text-sm font-medium text-primary">
                  Activo hasta el {fecha(c.mensualHasta)}
                </p>
              )}
              <p className="mt-4 flex items-baseline gap-2">
                <span className="font-display text-[56px] leading-none font-semibold tracking-[-0.04em] tabular-nums">
                  {usd(plan.precio_usd)}
                </span>
                <span className="text-muted-foreground">al mes</span>
              </p>
              <dl className="mt-6 divide-y border-y text-[15px]">
                <div className="flex justify-between gap-4 py-3">
                  <dt className="text-muted-foreground">Recibes</dt>
                  <dd className="font-medium">{plan.informes} créditos</dd>
                </div>
                <div className="flex justify-between gap-4 py-3">
                  <dt className="text-muted-foreground">Cada informe te sale en</dt>
                  <dd className="font-medium tabular-nums">
                    {usd(plan.precio_usd / plan.informes)}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-3">
                  <dt className="text-muted-foreground">Renovación</dt>
                  <dd className="text-right font-medium">La haces tú, sin cobro automático</dd>
                </div>
              </dl>
              <Button
                className="mt-6 w-full"
                size="lg"
                variant="accent"
                disabled={comprando}
                onClick={() => comprar(plan.id)}
              >
                {comprando && <Loader2 className="size-4 animate-spin" aria-hidden />}
                {activo ? "Renovar otro mes" : `Comprar ${plan.informes} créditos`}
              </Button>
              <p className="mt-4 flex gap-2.5 text-[13px] leading-relaxed text-muted-foreground">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                Pagas en Bold con tarjeta, PSE o Nequi. Nunca vemos ni guardamos los datos de tu
                tarjeta.
              </p>
            </section>
          ) : paquetes.isLoading ? (
            <div className="h-[400px] animate-pulse rounded-2xl border bg-card" />
          ) : (
            <p className="text-sm text-muted-foreground" role="alert">
              No pudimos cargar el plan. Recarga la página para intentarlo de nuevo.
            </p>
          )}
        </div>

        <div className="rise space-y-9" style={{ "--d": "120ms" } as CSSProperties}>
          <TreintaInformes />
          <div className="grid gap-8 sm:grid-cols-2">
            <Lista titulo="En cada informe" items={EN_CADA_INFORME} />
            <Lista titulo="Tus créditos" items={TUS_CREDITOS} />
          </div>
        </div>
      </div>
    </div>
  );
}

function Lista({ titulo, items }: { titulo: string; items: string[] }) {
  return (
    <div>
      <h2 className="text-[17px] font-semibold">{titulo}</h2>
      <ul className="mt-3 space-y-2.5 text-[15px] leading-snug text-muted-foreground">
        {items.map((t) => (
          <li key={t} className="flex gap-2.5">
            <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            {t}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Lo que se compra, dibujado: una hoja de informe por crédito. La primera es la que se pide en el paso siguiente. */
function TreintaInformes() {
  return (
    <div
      className="grid max-w-[600px] grid-cols-10 gap-1.5 sm:gap-2.5"
      role="img"
      aria-label="30 créditos, 30 informes"
    >
      {Array.from({ length: 30 }, (_, i) => (
        <svg
          key={i}
          viewBox="0 0 30 40"
          className={i ? "text-primary/45" : "text-primary-foreground"}
          aria-hidden
        >
          <rect
            x=".5"
            y=".5"
            width="29"
            height="39"
            rx="3.5"
            className={i ? "fill-card stroke-input" : "fill-primary stroke-primary"}
          />
          <path
            d="M6 8h11M6 12h7"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity=".7"
          />
          {[0, 1, 2, 3].map((b) => {
            const h = 5 + ((i * 7 + b * 5 + i * b) % 12);
            return (
              <rect
                key={b}
                x={6 + b * 5}
                y={34 - h}
                width="3"
                height={h}
                rx=".8"
                fill="currentColor"
              />
            );
          })}
        </svg>
      ))}
    </div>
  );
}
