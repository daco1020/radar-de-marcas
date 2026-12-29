import type { Cuenta } from "@/lib/cuenta";

// The monthly plan has no automatic charges, so the app reminds people to renew around the end date.
const DIA = 86_400_000;
const DIAS_ANTES = 5;
const DIAS_DESPUES = 7;

/** Renewal reminder to show now, or null when there is nothing to say. */
export function avisoRenovacion(
  c: Pick<Cuenta, "mensualHasta" | "ilimitado">,
  ahora: Date = new Date(),
): string | null {
  if (c.ilimitado || !c.mensualHasta) return null;
  const dias = (new Date(c.mensualHasta).getTime() - ahora.getTime()) / DIA;
  if (!(dias <= DIAS_ANTES && dias >= -DIAS_DESPUES)) return null;
  if (dias <= 0) return "Your monthly plan has ended.";
  if (dias <= 1) return "Your monthly plan ends in less than 24 hours.";
  return `Your monthly plan ends in ${Math.ceil(dias)} days.`;
}
