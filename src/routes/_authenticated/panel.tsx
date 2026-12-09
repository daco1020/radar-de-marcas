import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState, type CSSProperties, type FormEvent } from "react";
import { ArrowRight, FileDown } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusBadge } from "@/components/StatusBadge";
import { MonthRangePicker } from "@/components/MonthRangePicker";
import { fecha, limpiarDominio, STATUS_LABEL } from "@/lib/format";
import { nombreCorto, nombrePeriodo, periodoValido, ultimosMeses } from "@/lib/periodo";
import { PASOS } from "@/lib/pasos";
import { abrirArchivo, abrirPdf } from "@/lib/archivos";
import { cn } from "@/lib/utils";
import { usoSiguiente, useCuenta } from "@/lib/cuenta";
import { SaldoCreditos } from "@/components/SaldoCreditos";
import { Tile } from "@/components/Tile";
import { Pasos } from "@/components/Pasos";

export const Route = createFileRoute("/_authenticated/panel")({
  head: () => ({
    meta: [
      { title: "Dashboard · REA Marketing" },
      {
        name: "description",
        content: "Order marketing reports on competitor brands and review your history.",
      },
      { property: "og:title", content: "Dashboard · REA Marketing" },
      { property: "og:description", content: "Order marketing reports on competitor brands." },
    ],
  }),
  component: Panel,
});

type Report = {
  id: string;
  brand_name: string;
  domain: string;
  period: string;
  status: string;
  steps: unknown;
  created_at: string;
  pdf_path: string | null;
  html_path: string | null;
};

function avance(r: Report): number {
  const s = (r.steps ?? {}) as Record<string, string>;
  return PASOS.filter(([k]) => s[k] === "done").length;
}

const FILTROS = [
  ["", "All"],
  ["done", "Ready"],
  ["running", "In progress"],
  ["queued", "Queued"],
  ["error", "Failed"],
] as const;

