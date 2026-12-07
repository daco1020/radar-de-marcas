import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  ChartColumn,
  Check,
  FileDown,
  Layers,
  Lightbulb,
  Search,
  ShieldCheck,
  Tag,
  X,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";

// Landing pública de REA Marketing (Radar de Marcas). Una sola acción: crear cuenta y pedir el primer informe.
// Todo lo que afirma sale de lo que el producto hace hoy; no hay cifras ni testimonios inventados.
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "REA Marketing · El marketing de tu competencia, en un informe en pesos" },
      {
        name: "description",
        content:
          "Escribe una marca y su web. En minutos recibes un informe en español con sus anuncios de Meta y TikTok, su Instagram, sus descuentos, el gasto estimado semana a semana en pesos y las jugadas que puedes copiar.",
      },
      {
        property: "og:title",
        content: "REA Marketing · El marketing de tu competencia, en un informe en pesos",
      },
      {
        property: "og:description",
        content:
          "Anuncios, redes, descuentos y gasto estimado de cualquier marca en Colombia, en un informe en español y en pesos.",
      },
    ],
  }),
  component: Landing,
});

const FUENTES = [
  "Biblioteca de anuncios de Meta",
  "Biblioteca de anuncios de TikTok",
  "Centro de transparencia de Google Ads",
  "Instagram",
  "TikTok",
  "Catálogo de la tienda",
  "Búsquedas de Google en Colombia",
];

const INCLUYE = [
  {
    icon: CalendarDays,
    t: "Calendario de la temporada",
    d: "Cada oferta y campaña de la marca en orden de fecha, con el texto tal como lo publicó.",
  },
  {
    icon: ChartColumn,
    t: "Gasto estimado semana a semana",
    d: "Cuánto movió en anuncios, creadores y contenido propio, en pesos y con un rango bajo y alto.",
  },
  {
    icon: Layers,
    t: "Cada canal por separado",
    d: "Anuncios de Meta, videos impulsados en TikTok, colaboraciones, Instagram, web y búsquedas, con ejemplos reales de cada uno.",
  },
  {
    icon: Tag,
    t: "Descuentos del catálogo",
    d: "Qué parte de su tienda está rebajada y qué tan profundo es el descuento, cuando el catálogo es público.",
  },
  {
    icon: BadgeCheck,
    t: "Veredicto con seis pruebas",
    d: "Si subieron sus búsquedas, si el alcance le salió barato y si sostuvo el precio, frente a los mismos meses del año anterior.",
  },
  {
    icon: Lightbulb,
    t: "Jugadas para copiar",
    d: "Lo que hizo la marca, por qué funciona, los pasos para aplicarlo y cuánto te costaría en pesos.",
  },
];

const PASOS = [
  {
    n: 1,
    t: "Escribe la marca y su web",
    d: "Elige de 1 a 3 meses de 2026. El informe los compara con los mismos meses de 2025.",
  },
  {
    n: 2,
    t: "Confirma su página",
    d: "Leemos la web de la marca para encontrar su Facebook e Instagram oficiales. Tú eliges la página correcta.",
  },
  {
    n: 3,
    t: "Recibe el informe",
    d: "Lo ves en la web, con filtros y gráficas, y lo guardas en PDF. Puedes cerrar la página mientras se arma.",
  },
];

const PARA = [
  {
    t: "Dueños de marca y tiendas en línea",
    d: "Antes de tu temporada fuerte, mira qué hizo tu competidor el año pasado y qué está corriendo hoy.",
  },
  {
    t: "Agencias",
    d: "Llega a la reunión con el análisis de la competencia de tu cliente ya armado, en PDF y con fuentes.",
  },
  {
    t: "Equipos de marketing",
    d: "Defiende tu presupuesto con el gasto estimado de tus competidores, semana a semana y en pesos.",
  },
];

