import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const INFORME = ["Marca y meses", "Página de Meta", "Informe"] as const;
export const INICIO = ["Cuenta creada", "Comprar créditos", "Elegir la marca"] as const;

/** Riel de 3 pasos: los del informe o, con `pasos={INICIO}`, los de una cuenta nueva. `actual` va de 1 a 3. */
export function Pasos({
  actual,
  pasos = INFORME,
  className,
}: {
  actual: 1 | 2 | 3;
  pasos?: readonly string[];
  className?: string;
}) {
  const inicio = pasos === INICIO;
  return (
    <ol
      className={cn("flex items-center gap-2 text-[13px]", className)}
      aria-label={inicio ? "Pasos para empezar" : "Pasos del informe"}
    >
      {pasos.map((t, i) => {
        const n = i + 1;
        const hecho = n < actual;
        const on = n === actual;
        return (
          <li key={t} className="flex items-center gap-2" aria-current={on ? "step" : undefined}>
            {i > 0 && (
              <span
                className={cn(
                  "h-px w-5 transition-colors duration-500 sm:w-8",
                  n <= actual ? "bg-primary" : "bg-border",
                )}
                aria-hidden
              />
            )}
            <span
              className={cn(
                "grid size-6 place-items-center rounded-full border text-[11px] font-semibold transition-all duration-500",
                hecho && "border-primary bg-primary/15 text-primary",
                on &&
                  "border-primary bg-primary text-primary-foreground shadow-[0_0_0_5px_rgb(14_138_95_/_0.12)]",
                !hecho && !on && "border-foreground/15 text-muted-foreground",
              )}
            >
              {hecho ? <Check className="size-3.5" aria-hidden /> : n}
            </span>
            <span
              className={cn(
                inicio && on ? "inline" : "hidden md:inline",
                on ? "text-foreground" : "text-muted-foreground",
              )}
            >
              {t}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
