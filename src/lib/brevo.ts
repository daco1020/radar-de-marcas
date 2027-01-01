// Cliente mínimo de Brevo (API v3), la herramienta gratuita con la que salen las campañas.
// Solo servidor: la llave vive en el secreto BREVO_API_KEY de Lovable.

const API = "https://api.brevo.com/v3";
export const LISTA_SUSCRIPTORES = "Suscriptores REA Marketing";
export const LISTA_PRUEBAS = "Pruebas REA Marketing";
const CARPETA = "REA Marketing";

export class ErrorBrevo extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Explica en español las fallas que el administrador puede resolver. */
export function explicar(e: unknown): string {
  if (!(e instanceof ErrorBrevo)) return "No hubo respuesta de Brevo. Intenta de nuevo.";
  if (e.status === 401 && /ip/i.test(e.message) && !/key/i.test(e.message))
    return `Brevo bloqueó la conexión por dirección IP. Revisa Seguridad → IP autorizadas en Brevo. (${e.message})`;
  if (e.status === 401) return "Brevo no acepta la llave. Revisa el secreto BREVO_API_KEY.";
  if (e.status === 402)
    return "No alcanza el cupo de envíos de Brevo para toda la lista. El plan gratuito tiene un tope diario.";
  if (e.status === 429) return "Brevo pidió bajar el ritmo. Espera un rato e intenta de nuevo.";
  return `Brevo respondió: ${e.message}`;
}

export type Remitente = { id: number; name: string; email: string };
export type Cifras = {
  enviados: number;
  entregados: number;
  abrieron: number;
  clics: number;
  bajas: number;
  rebotes: number;
};
export type Contenido = {
  nombre: string;
  asunto: string;
  preheader: string;
  html: string;
  remitente: Remitente;
  responderA: string;
  listas: number[];
};
type Lista = { id: number; name: string };
type Contacto = { email?: string; emailBlacklisted?: boolean };
type Estadisticas = Partial<
  Record<
    | "sent"
    | "delivered"
    | "uniqueViews"
    | "uniqueClicks"
    | "unsubscriptions"
    | "hardBounces"
    | "softBounces",
    number | null
  >
>;

export function brevo(llave: string, pedir: typeof fetch = fetch) {
  async function api<T>(metodo: string, ruta: string, cuerpo?: unknown): Promise<T> {
    const r = await pedir(API + ruta, {
      method: metodo,
      headers: {
        "api-key": llave,
        accept: "application/json",
        ...(cuerpo !== undefined && { "content-type": "application/json" }),
      },
      ...(cuerpo !== undefined && { body: JSON.stringify(cuerpo) }),
      signal: AbortSignal.timeout(15_000),
    });
    const texto = await r.text();
    let datos: unknown = null;
    try {
      datos = texto ? JSON.parse(texto) : null;
    } catch {
      // Una página de error en HTML: basta con el código.
    }
    if (!r.ok)
      throw new ErrorBrevo(
        r.status,
        (datos as { message?: string } | null)?.message ?? `error ${r.status}`,
      );
    return datos as T;
  }

  /** La lista con ese nombre; la crea la primera vez. */
  async function lista(nombre: string): Promise<number> {
    for (let desde = 0; ; desde += 50) {
      const { lists = [] } = await api<{ lists?: Lista[] }>(
        "GET",
        `/contacts/lists?limit=50&offset=${desde}`,
      );
      const hay = lists.find((l) => l.name === nombre);
      if (hay) return hay.id;
      if (lists.length < 50) break;
    }
    const { folders = [] } = await api<{ folders?: Lista[] }>(
      "GET",
      "/contacts/folders?limit=50&offset=0",
    );
    const carpeta =
      folders.find((f) => f.name === CARPETA)?.id ??
      (await api<{ id: number }>("POST", "/contacts/folders", { name: CARPETA })).id;
    return (
      await api<{ id: number }>("POST", "/contacts/lists", { name: nombre, folderId: carpeta })
    ).id;
  }

  /** El remitente verificado; si hay varios, primero el del dominio propio. */
  async function remitente(): Promise<Remitente | null> {
    const { senders = [] } = await api<{ senders?: (Remitente & { active: boolean })[] }>(
      "GET",
      "/senders",
    );
    const activos = senders.filter((s) => s.active);
    const s = activos.find((x) => x.email.endsWith("@reamarketing.co")) ?? activos[0];
    return s ? { id: s.id, name: s.name, email: s.email } : null;
  }

  const agregar = (email: string, listaId: number) =>
    api("POST", "/contacts", { email, listIds: [listaId], updateEnabled: true });
  const bloquear = (email: string) =>
    api("POST", "/contacts", { email, emailBlacklisted: true, updateEnabled: true });
  async function borrar(email: string) {
    try {
      await api("DELETE", `/contacts/${encodeURIComponent(email)}`);
    } catch (e) {
      if (!(e instanceof ErrorBrevo && e.status === 404)) throw e;
    }
  }

  /** Quienes se dieron de baja (o Brevo bloqueó por rebote o queja). */
  async function bloqueados(listaId: number): Promise<string[]> {
    const out: string[] = [];
    for (let desde = 0; ; desde += 500) {
      const { contacts = [] } = await api<{ contacts?: Contacto[] }>(
        "GET",
        `/contacts/lists/${listaId}/contacts?limit=500&offset=${desde}`,
      );
      for (const c of contacts) if (c.emailBlacklisted && c.email) out.push(c.email.toLowerCase());
      if (contacts.length < 500) return out;
    }
  }

  /** Crea la campaña, o actualiza el borrador que ya existe en Brevo. */
  async function guardarCampana(c: Contenido, id: number | null): Promise<number> {
    const cuerpo = {
      name: c.nombre,
      subject: c.asunto,
      previewText: c.preheader,
      sender: { id: c.remitente.id },
      replyTo: c.responderA,
      htmlContent: c.html,
      recipients: { listIds: c.listas },
    };
    if (id != null) {
      try {
        await api("PUT", `/emailCampaigns/${id}`, cuerpo);
        return id;
      } catch (e) {
        // La borraron desde Brevo: se crea otra vez.
        if (!(e instanceof ErrorBrevo && e.status === 404)) throw e;
      }
    }
    return (await api<{ id: number }>("POST", "/emailCampaigns", cuerpo)).id;
  }

  const enviarPrueba = (id: number, email: string) =>
    api("POST", `/emailCampaigns/${id}/sendTest`, { emailTo: [email] });
  const enviar = (id: number) => api("POST", `/emailCampaigns/${id}/sendNow`);

  async function cifras(): Promise<Record<number, Cifras>> {
    const { campaigns = [] } = await api<{
      campaigns?: { id: number; statistics?: { globalStats?: Estadisticas } }[];
    }>("GET", "/emailCampaigns?statistics=globalStats&excludeHtmlContent=true&limit=50&offset=0");
    return Object.fromEntries(
      campaigns.map((c) => {
        const g = c.statistics?.globalStats ?? {};
        return [
          c.id,
          {
            enviados: g.sent ?? 0,
            entregados: g.delivered ?? 0,
            abrieron: g.uniqueViews ?? 0,
            clics: g.uniqueClicks ?? 0,
            bajas: g.unsubscriptions ?? 0,
            rebotes: (g.hardBounces ?? 0) + (g.softBounces ?? 0),
          },
        ];
      }),
    );
  }

  return {
    lista,
    remitente,
    agregar,
    bloquear,
    borrar,
    bloqueados,
    guardarCampana,
    enviarPrueba,
    enviar,
    cifras,
  };
}
