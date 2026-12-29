import type { Cuenta } from "@/lib/cuenta";

// El plan mensual no se cobra solo, así que la app recuerda renovar cerca de la fecha de vencimiento.
const DIA = 86_400_000;
const DIAS_ANTES = 5;
const DIAS_DESPUES = 7;

/** Aviso de renovación que toca mostrar ahora, o null si no hay nada que decir. */
export function avisoRenovacion(
  c: Pick<Cuenta, "mensualHasta" | "ilimitado">,
  ahora: Date = new Date(),
): string | null {
  if (c.ilimitado || !c.mensualHasta) return null;
  const dias = (new Date(c.mensualHasta).getTime() - ahora.getTime()) / DIA;
  if (!(dias <= DIAS_ANTES && dias >= -DIAS_DESPUES)) return null;
  if (dias <= 0) return "Tu plan mensual venció.";
  if (dias <= 1) return "Tu plan mensual vence en menos de 24 horas.";
  return `Tu plan mensual vence en ${Math.ceil(dias)} días.`;
}
