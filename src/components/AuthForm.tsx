import { useState, type CSSProperties, type FormEvent } from "react";
import { ArrowRight, Check } from "lucide-react";
import { Link, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/Logo";
import { mensajeAuth } from "@/lib/auth-errors";

export function AuthForm({ mode }: { mode: "login" | "registro" }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [company, setCompany] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErr(null);
    setMsg(null);
    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setLoading(false);
      if (error) return setErr(mensajeAuth(error, "Correo o contraseña incorrectos."));
      navigate({ to: "/panel" });
    } else {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: { full_name: fullName, company },
        },
      });
      setLoading(false);
      if (error) return setErr(mensajeAuth(error));
      if (data.session) navigate({ to: "/panel" });
      else setMsg("Revisa tu correo para confirmar la cuenta y luego inicia sesión.");
    }
  }

  const registro = mode === "registro";
  return (
    <div className="relative min-h-screen overflow-x-clip">
      <div className="sky pointer-events-none absolute inset-x-0 top-0 h-[700px]" aria-hidden />
      <header className="relative mx-auto flex h-16 max-w-[1160px] items-center justify-between px-5">
        <Link to="/" aria-label="REA Marketing, inicio">
          <Logo />
        </Link>
        <Link
          to={registro ? "/login" : "/registro"}
          className="text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          {registro ? "Ya tengo cuenta" : "Crear cuenta"}
        </Link>
      </header>
      <main className="relative mx-auto grid max-w-[1160px] items-center gap-12 px-5 pt-8 pb-20 sm:pt-16 lg:grid-cols-[1fr_440px]">
        <div className="rise hidden space-y-6 lg:block">
          <h1 className="max-w-[520px] text-[48px] leading-[1.04] font-semibold">
            {registro ? (
              <>
                Tu primer informe es gratis.{" "}
                <span className="text-muted-foreground">Crea la cuenta y pídelo hoy.</span>
              </>
            ) : (
              <>
                Qué anuncios corrió tu competencia,{" "}
                <span className="text-muted-foreground">cuándo y cuánto le costó.</span>
              </>
            )}
          </h1>
          <ul className="max-w-[460px] space-y-3 text-[15.5px] text-muted-foreground">
            {[
              "Sus anuncios de Meta y TikTok, su Instagram y sus descuentos, semana a semana.",
              "El gasto estimado en pesos, comparado con los mismos meses del año pasado.",
              "Las jugadas que puedes copiar, con pasos y costo de referencia.",
            ].map((t) => (
              <li key={t} className="flex gap-3">
                <Check className="mt-1 size-4 shrink-0 text-primary" aria-hidden />
                {t}
              </li>
            ))}
          </ul>
        </div>
        <form
          onSubmit={onSubmit}
          className="rise tile w-full space-y-5 p-7 sm:p-8"
          style={{ "--d": ".08s" } as CSSProperties}
        >
          <div className="space-y-1.5">
            <h2 className="text-[26px] font-semibold">
              {registro ? "Crea tu cuenta" : "Entra a tu cuenta"}
            </h2>
            <p className="text-sm text-muted-foreground">
              {registro
                ? "Sin tarjeta. Tu primer informe va por nuestra cuenta."
                : "Sigue donde quedaste con tus informes."}
            </p>
          </div>
          {mode === "registro" && (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="n">Nombre</Label>
                <Input
                  id="n"
                  autoComplete="name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="c">Empresa o agencia</Label>
                <Input
                  id="c"
                  autoComplete="organization"
                  required
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                />
              </div>
            </>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="e">Correo de trabajo</Label>
            <Input
              id="e"
              autoComplete="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="p">Contraseña</Label>
            <Input
              id="p"
              autoComplete={registro ? "new-password" : "current-password"}
              type="password"
              required
              minLength={mode === "registro" ? 8 : 6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {mode === "registro" && (
              <p className="text-xs text-muted-foreground">
                Mínimo 8 caracteres. No uses contraseñas comunes como "12345678" o "Password123": se
                rechazan porque aparecen en filtraciones.
              </p>
            )}
          </div>
          {err && (
            <p
              className="rounded-lg border border-destructive/30 bg-destructive/[.08] px-3 py-2 text-sm text-destructive"
              role="alert"
            >
              {err}
            </p>
          )}
          {msg && (
            <p
              className="rounded-lg border border-primary/30 bg-primary/[.08] px-3 py-2 text-sm text-primary"
              role="status"
            >
              {msg}
            </p>
          )}
          <Button type="submit" size="lg" className="w-full" disabled={loading}>
            {loading ? "Un momento…" : registro ? "Crear mi cuenta" : "Entrar"}
            {!loading && (
              <ArrowRight
                className="transition-transform group-hover/btn:translate-x-0.5"
                aria-hidden
              />
            )}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            {mode === "login" ? (
              <>
                ¿No tienes cuenta?{" "}
                <Link to="/registro" className="text-foreground underline underline-offset-4">
                  Regístrate
                </Link>
              </>
            ) : (
              <>
                ¿Ya tienes cuenta?{" "}
                <Link to="/login" className="text-foreground underline underline-offset-4">
                  Inicia sesión
                </Link>
              </>
            )}
          </p>
        </form>
      </main>
    </div>
  );
}
