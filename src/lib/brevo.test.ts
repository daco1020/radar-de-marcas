import { describe, expect, it } from "vitest";
import { brevo, ErrorBrevo, explicar, LISTA_SUSCRIPTORES } from "./brevo";

type Llamada = { metodo: string; ruta: string; cuerpo: unknown };

function falso(responder: (metodo: string, ruta: string) => [number, unknown]) {
  const llamadas: Llamada[] = [];
  const pedir = (async (url: string, init: RequestInit) => {
    const ruta = url.replace("https://api.brevo.com/v3", "");
    const metodo = init.method ?? "GET";
    llamadas.push({ metodo, ruta, cuerpo: init.body ? JSON.parse(String(init.body)) : null });
    const [status, datos] = responder(metodo, ruta);
    return new Response(datos == null ? null : JSON.stringify(datos), { status });
  }) as unknown as typeof fetch;
  return { api: brevo("llave", pedir), llamadas };
}

const CONTENIDO = {
  nombre: "n",
  asunto: "a",
  preheader: "p",
  html: "<p>hola a todos</p>",
  remitente: { id: 7, name: "REA", email: "a@b.co" },
  responderA: "r@b.co",
  listas: [3],
};

describe("brevo", () => {
  it("usa la lista que ya existe", async () => {
    const { api, llamadas } = falso(() => [200, { lists: [{ id: 9, name: LISTA_SUSCRIPTORES }] }]);
    expect(await api.lista(LISTA_SUSCRIPTORES)).toBe(9);
    expect(llamadas).toHaveLength(1);
  });

  it("crea carpeta y lista la primera vez", async () => {
    const { api, llamadas } = falso((m, r) => {
      if (m === "GET") return [200, {}];
      return [201, { id: r.includes("folders") ? 4 : 5 }];
    });
    expect(await api.lista(LISTA_SUSCRIPTORES)).toBe(5);
    expect(llamadas.at(-1)?.cuerpo).toEqual({ name: LISTA_SUSCRIPTORES, folderId: 4 });
  });

  it("prefiere el remitente del dominio propio y descarta los inactivos", async () => {
    const s = (id: number, email: string, active: boolean) => ({ id, name: "x", email, active });
    const { api } = falso(() => [
      200,
      {
        senders: [
          s(1, "a@reamarketing.co", false),
          s(2, "b@x.co", true),
          s(3, "c@reamarketing.co", true),
        ],
      },
    ]);
    expect((await api.remitente())?.id).toBe(3);
  });

  it("no reactiva a nadie al agregarlo", async () => {
    const { api, llamadas } = falso(() => [204, null]);
    await api.agregar("a@b.co", 3);
    expect(llamadas[0]?.cuerpo).not.toHaveProperty("emailBlacklisted");
  });

  it("recorre todas las páginas al traer las bajas", async () => {
    const pagina = (n: number, baja: string) =>
      Array.from({ length: n }, (_, i) => ({
        email: i === 0 ? baja : `x${i}@b.co`,
        emailBlacklisted: i === 0,
      }));
    const { api } = falso((_, r) => [
      200,
      { contacts: r.includes("offset=0") ? pagina(500, "Uno@b.co") : pagina(2, "dos@b.co") },
    ]);
    expect(await api.bloqueados(3)).toEqual(["uno@b.co", "dos@b.co"]);
  });

  it("actualiza el borrador y lo crea de nuevo si lo borraron en Brevo", async () => {
    const a = falso(() => [204, null]);
    expect(await a.api.guardarCampana(CONTENIDO, 8)).toBe(8);
    const b = falso((m) => (m === "PUT" ? [404, { message: "no" }] : [201, { id: 12 }]));
    expect(await b.api.guardarCampana(CONTENIDO, 8)).toBe(12);
  });

  it("lee las cifras aunque vengan vacías", async () => {
    const { api } = falso(() => [
      200,
      {
        campaigns: [
          { id: 1, statistics: { globalStats: { sent: 4, hardBounces: 1, softBounces: null } } },
        ],
      },
    ]);
    expect((await api.cifras())[1]).toMatchObject({ enviados: 4, rebotes: 1, abrieron: 0 });
  });

  it("explica la falta de cupo y la llave mala", async () => {
    const { api } = falso(() => [402, { message: "credit" }]);
    const e = await api.enviar(1).catch((x: unknown) => x);
    expect(e).toBeInstanceOf(ErrorBrevo);
    expect(explicar(e)).toContain("cupo");
    expect(explicar(new ErrorBrevo(401, "Key not found"))).toContain("BREVO_API_KEY");
  });
});
