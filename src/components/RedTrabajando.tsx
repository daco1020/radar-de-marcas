import { useEffect, useState } from "react";

/**
 * "Network at work" animation for a report being built: the report sits in the middle, linked to
 * the sources the engine reads. Data packets travel along the links, the source in use lights up,
 * finished sources turn green, and the centre pulses while the numbers and the report are assembled.
 */

type Estado = "pending" | "running" | "done" | "error";
type Nodo = { k: string; label: string; x: number; y: number; paso: string };

const W = 720;
const H = 300;
const CX = W / 2;
const CY = 150;

// Sources around the report, and the engine step that reads each one.
const NODOS: Nodo[] = [
  { k: "meta", label: "Anuncios de Meta", x: 110, y: 64, paso: "ads" },
  { k: "tiktok", label: "TikTok", x: 96, y: 168, paso: "ads" },
  { k: "ig", label: "Instagram", x: 160, y: 258, paso: "ads" },
  { k: "catalog", label: "Catálogo", x: 560, y: 258, paso: "catalog" },
  { k: "google", label: "Búsquedas", x: 624, y: 168, paso: "search" },
  { k: "web", label: "Sitio web", x: 610, y: 64, paso: "site" },
];
// Steps that happen in the report itself, once the sources are read.
const CENTRO = ["compute", "images", "narrative", "report", "pdf"];
const FRASE: Record<string, string> = {
  ads: "Leyendo sus anuncios, TikTok e Instagram",
  catalog: "Leyendo el catálogo de la tienda",
  search: "Consultando las búsquedas en Google",
  site: "Leyendo la página de inicio",
  compute: "Calculando semana a semana",
  images: "Reuniendo imágenes",
  narrative: "Escribiendo hallazgos y veredicto",
  report: "Armando el informe",
  pdf: "Preparando el PDF",
};

function curva(n: Nodo) {
  // Gentle curve from the source to the centre, bowed toward the vertical middle.
  const mx = (n.x + CX) / 2;
  const my = (n.y + CY) / 2 + (n.y < CY ? -18 : n.y > CY ? 18 : 0);
  return `M ${n.x} ${n.y} Q ${mx} ${my} ${CX} ${CY}`;
}

function useMenosMovimiento() {
  const [menos, setMenos] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const upd = () => setMenos(mq.matches);
    upd();
    mq.addEventListener("change", upd);
    return () => mq.removeEventListener("change", upd);
  }, []);
  return menos;
}

