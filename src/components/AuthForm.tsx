import { useState, type CSSProperties, type FormEvent } from "react";
import { ArrowRight, Check } from "lucide-react";
import { Link, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/Logo";
import { contarCuentaCreada, esCuentaNueva } from "@/lib/anuncios";
import { mensajeAuth } from "@/lib/auth-errors";
import { PRIVACIDAD_VISIBLE, RESPONSABLE } from "@/lib/privacidad";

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
      if (error) return setErr(mensajeAuth(error, "Wrong email or password."));
      navigate({ to: "/panel" });
    } else {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: {
            full_name: fullName,
            company,
            // Proof of consent (Law 1581): when it was given and to which version.
            ...(PRIVACIDAD_VISIBLE && {
              privacy_accepted_at: new Date().toISOString(),
              privacy_version: RESPONSABLE.vigente,
            }),
          },
        },
      });
      setLoading(false);
      if (error) return setErr(mensajeAuth(error));
      if (esCuentaNueva(data.user)) contarCuentaCreada();
      if (data.session) navigate({ to: "/panel" });
      else setMsg("Check your inbox to confirm your account, then log in.");
    }
  }

  const registro = mode === "registro";
  return (
    <div className="relative min-h-screen overflow-x-clip">
      <div className="sky pointer-events-none absolute inset-x-0 top-0 h-[700px]" aria-hidden />
      <header className="relative mx-auto flex h-16 max-w-[1160px] items-center justify-between px-5">
        <Link to="/" aria-label="REA Marketing, home">
          <Logo />
        </Link>
        <Link
          to={registro ? "/login" : "/signup"}
          className="text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          {registro ? "I have an account" : "Create account"}
        </Link>
      </header>
      <main className="relative mx-auto grid max-w-[1160px] items-center gap-12 px-5 pt-8 pb-20 sm:pt-16 lg:grid-cols-[1fr_440px]">
        <div className="rise hidden space-y-6 lg:block">
          <h1 className="max-w-[520px] text-[48px] leading-[1.04] font-semibold">
            {registro ? (
              <>
                Your first report is free.{" "}
                <span className="text-muted-foreground">Sign up and order it today.</span>
              </>
            ) : (
              <>
                The ads your competitors ran,{" "}
                <span className="text-muted-foreground">when, and what they cost.</span>
              </>
            )}
          </h1>
          <ul className="max-w-[460px] space-y-3 text-[15.5px] text-muted-foreground">
            {[
              "Their Meta and TikTok ads, their Instagram and their discounts, week by week.",
              "Estimated ad spend, compared with the same months last year.",
              "The plays you can copy, with steps and a reference cost.",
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
              {registro ? "Create your account" : "Log in to your account"}
            </h2>
            <p className="text-sm text-muted-foreground">
              {registro
                ? "No card needed. Your first report is on us."
                : "Pick up where you left off with your reports."}
            </p>
          </div>
          {mode === "registro" && (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="n">Name</Label>
                <Input
                  id="n"
                  autoComplete="name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="c">Company or agency</Label>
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
            <Label htmlFor="e">Work email</Label>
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
            <Label htmlFor="p">Password</Label>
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
                At least 8 characters. Common passwords like "12345678" or "Password123" are
                rejected because they show up in leaks.
              </p>
            )}
          </div>
          {registro && PRIVACIDAD_VISIBLE && (
            <label className="flex items-start gap-3 text-sm text-muted-foreground">
              <input
                type="checkbox"
                name="privacy"
                required
                className="mt-0.5 size-4 shrink-0 accent-primary"
              />
              <span>
                I have read the{" "}
                <Link
                  to="/privacy"
                  target="_blank"
                  className="text-foreground underline underline-offset-4"
                >
                  Privacy Policy
                </Link>{" "}
                and authorize REA Marketing to process my personal data as it describes.
              </span>
            </label>
          )}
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
            {loading ? "One moment…" : registro ? "Create my account" : "Log in"}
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
                Don't have an account?{" "}
                <Link to="/signup" className="text-foreground underline underline-offset-4">
                  Sign up
                </Link>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <Link to="/login" className="text-foreground underline underline-offset-4">
                  Log in
                </Link>
              </>
            )}
          </p>
        </form>
      </main>
    </div>
  );
}
