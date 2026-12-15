import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState, type CSSProperties } from "react";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Tile } from "@/components/Tile";
import { CLAVE_NO_CONTAR } from "@/lib/visitas";
import { useEsAdmin } from "@/lib/admin";
import { cn } from "@/lib/utils";

// Internal dashboard: how many people reach the site and how many use the platform.
// Data comes from the resumen_analitica RPC, which refuses anyone not listed in public.admins.

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [{ title: "Traffic & usage · REA Marketing" }, { name: "robots", content: "noindex" }],
  }),
  component: Admin,
});

type Dia = { dia: string; visitantes: number; vistas: number; registros: number; informes: number };
type Resumen = {
  desde: string;
  dias: number;
  seguimiento_desde: string | null;
  totales: {
    visitantes: number;
    sesiones: number;
    vistas: number;
    visitantes_landing: number;
    visitantes_blog: number;
    registros: number;
    usuarios_activos: number;
    usuarios_con_informe: number;
    informes: number;
    informes_listos: number;
    pagos: number;
    ingresos_usd: number;
    usuarios_total: number;
    informes_total: number;
  };
  serie: Dia[];
  paginas: { ruta: string; visitantes: number; vistas: number }[];
  fuentes: { fuente: string; visitantes: number }[];
  dispositivos: Record<string, number>;
  ultimos_registros: { creado: string; informes: number }[];
};

const RANGOS = [7, 30, 90] as const;

function Admin() {
  const [dias, setDias] = useState<(typeof RANGOS)[number]>(30);
  const admin = useEsAdmin();
  const q = useQuery({
    queryKey: ["resumen-analitica", dias],
    enabled: admin.data === true,
    queryFn: async () => {
      const { data, error } = await supabase.rpc(
        "resumen_analitica" as never,
        { p_dias: dias } as never,
      );
      if (error) throw new Error(error.message);
      return data as unknown as Resumen;
    },
  });

  if (admin.isLoading) return <Cargando />;
  if (!admin.data)
    return (
      <div className="mx-auto max-w-md py-24 text-center">
        <h1 className="font-display text-2xl font-semibold">Not available</h1>
        <p className="mt-2 text-muted-foreground">
          This page is only for the site's administrators.
        </p>
      </div>
    );

  const r = q.data;
  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="space-y-3">
          <h1 className="rise text-[34px] leading-[1.05] font-semibold sm:text-[44px]">
            Traffic & usage
          </h1>
          <p
            className="rise max-w-[620px] text-muted-foreground"
            style={{ "--d": ".06s" } as CSSProperties}
          >
            Who reaches the site, where they come from, and how many go on to sign up, order a
            report and pay.
          </p>
        </div>
        <div
          className="rise flex rounded-xl border p-1"
          role="group"
          aria-label="Date range"
          style={{ "--d": ".1s" } as CSSProperties}
        >
          {RANGOS.map((d) => (
            <button
              key={d}
              onClick={() => setDias(d)}
              aria-pressed={dias === d}
              className={cn(
                "rounded-lg px-3 py-1.5 text-sm transition-colors",
                dias === d
                  ? "bg-foreground/[.08] text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Last {d} days
            </button>
          ))}
        </div>
      </div>

      {q.isError && (
        <p className="rounded-xl border border-destructive/40 p-4 text-sm text-destructive">
          Couldn't load the numbers: {(q.error as Error).message}
        </p>
      )}
      {!r ? (
        <Cargando />
      ) : (
        <>
          <AvisoSeguimiento desde={r.seguimiento_desde} />
          <Cifras r={r} />
          <Grafico serie={r.serie} />
          <div className="grid gap-6 lg:grid-cols-2">
            <Embudo r={r} />
            <Fuentes r={r} />
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <Paginas r={r} />
            <Registros r={r} />
          </div>
          <NoContar />
        </>
      )}
    </div>
  );
}

function Cargando() {
  return (
    <div className="grid place-items-center py-24 text-muted-foreground">
      <Loader2 className="size-5 animate-spin" aria-label="Loading" />
    </div>
  );
}

const n = (x: number) => x.toLocaleString("en-US");
const pct = (a: number, b: number) => (b > 0 ? `${Math.round((a / b) * 100)}%` : "–");
const dia = (iso: string) =>
  new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });

function AvisoSeguimiento({ desde }: { desde: string | null }) {
  const txt = desde
    ? `Visit tracking started on ${new Date(desde).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}. Visits before that date aren't here; signups, reports and payments cover the full history.`
    : "Visit tracking is on, but no visits have been recorded yet. Signups, reports and payments already cover the full history.";
  return <p className="rounded-xl border bg-card px-4 py-3 text-sm text-muted-foreground">{txt}</p>;
}

