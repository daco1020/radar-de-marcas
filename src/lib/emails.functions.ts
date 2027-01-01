import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  brevo,
  ErrorBrevo,
  explicar,
  LISTA_PRUEBAS,
  LISTA_SUSCRIPTORES,
  type Cifras,
  type Remitente,
} from "@/lib/brevo";
import { etiqueta, faltaEnCampana, htmlCorreo } from "@/lib/correo";
import { RESPONSABLE } from "@/lib/privacidad";

// Puente entre el panel /emails y Brevo. La base se usa con la sesión de quien llama, así que
// las reglas de public.admins también valen aquí.

/** Contactos por llamada: Brevo admite 10 por segundo y cada petición del servidor tiene un tope. */
const POR_TANDA = 30;

type Contexto = { supabase: unknown };
type Campana = {
  id: string;
  asunto: string;
  preheader: string;
  cuerpo: string;
  estado: string;
  brevo_id: number | null;
};

async function preparar(context: Contexto) {
  // Las tablas de correo no están en los tipos generados por Lovable.
  const db = context.supabase as SupabaseClient;
  const { data } = await db.rpc("es_admin");
  if (data !== true) throw new Error("Solo para administradores.");
  const llave = process.env["BREVO_API_KEY"]?.trim();
  return { db, api: llave ? brevo(llave) : null };
}

const SIN_LLAVE = "Falta conectar Brevo.";
const conId = (d: { id: string }) => {
  const id = String(d?.id ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new Error("Identificador inválido.");
  return { id };
};

export type EstadoBrevo = {
  conectado: boolean;
  remitente?: Remitente | null;
  cifras?: Record<number, Cifras>;
  error?: string;
};

export const estadoBrevo = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<EstadoBrevo> => {
    const { api } = await preparar(context);
    if (!api) return { conectado: false };
    try {
      const [remitente, cifras] = await Promise.all([api.remitente(), api.cifras()]);
      return { conectado: true, remitente, cifras };
    } catch (e) {
      return { conectado: true, error: explicar(e) };
    }
  });

/** Pasa una tanda de cambios a Brevo y trae las bajas. Se llama hasta que no quede nada pendiente. */
export const sincronizar = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ pendientes: number; error?: string }> => {
    const { db, api } = await preparar(context);
    if (!api) return { pendientes: 0, error: SIN_LLAVE };
    try {
      const { data, error, count } = await db
        .from("suscriptores")
        .select("id, email, estado", { count: "exact" })
        .is("en_brevo", null)
        .order("autorizado")
        .limit(POR_TANDA);
      if (error) return { pendientes: 0, error: "No se pudo leer la lista." };
      const filas = (data ?? []) as { id: string; email: string; estado: string }[];
      const lista = await api.lista(LISTA_SUSCRIPTORES);
      for (const s of filas) {
        const ahora = new Date().toISOString();
        let cambio: Record<string, string> = { en_brevo: ahora };
        try {
          if (s.estado === "baja") await api.bloquear(s.email);
          else await api.agregar(s.email, lista);
        } catch (e) {
          // Un correo que Brevo no admite no puede frenar a los demás.
          if (!(e instanceof ErrorBrevo && e.status === 400)) throw e;
          cambio = { en_brevo: ahora, estado: "baja", baja: ahora };
        }
        // Si la persona cambió de estado mientras tanto, queda pendiente para la próxima tanda.
        const r = await db
          .from("suscriptores")
          .update(cambio)
          .eq("id", s.id)
          .eq("estado", s.estado);
        if (r.error) return { pendientes: 0, error: "No se pudo actualizar la lista." };
      }
      const pendientes = Math.max(0, (count ?? 0) - filas.length);
      if (pendientes === 0) {
        const fuera = await api.bloqueados(lista);
        for (let i = 0; i < fuera.length; i += 100) {
          const r = await db
            .from("suscriptores")
            .update({ estado: "baja", baja: new Date().toISOString() })
            .in("email", fuera.slice(i, i + 100))
            .eq("estado", "activo");
          if (r.error) return { pendientes: 0, error: "No se pudieron guardar las bajas." };
        }
      }
      return { pendientes };
    } catch (e) {
      return { pendientes: 0, error: explicar(e) };
    }
  });

async function leerCampana(db: SupabaseClient, id: string): Promise<Campana | null> {
  const { data } = await db.from("campanas_email").select("*").eq("id", id).maybeSingle();
  return data as Campana | null;
}

type Api = ReturnType<typeof brevo>;

