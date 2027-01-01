// Enlace de "olvidé mi contraseña". Supabase devuelve a la persona con los datos en el # de la
// dirección y los borra apenas arranca, así que se leen una sola vez, al cargar la app.

export type Enlace = "valido" | "vencido" | null;

export function leerEnlace(hash: string): Enlace {
  const p = new URLSearchParams(hash.replace(/^#/, ""));
  if (p.get("type") === "recovery" && p.get("access_token")) return "valido";
  if (p.get("error_code") === "otp_expired") return "vencido";
  return null;
}

export const ENLACE: Enlace =
  typeof window === "undefined" ? null : leerEnlace(window.location.hash);