function Panel() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [domain, setDomain] = useState("");
  const [period, setPeriod] = useState(() => ultimosMeses(2) ?? "2026-10_2026-11");
  const [q, setQ] = useState("");
  const [estado, setEstado] = useState("");
  const { data: reports, isLoading } = useQuery({
    queryKey: ["reports"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reports")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Report[];
    },
  });

  // Live progress for reports in progress, without reloading.
  useEffect(() => {
    const ch = supabase
      .channel(`reports-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "reports" }, () =>
        qc.invalidateQueries({ queryKey: ["reports"] }),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [qc]);

  const acceso = useCuenta();
  const valido =
    name.trim().length >= 2 && limpiarDominio(domain).includes(".") && periodoValido(period);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!valido) return;
    if (acceso.data && !acceso.data.puede) {
      navigate({ to: "/credits", search: { motivo: "limite" } });
      return;
    }
    navigate({
      to: "/confirm",
      search: { name: name.trim(), domain: limpiarDominio(domain), period },
    });
  }

  const cuenta = useMemo(() => {
    const c: Record<string, number> = {};
    (reports ?? []).forEach((r) => {
      c[r.status] = (c[r.status] ?? 0) + 1;
    });
    return c;
  }, [reports]);

  const lista = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (reports ?? []).filter(
      (r) =>
        (!estado || r.status === estado) &&
        (!t ||
          r.brand_name.toLowerCase().includes(t) ||
          r.domain.toLowerCase().includes(t) ||
          nombrePeriodo(r.period).toLowerCase().includes(t)),
    );
  }, [reports, q, estado]);

  const sinCredito = !!acceso.data && !acceso.data.puede;
  const enProceso = (cuenta["running"] ?? 0) + (cuenta["queued"] ?? 0);

  return (
    <div className="space-y-16">
      <div className="grid items-end gap-8 lg:grid-cols-[1fr_auto]">
        <div className="space-y-4">
          <h1 className="rise max-w-[680px] text-[34px] leading-[1.05] font-semibold sm:text-[48px]">
            Which brand's marketing do you want to see?
          </h1>
          <p
            className="rise max-w-[600px] text-[16.5px] leading-relaxed text-muted-foreground"
            style={{ "--d": ".06s" } as CSSProperties}
          >
            Enter the brand and its website, then pick the months. We find its official page, pull
            together its ads, social posts, discounts and searches, and hand you a report with its
            estimated ad spend.
          </p>
        </div>
        <div
          className="rise flex flex-wrap items-stretch gap-2"
          style={{ "--d": ".12s" } as CSSProperties}
        >
          {acceso.data && <SaldoCreditos c={acceso.data} />}
          {!!reports?.length && (
            <dl className="flex gap-2">
              {(
                [
                  ["Ordered", reports.length],
                  ["Ready", cuenta["done"] ?? 0],
                  ["In progress", enProceso],
                ] as const
              ).map(([k, v]) => (
                <div key={k} className="min-w-[86px] rounded-2xl border bg-card px-4 py-3">
                  <dt className="eyebrow">{k}</dt>
                  <dd className="mt-0.5 font-display text-2xl font-semibold tabular-nums">{v}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>

      <Tile className="rise p-6 sm:p-8" style={{ "--d": ".16s" } as CSSProperties}>
        <form onSubmit={onSubmit} className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-[22px] font-semibold">Order a new report</h2>
            <Pasos actual={1} />
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="m">Brand</Label>
              <Input
                id="m"
                required
                minLength={2}
                placeholder="e.g. Koaj"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="off"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="w">Store website</Label>
              <Input
                id="w"
                required
                placeholder="e.g. koaj.co"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                onBlur={() => setDomain(limpiarDominio(domain))}
                autoComplete="off"
                aria-describedby="w-ayuda"
              />
              <p id="w-ayuda" className="text-[13px] text-muted-foreground">
                We use the website to find its official Meta page.
              </p>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Which months do you want to see?</Label>
            <MonthRangePicker value={period} onChange={setPeriod} />
          </div>
          {sinCredito && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/[.07] px-4 py-3.5">
              <p className="text-sm">
                <b>You've used your free report.</b>{" "}
                <span className="text-muted-foreground">
                  Keep going with a credit pack or the monthly plan, from USD 6.63 per report.
                </span>
              </p>
              <Button asChild size="sm" variant="accent">
                <Link to="/credits">See packs</Link>
              </Button>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t pt-6">
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {sinCredito ? (
                "You have no reports available."
              ) : valido ? (
                <>
                  Ready to look up <b className="text-foreground">{name.trim()}</b>.{" "}
                  {acceso.data && usoSiguiente(acceso.data)}
                </>
              ) : (
                "Enter the brand and its website to continue."
              )}
            </p>
            {sinCredito ? (
              <Button asChild>
                <Link to="/credits" search={{ motivo: "limite" }}>
                  Buy credits{" "}
                  <ArrowRight className="transition-transform group-hover/btn:translate-x-0.5" />
                </Link>
              </Button>
            ) : (
              <Button type="submit" disabled={!valido} size="lg">
                Find its page{" "}
                <ArrowRight className="transition-transform group-hover/btn:translate-x-0.5" />
              </Button>
            )}
          </div>
        </form>
      </Tile>

      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-[22px] font-semibold">Your reports</h2>
            {!!enProceso && (
              <p className="text-sm text-muted-foreground">
                Reports in progress update on their own; you can close this page.
              </p>
            )}
          </div>
          {!!reports?.length && (
            <Input
              type="search"
              placeholder="Search by brand, website or month"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="h-10 w-full sm:w-72"
              aria-label="Search your reports"
            />
          )}
        </div>
        {!!reports?.length && (
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
            {FILTROS.map(([v, t]) => {
              const n = v ? (cuenta[v] ?? 0) : reports.length;
              if (v && !n) return null;
              return (
                <button
                  key={v}
                  type="button"
                  onClick={() => setEstado(v)}
                  aria-pressed={estado === v}
                  className={cn(
                    "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px] transition-colors",
                    estado === v
                      ? "border-foreground/20 bg-foreground/[.08] text-foreground"
                      : "text-muted-foreground hover:border-foreground/20 hover:text-foreground",
                  )}
                >
                  {t} <span className="tabular-nums opacity-60">{n}</span>
                </button>
              );
            })}
          </div>
        )}

        {isLoading ? (
          <div className="space-y-2" aria-busy="true" aria-label="Loading reports">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-16 animate-pulse rounded-2xl border bg-card" />
            ))}
          </div>
        ) : !reports?.length ? (
          <div className="rounded-2xl border border-dashed border-foreground/15 px-6 py-14 text-center">
            <p className="font-display text-lg font-semibold">You don't have any reports yet</p>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
              Your first one is free. Enter a brand above and in under half an hour it'll be here,
              ready to view online or download as a PDF.
            </p>
          </div>
        ) : !lista.length ? (
          <div className="rounded-2xl border px-4 py-10 text-center text-muted-foreground">
            No reports match “{q || "that filter"}”.{" "}
            <button
              type="button"
              className="text-foreground underline underline-offset-4"
              onClick={() => {
                setQ("");
                setEstado("");
              }}
            >
              Show all
            </button>
          </div>
        ) : (
          <>
            {/* Desktop: table */}
            <div className="hidden overflow-hidden rounded-2xl border bg-card md:block">
              <table className="w-full text-sm">
                <thead className="text-left">
                  <tr>
                    {["Brand", "Months", "Status", "Date", ""].map((h) => (
                      <th key={h} className="eyebrow px-5 py-3.5 font-medium">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {lista.map((r, i) => (
                    <tr
                      key={r.id}
                      className="rise border-t transition-colors hover:bg-foreground/[.025]"
                      style={{ "--d": `${Math.min(i, 8) * 40}ms` } as CSSProperties}
                    >
                      <td className="px-5 py-3.5">
                        <Marca r={r} />
                      </td>
                      <td className="px-5 py-3.5">{nombreCorto(r.period)}</td>
                      <td className="px-5 py-3.5">
                        <Estado r={r} />
                      </td>
                      <td className="px-5 py-3.5 text-muted-foreground">{fecha(r.created_at)}</td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <Acciones r={r} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {/* Mobile: cards */}
            <ul className="space-y-3 md:hidden">
              {lista.map((r) => (
                <li key={r.id} className="space-y-3 rounded-2xl border bg-card p-4">
                  <div className="flex items-start justify-between gap-3">
                    <Marca r={r} />
                    <Estado r={r} />
                  </div>
                  <div className="flex items-center justify-between text-sm text-muted-foreground">
                    <span>{nombreCorto(r.period)}</span>
                    <span>{fecha(r.created_at)}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Acciones r={r} />
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}

function Marca({ r }: { r: Report }) {
  return (
    <div className="flex items-center gap-3">
      <span
        className="grid size-9 shrink-0 place-items-center rounded-xl border border-foreground/10 bg-foreground/[.04] font-display font-semibold text-primary"
        aria-hidden
      >
        {r.brand_name.charAt(0).toUpperCase()}
      </span>
      <div className="min-w-0">
        <div className="truncate font-medium">{r.brand_name}</div>
        <div className="truncate text-xs text-muted-foreground">{r.domain}</div>
      </div>
    </div>
  );
}

function Estado({ r }: { r: Report }) {
  if (r.status !== "running") return <StatusBadge status={r.status} />;
  const n = avance(r);
  return (
    <div
      className="min-w-[120px] space-y-1"
      title={`${STATUS_LABEL["running"]}: ${n} of ${PASOS.length} steps`}
    >
      <div className="flex items-center justify-between gap-2">
        <StatusBadge status="running" />
        <span className="text-xs tabular-nums text-muted-foreground">
          {n}/{PASOS.length}
        </span>
      </div>
      <div className="h-1 overflow-hidden rounded-full bg-foreground/[.08]">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#4cc796] to-primary transition-all duration-700"
          style={{ width: `${(n / PASOS.length) * 100}%` }}
        />
      </div>
    </div>
  );
}

function Acciones({ r }: { r: Report }) {
  if (r.status === "done")
    return (
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="ghost" onClick={() => abrirPdf(r.pdf_path, r.html_path)}>
          <FileDown aria-hidden /> PDF
        </Button>
        <Button size="sm" onClick={() => abrirArchivo(r.html_path)}>
          Open report
        </Button>
      </div>
    );
  return (
    <Button size="sm" variant="ghost" asChild>
      <Link to="/report/$id" params={{ id: r.id }}>
        {r.status === "error" ? "See what happened" : "See progress"} <ArrowRight aria-hidden />
      </Link>
    </Button>
  );
}
