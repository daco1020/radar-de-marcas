import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState, type CSSProperties, type FormEvent } from "react";
import { ArrowRight } from "lucide-react";
import { Pasos } from "@/components/Pasos";
import { usoSiguiente, useCuenta } from "@/lib/cuenta";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { buscarCuentas, resolverPagina, type Candidato } from "@/lib/cuentas.functions";
import { miles } from "@/lib/format";
import { nombrePeriodo, periodoValido } from "@/lib/periodo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/confirm")({
  validateSearch: (s: Record<string, unknown>) => ({
    name: String(s["name"] ?? ""),
    domain: String(s["domain"] ?? ""),
    period: String(s["period"] ?? "2026-10_2026-11"),
  }),
  head: () => ({
    meta: [
      { title: "Confirmar cuentas · REA Marketing" },
      {
        name: "description",
        content: "Elige la página de Meta de la marca para generar su informe.",
      },
      { property: "og:title", content: "Confirmar cuentas · REA Marketing" },
      { property: "og:description", content: "Elige la página de Meta de la marca." },
    ],
  }),
  component: Confirmar,
});

function Confirmar() {
  const { name, domain, period } = Route.useSearch();
  const navigate = useNavigate();
  const [elegida, setElegida] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [manual, setManual] = useState<Candidato[]>([]);
  const [enlace, setEnlace] = useState("");
  const [buscando, setBuscando] = useState(false);
  const [errManual, setErrManual] = useState<string | null>(null);
  const acceso = useCuenta();
  const q = useQuery({
    queryKey: ["cuentas", name, domain],
    queryFn: () => buscarCuentas({ data: { name, domain } }),
    staleTime: Infinity,
    retry: false,
  });
  const cands = useMemo(() => {
    const base = q.data?.candidates ?? [];
    return [...manual, ...base.filter((c) => !manual.some((m) => m.page_id === c.page_id))];
  }, [q.data, manual]);
  const redes = q.data?.redes;
  const sel = elegida ?? cands[0]?.page_id ?? null;

  async function generar() {
    const c = cands.find((x) => x.page_id === sel);
    if (!c) return;
    setSaving(true);
    const { data, error } = await supabase
      .from("reports")
      .insert({
        brand_name: name,
        domain,
        period,
        meta_page_id: c.page_id,
        meta_page_name: c.name,
        ig_username: c.ig_username ?? redes?.instagram ?? null,
        ig_followers: c.ig_followers,
      })
      .select("id")
      .single();
    setSaving(false);
    if (error?.message?.includes("SIN_CREDITOS")) {
      navigate({ to: "/credits", search: { motivo: "limite" } });
      return;
    }
    if (error || !data) {
      toast.error("No pudimos crear el informe. Intenta de nuevo en un momento.");
      return;
    }
    navigate({ to: "/report/$id", params: { id: data.id } });
  }

  async function agregar(e: FormEvent) {
    e.preventDefault();
    setBuscando(true);
    setErrManual(null);
    try {
      const r = await resolverPagina({ data: { url: enlace } });
      if (r.candidate) {
        const c = {
          ...r.candidate,
          ig_username: r.candidate.ig_username ?? redes?.instagram ?? null,
        };
        setManual((m) => [c, ...m.filter((x) => x.page_id !== c.page_id)]);
        setElegida(c.page_id);
        setEnlace("");
      } else setErrManual(r.error ?? "No encontré esa página.");
    } catch {
      setErrManual("No se pudo buscar esa página. Intenta de nuevo.");
    } finally {
      setBuscando(false);
    }
  }

  const err = q.data?.error ?? (q.error ? "La búsqueda falló. Intenta de nuevo." : null);
  const hayWeb = !!(redes?.facebook || redes?.instagram || redes?.tiktok);

  return (
    <div className="space-y-8">
      <div className="rise space-y-4">
        <Pasos actual={2} />
        <h1 className="text-[32px] leading-[1.08] font-semibold sm:text-[44px]">
          ¿Cuál es la página de {name}?
        </h1>
        <p className="max-w-[640px] text-[16px] leading-relaxed text-muted-foreground">
          Elige su página oficial de Meta: de ahí salen sus anuncios. El informe cubre{" "}
          <b className="font-medium text-foreground">{nombrePeriodo(period)}</b> de {domain}.
        </p>
        {!periodoValido(period) && (
          <p className="mt-2 text-sm text-destructive">
            Esos meses no son válidos. Vuelve y elige de 1 a 3 meses del mismo año.
          </p>
        )}
      </div>

      {!q.isLoading && hayWeb && (
        <div className="rise rounded-xl border border-primary/25 bg-primary/[.07] px-4 py-3 text-sm">
          <b>{domain}</b> enlaza a{" "}
          {[
            redes?.facebook &&
              `Facebook ${redes.facebook.replace(/^https:\/\/www\.facebook\.com\//, "")}`,
            redes?.instagram && `Instagram @${redes.instagram}`,
            redes?.tiktok && `TikTok @${redes.tiktok}`,
          ]
            .filter(Boolean)
            .join(" · ")}
          . Pusimos primero las páginas que coinciden.
        </div>
      )}

      {q.isLoading ? (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Leyendo {domain || "la web"} y buscando su página en la biblioteca de anuncios de Meta…
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-28 rounded-2xl bg-foreground/[.04]" />
            ))}
          </div>
        </div>
      ) : err && !cands.length ? (
        <p className="rounded-2xl border border-destructive/30 bg-destructive/[.08] p-6 text-destructive">
          {err}
        </p>
      ) : !cands.length ? (
        <p className="rounded-2xl border bg-card p-6 text-muted-foreground">
          No encontramos páginas de Meta para «{name}». Pega abajo el enlace de su página de
          Facebook y la buscamos.
        </p>
      ) : (
        <div role="radiogroup" className="grid gap-3 sm:grid-cols-2">
          {cands.map((c, i) => (
            <button
              key={c.page_id}
              style={{ "--d": `${Math.min(i, 6) * 50}ms` } as CSSProperties}
              type="button"
              role="radio"
              aria-checked={sel === c.page_id}
              onClick={() => setElegida(c.page_id)}
              className={cn(
                "rise flex gap-3 rounded-2xl border bg-card p-5 text-left transition-[border-color,background-color,box-shadow] duration-300",
                sel === c.page_id
                  ? "border-primary/70 bg-primary/[.05] shadow-[0_0_0_4px_rgb(14_138_95_/_0.1)]"
                  : "hover:border-foreground/20",
                c.coincide && sel !== c.page_id && "border-primary/30",
              )}
            >
              <span
                className={cn(
                  "mt-1 size-4 shrink-0 rounded-full border-2 transition-colors",
                  sel === c.page_id
                    ? "border-primary bg-primary shadow-[inset_0_0_0_3px_var(--color-card)]"
                    : "border-foreground/25",
                )}
              />
              <span className="min-w-0 flex-1 space-y-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{c.name}</span>
                  {c.origen === "web" ? (
                    <span className="rounded-full bg-primary px-2 py-0.5 text-[0.7rem] font-medium text-primary-foreground">
                      Encontrada en {domain}
                    </span>
                  ) : c.coincide ? (
                    <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[0.7rem] font-medium text-primary">
                      Mismo Instagram que la web
                    </span>
                  ) : null}
                </span>
                {c.category && (
                  <span className="block text-xs text-muted-foreground">{c.category}</span>
                )}
                <span className="block text-sm text-muted-foreground">
                  {c.ig_username ? `@${c.ig_username}` : "sin cuenta vinculada"}
                </span>
                <span className="block text-sm tabular-nums">
                  {c.ig_followers ? `${miles(c.ig_followers)} seguidores · ` : ""}
                  {miles(c.likes)}{" "}
                  {c.origen === "web" && !c.ig_followers ? "seguidores en Facebook" : "me gusta"}
                </span>
              </span>
            </button>
          ))}
        </div>
      )}

      {!q.isLoading && (
        <form
          onSubmit={agregar}
          className="space-y-3 rounded-2xl border border-dashed border-foreground/15 p-5"
        >
          <label htmlFor="fb" className="text-sm font-medium">
            ¿No aparece? Pega el enlace de su página de Facebook
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              id="fb"
              placeholder="facebook.com/marca"
              value={enlace}
              onChange={(e) => setEnlace(e.target.value)}
            />
            <Button type="submit" variant="outline" disabled={buscando || enlace.trim().length < 2}>
              {buscando ? "Buscando…" : "Buscar esta página"}
            </Button>
          </div>
          {errManual && <p className="text-sm text-destructive">{errManual}</p>}
        </form>
      )}

      <div className="flex flex-wrap items-center gap-3 border-t pt-6">
        <Button size="lg" onClick={generar} disabled={!sel || saving || !periodoValido(period)}>
          {saving ? "Creando el informe…" : "Generar el informe"}
          {!saving && (
            <ArrowRight
              className="transition-transform group-hover/btn:translate-x-0.5"
              aria-hidden
            />
          )}
        </Button>
        <Button variant="ghost" size="lg" onClick={() => navigate({ to: "/panel" })}>
          Volver
        </Button>
        {acceso.data && (
          <span className="text-sm text-muted-foreground">{usoSiguiente(acceso.data)}</span>
        )}
      </div>
    </div>
  );
}
