import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, type CSSProperties } from "react";
import { ArrowRight, Check, FileDown, Loader2, X } from "lucide-react";
import { Pasos } from "@/components/Pasos";
import { RedTrabajando } from "@/components/RedTrabajando";
import { Tile } from "@/components/Tile";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/StatusBadge";
import { abrirArchivo, abrirPdf } from "@/lib/archivos";
import { PASOS } from "@/lib/pasos";
import { nombrePeriodo } from "@/lib/periodo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/report/$id")({
  head: () => ({
    meta: [
      { title: "Avance del informe · REA Marketing" },
      { name: "description", content: "Sigue en vivo el avance de tu informe de marketing." },
      { property: "og:title", content: "Avance del informe · REA Marketing" },
      { property: "og:description", content: "Sigue en vivo el avance de tu informe." },
    ],
  }),
  component: Informe,
});

const DOT: Record<string, true> = { pending: true, running: true, done: true, error: true };
const TXT: Record<string, string> = {
  pending: "pendiente",
  running: "en curso…",
  done: "listo",
  error: "error",
};

function Informe() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const { data: r, isLoading } = useQuery({
    queryKey: ["report", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("reports").select("*").eq("id", id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    const ch = supabase
      .channel(`report-${id}-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "reports", filter: `id=eq.${id}` },
        (p) => {
          qc.setQueryData(["report", id], p.new);
          qc.invalidateQueries({ queryKey: ["reports"] });
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [id, qc]);

  if (isLoading)
    return (
      <div className="space-y-4" aria-busy="true">
        <div className="h-12 w-2/3 animate-pulse rounded-xl bg-foreground/[.04]" />
        <div className="h-40 animate-pulse rounded-2xl border bg-card" />
      </div>
    );
  if (!r)
    return (
      <div className="rounded-2xl border bg-card p-8">
        <p className="font-display text-lg font-semibold">No encontramos este informe</p>
        <p className="mt-2 text-sm text-muted-foreground">
          Puede que el enlace esté incompleto o que el informe sea de otra cuenta.
        </p>
        <Button asChild variant="outline" className="mt-5">
          <Link to="/panel">Ir a mis informes</Link>
        </Button>
      </div>
    );
  const steps = (r.steps ?? {}) as Record<string, string>;
  const hechos = PASOS.filter(([k]) => steps[k] === "done").length;
  const pct = Math.round((hechos / PASOS.length) * 100);
  const min = r.started_at
    ? Math.max(
        0,
        Math.round(
          ((r.finished_at ? new Date(r.finished_at) : new Date()).getTime() -
            new Date(r.started_at).getTime()) /
            60000,
        ),
      )
    : null;
  const listo = r.status === "done";
  const fallo = r.status === "error";

  return (
    <div className="space-y-8">
      <div className="rise space-y-5 text-center">
        <Pasos actual={3} className="justify-center" />
        <div className="flex flex-col items-center gap-3">
          <div className="space-y-2">
            <h1 className="text-[32px] leading-[1.08] font-semibold text-balance sm:text-[44px]">
              {listo
                ? `El informe de ${r.brand_name} está listo`
                : fallo
                  ? `El informe de ${r.brand_name} no se pudo terminar`
                  : `Estamos armando el informe de ${r.brand_name}`}
            </h1>
            <p className="text-muted-foreground">
              {nombrePeriodo(r.period)} · {r.domain}
            </p>
          </div>
          <StatusBadge status={r.status} />
        </div>
      </div>

      {listo && (
        <Tile className="rise overflow-hidden p-6 sm:p-8">
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(60%_100%_at_50%_0%,rgb(14_138_95_/_0.16),transparent)]"
            aria-hidden
          />
          <div className="relative flex flex-wrap items-center justify-between gap-6">
            <div className="max-w-xl space-y-2">
              <p className="font-display text-xl font-semibold">
                Ya puedes ver qué hizo {r.brand_name} y qué copiar
              </p>
              <p className="text-sm text-muted-foreground">
                Ábrelo en la web para filtrar y explorar las gráficas, o descárgalo en PDF para
                compartirlo con tu equipo{min != null ? `. Se armó en ${min} min` : ""}.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button size="lg" onClick={() => abrirArchivo(r.html_path)}>
                Abrir informe{" "}
                <ArrowRight
                  className="transition-transform group-hover/btn:translate-x-0.5"
                  aria-hidden
                />
              </Button>
              <Button size="lg" variant="outline" onClick={() => abrirPdf(r.pdf_path, r.html_path)}>
                <FileDown aria-hidden /> Descargar PDF
              </Button>
            </div>
          </div>
        </Tile>
      )}

      {!listo && (
        <Tile className="rise space-y-4 p-6 sm:p-8">
          {!fallo && <RedTrabajando steps={steps} enCola={r.status === "queued"} />}
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="font-display text-5xl font-semibold tabular-nums">{pct}%</span>
            <span className="text-sm text-muted-foreground tabular-nums">
              {hechos} de {PASOS.length} pasos{min != null ? ` · ${min} min` : ""}
            </span>
          </div>
          <div
            className="h-1.5 overflow-hidden rounded-full bg-foreground/[.07]"
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Avance del informe"
          >
            <div
              className={cn(
                "h-full rounded-full transition-[width] duration-700 ease-[cubic-bezier(.16,1,.3,1)]",
                fallo ? "bg-destructive" : "bg-gradient-to-r from-[#4cc796] to-primary",
              )}
              style={{ width: `${Math.max(pct, 2)}%` }}
            />
          </div>
          <p className="text-sm text-muted-foreground">
            {r.status === "queued"
              ? "En cola: empieza en cuanto el motor esté libre."
              : fallo
                ? "Se detuvo en el paso marcado abajo."
                : "Suele tomar menos de media hora. Puedes cerrar esta página: el informe queda en tu lista y se sigue armando."}
          </p>
        </Tile>
      )}

      {fallo && (
        <div className="space-y-4 rounded-2xl border border-destructive/30 bg-destructive/[.07] p-6">
          <p className="text-destructive">
            {r.error ?? "Ocurrió un error mientras armábamos el informe."}
          </p>
          <p className="text-sm text-muted-foreground">
            No se descontó nada: el crédito ya volvió a tu cuenta. Puedes pedirlo de nuevo.
          </p>
          <Button variant="outline" asChild>
            <Link to="/panel">Ir a mis informes</Link>
          </Button>
        </div>
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">
          {listo ? "Lo que juntamos" : "Qué estamos haciendo"}
        </h2>
        <ol className="overflow-hidden rounded-2xl border bg-card">
          {PASOS.map(([k, label], i) => {
            const st = DOT[steps[k] ?? ""] ? steps[k]! : "pending";
            return (
              <li
                key={k}
                className={cn(
                  "rise flex items-center gap-4 border-t px-5 py-3.5 first:border-t-0 transition-colors",
                  st === "running" && "bg-progress/[.05]",
                )}
                style={{ "--d": `${i * 35}ms` } as CSSProperties}
              >
                <span
                  className={cn(
                    "grid size-6 shrink-0 place-items-center rounded-full border transition-colors duration-500",
                    st === "done" && "border-primary/40 bg-primary/15 text-primary",
                    st === "running" && "border-progress/50 text-progress",
                    st === "error" && "border-destructive/50 text-destructive",
                    st === "pending" && "border-foreground/12",
                  )}
                  aria-hidden
                >
                  {st === "done" ? (
                    <Check className="size-3.5" />
                  ) : st === "running" ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : st === "error" ? (
                    <X className="size-3.5" />
                  ) : null}
                </span>
                <span className={cn("flex-1", st === "pending" && "text-muted-foreground")}>
                  {label}
                </span>
                <span
                  className={cn(
                    "text-xs",
                    st === "done" && "text-primary",
                    st === "running" && "text-progress",
                    st === "error" && "text-destructive",
                    st === "pending" && "text-muted-foreground",
                  )}
                >
                  {TXT[st]}
                </span>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
