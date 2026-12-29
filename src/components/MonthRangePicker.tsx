import { useState } from "react";
import { cn } from "@/lib/utils";
import {
  MAX_MESES,
  MESES,
  MESES_CORTOS,
  aPeriodo,
  anios,
  incluyeMesActual,
  leerPeriodo,
  nombrePeriodo,
  ultimoMes,
  ultimosMeses,
} from "@/lib/periodo";

/**
 * Selector de meses: un clic marca el primer mes y otro el último (hasta 3 meses del mismo año).
 * Desde 2027 una fila de botones cambia el año. Los meses que todavía no empiezan quedan deshabilitados.
 */
export function MonthRangePicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (p: string) => void;
}) {
  const sel = leerPeriodo(value);
  const lista = anios();
  const [anioElegido, setAnio] = useState<number | null>(null); // año en pantalla, si no es el del periodo
  const anio = anioElegido ?? sel?.anio ?? lista[lista.length - 1]!;
  const tope = ultimoMes(anio);
  const [ancla, setAncla] = useState<number | null>(null); // primer clic, esperando el segundo
  const [hover, setHover] = useState<number | null>(null);

  function pulsar(m: number) {
    if (m > tope) return;
    if (ancla == null) {
      setAncla(m);
      onChange(aPeriodo(anio, m, m));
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
        ? aPeriodo(anio, desde, hasta)
        : aPeriodo(anio, Math.min(ancla, recortado), Math.max(ancla, recortado)),
    );
    setAncla(null);
    setHover(null);
  }

  // Rango que se ve resaltado: el elegido o, mientras se elige, el que quedaría con el mouse encima.
  let vista: { desde: number; hasta: number } | null = sel?.anio === anio ? sel : null;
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
    { t: "Último mes", n: 1, p: ultimosMeses(1) },
    { t: "Últimos 2 meses", n: 2, p: ultimosMeses(2) },
    { t: "Últimos 3 meses", n: 3, p: ultimosMeses(3) },
  ].filter((x) => {
    // A comienzos de año, un atajo que no cabe entero en el mismo año no se muestra.
    const r = leerPeriodo(x.p);
    return !!r && r.hasta - r.desde + 1 === x.n;
  });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Atajos de periodo">
        {atajos.map((x) => (
          <button
            key={x.t}
            type="button"
            onClick={() => {
              setAncla(null);
              setAnio(null);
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
      {lista.length > 1 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Año">
          {lista.map((y) => (
            <button
              key={y}
              type="button"
              aria-pressed={y === anio}
              onClick={() => {
                setAncla(null);
                setHover(null);
                setAnio(y);
              }}
              className={cn(
                "inline-flex h-9 items-center rounded-[10px] border px-4 text-sm transition-colors",
                y === anio
                  ? "border-primary/40 bg-primary/[.12] font-semibold text-foreground"
                  : "text-muted-foreground hover:border-foreground/25 hover:text-foreground",
              )}
            >
              {y}
            </button>
          ))}
        </div>
      )}
      <div
        className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-12"
        role="group"
        aria-label={`Meses de ${anio}`}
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
              aria-label={`${MESES[i]} ${anio}${futuro ? " (todavía no empieza)" : ""}`}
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
            Ahora elige el último mes (máximo {MAX_MESES}), o deja solo{" "}
            <b className="text-foreground capitalize">{MESES[ancla - 1]}</b>.
          </span>
        ) : sel ? (
          <span>
            <b>{nombrePeriodo(value)}</b>
            <span className="text-muted-foreground">
              {" "}
              · comparado con los mismos meses de {sel.anio - 1}.
            </span>
            {incluyeMesActual(value) && (
              <span className="text-progress">
                {" "}
                El mes en curso sale parcial: las semanas que no han terminado quedan marcadas.
              </span>
            )}
          </span>
        ) : (
          <span className="text-muted-foreground">
            Elige de 1 a {MAX_MESES} meses del mismo año.
          </span>
        )}
      </div>
    </div>
  );
}
