import { Link } from "@tanstack/react-router";
import { Coins, Infinity as SinLimite, Sparkles } from "lucide-react";
import { disponibles, textoCuenta, type Cuenta } from "@/lib/cuenta";
import { cn } from "@/lib/utils";

/** Saldo de la cuenta: cuántos informes puede pedir y cómo conseguir más. */
export function SaldoCreditos({ c }: { c: Cuenta }) {
  const n = disponibles(c);
  const vacio = !c.ilimitado && n === 0;
  const detalle = c.ilimitado
    ? "Unlimited"
    : c.gratis
      ? c.saldo > 0
        ? `1 free + ${c.saldo} ${c.saldo === 1 ? "credit" : "credits"}`
        : "Your free report"
      : n === 0
        ? "No credits"
        : n === 1
          ? "1 credit"
          : `${n} credits`;
  const Icono = c.ilimitado ? SinLimite : c.gratis ? Sparkles : Coins;
  return (
    <Link
      to="/credits"
      aria-label={`Available: ${textoCuenta(c) || detalle}. See credits`}
      className={cn(
        "group flex min-w-[188px] items-center gap-3 rounded-2xl border px-4 py-3 transition-[background-color,border-color,transform] duration-300 hover:-translate-y-px",
        vacio
          ? "border-primary bg-primary text-primary-foreground hover:bg-[#0b7651]"
          : "border-primary/25 bg-primary/[.06] hover:border-primary/50",
      )}
    >
      <span
        className={cn(
          "grid size-9 shrink-0 place-items-center rounded-xl",
          vacio ? "bg-primary-foreground/10" : "bg-primary/15 text-primary",
        )}
        aria-hidden
      >
        <Icono className="size-4" />
      </span>
      <span className="min-w-0 text-left">
        <span className={cn("eyebrow block", vacio && "text-primary-foreground/80")}>
          Available
        </span>
        <span className="flex items-baseline gap-1.5">
          {!c.ilimitado && (
            <span className="font-display text-2xl font-semibold tabular-nums">{n}</span>
          )}
          <span className={cn("text-sm", c.ilimitado && "font-display text-lg font-semibold")}>
            {c.ilimitado ? detalle : n === 1 ? "report" : "reports"}
          </span>
        </span>
        <span
          className={cn(
            "block text-xs",
            vacio
              ? "text-primary-foreground/90"
              : "text-muted-foreground transition-colors group-hover:text-primary",
          )}
        >
          {vacio ? "Buy credits →" : c.ilimitado ? "See packs" : `${detalle} · Buy more`}
        </span>
      </span>
    </Link>
  );
}
