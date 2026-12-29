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
import { PRIVACIDAD_VISIBLE } from "@/lib/privacidad";

// REA Marketing public landing. Classic SaaS style (craft reference: Linear, Vercel), chosen by the user.
// One action: create an account and order a report. Every claim comes from what the product does today;
// the report preview and charts use sample data and say so.
export const Route = createFileRoute("/")({
  head: () => ({
    links: [
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400..700&family=Schibsted+Grotesk:wght@500..800&display=swap",
      },
    ],
    meta: [
      { title: "REA Marketing · Your competitors' marketing, in one report" },
      {
        name: "description",
        content:
          "Enter a brand and its website. Within minutes you get a report with its Meta and TikTok ads, its Instagram, its discounts, its estimated weekly ad spend and the plays you can copy.",
      },
      {
        property: "og:title",
        content: "REA Marketing · Your competitors' marketing, in one report",
      },
      {
        property: "og:description",
        content:
          "Ads, social posts, discounts and estimated ad spend for any brand selling in Colombia, in one report.",
      },
    ],
  }),
  component: Landing,
});

const FUENTES = [
  "Meta Ad Library",
  "TikTok Ad Library",
  "Google Ads Transparency Center",
  "Instagram",
  "TikTok",
  "Store catalog",
  "Google searches in Colombia",
];

const PASOS = [
  {
    t: "Enter the brand and its website",
    d: "Pick 1 to 3 months of the same year. The report compares them with the same months of the year before.",
  },
  {
    t: "Confirm its page",
    d: "We read the brand's website to find its official Facebook and Instagram. You pick the right page.",
  },
  {
    t: "Get the report",
    d: "View it online, with filters and charts, and save it as a PDF. You can close the page while it builds.",
  },
];

const PARA = [
  {
    t: "Brand owners and online stores",
    d: "Before your big season, see what your competitor did last year and what it's running today.",
  },
  {
    t: "Agencies",
    d: "Walk into the meeting with your client's competitor analysis already done, as a PDF with sources.",
  },
  {
    t: "Marketing teams",
    d: "Defend your budget with your competitors' estimated ad spend, week by week.",
  },
];

const FAQ = [
  {
    q: "Where does the data come from?",
    a: "Public sources: the Meta, TikTok and Google ad libraries, public Instagram and TikTok profiles, the store's public catalog and Google search trends in Colombia.",
  },
  {
    q: "Do I need access to the brand's accounts?",
    a: "No. We only use information anyone can see. We never ask for passwords or third-party access.",
  },
  {
    q: "How accurate is the spend estimate?",
    a: "It's an estimate. We count what's visible (active ads per day, posts and creators) and multiply it by reference rates for the Colombian market. That's why it always comes with a low and high range, and the report explains the rates it used.",
  },
  {
    q: "How long does a report take?",
    a: "Between 5 and 30 minutes, depending on how much the brand posts. It's built in the cloud: you can close the page and come back from your history.",
  },
  {
    q: "Which months can I analyze?",
    a: "1 to 3 months of the same year, from January 2026 up to the current month. Each report compares them with the same months of the year before.",
  },
  {
    q: "How much does it cost?",
    a: "Your first report is free. After that there's one plan: USD 19 a month for 30 credits, and each report uses 1. You pay through Bold (card, PSE or Nequi) and renew each month yourself, with no automatic charges. Credits you don't use don't expire, and if a report fails, the credit goes back to your account.",
  },
  {
    q: "What format does it come in?",
    a: "As an interactive web page and as a PDF. Money figures are in US dollars (USD).",
  },
];

// Sample data for the report preview (labeled as a sample on screen).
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

/** Adds .motion to the container (animations only kick in when JS runs) and observes [data-reveal] and .win. */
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

