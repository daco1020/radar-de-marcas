import { useEffect, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Download, Loader2, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Tile } from "@/components/Tile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { faltaEnCampana, htmlCorreo } from "@/lib/correo";
import {
  borrarSuscriptor,
  enviarCampana,
  enviarPrueba,
  estadoBrevo,
  sincronizar,
  type EstadoBrevo,
} from "@/lib/emails.functions";
import { cn } from "@/lib/utils";

// Panel interno de correo: la lista de suscriptores y las campañas que salen por Brevo.
// Las tablas solo responden a quien está en public.admins.

export type Suscriptor = {
  id: string;
  email: string;
  origen: string;
  estado: "activo" | "baja";
  autorizado: string;
  version_privacidad: string;
};
export type CampanaEmail = {
  id: string;
  asunto: string;
  preheader: string;
  cuerpo: string;
  estado: "borrador" | "enviando" | "enviada";
  brevo_id: number | null;
  enviada: string | null;
};

const db = supabase as unknown as SupabaseClient;
const TOPE_DIARIO = 300;
const ORIGEN: Record<string, string> = {
  portada: "Portada",
  blog: "Blog",
  articulo: "Artículo",
  registro: "Registro",
};
const n = (x: number) => x.toLocaleString("es-CO");
const fecha = (iso: string) =>
  new Date(iso).toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric" });

async function leerSuscriptores(): Promise<Suscriptor[]> {
  // La base entrega máximo 1.000 filas por consulta.
  const todos: Suscriptor[] = [];
  for (let desde = 0; ; desde += 1000) {
    const { data, error } = await db
      .from("suscriptores")
      .select("id, email, origen, estado, autorizado, version_privacidad")
      .order("autorizado", { ascending: false })
      .order("id")
      .range(desde, desde + 999);
    if (error) throw new Error(error.message);
    todos.push(...(data as Suscriptor[]));
    if (data.length < 1000) return todos;
  }
}

async function leerCampanas(): Promise<CampanaEmail[]> {
  const { data, error } = await db
    .from("campanas_email")
    .select("id, asunto, preheader, cuerpo, estado, brevo_id, enviada")
    .order("creado", { ascending: false });
  if (error) throw new Error(error.message);
  return data as CampanaEmail[];
}

/** Las filas para abrir en Excel o importar en otra herramienta. */
function csvSuscriptores(lista: Suscriptor[]): string {
  return [
    "email,estado,origen,autorizado,version_privacidad",
    ...lista.map((s) =>
      [s.email, s.estado, s.origen, s.autorizado, s.version_privacidad].join(","),
    ),
  ].join("\n");
}

export function PanelEmails() {
  const qc = useQueryClient();
  const subs = useQuery({ queryKey: ["suscriptores"], queryFn: leerSuscriptores });
  const camps = useQuery({ queryKey: ["campanas-email"], queryFn: leerCampanas });
  const brevo = useQuery({
    queryKey: ["brevo"],
    // Brevo admite 100 consultas de campañas por hora.
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: false,
    retry: false,
    queryFn: () => estadoBrevo(),
  });
  const [abierta, setAbierta] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (subs.isLoading || camps.isLoading) return <Cargando />;
  if (!subs.data || !camps.data)
    return <Aviso tono="error">No se pudo cargar la lista. Recarga la página.</Aviso>;

  const activos = subs.data.filter((s) => s.estado === "activo").length;
  const campana = camps.data.find((c) => c.id === abierta);

  async function nueva() {
    setError(null);
    const { data, error } = await db.from("campanas_email").insert({}).select("id").single();
    if (error) return setError("No se pudo crear la campaña.");
    await qc.invalidateQueries({ queryKey: ["campanas-email"] });
    setAbierta(data.id as string);
  }

  if (campana)
    return (
      <Editor
        key={campana.id}
        c={campana}
        activos={activos}
        conectado={brevo.data?.conectado === true && !brevo.data.error && !!brevo.data.remitente}
        cerrar={() => setAbierta(null)}
      />
    );

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="space-y-3">
          <h1 className="text-[34px] leading-[1.05] font-semibold sm:text-[44px]">Emails</h1>
          <p className="max-w-[620px] text-muted-foreground">
            Quién se suscribió en el sitio y las campañas que les envías.
          </p>
        </div>
        <Button onClick={nueva}>
          <Plus aria-hidden /> Nueva campaña
        </Button>
      </div>
      {error && <Aviso tono="error">{error}</Aviso>}
      <Conexion b={brevo.data} cargando={brevo.isLoading} fallo={brevo.isError} />
      <Campanas lista={camps.data} cifras={brevo.data?.cifras} abrir={setAbierta} />
      <Suscriptores lista={subs.data} activos={activos} />
    </div>
  );
}

