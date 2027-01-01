import { supabase } from "@/integrations/supabase/client";
import { RESPONSABLE } from "@/lib/privacidad";

// Captación de correos. El RPC `suscribir` valida, guarda la prueba de la autorización y no dice
// si el correo ya estaba en la lista.

export type OrigenSuscripcion = "portada" | "blog" | "articulo" | "registro";

/** Devuelve null si quedó guardado, o el mensaje para mostrar. */
export async function suscribir(email: string, origen: OrigenSuscripcion): Promise<string | null> {
  try {
    const { error } = await supabase.rpc(
      "suscribir" as never,
      {
        p_email: email,
        p_origen: origen,
        p_ruta: window.location.pathname,
        p_version: RESPONSABLE.vigente,
      } as never,
    );
    if (!error) return null;
    if (error.message.includes("CORREO_INVALIDO"))
      return "Revisa el correo: parece que le falta algo.";
  } catch {
    // Sin conexión: mismo mensaje que cualquier otra falla.
  }
  return "No pudimos guardar tu correo. Intenta de nuevo en unos minutos.";
}