/** Counts up to `to` when the report window scrolls into view. */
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
      {v.toLocaleString("en-US")}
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
  const textoCta = conSesion ? "Go to my dashboard" : "Create my account and get my free report";

  return (
    <div ref={root} className="lp min-h-screen">
      <style>{CSS}</style>
      <div className="sky" aria-hidden />

      <header className="nav" data-scrolled={scrolled ? "" : undefined}>
        <div className="wrap flex h-16 items-center justify-between gap-4">
          <Link to="/" className="disp text-[17px] font-semibold" aria-label="REA Marketing, home">
            REA <span style={{ color: "var(--acc)" }}>Marketing</span>
          </Link>
          <nav className="hidden items-center gap-7 text-[14px] md:flex" aria-label="Sections">
            <a href="#producto" className="navlink">
              Product
            </a>
            <a href="#como" className="navlink">
              How it works
            </a>
            <a href="#preguntas" className="navlink">
              FAQ
            </a>
            <Link to="/blog" className="navlink">
              Blog
            </Link>
          </nav>
          <div className="flex items-center gap-2">
            {!conSesion && (
              <Link to="/login" className="navlink hidden px-3 text-[14px] sm:inline">
                Log in
              </Link>
            )}
            <Link to={destino} className="btn btn-pri btn-sm">
              {conSesion ? "My dashboard" : "Create account"}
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
            See the ads your competitors ran, <span style={mut}>when, and what they cost</span>
          </h1>
          <p
            data-reveal
            style={{ "--d": ".08s", ...mut } as CSSProperties}
            className="mx-auto mt-6 max-w-[640px] text-[17px] leading-relaxed sm:text-[19px]"
          >
            Enter a brand name and its website, and pick 1 to 3 months. In under half an hour you
            get a report with its Meta and TikTok ads, its Instagram, its discounts, its estimated
            ad spend and the plays you can copy.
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
                I have an account
              </Link>
            )}
          </div>
          <p
            data-reveal
            style={{ "--d": ".22s", ...mut } as CSSProperties}
            className="mt-5 flex items-center justify-center gap-2 text-[13.5px]"
          >
            <ShieldCheck className="size-4 shrink-0" style={{ color: "var(--acc)" }} aria-hidden />
            Your first report is free. We only use public data and never ask for access to anyone's
            accounts.
          </p>
          <div className="stage mx-auto max-w-[1040px] text-left">
            <VentanaInforme />
          </div>
        </section>

        <section className="mt-20 sm:mt-24" aria-label="Public sources">
          <p className="wrap text-center text-[13px]" style={{ color: "var(--mut2)" }}>
            The report is built from public data from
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
            Doing it by hand takes an afternoon and still leaves gaps
          </h2>
          <div
            data-reveal
            style={{ "--d": ".1s" } as CSSProperties}
            className="space-y-5 text-[17px] leading-relaxed"
          >
            <p style={mut}>
              You open the Meta Ad Library and go through it ad by ad. You jump to their Instagram
              and TikTok without knowing what was paid and what was organic. In the end you guess
              the budget, because no tool gives it to you.
            </p>
            <p>
              REA Marketing does that legwork for you, lays it out week by week and tells you what's
              worth copying.
            </p>
          </div>
        </section>

        <section id="producto" className="wrap mt-24 sm:mt-32 scroll-mt-24">
          <h2
            data-reveal
            className="disp max-w-[720px] text-[32px] font-semibold leading-[1.08] sm:text-[44px]"
          >
            Everything the brand did in those months, in one report
          </h2>
          <div className="mt-12 grid gap-3 md:grid-cols-6">
            <Tile className="p-7 md:col-span-4">
              <h3 className="disp text-[20px] font-semibold">Estimated spend, week by week</h3>
              <p className="mt-2 max-w-[460px] text-[14.5px]" style={mut}>
                How much it put into ads, creators and its own content, with a low and high range.
              </p>
              <MiniGasto />
            </Tile>
            <Tile className="p-7 md:col-span-2">
              <h3 className="disp text-[20px] font-semibold">Plays to copy</h3>
              <p className="mt-2 text-[14.5px]" style={mut}>
                What the brand did, why it works, the steps, and what it would cost you.
              </p>
              <MiniPasos />
            </Tile>
            <Tile className="p-7 md:col-span-2">
              <h3 className="disp text-[20px] font-semibold">Every channel on its own</h3>
              <p className="mt-2 text-[14.5px]" style={mut}>
                Meta, TikTok, collabs, Instagram, website and search, with real examples.
              </p>
              <MiniCanales />
            </Tile>
            <Tile className="p-7 md:col-span-2">
              <h3 className="disp text-[20px] font-semibold">Season calendar</h3>
              <p className="mt-2 text-[14.5px]" style={mut}>
                Every offer and campaign in date order, with the copy exactly as published.
              </p>
              <MiniCalendario />
            </Tile>
            <Tile className="p-7 md:col-span-2">
              <h3 className="disp text-[20px] font-semibold">A verdict from six tests</h3>
              <p className="mt-2 text-[14.5px]" style={mut}>
                Searches, reach and price against the same months last year.
              </p>
              <MiniVeredicto />
            </Tile>
            <Tile className="p-7 md:col-span-6">
              <div className="grid items-center gap-6 md:grid-cols-[1fr_1.4fr]">
                <div>
                  <h3 className="disp text-[20px] font-semibold">Catalog discounts</h3>
                  <p className="mt-2 text-[14.5px]" style={mut}>
                    How much of its store is on sale and how deep the discounts go, when the catalog
                    is public.
                  </p>
                </div>
                <MiniDescuentos />
              </div>
            </Tile>
          </div>
          <p className="mt-3 text-right text-[12px]" style={{ color: "var(--mut2)" }}>
            The charts on this page use sample data.
          </p>
        </section>

        <Pasos destino={destino} textoCta={textoCta} />

        <section className="wrap mt-24 sm:mt-32">
          <h2 data-reveal className="disp text-[32px] font-semibold leading-[1.08] sm:text-[44px]">
            Built for anyone competing for the same customer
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
            What the report tells you, and what it doesn't
          </h2>
          <div
            className="mt-12 grid overflow-hidden rounded-2xl md:grid-cols-2"
            style={{ border: "1px solid var(--line)" }}
          >
            <div className="p-8" style={{ background: "var(--bg2)" }}>
              <h3 className="flex items-center gap-2 text-[16px] font-semibold">
                <Check className="size-5" style={{ color: "var(--acc)" }} aria-hidden />
                What you see
              </h3>
              <ul className="mt-5 space-y-3.5 text-[15px]" style={mut}>
                <li>The brand's active ads and the day each one started.</li>
                <li>Its Instagram and TikTok posts, with views and co-authors.</li>
                <li>The discounts in its public catalog.</li>
                <li>How much people search for it on Google compared with a normal week.</li>
              </ul>
            </div>
            <div className="p-8 max-md:border-t md:border-l" style={{ borderColor: "var(--line)" }}>
              <h3 className="flex items-center gap-2 text-[16px] font-semibold">
                <X className="size-5" style={{ color: "var(--bad)" }} aria-hidden />
                What the report says it doesn't know
              </h3>
              <ul className="mt-5 space-y-3.5 text-[15px]" style={mut}>
                <li>Its actual sales, because brands don't publish them.</li>
                <li>Its exact budget: spend is an estimate, with a range and the rates shown.</li>
                <li>
                  Last year's Meta ads it has since turned off, because the library only keeps
                  active ones.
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
            Frequently asked questions
          </h2>
          <div className="mt-12" style={{ borderBottom: "1px solid var(--line)" }}>
            {FAQ.map((f) => (
              <Pregunta key={f.q} q={f.q} a={f.a} />
            ))}
          </div>
        </section>

        <section className="wrap mt-24 pb-24 sm:mt-32 sm:pb-32">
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
              Order your main competitor's report today
            </h2>
            <p
              data-reveal
              style={{ "--d": ".08s", ...mut } as CSSProperties}
              className="mx-auto mt-5 max-w-[560px] text-[17px]"
            >
              Enter its name and website. While you get on with your day, the report builds itself
              from its ads, its social accounts and its estimated spend.
            </p>
            <div
              data-reveal
              style={{ "--d": ".14s" } as CSSProperties}
              className="mt-9 flex justify-center"
            >
              <Link to={destino} className="btn btn-acc btn-lg">
                {conSesion ? "Go to my dashboard" : "Create my account"}{" "}
                <ArrowRight className="arr size-4" aria-hidden />
              </Link>
            </div>
            <p className="mt-5 flex items-center justify-center gap-2 text-[13.5px]" style={mut}>
              <FileDown className="size-4 shrink-0" aria-hidden /> Report online and as a PDF, with
              money in US dollars.
            </p>
          </div>
        </section>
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
                Privacy
              </Link>
            )}
            <Link to="/login" className="navlink">
              Log in
            </Link>
          </span>
        </div>
      </footer>
    </div>
  );
}

