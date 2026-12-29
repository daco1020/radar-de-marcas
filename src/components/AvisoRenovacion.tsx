import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { CalendarClock, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Cuenta } from "@/lib/cuenta";
import { avisoRenovacion } from "@/lib/renovacion";

const CLAVE = "rea-aviso-renovacion";

function leer(): string | null {
  try {
    return localStorage.getItem(CLAVE);
  } catch {
    return null;
  }
}

/** Reminder to renew the monthly plan. Closing it hides it until the plan ends or the next month. */
export function AvisoRenovacion({ c }: { c: Cuenta }) {
  const [cerrado, setCerrado] = useState(leer);
  const texto = avisoRenovacion(c);
  const id = `${c.mensualHasta}:${c.mensualActivo ? "antes" : "despues"}`;
  if (!texto || cerrado === id) return null;

  function cerrar() {
    setCerrado(id);
    try {
      localStorage.setItem(CLAVE, id);
    } catch {
      // Without storage, the reminder comes back on the next visit.
    }
  }

  return (
    <div className="relative mx-auto max-w-[1160px] px-5 pt-4 print:hidden">
      <div
        role="status"
        className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border border-primary/30 bg-primary/[.07] py-3 pr-12 pl-4 text-sm"
      >
        <p className="flex min-w-0 flex-1 basis-64 items-start gap-2.5">
          <CalendarClock className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
          <span>
            <b className="font-semibold">{texto}</b>{" "}
            <span className="text-muted-foreground">
              {c.mensualActivo
                ? "Renew now and the new month starts when this one ends."
                : "Renew to get credits for another month."}{" "}
              The credits you have left stay in your account.
            </span>
          </span>
        </p>
        <Button asChild size="sm" variant="accent">
          <Link to="/credits">Renew plan</Link>
        </Button>
        <button
          type="button"
          onClick={cerrar}
          aria-label="Close reminder"
          className="absolute top-6 right-7 inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-foreground/[.06] hover:text-foreground"
        >
          <X className="size-4" aria-hidden />
        </button>
      </div>
    </div>
  );
}
