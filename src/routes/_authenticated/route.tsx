import {
  createFileRoute,
  Link,
  Outlet,
  redirect,
  useNavigate,
  useRouterState,
} from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AvisoRenovacion } from "@/components/AvisoRenovacion";
import { Logo } from "@/components/Logo";
import { disponibles, useCuenta, useSinEstrenar } from "@/lib/cuenta";
import { cn } from "@/lib/utils";
import { useEsAdmin } from "@/lib/admin";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/login" });
    return { user: data.user };
  },
  component: Layout,
});

const NAV_BASE = [
  { to: "/panel", t: "Informes" },
  { to: "/credits", t: "Créditos" },
] as const;
const NAV_ADMIN = [
  ...NAV_BASE,
  { to: "/admin", t: "CRM" },
  { to: "/emails", t: "Emails" },
] as const;

function Layout() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const ruta = useRouterState({ select: (s) => s.location.pathname });
  const acceso = useCuenta();
  const NAV = useEsAdmin().data ? NAV_ADMIN : NAV_BASE;
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((ev) => {
      if (ev === "SIGNED_OUT") navigate({ to: "/login", replace: true });
    });
    return () => data.subscription.unsubscribe();
  }, [navigate]);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  async function salir() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/login", replace: true });
  }

  const c = acceso.data;
  // Recién registrado y en la compra: aún no hay informes ni saldo que mostrar arriba.
  const enCompra = useSinEstrenar() !== false && ruta.startsWith("/credits");
  const n = c ? disponibles(c) : null;

  return (
    <div className="relative min-h-screen overflow-x-clip">
      <div className="sky pointer-events-none absolute inset-x-0 top-0 h-[700px]" aria-hidden />
      <header
        className={cn(
          "sticky top-0 z-40 border-b border-transparent transition-[background-color,border-color,backdrop-filter] duration-300",
          scrolled && "border-border bg-background/80 backdrop-blur-[14px] backdrop-saturate-150",
        )}
      >
        <div className="mx-auto flex h-16 max-w-[1160px] items-center justify-between gap-4 px-5">
          <div className="flex items-center gap-8">
            <Link to="/panel" aria-label="REA Marketing, tus informes">
              <Logo />
            </Link>
            <nav
              className={cn("hidden items-center gap-1", !enCompra && "sm:flex")}
              aria-label="Secciones"
            >
              {NAV.map((x) => {
                const on =
                  ruta.startsWith(x.to) || (x.to === "/panel" && ruta.startsWith("/report"));
                return (
                  <Link
                    key={x.to}
                    to={x.to}
                    aria-current={on ? "page" : undefined}
                    className={cn(
                      "rounded-lg px-3 py-1.5 text-sm transition-colors",
                      on
                        ? "bg-foreground/[.07] text-foreground"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {x.t}
                  </Link>
                );
              })}
            </nav>
          </div>
          <div className="flex items-center gap-2 text-sm">
            {c && !enCompra && (
              <Link
                to="/credits"
                className={cn(
                  "inline-flex h-8 items-center gap-2 rounded-full border px-3 text-[13px] whitespace-nowrap transition-colors",
                  !c.ilimitado && n === 0
                    ? "border-primary/50 bg-primary/10 text-primary hover:bg-primary/15"
                    : "border-border text-muted-foreground hover:border-foreground/25 hover:text-foreground",
                )}
              >
                <span className="size-1.5 rounded-full bg-primary" aria-hidden />
                {c.ilimitado
                  ? "Sin límite"
                  : n === 0
                    ? "Conseguir créditos"
                    : `${n} ${n === 1 ? "informe" : "informes"}`}
                {!c.ilimitado && !!n && (
                  <span className="-ml-1 hidden sm:inline">
                    {n === 1 ? "disponible" : "disponibles"}
                  </span>
                )}
              </Link>
            )}
            <span className="hidden max-w-[200px] truncate px-2 text-muted-foreground lg:inline">
              {user.email}
            </span>
            <button
              onClick={salir}
              className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-foreground/[.06] hover:text-foreground"
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
            >
              <LogOut className="size-4" aria-hidden />
            </button>
          </div>
        </div>
        <nav
          className={cn(
            "mx-auto flex max-w-[1160px] gap-1 px-5 pb-2 sm:hidden",
            enCompra && "hidden",
          )}
          aria-label="Secciones"
        >
          {NAV.map((x) => {
            const on = ruta.startsWith(x.to) || (x.to === "/panel" && ruta.startsWith("/report"));
            return (
              <Link
                key={x.to}
                to={x.to}
                aria-current={on ? "page" : undefined}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-sm",
                  on ? "bg-foreground/[.07] text-foreground" : "text-muted-foreground",
                )}
              >
                {x.t}
              </Link>
            );
          })}
        </nav>
      </header>
      {c && !ruta.startsWith("/credits") && <AvisoRenovacion c={c} />}
      <main key={ruta} className="relative mx-auto max-w-[1160px] px-5 pt-10 pb-24 sm:pt-14">
        <Outlet />
      </main>
    </div>
  );
}
