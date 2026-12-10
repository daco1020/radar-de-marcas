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
      { title: "Report progress · REA Marketing" },
      { name: "description", content: "Follow your marketing report as it's built, live." },
      { property: "og:title", content: "Report progress · REA Marketing" },
      { property: "og:description", content: "Follow your report as it's built." },
    ],
  }),
  component: Informe,
});

const DOT: Record<string, true> = { pending: true, running: true, done: true, error: true };
const TXT: Record<string, string> = {
  pending: "pending",
  running: "running…",
  done: "done",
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
        <p className="font-display text-lg font-semibold">We couldn't find this report</p>
        <p className="mt-2 text-sm text-muted-foreground">
          The link may be incomplete, or the report may belong to another account.
        </p>
        <Button asChild variant="outline" className="mt-5">
          <Link to="/panel">Go to my reports</Link>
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
                ? `${r.brand_name}'s report is ready`
                : fallo
                  ? `${r.brand_name}'s report couldn't be finished`
                  : `We're building ${r.brand_name}'s report`}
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
                See what {r.brand_name} did and what to copy
              </p>
              <p className="text-sm text-muted-foreground">
                Open it online to filter and explore the charts, or download the PDF to share with
                your team{min != null ? `. Built in ${min} min` : ""}.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button size="lg" onClick={() => abrirArchivo(r.html_path)}>
                Open report{" "}
                <ArrowRight
                  className="transition-transform group-hover/btn:translate-x-0.5"
                  aria-hidden
                />
              </Button>
              <Button size="lg" variant="outline" onClick={() => abrirPdf(r.pdf_path, r.html_path)}>
                <FileDown aria-hidden /> Download PDF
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
              {hechos} of {PASOS.length} steps{min != null ? ` · ${min} min` : ""}
            </span>
          </div>
          <div
            className="h-1.5 overflow-hidden rounded-full bg-foreground/[.07]"
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Report progress"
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
              ? "Queued: it starts as soon as the engine is free."
              : fallo
                ? "It stopped at the step marked below."
                : "It usually takes under half an hour. You can close this page: the report stays in your list and keeps building."}
          </p>
        </Tile>
      )}

      {fallo && (
        <div className="space-y-4 rounded-2xl border border-destructive/30 bg-destructive/[.07] p-6">
          <p className="text-destructive">
            {r.error ?? "Something went wrong while we were building the report."}
          </p>
          <p className="text-sm text-muted-foreground">
            Nothing was charged: the credit or your free report is back in your account. You can
            order it again.
          </p>
          <Button variant="outline" asChild>
            <Link to="/panel">Go to my reports</Link>
          </Button>
        </div>
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">{listo ? "What we gathered" : "What we're doing"}</h2>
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