function Cifras({ r }: { r: Resumen }) {
  const t = r.totales;
  const items: [string, string, string][] = [
    ["Visitors", n(t.visitantes), `${n(t.vistas)} page views · ${n(t.sesiones)} visits`],
    ["Landing page visitors", n(t.visitantes_landing), `${n(t.visitantes_blog)} on the blog`],
    ["Sign-ups", n(t.registros), `${n(t.usuarios_total)} accounts in total`],
    ["Active users", n(t.usuarios_activos), "signed in and used the app"],
    [
      "Reports ordered",
      n(t.informes),
      `${n(t.informes_listos)} ready · ${n(t.informes_total)} all time`,
    ],
    ["Payments", n(t.pagos), `USD ${n(t.ingresos_usd)} collected`],
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
      {items.map(([k, v, s], i) => (
        <Tile key={k} className="rise p-4" style={{ "--d": `${0.04 * i}s` } as CSSProperties}>
          <dt className="eyebrow">{k}</dt>
          <dd className="mt-1 font-display text-3xl font-semibold tabular-nums">{v}</dd>
          <dd className="mt-1 text-xs text-muted-foreground">{s}</dd>
        </Tile>
      ))}
    </dl>
  );
}

/** Daily visitors as bars; hover a day for its full breakdown. */
function Grafico({ serie }: { serie: Dia[] }) {
  const [sel, setSel] = useState<number | null>(null);
  const W = 960;
  const H = 220;
  const pad = { t: 12, r: 8, b: 26, l: 36 };
  const max = Math.max(4, ...serie.map((d) => d.visitantes));
  const tope = Math.ceil(max / 4) * 4;
  const ancho = (W - pad.l - pad.r) / Math.max(1, serie.length);
  const barra = Math.max(2, Math.min(28, ancho - 2));
  const y = (v: number) => pad.t + (H - pad.t - pad.b) * (1 - v / tope);
  const base = y(0);
  const cada = Math.ceil(serie.length / 8);
  const d = sel != null ? serie[sel] : undefined;

  function barraPath(x: number, v: number) {
    const top = y(v);
    const h = base - top;
    if (h <= 0) return "";
    const rr = Math.min(4, h, barra / 2);
    return `M${x},${base} V${top + rr} Q${x},${top} ${x + rr},${top} H${x + barra - rr} Q${x + barra},${top} ${x + barra},${top + rr} V${base} Z`;
  }

  return (
    <Tile className="p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-lg font-semibold">Visitors per day</h2>
        <p className="text-sm text-muted-foreground tabular-nums" aria-live="polite">
          {d
            ? `${dia(d.dia)}: ${n(d.visitantes)} visitors · ${n(d.vistas)} views · ${n(d.registros)} sign-ups · ${n(d.informes)} reports`
            : "Hover a day for details"}
        </p>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label="Unique visitors per day"
        onMouseLeave={() => setSel(null)}
      >
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line
              x1={pad.l}
              x2={W - pad.r}
              y1={y(tope * f)}
              y2={y(tope * f)}
              className="stroke-foreground/10"
              strokeWidth={1}
            />
            <text
              x={pad.l - 8}
              y={y(tope * f) + 4}
              textAnchor="end"
              className="fill-muted-foreground text-[11px] tabular-nums"
            >
              {tope * f}
            </text>
          </g>
        ))}
        {serie.map((p, i) => {
          const x = pad.l + i * ancho + (ancho - barra) / 2;
          return (
            <g key={p.dia}>
              <path
                d={barraPath(x, p.visitantes)}
                className={cn(
                  "fill-primary transition-opacity",
                  sel != null && sel !== i && "opacity-40",
                )}
              />
              {p.registros > 0 && (
                <circle
                  cx={x + barra / 2}
                  cy={y(p.visitantes) - 8}
                  r={3}
                  className="fill-foreground"
                />
              )}
              {i % cada === 0 && (
                <text
                  x={x + barra / 2}
                  y={H - 8}
                  textAnchor="middle"
                  className="fill-muted-foreground text-[11px]"
                >
                  {dia(p.dia)}
                </text>
              )}
              <rect
                x={pad.l + i * ancho}
                y={pad.t}
                width={ancho}
                height={H - pad.t - pad.b}
                fill="transparent"
                onMouseEnter={() => setSel(i)}
                onFocus={() => setSel(i)}
              />
            </g>
          );
        })}
      </svg>
      <p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
        <span className="inline-block size-2 rounded-full bg-foreground" aria-hidden /> a dot marks
        a day with sign-ups
      </p>
    </Tile>
  );
}

function Barra({
  label,
  v,
  max,
  extra,
}: {
  label: string;
  v: number;
  max: number;
  extra?: string;
}) {
  return (
    <li className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="truncate">{label}</span>
        <span className="shrink-0 tabular-nums text-muted-foreground">
          <span className="font-medium text-foreground">{n(v)}</span>
          {extra ? ` · ${extra}` : ""}
        </span>
      </div>
      <div className="h-2 rounded-full bg-foreground/[.06]">
        <div
          className="h-2 rounded-full bg-primary"
          style={{ width: `${max > 0 ? Math.max(v > 0 ? 2 : 0, (v / max) * 100) : 0}%` }}
        />
      </div>
    </li>
  );
}