function Cargando() {
  return (
    <div className="grid place-items-center py-24 text-muted-foreground">
      <Loader2 className="size-5 animate-spin" aria-label="Cargando" />
    </div>
  );
}

function Aviso({ tono, children }: { tono: "error" | "ok" | "info"; children: ReactNode }) {
  return (
    <div
      role={tono === "error" ? "alert" : "status"}
      className={cn(
        "rounded-xl border px-4 py-3 text-sm",
        tono === "error" && "border-destructive/40 text-destructive",
        tono === "ok" && "border-primary/40 text-primary",
        tono === "info" && "bg-card text-muted-foreground",
      )}
    >
      {children}
    </div>
  );
}

function Conexion({
  b,
  cargando,
  fallo,
}: {
  b: EstadoBrevo | undefined;
  cargando: boolean;
  fallo: boolean;
}) {
  if (cargando) return <Aviso tono="info">Revisando la conexión con Brevo…</Aviso>;
  if (fallo || !b) return <Aviso tono="error">No se pudo revisar la conexión con Brevo.</Aviso>;
  if (b.error) return <Aviso tono="error">{b.error}</Aviso>;
  if (!b.conectado)
    return (
      <Tile className="p-5 sm:p-6">
        <h2 className="font-display text-lg font-semibold">Conecta Brevo para poder enviar</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Los correos ya se están guardando y puedes escribir campañas. Para enviarlas falta esto:
        </p>
        <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm">
          <li>
            Crea una cuenta gratuita en{" "}
            <a
              href="https://www.brevo.com/es/"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4"
            >
              brevo.com
            </a>{" "}
            y verifica tu remitente y el dominio reamarketing.co.
          </li>
          <li>En Brevo, entra a SMTP y API → Claves API y genera una.</li>
          <li>
            En Lovable, entra a Cloud → Secrets y guárdala como{" "}
            <code className="rounded bg-foreground/[.07] px-1.5 py-0.5">BREVO_API_KEY</code>.
          </li>
        </ol>
      </Tile>
    );
  if (!b.remitente)
    return (
      <Aviso tono="error">
        Brevo está conectado, pero no tiene un remitente verificado. Agrégalo en Brevo → Remitentes.
      </Aviso>
    );
  return (
    <Aviso tono="info">
      Brevo está conectado. Las campañas salen de {b.remitente.name} ({b.remitente.email}).
    </Aviso>
  );
}

const ESTADO = { borrador: "Borrador", enviando: "Sin confirmar", enviada: "Enviada" } as const;