const FAQ = [
  {
    q: "¿De dónde salen los datos?",
    a: "De fuentes públicas: las bibliotecas de anuncios de Meta, TikTok y Google, los perfiles públicos de Instagram y TikTok, el catálogo público de la tienda y las tendencias de búsqueda de Google en Colombia.",
  },
  {
    q: "¿Necesito acceso a las cuentas de la marca?",
    a: "No. Solo usamos información que cualquiera puede ver. Nunca pedimos contraseñas ni accesos de terceros.",
  },
  {
    q: "¿Qué tan exacto es el gasto?",
    a: "Es una estimación. Contamos lo que se ve (anuncios activos por día, publicaciones y creadores) y lo multiplicamos por tarifas de referencia del mercado colombiano. Por eso siempre va con un rango bajo y alto, y el informe explica las tarifas usadas.",
  },
  {
    q: "¿Cuánto tarda un informe?",
    a: "Entre 5 y 30 minutos, según cuánto publique la marca. Se arma en la nube: puedes cerrar la página y volver desde tu historial.",
  },
  {
    q: "¿Qué meses puedo analizar?",
    a: "De 1 a 3 meses de 2026, hasta el mes en curso. Cada informe los compara con los mismos meses de 2025.",
  },
  {
    q: "¿En qué formato llega?",
    a: "Como página web interactiva y en PDF. Todo en español de Colombia y con los valores en pesos colombianos.",
  },
];