export function RedTrabajando({
  steps,
  enCola = false,
}: {
  steps: Record<string, string>;
  enCola?: boolean;
}) {
  const menos = useMenosMovimiento();
  const st = (p: string): Estado => (steps[p] as Estado) ?? "pending";
  const actual = [...NODOS.map((n) => n.paso), ...CENTRO].find((p) => st(p) === "running");
  const centroActivo = CENTRO.some((p) => st(p) === "running");
  const frase = enCola
    ? "Esperando a que el motor lo tome"
    : actual
      ? FRASE[actual]
      : "Conectando con las fuentes";

  return (
    <figure className="red-trabajando relative" aria-label={`${frase}…`}>
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-hidden>
        <defs>
          <radialGradient id="rt-halo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="var(--primary)" stopOpacity=".22" />
            <stop offset="100%" stopColor="var(--primary)" stopOpacity="0" />
          </radialGradient>
          <filter id="rt-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" />
          </filter>
        </defs>

        {/* faint background grid of dots */}
        {Array.from({ length: 7 }).map((_, r) =>
          Array.from({ length: 15 }).map((__, c) => (
            <circle
              key={`${r}-${c}`}
              cx={24 + c * 48}
              cy={18 + r * 44}
              r="1.2"
              className="fill-foreground/[.07]"
            />
          )),
        )}

        <circle cx={CX} cy={CY} r="110" fill="url(#rt-halo)" />

        {NODOS.map((n, i) => {
          const e = enCola ? "pending" : st(n.paso);
          const d = curva(n);
          const activo = e === "running";
          return (
            <g key={n.k}>
              <path
                d={d}
                fill="none"
                strokeWidth={activo ? 1.8 : 1.2}
                className={
                  e === "done"
                    ? "stroke-primary/45"
                    : activo
                      ? "stroke-progress/70"
                      : "stroke-foreground/12"
                }
                strokeDasharray={e === "pending" ? "3 5" : undefined}
              />
              {/* data packets travelling to the report */}
              {!menos && !enCola && e !== "error" && (
                <>
                  {(activo ? [0, 1, 2] : [0]).map((j) => (
                    <circle
                      key={j}
                      r={activo ? 3.2 : 2.4}
                      className={
                        activo
                          ? "fill-progress"
                          : e === "done"
                            ? "fill-primary"
                            : "fill-foreground/25"
                      }
                    >
                      <animateMotion
                        dur={`${activo ? 1.6 : e === "done" ? 3.2 : 4.5}s`}
                        begin={`${(i * 0.37 + j * 0.55).toFixed(2)}s`}
                        repeatCount="indefinite"
                        path={d}
                        keyPoints="0;1"
                        keyTimes="0;1"
                        calcMode="spline"
                        keySplines=".4 0 .2 1"
                      />
                      <animate
                        attributeName="opacity"
                        values="0;1;1;0"
                        keyTimes="0;.15;.85;1"
                        dur={`${activo ? 1.6 : e === "done" ? 3.2 : 4.5}s`}
                        begin={`${(i * 0.37 + j * 0.55).toFixed(2)}s`}
                        repeatCount="indefinite"
                      />
                    </circle>
                  ))}
                </>
              )}
              {/* the source node */}
              {activo && !menos && (
                <circle cx={n.x} cy={n.y} r="9" className="fill-progress/40 rt-ping" />
              )}
              <circle
                cx={n.x}
                cy={n.y}
                r="9"
                className={
                  e === "done"
                    ? "fill-primary stroke-primary"
                    : activo
                      ? "fill-progress stroke-progress"
                      : e === "error"
                        ? "fill-destructive stroke-destructive"
                        : "fill-card stroke-foreground/25"
                }
                strokeWidth="1.5"
              />
              {e === "done" && (
                <path
                  d={`M ${n.x - 3.5} ${n.y + 0.2} l 2.4 2.4 l 4.6 -4.8`}
                  fill="none"
                  stroke="white"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
              <text
                x={n.x}
                y={n.y + (n.y > CY ? 30 : -18)}
                textAnchor="middle"
                className={
                  "text-[24px] sm:text-[14px] " +
                  (activo
                    ? "fill-foreground font-semibold"
                    : e === "done"
                      ? "fill-foreground/80"
                      : "fill-muted-foreground")
                }
              >
                {n.label}
              </text>
            </g>
          );
        })}

        {/* the report in the middle */}
        {!menos && (
          <>
            <circle cx={CX} cy={CY} r="30" className="fill-none stroke-primary/40 rt-ring" />
            <circle
              cx={CX}
              cy={CY}
              r="30"
              className="fill-none stroke-primary/30 rt-ring"
              style={{ animationDelay: "1.2s" }}
            />
          </>
        )}
        <circle
          cx={CX}
          cy={CY}
          r="30"
          className={centroActivo ? "fill-progress" : "fill-primary"}
          filter="url(#rt-glow)"
          opacity=".35"
        />
        <circle
          cx={CX}
          cy={CY}
          r="26"
          className={
            (centroActivo ? "fill-progress" : "fill-primary") + (menos ? "" : " rt-breathe")
          }
        />
        {/* a small document icon */}
        <g
          transform={`translate(${CX - 9} ${CY - 11})`}
          fill="none"
          stroke="white"
          strokeWidth="1.7"
        >
          <path d="M2 0 h9 l5 5 v15 a2 2 0 0 1 -2 2 h-12 a2 2 0 0 1 -2 -2 v-18 a2 2 0 0 1 2 -2 z" />
          <path d="M5 11 h8 M5 15 h8 M5 7 h4" strokeLinecap="round" />
        </g>
      </svg>
      <figcaption className="mt-1 flex items-center justify-center gap-2 text-sm text-muted-foreground">
        {!menos && (
          <span className="rt-dots" aria-hidden>
            <i />
            <i />
            <i />
          </span>
        )}
        <span>{frase}</span>
      </figcaption>
    </figure>
  );
}
