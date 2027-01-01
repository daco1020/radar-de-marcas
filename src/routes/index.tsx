import { createFileRoute, Link } from "@tanstack/react-router";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from "react";
import { ArrowRight, Check, FileDown, Plus, ShieldCheck, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { FormularioSuscripcion } from "@/components/FormularioSuscripcion";
import { PRIVACIDAD_VISIBLE } from "@/lib/privacidad";

// Landing pública de REA Marketing. Estilo SaaS clásico (referencia de oficio: Linear, Vercel), elegido por el usuario.
// Una sola acción: crear cuenta y pedir un informe. Todo lo que afirma sale de lo que el producto hace hoy;
// la vista del informe y las gráficas usan datos de ejemplo y lo dicen.
export const Route = createFileRoute("/")({
  head: () => ({
    links: [
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400..700&family=Schibsted+Grotesk:wght@500..800&display=swap",
      },
    ],
    meta: [
      { title: "REA Marketing · El marketing de tu competencia, en un solo informe" },
      {
        name: "description",
        content:
          "Escribe una marca y su web. En minutos recibes un informe en español con sus anuncios de Meta y TikTok, su Instagram, sus descuentos, el gasto estimado semana a semana y las jugadas que puedes copiar.",
      },
      {
        property: "og:title",
        content: "REA Marketing · El marketing de tu competencia, en un solo informe",
      },
      {
        property: "og:description",
        content:
          "Anuncios, redes, descuentos y gasto estimado de cualquier marca en Colombia, en un informe en español.",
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

const PASOS = [
  {
    t: "Escribe la marca y su web",
    d: "Elige de 1 a 3 meses del mismo año. El informe los compara con los mismos meses del año anterior.",
  },
  {
    t: "Confirma su página",
    d: "Leemos la web de la marca para encontrar su Facebook e Instagram oficiales. Tú eliges la página correcta.",
  },
  {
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
    d: "Defiende tu presupuesto con el gasto estimado de tus competidores, semana a semana.",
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
    a: "De 1 a 3 meses del mismo año, desde enero de 2026 hasta el mes en curso. Cada informe los compara con los mismos meses del año anterior.",
  },
  {
    q: "¿Cuánto cuesta?",
    a: "Hay un solo plan: USD 19 al mes por 30 créditos, y cada informe usa 1. Pagas con Bold (tarjeta, PSE o Nequi) y tú renuevas cada mes, sin cobros automáticos. Los créditos vencen al terminar el mes que pagaste y, si un informe falla, el crédito vuelve a tu cuenta.",
  },
  {
    q: "¿En qué formato llega?",
    a: "Como página web interactiva y en PDF, en español. Los valores de dinero están en dólares (USD).",
  },
];

// Datos de ejemplo de la vista del informe (marcados como ejemplo en pantalla).
const SEMANAS = [18, 22, 20, 26, 24, 31, 38, 52, 74];

const CSS = `
.lp{--bg:#08090a;--bg2:#0e0f11;--fg:#f2f3f5;--mut:#9399a3;--mut2:#6b717b;--line:rgba(255,255,255,.08);--line2:rgba(255,255,255,.14);
  --acc:#35d49a;--acc2:#1f9e6e;--accink:#04140d;--warm:#e9a56a;--bad:#f07a6a;
  background:var(--bg);color:var(--fg);font-family:"Hanken Grotesk",system-ui,sans-serif;-webkit-font-smoothing:antialiased;overflow-x:clip;color-scheme:dark}
.lp ::selection{background:rgba(53,212,154,.32);color:#fff}
.lp :focus-visible{outline:2px solid var(--acc);outline-offset:3px;border-radius:8px}
.lp .disp{font-family:"Schibsted Grotesk","Hanken Grotesk",sans-serif;letter-spacing:-.028em;text-wrap:balance}
.lp .num{font-variant-numeric:tabular-nums}
.lp .wrap{max-width:1160px;margin-inline:auto;padding-inline:20px}
.lp .sky{position:absolute;inset:0 0 auto 0;height:900px;pointer-events:none;
  background:radial-gradient(60% 50% at 50% 0%,rgba(53,212,154,.16),transparent 70%),radial-gradient(40% 35% at 80% 10%,rgba(233,165,106,.07),transparent 70%)}
.lp .nav{position:sticky;top:0;z-index:40;transition:background-color .3s,border-color .3s,backdrop-filter .3s;border-bottom:1px solid transparent}
.lp .nav[data-scrolled]{background:rgba(8,9,10,.74);backdrop-filter:saturate(1.4) blur(14px);-webkit-backdrop-filter:saturate(1.4) blur(14px);border-bottom-color:var(--line)}
.lp .navlink{color:var(--mut);transition:color .15s}.lp .navlink:hover{color:var(--fg)}
.lp .btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:44px;padding:0 20px;border-radius:10px;font-weight:550;font-size:15px;
  transition:transform .15s cubic-bezier(.16,1,.3,1),background-color .2s,border-color .2s,color .2s;white-space:nowrap}
.lp .btn:active{transform:scale(.98)}
.lp .btn-pri{background:var(--fg);color:#08090a}.lp .btn-pri:hover{background:#fff}
.lp .btn .arr{transition:transform .25s cubic-bezier(.16,1,.3,1)}.lp .btn:hover .arr{transform:translateX(3px)}
.lp .btn-sec{border:1px solid var(--line2);color:var(--fg);background:rgba(255,255,255,.02)}
.lp .btn-sec:hover{border-color:rgba(255,255,255,.28);background:rgba(255,255,255,.05)}
.lp .btn-sm{height:34px;padding:0 14px;font-size:13.5px;border-radius:8px}
.lp .btn-lg{height:50px;padding:0 24px;font-size:16px}
.lp .btn-acc{background:var(--acc);color:var(--accink)}.lp .btn-acc:hover{background:#4be3ab}
.lp .stage{perspective:1600px;margin-top:64px}
.lp .win{position:relative;border:1px solid var(--line2);border-radius:14px;background:linear-gradient(180deg,#111316,#0c0d0f);
  box-shadow:0 40px 120px -40px rgba(0,0,0,.9),0 24px 60px -30px rgba(53,212,154,.2);transform-origin:50% 0;overflow:hidden}
.lp.motion .win{opacity:0;transform:rotateX(22deg) translateY(40px) scale(.96);filter:blur(6px)}
.lp.motion .win[data-in]{opacity:1;transform:none;filter:none;transition:opacity .9s cubic-bezier(.16,1,.3,1),transform 1.3s cubic-bezier(.16,1,.3,1),filter .9s cubic-bezier(.16,1,.3,1)}
.lp .bar{transform-origin:bottom;transform:scaleY(var(--h,1))}
.lp.motion .bar{transform:scaleY(0)}
.lp.motion .win[data-in] .bar{transform:scaleY(var(--h));transition:transform .9s cubic-bezier(.16,1,.3,1);transition-delay:calc(.55s + var(--i) * 70ms)}
.lp.motion .fadein{opacity:0;transform:translateY(8px)}
.lp.motion .win[data-in] .fadein{opacity:1;transform:none;transition:opacity .6s ease,transform .6s cubic-bezier(.16,1,.3,1);transition-delay:var(--d,1.4s)}
.lp.motion .line-draw{stroke-dasharray:1;stroke-dashoffset:1}
.lp.motion .win[data-in] .line-draw{stroke-dashoffset:0;transition:stroke-dashoffset 1.4s cubic-bezier(.65,0,.35,1) .7s}
.lp.motion [data-reveal]{opacity:0;filter:blur(8px);transform:translateY(12px)}
.lp.motion [data-reveal][data-in]{opacity:1;filter:none;transform:none;transition:opacity .7s cubic-bezier(.16,1,.3,1),filter .7s cubic-bezier(.16,1,.3,1),transform .7s cubic-bezier(.16,1,.3,1);transition-delay:var(--d,0s)}
.lp .marquee{mask-image:linear-gradient(90deg,transparent,#000 12%,#000 88%,transparent);-webkit-mask-image:linear-gradient(90deg,transparent,#000 12%,#000 88%,transparent)}
.lp .track{display:flex;gap:44px;width:max-content;animation:lp-marq 42s linear infinite}
.lp .marquee:hover .track{animation-play-state:paused}
@keyframes lp-marq{to{transform:translateX(-50%)}}
.lp .tile{position:relative;border:1px solid var(--line);border-radius:16px;background:var(--bg2);overflow:hidden;isolation:isolate;transition:border-color .3s}
.lp .tile::before{content:"";position:absolute;inset:0;z-index:-1;opacity:0;transition:opacity .3s;
  background:radial-gradient(420px circle at var(--mx,50%) var(--my,50%),rgba(53,212,154,.10),transparent 60%)}
.lp .tile:hover::before{opacity:1}.lp .tile:hover{border-color:var(--line2)}
.lp .chip{display:inline-flex;align-items:center;gap:6px;height:24px;padding:0 10px;border-radius:999px;font-size:12px;border:1px solid var(--line2);color:var(--mut)}
.lp .seg{position:relative;display:inline-flex;padding:3px;border-radius:10px;background:rgba(255,255,255,.04);border:1px solid var(--line)}
.lp .seg button{position:relative;z-index:1;height:28px;padding:0 12px;font-size:12.5px;color:var(--mut);transition:color .2s}
.lp .seg button[aria-selected="true"]{color:var(--fg)}
.lp .seg .pill{position:absolute;top:3px;bottom:3px;border-radius:7px;background:rgba(255,255,255,.09);transition:left .35s cubic-bezier(.16,1,.3,1),width .35s cubic-bezier(.16,1,.3,1)}
.lp .rail{position:absolute;left:0;right:0;top:19px;height:1px;background:var(--line)}
.lp .rail i{position:absolute;inset:0;background:linear-gradient(90deg,var(--acc),var(--acc2));transform-origin:left;transform:scaleX(var(--p,0))}
.lp .dot{display:grid;place-items:center;width:38px;height:38px;border-radius:999px;border:1px solid var(--line2);background:var(--bg);font-weight:600;font-size:14px;color:var(--mut);transition:all .4s cubic-bezier(.16,1,.3,1)}
.lp .dot[data-on]{border-color:var(--acc);color:var(--accink);background:var(--acc);box-shadow:0 0 0 6px rgba(53,212,154,.12)}
.lp .acc{display:grid;grid-template-rows:0fr;transition:grid-template-rows .35s cubic-bezier(.16,1,.3,1)}
.lp .acc[data-open]{grid-template-rows:1fr}.lp .acc>div{overflow:hidden}
.lp .plus{transition:transform .35s cubic-bezier(.16,1,.3,1)}
.lp [aria-expanded="true"] .plus{transform:rotate(45deg)}
.lp .rule{border-top:1px solid var(--line)}
@media (prefers-reduced-motion:reduce){
  .lp.motion .win,.lp.motion [data-reveal],.lp.motion .fadein{opacity:1!important;transform:none!important;filter:none!important}
  .lp.motion .bar{transform:scaleY(var(--h))!important}.lp.motion .line-draw{stroke-dashoffset:0!important}
  .lp .track{animation:none}.lp *{transition-duration:.01ms!important}
}
`;

/** Marca .motion en el contenedor (las animaciones solo se activan si corre JS) y observa [data-reveal] y .win. */
function useMotion() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    root.classList.add("motion");
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (e.isIntersecting) {
            e.target.setAttribute("data-in", "");
            io.unobserve(e.target);
          }
        }),
      { rootMargin: "0px 0px -10% 0px", threshold: 0.1 },
    );
    root.querySelectorAll("[data-reveal], .win").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return ref;
}

/** Cuenta hasta `to` cuando la ventana del informe entra en pantalla. */
function Contador({
  to,
  prefix = "",
  suffix = "",
  delay = 700,
}: {
  to: number;
  prefix?: string;
  suffix?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [v, setV] = useState(to);
  useEffect(() => {
    const el = ref.current;
    const win = el?.closest(".win");
    if (!el || !win || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setV(0);
    let raf = 0;
    let t0 = 0;
    const run = () => {
      const tick = (t: number) => {
        if (!t0) t0 = t;
        const p = Math.min(1, Math.max(0, (t - t0 - delay) / 1100));
        setV(Math.round(to * (1 - Math.pow(1 - p, 4))));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };
    const mo = new MutationObserver(() => {
      if (win.hasAttribute("data-in")) {
        run();
        mo.disconnect();
      }
    });
    if (win.hasAttribute("data-in")) run();
    else mo.observe(win, { attributes: true });
    return () => {
      cancelAnimationFrame(raf);
      mo.disconnect();
    };
  }, [to, delay]);
  return (
    <span ref={ref} className="num">
      {prefix}
      {v.toLocaleString("es-CO")}
      {suffix}
    </span>
  );
}

function Tile({ className = "", children }: { className?: string; children: ReactNode }) {
  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
  };
  return (
    <div onMouseMove={onMove} className={`tile ${className}`}>
      {children}
    </div>
  );
}

const mut: CSSProperties = { color: "var(--mut)" };

function Landing() {
  const root = useMotion();
  const [conSesion, setConSesion] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setConSesion(!!data.session));
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  const destino = conSesion ? "/panel" : "/signup";
  const textoCta = conSesion ? "Ir a mi panel" : "Crear mi cuenta";

  return (
    <div ref={root} className="lp min-h-screen">
      <style>{CSS}</style>
      <div className="sky" aria-hidden />

      <header className="nav" data-scrolled={scrolled ? "" : undefined}>
        <div className="wrap flex h-16 items-center justify-between gap-4">
          <Link
            to="/"
            className="disp text-[17px] font-semibold"
            aria-label="REA Marketing, inicio"
          >
            REA <span style={{ color: "var(--acc)" }}>Marketing</span>
          </Link>
          <nav className="hidden items-center gap-7 text-[14px] md:flex" aria-label="Secciones">
            <a href="#producto" className="navlink">
              Producto
            </a>
            <a href="#como" className="navlink">
              Cómo funciona
            </a>
            <a href="#preguntas" className="navlink">
              Preguntas
            </a>
            <Link to="/blog" className="navlink">
              Blog
            </Link>
          </nav>
          <div className="flex items-center gap-2">
            {!conSesion && (
              <Link to="/login" className="navlink hidden px-3 text-[14px] sm:inline">
                Iniciar sesión
              </Link>
            )}
            <Link to={destino} className="btn btn-pri btn-sm">
              {conSesion ? "Mi panel" : "Crear cuenta"}
            </Link>
          </div>
        </div>
      </header>

      <main className="relative">
        <section className="wrap pt-16 text-center sm:pt-24">
          <h1
            data-reveal
            className="disp mx-auto max-w-[920px] text-[40px] font-semibold leading-[1.03] sm:text-[64px] lg:text-[76px]"
          >
            Mira qué anuncios corrió tu competencia,{" "}
            <span style={mut}>cuándo y cuánto le costó</span>
          </h1>
          <p
            data-reveal
            style={{ "--d": ".08s", ...mut } as CSSProperties}
            className="mx-auto mt-6 max-w-[640px] text-[17px] leading-relaxed sm:text-[19px]"
          >
            Escribe el nombre de una marca y su web, y elige de 1 a 3 meses. En menos de media hora
            recibes un informe en español con sus anuncios de Meta y TikTok, su Instagram, sus
            descuentos, el gasto estimado y las jugadas que puedes copiar.
          </p>
          <div
            data-reveal
            style={{ "--d": ".16s" } as CSSProperties}
            className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row"
          >
            <Link to={destino} className="btn btn-pri btn-lg w-full sm:w-auto">
              {textoCta} <ArrowRight className="arr size-4" aria-hidden />
            </Link>
            {!conSesion && (
              <Link to="/login" className="btn btn-sec btn-lg w-full sm:w-auto">
                Ya tengo cuenta
              </Link>
            )}
          </div>
          <p
            data-reveal
            style={{ "--d": ".22s", ...mut } as CSSProperties}
            className="mt-5 flex items-center justify-center gap-2 text-[13.5px]"
          >
            <ShieldCheck className="size-4 shrink-0" style={{ color: "var(--acc)" }} aria-hidden />
            30 informes al mes por USD 19. Solo usamos datos públicos y nunca pedimos acceso a las
            cuentas de nadie.
          </p>
          <div className="stage mx-auto max-w-[1040px] text-left">
            <VentanaInforme />
          </div>
        </section>

        <section className="mt-20 sm:mt-24" aria-label="Fuentes públicas">
          <p className="wrap text-center text-[13px]" style={{ color: "var(--mut2)" }}>
            El informe se arma con datos públicos de
          </p>
          <div className="marquee mt-5 overflow-hidden">
            <ul className="track text-[15px]" style={mut}>
              {[...FUENTES, ...FUENTES].map((f, i) => (
                <li
                  key={i}
                  aria-hidden={i >= FUENTES.length}
                  className="flex shrink-0 items-center gap-2"
                >
                  <span className="size-1.5 rounded-full" style={{ background: "var(--acc)" }} />
                  {f}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="wrap mt-24 sm:mt-32 grid gap-12 lg:grid-cols-[1fr_1.15fr]">
          <h2 data-reveal className="disp text-[32px] font-semibold leading-[1.08] sm:text-[44px]">
            Hacerlo a mano te toma una tarde y queda a medias
          </h2>
          <div
            data-reveal
            style={{ "--d": ".1s" } as CSSProperties}
            className="space-y-5 text-[17px] leading-relaxed"
          >
            <p style={mut}>
              Abres la biblioteca de anuncios de Meta y revisas anuncio por anuncio. Pasas a su
              Instagram y a su TikTok sin saber qué fue pauta y qué fue orgánico. Al final adivinas
              el presupuesto, porque ninguna herramienta te lo da completo.
            </p>
            <p>
              REA Marketing hace ese recorrido por ti, lo ordena semana a semana y te dice qué vale
              la pena copiar.
            </p>
          </div>
        </section>

        <section id="producto" className="wrap mt-24 sm:mt-32 scroll-mt-24">
          <h2
            data-reveal
            className="disp max-w-[720px] text-[32px] font-semibold leading-[1.08] sm:text-[44px]"
          >
            Todo lo que hizo la marca en esos meses, en un solo informe
          </h2>
          <div className="mt-12 grid gap-3 md:grid-cols-6">
            <Tile className="p-7 md:col-span-4">
              <h3 className="disp text-[20px] font-semibold">Gasto estimado semana a semana</h3>
              <p className="mt-2 max-w-[460px] text-[14.5px]" style={mut}>
                Cuánto movió en anuncios, creadores y contenido propio, en dólares y con un rango
                bajo y alto.
              </p>
              <MiniGasto />
            </Tile>
            <Tile className="p-7 md:col-span-2">
              <h3 className="disp text-[20px] font-semibold">Jugadas para copiar</h3>
              <p className="mt-2 text-[14.5px]" style={mut}>
                Lo que hizo la marca, por qué funciona, los pasos y cuánto te costaría.
              </p>
              <MiniPasos />
            </Tile>
            <Tile className="p-7 md:col-span-2">
              <h3 className="disp text-[20px] font-semibold">Cada canal por separado</h3>
              <p className="mt-2 text-[14.5px]" style={mut}>
                Meta, TikTok, colaboraciones, Instagram, web y búsquedas, con ejemplos reales.
              </p>
              <MiniCanales />
            </Tile>
            <Tile className="p-7 md:col-span-2">
              <h3 className="disp text-[20px] font-semibold">Calendario de la temporada</h3>
              <p className="mt-2 text-[14.5px]" style={mut}>
                Cada oferta y campaña en orden de fecha, con el texto tal como lo publicó.
              </p>
              <MiniCalendario />
            </Tile>
            <Tile className="p-7 md:col-span-2">
              <h3 className="disp text-[20px] font-semibold">Veredicto con seis pruebas</h3>
              <p className="mt-2 text-[14.5px]" style={mut}>
                Búsquedas, alcance y precio frente a los mismos meses del año anterior.
              </p>
              <MiniVeredicto />
            </Tile>
            <Tile className="p-7 md:col-span-6">
              <div className="grid items-center gap-6 md:grid-cols-[1fr_1.4fr]">
                <div>
                  <h3 className="disp text-[20px] font-semibold">Descuentos del catálogo</h3>
                  <p className="mt-2 text-[14.5px]" style={mut}>
                    Qué parte de su tienda está rebajada y qué tan profundo es el descuento, cuando
                    el catálogo es público.
                  </p>
                </div>
                <MiniDescuentos />
              </div>
            </Tile>
          </div>
          <p className="mt-3 text-right text-[12px]" style={{ color: "var(--mut2)" }}>
            Las gráficas de esta página usan datos de ejemplo.
          </p>
        </section>

        <Pasos destino={destino} textoCta={textoCta} />

        <section className="wrap mt-24 sm:mt-32">
          <h2 data-reveal className="disp text-[32px] font-semibold leading-[1.08] sm:text-[44px]">
            Hecho para quien compite por el mismo cliente
          </h2>
          <div className="mt-12 grid gap-10 md:grid-cols-3">
            {PARA.map((x, i) => (
              <div
                key={x.t}
                data-reveal
                style={{ "--d": `${i * 0.07}s` } as CSSProperties}
                className="rule pt-6"
              >
                <h3 className="disp text-[19px] font-semibold">{x.t}</h3>
                <p className="mt-3 text-[15px] leading-relaxed" style={mut}>
                  {x.d}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="wrap mt-24 sm:mt-32">
          <h2 data-reveal className="disp text-[32px] font-semibold leading-[1.08] sm:text-[44px]">
            Lo que el informe te dice y lo que no
          </h2>
          <div
            className="mt-12 grid overflow-hidden rounded-2xl md:grid-cols-2"
            style={{ border: "1px solid var(--line)" }}
          >
            <div className="p-8" style={{ background: "var(--bg2)" }}>
              <h3 className="flex items-center gap-2 text-[16px] font-semibold">
                <Check className="size-5" style={{ color: "var(--acc)" }} aria-hidden />
                Lo que sí ves
              </h3>
              <ul className="mt-5 space-y-3.5 text-[15px]" style={mut}>
                <li>Los anuncios activos de la marca y el día en que empezó cada uno.</li>
                <li>Sus publicaciones de Instagram y TikTok, con vistas y coautorías.</li>
                <li>Los descuentos de su catálogo público.</li>
                <li>Cuánto la buscan en Google frente a una semana normal.</li>
              </ul>
            </div>
            <div className="p-8 max-md:border-t md:border-l" style={{ borderColor: "var(--line)" }}>
              <h3 className="flex items-center gap-2 text-[16px] font-semibold">
                <X className="size-5" style={{ color: "var(--bad)" }} aria-hidden />
                Lo que el informe aclara que no sabe
              </h3>
              <ul className="mt-5 space-y-3.5 text-[15px]" style={mut}>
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

        <section
          id="preguntas"
          className="wrap mt-24 sm:mt-32 scroll-mt-24"
          style={{ maxWidth: 860 }}
        >
          <h2 data-reveal className="disp text-[32px] font-semibold leading-[1.08] sm:text-[44px]">
            Preguntas frecuentes
          </h2>
          <div className="mt-12" style={{ borderBottom: "1px solid var(--line)" }}>
            {FAQ.map((f) => (
              <Pregunta key={f.q} q={f.q} a={f.a} />
            ))}
          </div>
        </section>

        <section className="wrap mt-24 sm:mt-32">
          <div
            className="relative overflow-hidden rounded-3xl px-6 py-20 text-center sm:px-12"
            style={{
              border: "1px solid var(--line2)",
              background:
                "radial-gradient(80% 120% at 50% 0%, rgba(53,212,154,.16), transparent 60%), var(--bg2)",
            }}
          >
            <h2
              data-reveal
              className="disp mx-auto max-w-[720px] text-[34px] font-semibold leading-[1.05] sm:text-[52px]"
            >
              Pide hoy el informe de tu competidor principal
            </h2>
            <p
              data-reveal
              style={{ "--d": ".08s", ...mut } as CSSProperties}
              className="mx-auto mt-5 max-w-[560px] text-[17px]"
            >
              Escribe su nombre y su web. Mientras tú sigues con tu día, el informe se arma con sus
              anuncios, sus redes y su gasto estimado.
            </p>
            <div
              data-reveal
              style={{ "--d": ".14s" } as CSSProperties}
              className="mt-9 flex justify-center"
            >
              <Link to={destino} className="btn btn-acc btn-lg">
                {conSesion ? "Ir a mi panel" : "Crear mi cuenta"}{" "}
                <ArrowRight className="arr size-4" aria-hidden />
              </Link>
            </div>
            <p className="mt-5 flex items-center justify-center gap-2 text-[13.5px]" style={mut}>
              <FileDown className="size-4 shrink-0" aria-hidden /> Informe en la web y en PDF, en
              español y con los valores en dólares.
            </p>
          </div>
        </section>

        <div className="wrap pt-6 pb-24 sm:pb-32">
          <FormularioSuscripcion origen="portada" />
        </div>
      </main>

      <footer style={{ borderTop: "1px solid var(--line)" }}>
        <div
          className="wrap flex flex-col items-center justify-between gap-3 py-8 text-[13.5px] sm:flex-row"
          style={mut}
        >
          <span className="disp font-semibold" style={{ color: "var(--fg)" }}>
            REA <span style={{ color: "var(--acc)" }}>Marketing</span>
          </span>
          <span>© {new Date().getFullYear()} REA Marketing · Colombia</span>
          <span className="flex gap-5">
            <Link to="/blog" className="navlink">
              Blog
            </Link>
            {PRIVACIDAD_VISIBLE && (
              <Link to="/privacy" className="navlink">
                Privacidad
              </Link>
            )}
            <Link to="/login" className="navlink">
              Iniciar sesión
            </Link>
          </span>
        </div>
      </footer>
    </div>
  );
}

/** La ventana del informe de ejemplo: se inclina hacia el frente y se arma por partes (momento principal). */
function VentanaInforme() {
  const max = Math.max(...SEMANAS);
  const pts = SEMANAS.map(
    (v, i) => `${(i / (SEMANAS.length - 1)) * 100},${100 - (v / max) * 82}`,
  ).join(" ");
  const jugadas: [string, string][] = [
    [
      "Una tanda de 40 anuncios lanzada el mismo día, 9 días antes de su temporada fuerte.",
      "1.45s",
    ],
    ["Creadores con menos de 100.000 seguidores mostrando la compra en primera persona.", "1.6s"],
    ["Publicaciones en coautoría con una marca aliada cada semana.", "1.75s"],
  ];
  return (
    <figure className="win" aria-label="Vista de ejemplo de un informe de REA Marketing">
      <div
        className="flex items-center gap-3 px-4 py-3"
        style={{ borderBottom: "1px solid var(--line)" }}
      >
        <div className="flex gap-1.5" aria-hidden>
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="size-2.5 rounded-full"
              style={{ background: "rgba(255,255,255,.12)" }}
            />
          ))}
        </div>
        <span className="truncate text-[12.5px]" style={mut}>
          Informe · septiembre y octubre 2026
        </span>
        <span className="chip ml-auto">Ejemplo</span>
      </div>
      <div className="grid md:grid-cols-[1.55fr_1fr]">
        <div className="p-5 sm:p-7 md:border-r" style={{ borderColor: "var(--line)" }}>
          <p className="disp text-[22px] font-semibold">Marca de ejemplo</p>
          <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
            {(
              [
                ["Anuncios activos", <Contador key="a" to={142} />],
                ["Gasto est., USD", <Contador key="g" to={24} suffix="K" />],
                ["Productos rebajados", <Contador key="p" to={38} suffix="%" />],
              ] as const
            ).map(([k, v]) => (
              <div
                key={k}
                className="rounded-xl p-3 sm:p-4"
                style={{ background: "rgba(255,255,255,.03)", border: "1px solid var(--line)" }}
              >
                <p className="text-[11px] sm:text-[11.5px]" style={mut}>
                  {k}
                </p>
                <p className="disp mt-1 whitespace-nowrap text-[14px] font-semibold sm:text-[22px]">
                  {v}
                </p>
              </div>
            ))}
          </div>
          <div className="mt-6">
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-[12.5px] font-medium">Gasto estimado por semana</p>
              <p className="text-[11.5px]" style={{ color: "var(--mut2)" }}>
                USD
              </p>
            </div>
            <div className="relative mt-3 h-40">
              <div
                className="absolute inset-0 flex items-end gap-1.5 sm:gap-2"
                role="img"
                aria-label="Gráfica de ejemplo: el gasto sube en las últimas semanas"
              >
                {SEMANAS.map((v, i) => (
                  <div
                    key={i}
                    className="bar h-full flex-1 rounded-t-[5px]"
                    style={
                      {
                        "--h": v / max,
                        "--i": i,
                        background: `linear-gradient(180deg, rgba(53,212,154,${0.35 + (i / SEMANAS.length) * 0.6}), rgba(53,212,154,.08))`,
                      } as CSSProperties
                    }
                  />
                ))}
              </div>
              <svg
                className="pointer-events-none absolute inset-0 h-full w-full"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                aria-hidden
              >
                <polyline
                  className="line-draw"
                  pathLength={1}
                  points={pts}
                  fill="none"
                  stroke="var(--warm)"
                  strokeWidth="1.4"
                  vectorEffect="non-scaling-stroke"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <div
              className="mt-2 flex justify-between gap-2 text-[11px]"
              style={{ color: "var(--mut2)" }}
            >
              <span>S1</span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-px w-4" style={{ background: "var(--warm)" }} />
                búsquedas vs. lo normal
              </span>
              <span>S9</span>
            </div>
          </div>
        </div>
        <div
          className="space-y-3 p-5 max-md:border-t sm:p-7"
          style={{ borderColor: "var(--line)" }}
        >
          <p className="text-[12.5px] font-medium">Jugadas para copiar</p>
          {jugadas.map(([t, d], i) => (
            <div
              key={i}
              className="fadein rounded-xl p-4"
              style={
                {
                  "--d": d,
                  background: "rgba(255,255,255,.03)",
                  border: "1px solid var(--line)",
                } as CSSProperties
              }
            >
              <p className="flex items-start gap-3 text-[13.5px] leading-snug">
                <span
                  className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-semibold"
                  style={{ background: "var(--acc)", color: "var(--accink)" }}
                >
                  {i + 1}
                </span>
                {t}
              </p>
            </div>
          ))}
          <p className="fadein pt-1 text-[12px]" style={{ "--d": "1.9s", ...mut } as CSSProperties}>
            Cada jugada trae pasos para aplicarla y costo de referencia en dólares.
          </p>
        </div>
      </div>
    </figure>
  );
}

function MiniGasto() {
  const lo = [10, 12, 11, 15, 14, 18, 22, 31, 44];
  const hi = [24, 29, 27, 35, 33, 42, 51, 70, 98];
  const X = (i: number) => (i / 8) * 100;
  const Y = (v: number) => 100 - (v / 100) * 92;
  const area =
    lo.map((_, i) => `${X(i)},${Y(hi[i]!)}`).join(" ") +
    " " +
    [...lo]
      .reverse()
      .map((v, i) => `${X(8 - i)},${Y(v)}`)
      .join(" ");
  const mid = lo.map((v, i) => `${X(i)},${Y((v + hi[i]!) / 2)}`).join(" ");
  return (
    <svg
      className="mt-6 h-40 w-full"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      role="img"
      aria-label="Ejemplo de gasto estimado con rango bajo y alto"
    >
      {[25, 50, 75].map((y) => (
        <line
          key={y}
          x1="0"
          x2="100"
          y1={y}
          y2={y}
          stroke="rgba(255,255,255,.06)"
          vectorEffect="non-scaling-stroke"
        />
      ))}
      <polygon points={area} fill="rgba(53,212,154,.12)" />
      <polyline
        points={mid}
        fill="none"
        stroke="var(--acc)"
        strokeWidth="1.8"
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function MiniPasos() {
  return (
    <ul className="mt-6 space-y-2.5 text-[13px]">
      {["Prepara de 10 a 20 piezas", "Lánzalas el mismo día", "Apaga las que no venden"].map(
        (t, i) => (
          <li
            key={t}
            className="flex items-center gap-2.5 rounded-lg px-3 py-2.5"
            style={{ background: "rgba(255,255,255,.03)", border: "1px solid var(--line)" }}
          >
            <span
              className="grid size-4 shrink-0 place-items-center rounded-[5px]"
              style={{
                background: i < 2 ? "var(--acc)" : "transparent",
                border: i < 2 ? "none" : "1px solid var(--line2)",
              }}
            >
              {i < 2 && <Check className="size-3" style={{ color: "var(--accink)" }} aria-hidden />}
            </span>
            <span
              style={{
                color: i < 2 ? "var(--mut)" : "var(--fg)",
                textDecoration: i < 2 ? "line-through" : "none",
              }}
            >
              {t}
            </span>
          </li>
        ),
      )}
    </ul>
  );
}

function MiniCanales() {
  const tabs = ["Meta", "TikTok", "Instagram"];
  const datos = [
    [6, 9, 7, 12, 15, 22],
    [2, 3, 5, 4, 8, 11],
    [9, 8, 10, 9, 11, 12],
  ];
  const [i, setI] = useState(0);
  const [manual, setManual] = useState(false);
  const [pill, setPill] = useState({ left: 3, width: 0 });
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  useEffect(() => {
    const b = refs.current[i];
    if (b) setPill({ left: b.offsetLeft, width: b.offsetWidth });
  }, [i]);
  useEffect(() => {
    if (manual || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((x) => (x + 1) % 3), 2600);
    return () => clearInterval(t);
  }, [manual]);
  const d = datos[i]!;
  return (
    <div className="mt-6">
      <div className="seg" role="tablist" aria-label="Canal de ejemplo">
        <span className="pill" style={{ left: pill.left, width: pill.width }} aria-hidden />
        {tabs.map((t, k) => (
          <button
            key={t}
            ref={(el) => {
              refs.current[k] = el;
            }}
            role="tab"
            aria-selected={i === k}
            onClick={() => {
              setManual(true);
              setI(k);
            }}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="mt-5 flex h-20 items-end gap-1.5" aria-hidden>
        {d.map((v, k) => (
          <div
            key={k}
            className="flex-1 rounded-t-[4px]"
            style={{
              height: `${(v / 22) * 100}%`,
              background: "rgba(53,212,154,.45)",
              transition: "height .5s cubic-bezier(.16,1,.3,1)",
            }}
          />
        ))}
      </div>
    </div>
  );
}

function MiniCalendario() {
  const ev = [
    ["3 oct", "Días de precios especiales"],
    ["17 oct", "Lanzamiento de colección"],
    ["9 nov", "40 anuncios en un día"],
  ];
  return (
    <ol
      className="relative mt-6 space-y-4 pl-5 text-[13px]"
      style={{ borderLeft: "1px solid var(--line2)" }}
    >
      {ev.map(([f, t]) => (
        <li key={f} className="relative">
          <span
            className="absolute -left-[25px] top-1.5 size-2 rounded-full"
            style={{ background: "var(--acc)", boxShadow: "0 0 0 4px rgba(53,212,154,.14)" }}
          />
          <span className="num block text-[11.5px]" style={mut}>
            {f}
          </span>
          <span>{t}</span>
        </li>
      ))}
    </ol>
  );
}

function MiniVeredicto() {
  const t = [
    ["Subió la demanda", "sí"],
    ["Alcance barato", "sí"],
    ["Sostuvo el precio", "mixto"],
    ["Subieron las ventas", "no se sabe"],
  ];
  const color: Record<string, string> = {
    sí: "var(--acc)",
    mixto: "var(--warm)",
    "no se sabe": "var(--mut)",
  };
  return (
    <ul className="mt-6 space-y-2 text-[13px]">
      {t.map(([k, v]) => (
        <li
          key={k}
          className="flex items-center justify-between gap-3 py-1"
          style={{ borderBottom: "1px solid var(--line)" }}
        >
          <span>{k}</span>
          <span className="chip" style={{ color: color[v!], borderColor: "currentColor" }}>
            {v}
          </span>
        </li>
      ))}
    </ul>
  );
}

function MiniDescuentos() {
  const b = [
    ["Sin descuento", 62],
    ["10 a 20%", 14],
    ["30 a 40%", 15],
    ["50% o más", 9],
  ] as const;
  return (
    <div className="space-y-2.5">
      {b.map(([k, v]) => (
        <div key={k} className="grid grid-cols-[100px_1fr_40px] items-center gap-3 text-[13px]">
          <span style={mut}>{k}</span>
          <span
            className="h-2 overflow-hidden rounded-full"
            style={{ background: "rgba(255,255,255,.06)" }}
          >
            <span
              className="block h-full rounded-full"
              style={{
                width: `${v}%`,
                background: k === "Sin descuento" ? "rgba(255,255,255,.28)" : "var(--warm)",
              }}
            />
          </span>
          <span className="num text-right">{v}%</span>
        </div>
      ))}
    </div>
  );
}

/** Tres pasos con una línea que se llena al hacer scroll (la secuencia sí importa). */
function Pasos({ destino, textoCta }: { destino: string; textoCta: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [p, setP] = useState(0);
  useEffect(() => {
    const on = () => {
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      setP(Math.max(0, Math.min(1, (vh * 0.8 - r.top) / (r.height + vh * 0.3))));
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, []);
  return (
    <section id="como" className="wrap mt-24 sm:mt-32 scroll-mt-24">
      <h2 data-reveal className="disp text-[32px] font-semibold leading-[1.08] sm:text-[44px]">
        Tres pasos y no instalas nada
      </h2>
      <div ref={ref} className="relative mt-12">
        <div className="rail hidden md:block" aria-hidden>
          <i style={{ "--p": p } as CSSProperties} />
        </div>
        <ol className="grid gap-10 md:grid-cols-3">
          {PASOS.map((s, i) => (
            <li key={s.t} className="relative">
              <span
                className="dot relative"
                data-on={p >= (i === 0 ? 0.02 : i / 2.2) ? "" : undefined}
              >
                {i + 1}
              </span>
              <h3 className="disp mt-6 text-[19px] font-semibold">{s.t}</h3>
              <p className="mt-3 max-w-[320px] text-[15px] leading-relaxed" style={mut}>
                {s.d}
              </p>
            </li>
          ))}
        </ol>
      </div>
      <div className="mt-12">
        <Link to={destino} className="btn btn-pri btn-lg">
          {textoCta} <ArrowRight className="arr size-4" aria-hidden />
        </Link>
      </div>
    </section>
  );
}

function Pregunta({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  const id = "faq-" + q.replace(/[^a-z0-9]+/gi, "-").toLowerCase();
  return (
    <div className="rule">
      <button
        className="flex w-full items-center justify-between gap-6 py-5 text-left text-[16.5px] font-medium"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
      >
        {q}
        <span
          className="plus grid size-7 shrink-0 place-items-center rounded-full"
          style={{ border: "1px solid var(--line2)", color: "var(--mut)" }}
          aria-hidden
        >
          <Plus className="size-4" />
        </span>
      </button>
      <div id={id} className="acc" data-open={open ? "" : undefined} role="region">
        <div>
          <p className="pb-6 pr-10 text-[15px] leading-relaxed" style={mut}>
            {a}
          </p>
        </div>
      </div>
    </div>
  );
}