function Landing() {
  const [conSesion, setConSesion] = useState(false);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setConSesion(!!data.session));
  }, []);

  const Cta = ({ grande = false }: { grande?: boolean }) =>
    conSesion ? (
      <Button
        asChild
        size={grande ? "lg" : "default"}
        className={grande ? "h-12 px-6 text-base" : ""}
      >
        <Link to="/panel">
          Ir a mi panel <ArrowRight className="ml-1 size-4" />
        </Link>
      </Button>
    ) : (
      <Button
        asChild
        size={grande ? "lg" : "default"}
        className={grande ? "h-12 px-6 text-base" : ""}
      >
        <Link to="/registro">
          Crear mi cuenta y pedir un informe <ArrowRight className="ml-1 size-4" />
        </Link>
      </Button>
    );

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Navegación */}
      <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-[1120px] items-center justify-between gap-4 px-4 py-3">
          <Link to="/" aria-label="REA Marketing, inicio">
            <Logo />
          </Link>
          <nav
            className="hidden items-center gap-6 text-sm text-muted-foreground md:flex"
            aria-label="Secciones"
          >
            <a href="#incluye" className="hover:text-foreground">
              Qué incluye
            </a>
            <a href="#como" className="hover:text-foreground">
              Cómo funciona
            </a>
            <a href="#preguntas" className="hover:text-foreground">
              Preguntas
            </a>
          </nav>
          <div className="flex items-center gap-2">
            {!conSesion && (
              <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
                <Link to="/login">Iniciar sesión</Link>
              </Button>
            )}
            <Button asChild size="sm">
              <Link to={conSesion ? "/panel" : "/registro"}>
                {conSesion ? "Mi panel" : "Crear cuenta"}
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto grid max-w-[1120px] items-center gap-12 px-4 pb-16 pt-14 md:pt-20 lg:grid-cols-[1.05fr_1fr]">
          <div className="space-y-6">
            <p className="eyebrow">Para marcas y agencias en Colombia</p>
            <h1 className="text-4xl leading-[1.05] tracking-tight sm:text-5xl">
              Mira qué anuncios corrió tu competencia, cuándo y cuánto le costó
            </h1>
            <p className="max-w-xl text-lg text-muted-foreground">
              Escribe el nombre de una marca y su web, y elige de 1 a 3 meses. En menos de media
              hora recibes un informe en español con sus anuncios de Meta y TikTok, su Instagram,
              sus descuentos, el gasto estimado en pesos y las jugadas que puedes copiar.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Cta grande />
              {!conSesion && (
                <Button asChild variant="outline" size="lg" className="h-12 px-6 text-base">
                  <Link to="/login">Ya tengo cuenta</Link>
                </Button>
              )}
            </div>
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <ShieldCheck className="size-4 text-primary" aria-hidden />
              Solo usamos datos públicos. Nunca pedimos acceso a las cuentas de nadie.
            </p>
          </div>
          <VistaInforme />
        </section>

        {/* Fuentes */}
        <section className="border-y bg-card/60">
          <div className="mx-auto max-w-[1120px] px-4 py-6">
            <p className="eyebrow mb-3 text-center">El informe se arma con datos públicos de</p>
            <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
              {FUENTES.map((f) => (
                <li key={f} className="flex items-center gap-1.5">
                  <Check className="size-3.5 text-primary" aria-hidden />
                  {f}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Problema */}
        <section className="mx-auto max-w-[1120px] px-4 py-20">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:items-start">
            <h2 className="text-3xl leading-tight sm:text-4xl">
              Hacerlo a mano te toma una tarde y queda a medias
            </h2>
            <div className="space-y-4 text-lg">
              <p>
                Abres la biblioteca de anuncios de Meta y revisas anuncio por anuncio. Pasas a su
                Instagram y a su TikTok sin saber qué fue pauta y qué fue orgánico. Al final
                adivinas el presupuesto, porque ninguna herramienta te lo da en pesos.
              </p>
              <p className="text-muted-foreground">
                REA Marketing hace ese recorrido por ti, lo ordena semana a semana y te dice qué
                vale la pena copiar.
              </p>
            </div>
          </div>
        </section>

        {/* Qué incluye */}
        <section id="incluye" className="scroll-mt-20 bg-card/60 py-20">
          <div className="mx-auto max-w-[1120px] px-4">
            <p className="eyebrow">Qué incluye</p>
            <h2 className="mt-2 max-w-2xl text-3xl leading-tight sm:text-4xl">
              Todo lo que hizo la marca en esos meses, en un solo informe
            </h2>
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {INCLUYE.map(({ icon: Icon, t, d }) => (
                <article key={t} className="rounded-xl border bg-background p-6">
                  <span className="grid size-10 place-items-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <h3 className="mt-4 text-lg">{t}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{d}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Cómo funciona */}
        <section id="como" className="mx-auto max-w-[1120px] scroll-mt-20 px-4 py-20">
          <p className="eyebrow">Cómo funciona</p>
          <h2 className="mt-2 text-3xl leading-tight sm:text-4xl">Tres pasos y no instalas nada</h2>
          <ol className="mt-10 grid gap-6 md:grid-cols-3">
            {PASOS.map((p) => (
              <li key={p.n} className="relative rounded-xl border p-6">
                <span className="grid size-9 place-items-center rounded-full bg-primary font-display font-semibold text-primary-foreground">
                  {p.n}
                </span>
                <h3 className="mt-4 text-lg">{p.t}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{p.d}</p>
              </li>
            ))}
          </ol>
          <div className="mt-10 flex justify-center">
            <Cta />
          </div>
        </section>

        {/* Para quién */}
        <section className="bg-card/60 py-20">
          <div className="mx-auto max-w-[1120px] px-4">
            <p className="eyebrow">Para quién es</p>
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              {PARA.map((x) => (
                <div key={x.t} className="rounded-xl border bg-background p-6">
                  <h3 className="text-lg">{x.t}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{x.d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Lo que sí y lo que no */}
        <section className="mx-auto max-w-[1120px] px-4 py-20">
          <p className="eyebrow">Sin promesas infladas</p>
          <h2 className="mt-2 text-3xl leading-tight sm:text-4xl">
            Lo que el informe te dice y lo que no
          </h2>
          <div className="mt-10 grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border p-6">
              <h3 className="flex items-center gap-2 text-lg">
                <Check className="size-5 text-primary" aria-hidden />
                Lo que sí ves
              </h3>
              <ul className="mt-4 space-y-3 text-sm">
                <li>Los anuncios activos de la marca y el día en que empezó cada uno.</li>
                <li>Sus publicaciones de Instagram y TikTok, con vistas y coautorías.</li>
                <li>Los descuentos de su catálogo público.</li>
                <li>Cuánto la buscan en Google frente a una semana normal.</li>
              </ul>
            </div>
            <div className="rounded-xl border p-6">
              <h3 className="flex items-center gap-2 text-lg">
                <X className="size-5 text-destructive" aria-hidden />
                Lo que el informe aclara que no sabe
              </h3>
              <ul className="mt-4 space-y-3 text-sm">
                <li>Sus ventas reales, porque las marcas no las publican.</li>
                <li>
                  Su presupuesto exacto: el gasto es una estimación con rango y con las tarifas a la
                  vista.
                </li>
                <li>
                  Los anuncios de Meta del año pasado que ya apagó, porque la biblioteca solo guarda
                  los activos.
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* Preguntas */}
        <section id="preguntas" className="scroll-mt-20 bg-card/60 py-20">
          <div className="mx-auto max-w-[820px] px-4">
            <p className="eyebrow">Preguntas frecuentes</p>
            <h2 className="mt-2 text-3xl leading-tight sm:text-4xl">
              Lo que suelen preguntar antes de empezar
            </h2>
            <div className="mt-8 divide-y rounded-xl border bg-background">
              {FAQ.map((f) => (
                <details key={f.q} className="group px-6 py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                    {f.q}
                    <span
                      className="text-xl text-muted-foreground transition-transform group-open:rotate-45"
                      aria-hidden
                    >
                      +
                    </span>
                  </summary>
                  <p className="mt-3 text-sm text-muted-foreground">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* CTA final */}
        <section className="mx-auto max-w-[1120px] px-4 py-20">
          <div className="rounded-2xl bg-primary px-6 py-14 text-center text-primary-foreground sm:px-12">
            <h2 className="mx-auto max-w-2xl text-3xl leading-tight sm:text-4xl">
              Pide hoy el informe de tu competidor principal
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-primary-foreground/85">
              Escribe su nombre y su web. Mientras tú sigues con tu día, el informe se arma con sus
              anuncios, sus redes y su gasto estimado en pesos.
            </p>
            <div className="mt-8 flex justify-center">
              <Button asChild size="lg" variant="secondary" className="h-12 px-6 text-base">
                <Link to={conSesion ? "/panel" : "/registro"}>
                  {conSesion ? "Ir a mi panel" : "Crear mi cuenta"}{" "}
                  <ArrowRight className="ml-1 size-4" />
                </Link>
              </Button>
            </div>
            <p className="mt-4 flex items-center justify-center gap-2 text-sm text-primary-foreground/80">
              <FileDown className="size-4" aria-hidden /> Informe en la web y en PDF, en español y
              en pesos colombianos.
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t">
        <div className="mx-auto flex max-w-[1120px] flex-col items-center justify-between gap-3 px-4 py-8 text-sm text-muted-foreground sm:flex-row">
          <Logo />
          <p>© 2026 REA Marketing · Colombia</p>
          <Link to="/login" className="hover:text-foreground">
            Iniciar sesión
          </Link>
        </div>
      </footer>
    </div>
  );
}

/** Vista previa ilustrativa de un informe (datos de ejemplo, no de una marca real). */
function VistaInforme() {
  const semanas = [18, 22, 20, 26, 24, 31, 38, 52, 74];
  const max = Math.max(...semanas);
  return (
    <figure className="relative" aria-label="Vista de ejemplo de un informe">
      <div className="absolute -inset-4 -z-10 rounded-[28px] bg-primary/10 blur-2xl" aria-hidden />
      <div className="overflow-hidden rounded-2xl border bg-background shadow-[0_20px_60px_-30px_rgba(28,27,25,0.35)]">
        <div className="flex items-center justify-between border-b bg-card px-5 py-3">
          <span className="font-mono text-[0.7rem] uppercase tracking-wider text-muted-foreground">
            Informe · septiembre y octubre 2026
          </span>
          <span className="rounded-full border px-2 py-0.5 font-mono text-[0.65rem] uppercase tracking-wider text-muted-foreground">
            Ejemplo
          </span>
        </div>
        <div className="space-y-5 p-5">
          <p className="font-display text-xl font-semibold">Marca de ejemplo</p>
          <div className="grid grid-cols-3 gap-2">
            {[
              ["Anuncios activos", "142"],
              ["Gasto estimado", "COP 96 mill."],
              ["Productos rebajados", "38%"],
            ].map(([k, v]) => (
              <div key={k} className="rounded-lg bg-card p-3">
                <p className="text-[0.7rem] text-muted-foreground">{k}</p>
                <p className="mt-1 whitespace-nowrap font-display text-base font-semibold sm:text-lg">
                  {v}
                </p>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-2 text-xs font-medium">Gasto estimado por semana (COP)</p>
            <div
              className="flex h-28 items-end gap-1.5"
              role="img"
              aria-label="Gráfica de ejemplo: el gasto sube en las últimas semanas"
            >
              {semanas.map((v, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-t bg-progress/80"
                  style={{
                    height: `${(v / max) * 100}%`,
                    opacity: 0.45 + (i / semanas.length) * 0.55,
                  }}
                />
              ))}
            </div>
            <div className="mt-1 flex justify-between font-mono text-[0.6rem] text-muted-foreground">
              <span>S1</span>
              <span>S9</span>
            </div>
          </div>
          <div className="rounded-lg border p-4">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <span className="grid size-6 place-items-center rounded-full bg-primary text-xs text-primary-foreground">
                1
              </span>
              Jugada para copiar
            </p>
            <p className="mt-2 text-sm">
              Una tanda de 40 anuncios lanzada el mismo día, 9 días antes de su temporada fuerte.
            </p>
            <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
              <Search className="size-3.5" aria-hidden />
              Con pasos para aplicarla y costo de referencia en pesos
            </p>
          </div>
        </div>
      </div>
    </figure>
  );
}
