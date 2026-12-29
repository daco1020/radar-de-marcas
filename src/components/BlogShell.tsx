import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { PRIVACIDAD_VISIBLE } from "@/lib/privacidad";

// Shell for the public blog: same dark world as the landing (Schibsted Grotesk + Hanken Grotesk,
// green accent), tuned for reading (Read mode): a calm measure, generous leading, no motion in the text.
const CSS = `
.bl{--bg:#08090a;--bg2:#0e0f11;--fg:#f2f3f5;--mut:#9399a3;--mut2:#6b717b;--line:rgba(255,255,255,.08);--line2:rgba(255,255,255,.14);
  --acc:#35d49a;--accink:#04140d;
  background:var(--bg);color:var(--fg);font-family:"Hanken Grotesk",system-ui,sans-serif;-webkit-font-smoothing:antialiased;color-scheme:dark;overflow-x:clip}
.bl ::selection{background:rgba(53,212,154,.32);color:#fff}
.bl :focus-visible{outline:2px solid var(--acc);outline-offset:3px;border-radius:6px}
.bl .disp{font-family:"Schibsted Grotesk","Hanken Grotesk",sans-serif;letter-spacing:-.024em;text-wrap:balance}
.bl .wrap{max-width:1160px;margin-inline:auto;padding-inline:20px}
.bl .mut{color:var(--mut)}
.bl .sky{position:absolute;inset:0 0 auto 0;height:620px;pointer-events:none;
  background:radial-gradient(55% 50% at 50% 0%,rgba(53,212,154,.12),transparent 70%)}
.bl .nav{position:sticky;top:0;z-index:40;background:rgba(8,9,10,.74);backdrop-filter:saturate(1.4) blur(14px);-webkit-backdrop-filter:saturate(1.4) blur(14px);border-bottom:1px solid var(--line)}
.bl .navlink{color:var(--mut);transition:color .15s}.bl .navlink:hover,.bl .navlink[aria-current]{color:var(--fg)}
.bl .btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:44px;padding:0 20px;border-radius:10px;font-weight:550;font-size:15px;transition:background-color .2s,transform .15s;white-space:nowrap}
.bl .btn:active{transform:scale(.98)}
.bl .btn-pri{background:var(--fg);color:#08090a}.bl .btn-pri:hover{background:#fff}
.bl .btn-acc{background:var(--acc);color:var(--accink)}.bl .btn-acc:hover{background:#4be3ab}
.bl .btn-sm{height:34px;padding:0 14px;font-size:13.5px;border-radius:8px}
.bl .card{display:block;border:1px solid var(--line);border-radius:16px;background:var(--bg2);transition:border-color .25s,background-color .25s}
.bl .card:hover{border-color:var(--line2);background:#121316}
.bl .chip{display:inline-flex;align-items:center;height:24px;padding:0 10px;border-radius:999px;font-size:12px;border:1px solid var(--line2);color:var(--mut)}
.bl .prose{font-size:18px;line-height:1.72;color:#d9dce1}
.bl .prose>*+*{margin-top:1.15em}
.bl .prose h2{font-family:"Schibsted Grotesk",sans-serif;letter-spacing:-.02em;color:var(--fg);font-size:28px;line-height:1.2;font-weight:650;margin-top:2.2em;scroll-margin-top:90px}
.bl .prose h3{font-family:"Schibsted Grotesk",sans-serif;color:var(--fg);font-size:21px;line-height:1.3;font-weight:620;margin-top:1.8em;scroll-margin-top:90px}
.bl .prose h2+*,.bl .prose h3+*{margin-top:.7em}
.bl .prose a{color:var(--acc);text-decoration:underline;text-decoration-color:rgba(53,212,154,.4);text-underline-offset:3px}
.bl .prose a:hover{text-decoration-color:var(--acc)}
.bl .prose strong{color:var(--fg);font-weight:620}
.bl .prose ul,.bl .prose ol{padding-left:1.3em}.bl .prose ul{list-style:disc}.bl .prose ol{list-style:decimal}
.bl .prose li+li{margin-top:.45em}.bl .prose li::marker{color:var(--mut2)}
.bl .prose blockquote{border-left:2px solid var(--acc);padding:.2em 0 .2em 1.1em;color:var(--fg)}
.bl .prose code{font-size:.88em;background:rgba(255,255,255,.06);border:1px solid var(--line);border-radius:6px;padding:.1em .35em}
.bl .prose hr{border:0;border-top:1px solid var(--line);margin:2.4em 0}
.bl .prose table{width:100%;border-collapse:collapse;font-size:15.5px;line-height:1.5;display:block;overflow-x:auto}
.bl .prose th,.bl .prose td{border-bottom:1px solid var(--line);padding:.7em .8em;text-align:left;vertical-align:top}
.bl .prose th{color:var(--fg);font-weight:600;border-bottom-color:var(--line2)}
.bl .toc a{color:var(--mut);transition:color .15s}.bl .toc a:hover{color:var(--fg)}
@media (max-width:640px){.bl .prose{font-size:17px}.bl .prose h2{font-size:24px}}
`;

export function BlogShell({ children, actual }: { children: ReactNode; actual?: "blog" }) {
  return (
    <div className="bl relative min-h-screen">
      <style>{CSS}</style>
      <div className="sky" aria-hidden />
      <header className="nav">
        <div className="wrap flex h-16 items-center justify-between gap-4">
          <Link
            to="/"
            className="disp text-[17px] font-semibold"
            aria-label="REA Marketing, inicio"
          >
            REA <span style={{ color: "var(--acc)" }}>Marketing</span>
          </Link>
          <nav className="flex items-center gap-6 text-[14px]" aria-label="Principal">
            <Link to="/" className="navlink hidden sm:inline">
              Producto
            </Link>
            <Link
              to="/blog"
              className="navlink"
              aria-current={actual === "blog" ? "page" : undefined}
            >
              Blog
            </Link>
            <Link to="/login" className="navlink hidden sm:inline">
              Iniciar sesión
            </Link>
            <Link to="/signup" className="btn btn-pri btn-sm">
              Crear cuenta
            </Link>
          </nav>
        </div>
      </header>
      <main className="relative">{children}</main>
      <footer style={{ borderTop: "1px solid var(--line)" }}>
        <div className="wrap mut flex flex-col items-center justify-between gap-3 py-8 text-[13.5px] sm:flex-row">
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

/** Llamado a la acción al final de cada artículo. */
export function CtaInforme() {
  return (
    <aside
      className="card mt-14 p-7 sm:p-9"
      style={{ background: "linear-gradient(180deg,#101714,#0e0f11)" }}
    >
      <p className="disp text-[24px] leading-tight font-semibold sm:text-[28px]">
        Ahórrate la búsqueda a mano
      </p>
      <p className="mut mt-3 max-w-[560px] text-[16px] leading-relaxed">
        Escribe una marca y su web. REA Marketing reúne sus anuncios de Meta y TikTok, su Instagram,
        sus descuentos y un estimado de su gasto semanal en un solo informe. 30 informes al mes por
        USD 19.
      </p>
      <Link to="/signup" className="btn btn-acc mt-6">
        Crear mi cuenta
      </Link>
    </aside>
  );
}