/** The sample report window: it tilts forward and assembles piece by piece (the hero moment). */
function VentanaInforme() {
  const max = Math.max(...SEMANAS);
  const pts = SEMANAS.map(
    (v, i) => `${(i / (SEMANAS.length - 1)) * 100},${100 - (v / max) * 82}`,
  ).join(" ");
  const jugadas: [string, string][] = [
    ["A batch of 40 ads launched on the same day, 9 days before its big season.", "1.45s"],
    ["Creators with under 100,000 followers showing the purchase first-hand.", "1.6s"],
    ["A co-authored post with a partner brand every week.", "1.75s"],
  ];
  return (
    <figure className="win" aria-label="Sample view of a REA Marketing report">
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
          Report · September and October 2026
        </span>
        <span className="chip ml-auto">Sample</span>
      </div>
      <div className="grid md:grid-cols-[1.55fr_1fr]">
        <div className="p-5 sm:p-7 md:border-r" style={{ borderColor: "var(--line)" }}>
          <p className="disp text-[22px] font-semibold">Sample brand</p>
          <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
            {(
              [
                ["Active ads", <Contador key="a" to={142} />],
                ["Est. spend, USD", <Contador key="g" to={24} suffix="K" />],
                ["Products on sale", <Contador key="p" to={38} suffix="%" />],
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
              <p className="text-[12.5px] font-medium">Estimated spend per week</p>
              <p className="text-[11.5px]" style={{ color: "var(--mut2)" }}>
                USD
              </p>
            </div>
            <div className="relative mt-3 h-40">
              <div
                className="absolute inset-0 flex items-end gap-1.5 sm:gap-2"
                role="img"
                aria-label="Sample chart: spend rises in the last few weeks"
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
              <span>W1</span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-px w-4" style={{ background: "var(--warm)" }} />
                searches vs. normal
              </span>
              <span>W9</span>
            </div>
          </div>
        </div>
        <div
          className="space-y-3 p-5 max-md:border-t sm:p-7"
          style={{ borderColor: "var(--line)" }}
        >
          <p className="text-[12.5px] font-medium">Plays to copy</p>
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
            Each play comes with steps to apply it and a reference cost.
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
      aria-label="Sample estimated spend with a low and high range"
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
      {[
        "Prepare 10 to 20 creatives",
        "Launch them the same day",
        "Turn off the ones that don't sell",
      ].map((t, i) => (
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
      ))}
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
      <div className="seg" role="tablist" aria-label="Sample channel">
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
    ["Oct 3", "Special price days"],
    ["Oct 17", "Collection launch"],
    ["Nov 9", "40 ads in one day"],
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
    ["Demand went up", "yes"],
    ["Cheap reach", "yes"],
    ["Held its prices", "mixed"],
    ["Sales went up", "unknown"],
  ];
  const color: Record<string, string> = {
    yes: "var(--acc)",
    mixed: "var(--warm)",
    unknown: "var(--mut)",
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
    ["No discount", 62],
    ["10 to 20%", 14],
    ["30 to 40%", 15],
    ["50% or more", 9],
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
                background: k === "No discount" ? "rgba(255,255,255,.28)" : "var(--warm)",
              }}
            />
          </span>
          <span className="num text-right">{v}%</span>
        </div>
      ))}
    </div>
  );
}

/** Three steps with a line that fills as you scroll (the sequence matters). */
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
        Three steps, nothing to install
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
