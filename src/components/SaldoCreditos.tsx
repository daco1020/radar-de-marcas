import { Link } from "@tanstack/react-router";
import { Coins, Infinity as SinLimite, Sparkles } from "lucide-react";
import { disponibles, textoCuenta, type Cuenta } from "@/lib/cuenta";
import { cn } from "@/lib/utils";

/** Saldo de la cuenta: cuántos informes puede pedir y cómo conseguir más. */
export function SaldoCreditos({ c }: { c: Cuenta }) {
  const n = disponibles(c);
  const vacio = !c.ilimitado && n === 0;
  const detalle = c.ilimitado
    ? "Sin límite"
    : c.gratis
      ? c.saldo > 0
        ? `1 gratis + ${c.saldo} ${c.saldo === 1 ? "crédito" : "créditos"}`
        : "Tu informe gratis"
      : n === 0
        ? "Sin créditos"
        : n === 1
          ? "1 crédito"
          : `${n} créditos`;
  const Icono = c.ilimitado ? SinLimite : c.gratis ? Sparkles : Coins;
  return (
    <Link
      to="/creditos"
      aria-label={`Disponibles: ${textoCuenta(c) || detalle}. Ver créditos`}
      className={cn(
        "group flex min-w-[168px] items-center gap-3 rounded-xl border px-3 py-2 transition-colors",
        vacio
          ? "border-primary bg-primary text-primary-foreground hover:bg-primary/90"
          : "border-primary/30 bg-primary/5 hover:border-primary/60",
      )}
    >
      <span
        className={cn(
          "grid size-9 shrink-0 place-items-center rounded-lg",
          vacio ? "bg-primary-foreground/15" : "bg-primary/10 text-primary",
        )}
        aria-hidden
      >
        <Icono className="size-4" />
      </span>
      <span className="min-w-0 text-left">
        <span className={cn("eyebrow block", vacio && "text-primary-foreground/80")}>
          Disponibles
        </span>
        <span className="flex items-baseline gap-1.5">
          {!c.ilimitado && <span className="font-display text-2xl font-semibold">{n}</span>}
          <span className={cn("text-sm", c.ilimitado && "font-display text-lg font-semibold")}>
            {c.ilimitado ? detalle : n === 1 ? "informe" : "informes"}
          </span>
        </span>
        <span
          className={cn(
            "block text-xs",
            vacio ? "text-primary-foreground/90" : "text-muted-foreground group-hover:text-primary",
          )}
        >
          {vacio ? "Comprar créditos →" : c.ilimitado ? "Ver paquetes" : `${detalle} · Comprar más`}
        </span>
      </span>
    </Link>
  );
}