function Embudo({ r }: { r: Resumen }) {
  const t = r.totales;
  const pasos: [string, number][] = [
    ["Visited the site", t.visitantes],
    ["Signed up", t.registros],
    ["Ordered a report", t.usuarios_con_informe],
    ["Paid", t.pagos],
  ];
  return (
    <Tile className="p-5 sm:p-6">
      <h2 className="font-display text-lg font-semibold">Funnel</h2>
      <p className="mt-1 mb-5 text-sm text-muted-foreground">
        People at each step in the period; the percentage is from the step before.
      </p>
      <ol className="space-y-4">
        {pasos.map(([k, v], i) => (
          <Barra
            key={k}
            label={k}
            v={v}
            max={pasos[0]?.[1] ?? 0}
            {...(i > 0 ? { extra: pct(v, pasos[i - 1]?.[1] ?? 0) } : {})}
          />
        ))}
      </ol>
    </Tile>
  );
}

function Fuentes({ r }: { r: Resumen }) {
  const max = Math.max(0, ...r.fuentes.map((f) => f.visitantes));
  const disp = Object.entries(r.dispositivos).sort((a, b) => b[1] - a[1]);
  const totalDisp = disp.reduce((s, [, v]) => s + v, 0);
  return (
    <Tile className="p-5 sm:p-6">
      <h2 className="font-display text-lg font-semibold">Where visitors come from</h2>
      <p className="mt-1 mb-5 text-sm text-muted-foreground">
        The referring site or the utm_source tag of each visit.
      </p>
      {r.fuentes.length === 0 ? (
        <Vacio />
      ) : (
        <ul className="space-y-4">
          {r.fuentes.map((f) => (
            <Barra key={f.fuente} label={f.fuente} v={f.visitantes} max={max} />
          ))}
        </ul>
      )}
      {totalDisp > 0 && (
        <p className="mt-6 text-sm text-muted-foreground">
          {disp.map(([k, v]) => `${k} ${pct(v, totalDisp)}`).join(" · ")}
        </p>
      )}
    </Tile>
  );
}

function Paginas({ r }: { r: Resumen }) {
  return (
    <Tile className="overflow-hidden p-0">
      <h2 className="px-5 pt-5 font-display text-lg font-semibold sm:px-6 sm:pt-6">Top pages</h2>
      {r.paginas.length === 0 ? (
        <div className="p-5 sm:p-6">
          <Vacio />
        </div>
      ) : (
        <table className="mt-3 w-full text-sm">
          <thead className="text-left">
            <tr>
              <th className="eyebrow px-5 py-2.5 font-medium sm:px-6">Page</th>
              <th className="eyebrow px-5 py-2.5 text-right font-medium">Visitors</th>
              <th className="eyebrow px-5 py-2.5 text-right font-medium sm:pr-6">Views</th>
            </tr>
          </thead>
          <tbody>
            {r.paginas.map((p) => (
              <tr key={p.ruta} className="border-t">
                <td className="max-w-[260px] truncate px-5 py-2.5 font-mono text-[13px] sm:px-6">
                  {p.ruta}
                </td>
                <td className="px-5 py-2.5 text-right tabular-nums">{n(p.visitantes)}</td>
                <td className="px-5 py-2.5 text-right tabular-nums text-muted-foreground sm:pr-6">
                  {n(p.vistas)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Tile>
  );
}

function Registros({ r }: { r: Resumen }) {
  return (
    <Tile className="overflow-hidden p-0">
      <h2 className="px-5 pt-5 font-display text-lg font-semibold sm:px-6 sm:pt-6">
        Latest sign-ups
      </h2>
      <table className="mt-3 w-full text-sm">
        <thead className="text-left">
          <tr>
            <th className="eyebrow px-5 py-2.5 font-medium sm:px-6">Signed up</th>
            <th className="eyebrow px-5 py-2.5 text-right font-medium sm:pr-6">Reports</th>
          </tr>
        </thead>
        <tbody>
          {r.ultimos_registros.map((u) => (
            <tr key={u.creado} className="border-t">
              <td className="px-5 py-2.5 sm:px-6">
                {new Date(u.creado).toLocaleString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </td>
              <td className="px-5 py-2.5 text-right tabular-nums sm:pr-6">{n(u.informes)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Tile>
  );
}

function Vacio() {
  return <p className="text-sm text-muted-foreground">No visits recorded in this period yet.</p>;
}

/** Lets the admin keep their own browsing out of the numbers. */
function NoContar() {
  const [off, setOff] = useState(() => localStorage.getItem(CLAVE_NO_CONTAR) === "1");
  function cambiar() {
    if (off) localStorage.removeItem(CLAVE_NO_CONTAR);
    else localStorage.setItem(CLAVE_NO_CONTAR, "1");
    setOff(!off);
  }
  return (
    <label className="flex items-center gap-3 text-sm text-muted-foreground">
      <input type="checkbox" checked={off} onChange={cambiar} className="size-4 accent-primary" />
      Don't count my own visits from this browser
    </label>
  );
}