async function subirCampana(db: SupabaseClient, api: Api, c: Campana, lista: number) {
  const remitente = await api.remitente();
  if (!remitente)
    throw new ErrorBrevo(400, "no hay un remitente verificado. Agrégalo en Brevo → Remitentes.");
  const brevoId = await api.guardarCampana(
    {
      nombre: `REA · ${etiqueta(c.asunto)}`,
      asunto: c.asunto.trim(),
      preheader: c.preheader.trim(),
      html: htmlCorreo(c),
      remitente,
      responderA: RESPONSABLE.correo,
      listas: [lista],
    },
    c.brevo_id,
  );
  if (brevoId !== c.brevo_id) {
    const { error } = await db.from("campanas_email").update({ brevo_id: brevoId }).eq("id", c.id);
    if (error) throw new Error("brevo_id sin guardar");
  }
  return brevoId;
}

/** Envía la campaña solo al correo de quien está en el panel. */
export const enviarPrueba = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(conId)
  .handler(async ({ data, context }): Promise<{ email?: string; error?: string }> => {
    const { db, api } = await preparar(context);
    if (!api) return { error: SIN_LLAVE };
    const email = (context.claims as { email?: string }).email;
    const c = await leerCampana(db, data.id);
    if (!c || !email) return { error: "No encontramos la campaña." };
    if (c.estado !== "borrador") return { error: "Esta campaña ya se envió." };
    const falta = faltaEnCampana(c);
    if (falta) return { error: falta };
    try {
      // Brevo solo manda pruebas a contactos que ya existen.
      const pruebas = await api.lista(LISTA_PRUEBAS);
      await api.agregar(email, pruebas);
      const brevoId = await subirCampana(db, api, c, pruebas);
      await api.enviarPrueba(brevoId, email);
      return { email };
    } catch (e) {
      return { error: explicar(e) };
    }
  });

/** Envía a todos los suscriptores activos. Una campaña sale una sola vez. */
export const enviarCampana = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(conId)
  .handler(async ({ data, context }): Promise<{ ok?: true; error?: string }> => {
    const { db, api } = await preparar(context);
    if (!api) return { error: SIN_LLAVE };
    const contar = (activos: boolean) => {
      const q = db.from("suscriptores").select("id", { count: "exact", head: true });
      return activos ? q.eq("estado", "activo") : q.is("en_brevo", null);
    };
    const [activos, pendientes] = await Promise.all([contar(true), contar(false)]);
    if (activos.error || pendientes.error) return { error: "No se pudo leer la lista." };
    if (!activos.count) return { error: "Todavía no hay suscriptores activos." };
    if (pendientes.count) return { error: "La lista cambió. Vuelve a enviar para actualizarla." };

    // Apartar la campaña: dos clics o dos pestañas no pueden enviarla dos veces.
    const { data: fila } = await db
      .from("campanas_email")
      .update({ estado: "enviando" })
      .eq("id", data.id)
      .eq("estado", "borrador")
      .select("*")
      .maybeSingle();
    const c = fila as Campana | null;
    if (!c) return { error: "Esta campaña ya se envió o se está enviando." };
    const soltar = async (error: string) => {
      await db.from("campanas_email").update({ estado: "borrador" }).eq("id", c.id);
      return { error };
    };
    const falta = faltaEnCampana(c);
    if (falta) return soltar(falta);

    let brevoId: number;
    try {
      brevoId = await subirCampana(db, api, c, await api.lista(LISTA_SUSCRIPTORES));
    } catch (e) {
      return soltar(explicar(e));
    }
    try {
      await api.enviar(brevoId);
    } catch (e) {
      if (e instanceof ErrorBrevo && e.status < 500) return soltar(explicar(e));
      // Sin respuesta clara pudo haber salido: no se libera, para no enviar dos veces.
      return {
        error:
          "Brevo no confirmó el envío. Mira en Brevo → Campañas si salió antes de intentar otra vez.",
      };
    }
    await db
      .from("campanas_email")
      .update({ estado: "enviada", enviada: new Date().toISOString() })
      .eq("id", c.id);
    return { ok: true };
  });

/** Borra a una persona de Brevo y de la base (derecho de supresión, Ley 1581). */
export const borrarSuscriptor = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(conId)
  .handler(async ({ data, context }): Promise<{ ok?: true; error?: string }> => {
    const { db, api } = await preparar(context);
    const { data: s } = await db
      .from("suscriptores")
      .select("email, en_brevo")
      .eq("id", data.id)
      .maybeSingle();
    if (!s) return { error: "Esa persona ya no está en la lista." };
    if (s.en_brevo && !api) return { error: SIN_LLAVE };
    try {
      if (api) await api.borrar(s.email);
    } catch (e) {
      return { error: explicar(e) };
    }
    const { error } = await db.from("suscriptores").delete().eq("id", data.id);
    return error ? { error: "No se pudo borrar de la base." } : { ok: true };
  });
