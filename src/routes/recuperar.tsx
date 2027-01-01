import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { mensajeAuth } from "@/lib/auth-errors";
import { ENLACE } from "@/lib/recuperacion";

// Pide el enlace y, al volver desde el correo, deja elegir la contraseña nueva.

export const Route = createFileRoute("/recuperar")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Recuperar contraseña · REA Marketing" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Recuperar,
});

function Recuperar() {
  return (
    <div className="relative min-h-screen overflow-x-clip">
      <div className="sky pointer-events-none absolute inset-x-0 top-0 h-[700px]" aria-hidden />
      <header className="relative mx-auto flex h-16 max-w-[1160px] items-center justify-between px-5">
        <Link to="/" aria-label="REA Marketing, inicio">
          <Logo />
        </Link>
        <Link
          to="/login"
          className="text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          Iniciar sesión
        </Link>
      </header>
      <main className="relative mx-auto max-w-[440px] px-5 pt-8 pb-20 sm:pt-16">
        {ENLACE === "valido" ? <NuevaClave /> : <PedirEnlace />}
      </main>
    </div>
  );
}

function Falla({ children }: { children: ReactNode }) {
  return (
    <p
      role="alert"
      className="rounded-lg border border-destructive/30 bg-destructive/[.08] px-3 py-2 text-sm text-destructive"
    >
      {children}
    </p>
  );
}

function PedirEnlace() {
  const [email, setEmail] = useState("");
  const [enviado, setEnviado] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(
    ENLACE === "vencido" ? "Ese enlace ya se usó o venció. Pide uno nuevo." : null,
  );

  async function pedir(e: FormEvent) {
    e.preventDefault();
    setOcupado(true);
    setError(null);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/recuperar`,
    });
    setOcupado(false);
    if (error) return setError(mensajeAuth(error, "No se pudo enviar el enlace."));
    setEnviado(true);
  }

  return (
    <form onSubmit={pedir} className="tile space-y-5 p-7 sm:p-8">
      <div className="space-y-1.5">
        <h1 className="text-[26px] font-semibold">Recupera tu contraseña</h1>
        <p className="text-sm text-muted-foreground">
          Te enviamos un enlace al correo de tu cuenta para elegir una nueva.
        </p>
      </div>
      {enviado ? (
        <p
          role="status"
          className="rounded-lg border border-primary/30 bg-primary/[.08] px-3 py-2 text-sm text-primary"
        >
          Si hay una cuenta con ese correo, el enlace llega en unos minutos. Revisa también la
          carpeta de spam.
        </p>
      ) : (
        <>
          <div className="space-y-1.5">
            <Label htmlFor="correo">Correo de tu cuenta</Label>
            <Input
              id="correo"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          {error && <Falla>{error}</Falla>}
          <Button type="submit" size="lg" className="w-full" disabled={ocupado}>
            {ocupado ? "Un momento…" : "Enviarme el enlace"}
          </Button>
        </>
      )}
    </form>
  );
}

function NuevaClave() {
  const navigate = useNavigate();
  const [clave, setClave] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function guardar(e: FormEvent) {
    e.preventDefault();
    setOcupado(true);
    setError(null);
    const { error } = await supabase.auth.updateUser({ password: clave });
    if (error) {
      setOcupado(false);
      return setError(
        mensajeAuth(error, "No se pudo guardar. Pide un enlace nuevo e intenta de nuevo."),
      );
    }
    // Quien tuviera la cuenta abierta con la contraseña anterior queda por fuera.
    await supabase.auth.signOut({ scope: "others" }).catch(() => undefined);
    toast.success("Contraseña actualizada");
    void navigate({ to: "/panel", replace: true });
  }

  return (
    <form onSubmit={guardar} className="tile space-y-5 p-7 sm:p-8">
      <div className="space-y-1.5">
        <h1 className="text-[26px] font-semibold">Elige tu contraseña nueva</h1>
        <p className="text-sm text-muted-foreground">Al guardarla entras a tu cuenta.</p>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="clave">Contraseña nueva</Label>
        <Input
          id="clave"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          value={clave}
          onChange={(e) => setClave(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">Mínimo 8 caracteres.</p>
      </div>
      {error && <Falla>{error}</Falla>}
      <Button type="submit" size="lg" className="w-full" disabled={ocupado}>
        {ocupado ? "Un momento…" : "Guardar y entrar"}
      </Button>
      {error && (
        <p className="text-center text-sm">
          {/* Recarga completa: olvida el enlace anterior y muestra el formulario del correo. */}
          <a href="/recuperar" className="underline underline-offset-4">
            Pedir un enlace nuevo
          </a>
        </p>
      )}
    </form>
  );
}