function Campanas({
  lista,
  cifras,
  abrir,
}: {
  lista: CampanaEmail[];
  cifras: EstadoBrevo["cifras"];
  abrir: (id: string) => void;
}) {
  return (
    <section className="space-y-4">
      <h2 className="font-display text-xl font-semibold">Campañas</h2>
      {lista.length === 0 ? (
        <Aviso tono="info">Todavía no hay campañas.</Aviso>
      ) : (
        <ul className="divide-y rounded-2xl border">
          {lista.map((c) => {
            const r = c.estado === "enviada" && c.brevo_id ? cifras?.[c.brevo_id] : undefined;
            return (
              <li key={c.id}>
                <button
                  onClick={() => abrir(c.id)}
                  className="flex w-full flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-5 py-4 text-left transition-colors hover:bg-foreground/[.04]"
                >
                  <span className="min-w-0 font-medium">{c.asunto || "Sin asunto"}</span>
                  <span className="text-sm text-muted-foreground tabular-nums">
                    {ESTADO[c.estado]}
                    {c.enviada && ` el ${fecha(c.enviada)}`}
                    {r &&
                      ` · ${n(r.entregados)} entregados · ${n(r.abrieron)} abrieron · ${n(r.clics)} con clic · ${n(r.bajas)} ${r.bajas === 1 ? "baja" : "bajas"}`}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function Suscriptores({ lista, activos }: { lista: Suscriptor[]; activos: number }) {
  const qc = useQueryClient();
  const [ver, setVer] = useState(50);
  const [borrar, setBorrar] = useState<Suscriptor | null>(null);
  const [error, setError] = useState<string | null>(null);

  function descargar() {
    const url = URL.createObjectURL(
      new Blob([csvSuscriptores(lista)], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `suscriptores-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function baja(s: Suscriptor) {
    setError(null);
    // en_brevo vacío: el próximo envío le avisa a Brevo antes de salir.
    const { error } = await db
      .from("suscriptores")
      .update({ estado: "baja", baja: new Date().toISOString(), en_brevo: null })
      .eq("id", s.id);
    if (error) return setError("No se pudo dar de baja. Intenta de nuevo.");
    void qc.invalidateQueries({ queryKey: ["suscriptores"] });
  }

  async function confirmarBorrado() {
    if (!borrar) return;
    setError(null);
    const r = await borrarSuscriptor({ data: { id: borrar.id } }).catch(() => ({
      error: "No se pudo borrar. Intenta de nuevo.",
    }));
    if (r.error) setError(r.error);
    void qc.invalidateQueries({ queryKey: ["suscriptores"] });
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-display text-xl font-semibold">
          Suscriptores{" "}
          <span className="text-base font-normal text-muted-foreground tabular-nums">
            {n(activos)} {activos === 1 ? "activo" : "activos"} · {n(lista.length - activos)} de
            baja
          </span>
        </h2>
        {lista.length > 0 && (
          <Button variant="outline" size="sm" onClick={descargar}>
            <Download aria-hidden /> Descargar CSV
          </Button>
        )}
      </div>
      {error && <Aviso tono="error">{error}</Aviso>}
      {lista.length === 0 ? (
        <Aviso tono="info">
          Aún no hay suscriptores. El formulario está en la portada, el blog y el registro.
        </Aviso>
      ) : (
        <div className="overflow-x-auto rounded-2xl border">
          <table className="w-full text-sm">
            <thead className="text-left">
              <tr>
                {["Correo", "Origen", "Autorizó", "Estado", ""].map((t) => (
                  <th key={t} className="eyebrow px-5 py-2.5 font-medium">
                    {t || <span className="sr-only">Acciones</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {lista.slice(0, ver).map((s) => (
                <tr key={s.id} className="border-t">
                  <td className="px-5 py-2.5">{s.email}</td>
                  <td className="px-5 py-2.5 text-muted-foreground">
                    {ORIGEN[s.origen] ?? s.origen}
                  </td>
                  <td className="px-5 py-2.5 whitespace-nowrap text-muted-foreground tabular-nums">
                    {fecha(s.autorizado)}
                  </td>
                  <td className="px-5 py-2.5">{s.estado === "activo" ? "Activo" : "De baja"}</td>
                  <td className="px-5 py-1.5 text-right whitespace-nowrap">
                    {s.estado === "activo" && (
                      <Button variant="ghost" size="sm" onClick={() => void baja(s)}>
                        Dar de baja
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setBorrar(s)}
                      aria-label={`Borrar a ${s.email}`}
                    >
                      <Trash2 aria-hidden />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {lista.length > ver && (
        <Button variant="outline" size="sm" onClick={() => setVer(ver + 200)}>
          Ver más
        </Button>
      )}
      <AlertDialog open={!!borrar} onOpenChange={(o) => !o && setBorrar(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Borrar a {borrar?.email}?</AlertDialogTitle>
            <AlertDialogDescription>
              Se elimina de la lista y de Brevo, junto con la prueba de su autorización. No se puede
              deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => void confirmarBorrado()}>Borrar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

function Editor({
  c,
  activos,
  conectado,
  cerrar,
}: {
  c: CampanaEmail;
  activos: number;
  conectado: boolean;
  cerrar: () => void;
}) {
  const qc = useQueryClient();
  const [f, setF] = useState({ asunto: c.asunto, preheader: c.preheader, cuerpo: c.cuerpo });
  const [guardado, setGuardado] = useState(f);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [aviso, setAviso] = useState<{ tono: "error" | "ok"; t: string } | null>(null);
  const [confirmar, setConfirmar] = useState<"enviar" | "borrar" | null>(null);
  const editable = c.estado === "borrador";
  const falta = faltaEnCampana(f);
  const cambios =
    f.asunto !== guardado.asunto ||
    f.preheader !== guardado.preheader ||
    f.cuerpo !== guardado.cuerpo;

  useEffect(() => {
    if (!cambios) return;
    const on = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", on);
    return () => window.removeEventListener("beforeunload", on);
  }, [cambios]);

  const recargar = () =>
    Promise.all(
      ["campanas-email", "suscriptores", "brevo"].map((k) =>
        qc.invalidateQueries({ queryKey: [k] }),
      ),
    );

  /** Corre una acción a la vez; lo que devuelva o lance se muestra arriba. */
  async function hacer(nombre: string, accion: () => Promise<string | null>) {
    setOcupado(nombre);
    setAviso(null);
    try {
      const ok = await accion();
      if (ok) setAviso({ tono: "ok", t: ok });
    } catch (e) {
      setAviso({ tono: "error", t: e instanceof Error ? e.message : "Algo falló." });
    } finally {
      setOcupado(null);
    }
  }

  async function guardar() {
    if (!cambios) return;
    const { data, error } = await db
      .from("campanas_email")
      .update({ ...f, actualizado: new Date().toISOString() })
      .eq("id", c.id)
      .eq("estado", "borrador")
      .select("id");
    if (error || !data.length) throw new Error("No se pudo guardar la campaña.");
    setGuardado(f);
    await qc.invalidateQueries({ queryKey: ["campanas-email"] });
  }

  async function prueba() {
    await guardar();
    const r = await enviarPrueba({ data: { id: c.id } });
    if (r.error) throw new Error(r.error);
    return `Prueba enviada a ${r.email}.`;
  }

  async function enviar() {
    await guardar();
    let antes = Infinity;
    for (;;) {
      const s = await sincronizar();
      if (s.error) throw new Error(s.error);
      if (s.pendientes === 0) break;
      if (s.pendientes >= antes) throw new Error("La lista no terminó de pasar a Brevo.");
      antes = s.pendientes;
    }
    const r = await enviarCampana({ data: { id: c.id } });
    await recargar();
    if (r.error) throw new Error(r.error);
    return "Campaña enviada. Las cifras aparecen en la lista a medida que la abren.";
  }

  async function marcar(estado: "borrador" | "enviada") {
    const { error } = await db
      .from("campanas_email")
      .update({ estado, ...(estado === "enviada" && { enviada: new Date().toISOString() }) })
      .eq("id", c.id)
      .eq("estado", "enviando");
    if (error) throw new Error("No se pudo guardar.");
    await recargar();
    return null;
  }

  async function borrar() {
    const { error } = await db
      .from("campanas_email")
      .delete()
      .eq("id", c.id)
      .eq("estado", "borrador");
    if (error) throw new Error("No se pudo borrar.");
    await qc.invalidateQueries({ queryKey: ["campanas-email"] });
    cerrar();
    return null;
  }

  async function volver() {
    if (editable) await guardar();
    cerrar();
    return null;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Button variant="ghost" onClick={() => void hacer("volver", volver)} disabled={!!ocupado}>
          ← Campañas
        </Button>
        {editable && (
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" onClick={() => setConfirmar("borrar")} disabled={!!ocupado}>
              Borrar
            </Button>
            <Button
              variant="outline"
              disabled={!!ocupado || !cambios}
              onClick={() =>
                void hacer("guardar", async () => {
                  await guardar();
                  return null;
                })
              }
            >
              {ocupado === "guardar" ? "Guardando…" : cambios ? "Guardar" : "Guardado"}
            </Button>
            <Button
              variant="outline"
              disabled={!!ocupado || !conectado || !!falta}
              onClick={() => void hacer("prueba", prueba)}
            >
              {ocupado === "prueba" ? "Enviando…" : "Enviarme una prueba"}
            </Button>
            <Button
              disabled={!!ocupado || !conectado || !!falta || activos === 0}
              onClick={() => setConfirmar("enviar")}
            >
              {ocupado === "enviar" ? "Enviando…" : `Enviar a ${n(activos)}`}
            </Button>
          </div>
        )}
      </div>
      {aviso && <Aviso tono={aviso.tono}>{aviso.t}</Aviso>}
      {editable && !conectado && (
        <Aviso tono="info">Puedes escribir y guardar. Para enviar falta conectar Brevo.</Aviso>
      )}
      {c.estado === "enviando" && (
        <div className="space-y-3 rounded-xl border px-4 py-3 text-sm">
          <p>No sabemos si esta campaña salió. Búscala en Brevo → Campañas y dinos qué dice:</p>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={!!ocupado}
              onClick={() => void hacer("marcar", () => marcar("enviada"))}
            >
              Sí se envió
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={!!ocupado}
              onClick={() => void hacer("marcar", () => marcar("borrador"))}
            >
              No salió, volver a borrador
            </Button>
          </div>
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-2">
        <fieldset disabled={!editable || !!ocupado} className="space-y-5">
          <div className="space-y-1.5">
            <Label htmlFor="asunto">Asunto</Label>
            <Input
              id="asunto"
              maxLength={150}
              value={f.asunto}
              onChange={(e) => setF({ ...f, asunto: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pre">Texto de vista previa</Label>
            <Input
              id="pre"
              maxLength={200}
              value={f.preheader}
              onChange={(e) => setF({ ...f, preheader: e.target.value })}
            />
            <p className="text-xs text-muted-foreground">
              Lo que se lee junto al asunto en la bandeja de entrada.
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cuerpo">Contenido</Label>
            <Textarea
              id="cuerpo"
              rows={20}
              value={f.cuerpo}
              onChange={(e) => setF({ ...f, cuerpo: e.target.value })}
              className="font-mono text-[13.5px] leading-relaxed"
            />
            <p className="text-xs text-muted-foreground">
              ## para un subtítulo, **negrita**, [texto](https://enlace) y - para listas.
            </p>
          </div>
        </fieldset>
        <div className="space-y-1.5">
          <p className="text-sm font-medium">Así se ve</p>
          <iframe
            title="Vista previa del correo"
            sandbox=""
            srcDoc={htmlCorreo(f)}
            className="h-[680px] w-full rounded-xl border bg-white"
          />
        </div>
      </div>
      <AlertDialog open={!!confirmar} onOpenChange={(o) => !o && setConfirmar(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmar === "borrar"
                ? "¿Borrar esta campaña?"
                : `¿Enviar a ${n(activos)} ${activos === 1 ? "persona" : "personas"}?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmar === "borrar"
                ? "El borrador se pierde y no se puede recuperar."
                : `Sale de inmediato con el asunto «${f.asunto}» y no se puede detener.${
                    activos > TOPE_DIARIO
                      ? ` Ojo: el plan gratuito de Brevo envía hasta ${TOPE_DIARIO} correos al día.`
                      : ""
                  }`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() =>
                void (confirmar === "borrar" ? hacer("borrar", borrar) : hacer("enviar", enviar))
              }
            >
              {confirmar === "borrar" ? "Borrar" : "Enviar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
