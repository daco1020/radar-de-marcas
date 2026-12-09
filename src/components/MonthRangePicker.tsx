import { useState } from "react";
import { cn } from "@/lib/utils";
import {
  ANIO,
  MAX_MESES,
  MESES,
  MESES_CORTOS,
  aPeriodo,
  incluyeMesActual,
  leerPeriodo,
  nombrePeriodo,
  ultimoMes,
  ultimosMeses,
} from "@/lib/periodo";

/**
 * Month picker: one click sets the first month and another the last (up to 3 months of 2026).
 * Months that haven't started yet are disabled.
 */
export function MonthRangePicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (p: string) => void;
}) {
  const tope = ultimoMes();
  const sel = leerPeriodo(value);
  const [ancla, setAncla] = useState<number | null>(null); // primer clic, esperando el segundo
  const [hover, setHover] = useState<number | null>(null);

  function pulsar(m: number) {
    if (m > tope) return;
    if (ancla == null) {
      setAncla(m);
      onChange(aPeriodo(m, m));
      return;
    }
    const desde = Math.min(ancla, m),
      hasta = Math.max(ancla, m);
    const recortado =
      hasta - desde >= MAX_MESES
        ? m > ancla
          ? ancla + MAX_MESES - 1
          : ancla - MAX_MESES + 1
        : null;
    onChange(
      recortado == null
        ? aPeriodo(desde, hasta)
        : aPeriodo(Math.min(ancla, recortado), Math.max(ancla, recortado)),
    );
    setAncla(null);
    setHover(null);
  }

  // Rango que se ve resaltado: el elegido o, mientras se elige, el que quedaría con el mouse encima.
  let vista = sel;
  if (ancla != null && hover != null) {
    let a = Math.min(ancla, hover),
      b = Math.max(ancla, hover);
    if (b - a >= MAX_MESES) {
      if (hover > ancla) b = ancla + MAX_MESES - 1;
      else a = ancla - MAX_MESES + 1;
    }
    vista = { desde: a, hasta: b };
  }

  const atajos = [
    { t: "Last month", p: ultimosMeses(1) },
    { t: "Last 2 months", p: ultimosMeses(2) },
    { t: "Last 3 months", p: ultimosMeses(3) },
  ].filter((x) => x.p);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Period shortcuts">
        {atajos.map((x) => (
          <button
            key={x.t}
            type="button"
            onClick={() => {
              setAncla(null);
              onChange(x.p!);
            }}
            className={cn(
              "inline-flex h-8 items-center rounded-full border px-3 text-[13px] transition-colors",
              value === x.p
                ? "border-foreground/20 bg-foreground/[.08] text-foreground"
                : "text-muted-foreground hover:border-foreground/20 hover:text-foreground",
            )}
          >
            {x.t}
          </button>
        ))}
      </div>
      <div
        className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-12"
        role="group"
        aria-label={`Months of ${ANIO}`}
        onMouseLeave={() => setHover(null)}
      >
        {MESES_CORTOS.map((corto, i) => {
          const m = i + 1;
          const futuro = m > tope;
          const dentro = !!vista && m >= vista.desde && m <= vista.hasta;
          const borde = !!vista && (m === vista.desde || m === vista.hasta);
          return (
            <button
              key={m}
              type="button"
              disabled={futuro}
              onClick={() => pulsar(m)}
              onMouseEnter={() => setHover(m)}
              aria-pressed={dentro}
              aria-label={`${MESES[i]} ${ANIO}${futuro ? " (hasn't started yet)" : ""}`}
              className={cn(
                "h-11 rounded-[10px] border text-sm capitalize transition-[background-color,border-color,color,transform] duration-200 active:scale-[.97]",
                futuro &&
                  "cursor-not-allowed border-dashed border-foreground/10 text-foreground/25",
                !futuro &&
                  !dentro &&
                  "bg-foreground/[.02] text-muted-foreground hover:border-foreground/25 hover:text-foreground",
                dentro && !borde && "border-primary/25 bg-primary/[.12] text-foreground",
                borde && "border-primary bg-primary font-semibold text-primary-foreground",
                ancla === m && "shadow-[0_0_0_4px_rgb(14_138_95_/_0.18)]",
              )}
            >
              {corto}
            </button>
          );
        })}
      </div>
      <div className="rounded-xl border bg-foreground/[.02] px-4 py-3 text-sm" aria-live="polite">
        {ancla != null ? (
          <span className="text-muted-foreground">
            Now pick the last month (up to {MAX_MESES}), or keep just{" "}
            <b className="text-foreground">{MESES[ancla - 1]}</b>.
          </span>
        ) : sel ? (
          <span>
            <b>{nombrePeriodo(value)}</b>
            <span className="text-muted-foreground">
              {" "}
              · compared with the same months of {ANIO - 1}.
            </span>
            {incluyeMesActual(value) && (
              <span className="text-progress">
                {" "}
                The current month is partial: weeks that haven't ended yet are flagged.
              </span>
            )}
          </span>
        ) : (
          <span className="text-muted-foreground">
            Pick 1 to {MAX_MESES} months of {ANIO}.
          </span>
        )}
      </div>
    </div>
  );
}
