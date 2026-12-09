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

// Para quién es cada plan y qué lo hace distinto. Lo que tienen en común va en INCLUYE, una sola vez.
const PERFIL: Record<string, { para: string; usos: string[] }> = {
  cinco: {
    para: "Para seguir a tus competidores directos",
    usos: [
      "Cinco marcas, o la misma marca en cinco temporadas",
      "Compara quién invirtió más y en qué canal",
    ],
  },
  diez: {
    para: "Para agencias o varios clientes",
    usos: [
      "Diez marcas o temporadas, para repartir entre clientes",
      "Arma el panorama completo de una categoría",
    ],
  },
  mensual: {
    para: "Para equipos que analizan el mercado cada semana",
    usos: [
      "{n} informes nuevos cada mes que pagas",
      "Sin cobros automáticos: renuevas con un clic",
      "Si un mes no renuevas, no pasa nada: tus créditos siguen ahí",
    ],
  },
};

const INCLUYE = [
  { icono: Megaphone, t: "Anuncios de Meta, Instagram, descuentos y búsquedas" },
  { icono: Wallet, t: "Gasto estimado en pesos colombianos" },
  { icono: FileText, t: "Informe en español, en la web y en PDF" },
  { icono: Timer, t: "Los créditos no vencen" },
  { icono: RotateCcw, t: "Si un informe falla, el crédito vuelve" },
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
  const [comprando, setComprando] = useState<string | null>(null);
  const [resultado, setResultado] = useState<null | { estado: string; informes?: number }>(null);
  const orden = search["bold-order-id"];

  // Al volver de Bold: confirma el pago. Bold puede tardar un par de minutos en confirmar la venta, así que
  // reintenta durante ~2 minutos (cada 3 s al principio, luego cada 6 s).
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
  const lista = paquetes.data ?? [];
  return (
    <div className="space-y-10">
      <div className="rise space-y-4">
        <h1 className="max-w-[720px] text-[34px] leading-[1.05] font-semibold sm:text-[48px]">
          Pide los informes que necesites, cuando los necesites
        </h1>
        <p className="max-w-[620px] text-[16.5px] leading-relaxed text-muted-foreground">
          Tu primer informe es gratis. Desde el segundo, cada informe usa 1 crédito. Compra un
          paquete una sola vez o activa el plan mensual para recibir créditos cada mes. Los créditos
          no vencen y, si un informe falla, el crédito vuelve a tu cuenta.
        </p>
      </div>

      {search.motivo === "limite" && !resultado && (
        <div className="rise rounded-xl border border-primary/25 bg-primary/[.07] px-4 py-3 text-sm">
          Ya usaste tu informe gratis. Elige un paquete o el plan mensual para pedir el siguiente.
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
                <Loader2 className="size-4 animate-spin" aria-hidden /> Confirmando tu pago con
                Bold… puede tardar hasta 2 minutos, no cierres esta página.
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
                puedes volver al panel o recargar esta página en unos minutos.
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

      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="inline-flex h-8 items-center gap-2 rounded-full border px-3">
          <span className="size-1.5 rounded-full bg-primary" aria-hidden />
          <span className="text-muted-foreground">Hoy tienes:</span>
          <b className="font-medium">{cuenta.isLoading ? "…" : textoCuenta(c) || "0 créditos"}</b>
        </span>
      </div>

      <div className="grid gap-4 md:grid-cols-3 md:items-stretch">
        {lista.map((p, i) => {
          const destacado = p.tipo === "mensual";
          const perfil = PERFIL[p.id];
          const porInforme = Math.round((p.precio_usd / p.informes) * 100) / 100;
          const mensual = p.tipo === "mensual";
          const activo = mensual && !!c?.mensualActivo;
          return (
            <Tile
              key={p.id}
              style={{ "--d": `${i * 70}ms` } as CSSProperties}
              className={cn(
                "rise flex flex-col gap-6 p-7",
                destacado &&
                  "border-primary/50 shadow-[0_30px_80px_-40px_rgb(14_138_95_/_0.45)] hover:border-primary/70",
              )}
            >
              {destacado && (
                <span className="absolute -top-3 left-7 rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold text-primary-foreground">
                  Mejor precio por informe
                </span>
              )}
              <div>
                <h2 className="text-lg font-semibold">{p.nombre}</h2>
                {perfil && <p className="mt-1 text-sm text-muted-foreground">{perfil.para}</p>}
                <p className="mt-5 flex items-baseline gap-1.5">
                  <span className="text-sm text-muted-foreground">USD</span>
                  <span className="font-display text-5xl font-semibold tabular-nums">
                    {p.precio_usd}
                  </span>
                  {mensual && <span className="text-sm text-muted-foreground">/ mes</span>}
                </p>
                <p className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                  <span className="text-muted-foreground">
                    {usd(porInforme)} por informe · {mensual ? "cada mes" : "pago único"}
                  </span>
                </p>
              </div>
              <ul className="space-y-2.5 border-t pt-5 text-sm">
                {!mensual && (
                  <li className="flex gap-2 font-medium">
                    <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                    {p.informes} informes completos
                  </li>
                )}
                {(perfil?.usos ?? []).map((u) => (
                  <li key={u} className="flex gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                    {u.replace("{n}", String(p.informes))}
                  </li>
                ))}
              </ul>
              {activo && c?.mensualHasta && (
                <p className="mt-auto -mb-3 text-sm font-medium text-primary">
                  Activo hasta el {fecha(c.mensualHasta)}
                </p>
              )}
              <Button
                className={activo ? "" : "mt-auto"}
                size="lg"
                variant={destacado ? "accent" : "outline"}
                disabled={!!comprando}
                onClick={() => comprar(p.id)}
              >
                {comprando === p.id ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                ) : null}
                {mensual
                  ? activo
                    ? "Renovar un mes más"
                    : "Activar plan mensual"
                  : `Comprar ${p.nombre.toLowerCase()}`}
              </Button>
            </Tile>
          );
        })}
        {paquetes.isLoading &&
          [0, 1, 2].map((i) => (
            <div key={i} className="h-80 animate-pulse rounded-2xl border bg-card" />
          ))}
      </div>

      <div className="rounded-2xl border bg-card p-6">
        <h2 className="text-base font-semibold">Todos los planes incluyen</h2>
        <ul className="mt-4 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
          {INCLUYE.map(({ icono: Icono, t }) => (
            <li key={t} className="flex items-start gap-2.5">
              <Icono className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
              {t}
            </li>
          ))}
        </ul>
      </div>

      <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <ShieldCheck className="size-4 text-primary" aria-hidden />
        El pago se hace en Bold, con tarjeta, PSE o Nequi. Nunca vemos ni guardamos los datos de tu
        tarjeta. Los precios están en dólares (USD).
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
