import { useId, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { PRIVACIDAD_VISIBLE } from "@/lib/privacidad";
import { suscribir, type OrigenSuscripcion } from "@/lib/suscripcion";

/** Captación de correos para la portada y el blog. Usa las variables de color de esas páginas. */
export function FormularioSuscripcion({
  origen,
  className = "",
}: {
  origen: OrigenSuscripcion;
  className?: string;
}) {
  const id = useId();
  const [email, setEmail] = useState("");
  const [trampa, setTrampa] = useState("");
  const [estado, setEstado] = useState<"listo" | "enviando" | "guardado">("listo");
  const [error, setError] = useState<string | null>(null);

  // Sin política publicada no se puede pedir la autorización.
  if (!PRIVACIDAD_VISIBLE) return null;

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (estado === "enviando") return;
    // Campo invisible: solo lo llenan los robots.
    if (trampa) return setEstado("guardado");
    setError(null);
    setEstado("enviando");
    const fallo = await suscribir(email, origen);
    setError(fallo);
    setEstado(fallo ? "listo" : "guardado");
  }

  return (
    <section
      className={`rounded-2xl p-7 sm:p-9 ${className}`}
      style={{ border: "1px solid var(--line2)", background: "var(--bg2)" }}
      aria-labelledby={`${id}-t`}
    >
      <h2 id={`${id}-t`} className="disp text-[24px] leading-tight font-semibold sm:text-[28px]">
        Recibe los próximos análisis en tu correo
      </h2>
      <p className="mt-3 max-w-[560px] text-[16px] leading-relaxed" style={{ color: "var(--mut)" }}>
        Guías y ejemplos para leer los anuncios de tu competencia, y novedades de REA Marketing.
      </p>
      {estado === "guardado" ? (
        <p className="mt-6 text-[16px] font-medium" style={{ color: "var(--acc)" }} role="status">
          Listo, tu correo quedó en la lista.
        </p>
      ) : (
        <form onSubmit={enviar} className="mt-6 max-w-[560px]">
          <div className="flex flex-col gap-3 sm:flex-row">
            <label htmlFor={`${id}-e`} className="sr-only">
              Tu correo
            </label>
            <input
              id={`${id}-e`}
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              placeholder="tu@empresa.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={!!error}
              aria-describedby={error ? `${id}-x` : undefined}
              className="h-11 min-w-0 flex-1 rounded-[10px] px-4 text-[16px]"
              style={{ background: "var(--bg)", border: "1px solid var(--line2)" }}
            />
            <button type="submit" className="btn btn-acc" disabled={estado === "enviando"}>
              {estado === "enviando" ? "Un momento…" : "Suscribirme"}
            </button>
          </div>
          <div className="hidden" aria-hidden>
            <input
              name="sitio"
              tabIndex={-1}
              autoComplete="off"
              value={trampa}
              onChange={(e) => setTrampa(e.target.value)}
            />
          </div>
          <label
            className="mt-4 flex items-start gap-3 text-[14px] leading-relaxed"
            style={{ color: "var(--mut)" }}
          >
            <input
              type="checkbox"
              required
              className="mt-1 size-4 shrink-0"
              style={{ accentColor: "var(--acc)" }}
            />
            <span>
              Autorizo a REA Marketing a escribirme con contenido y ofertas, según la{" "}
              <Link
                to="/privacy"
                target="_blank"
                className="underline underline-offset-4"
                style={{ color: "var(--fg)" }}
              >
                Política de privacidad
              </Link>
              . Puedo darme de baja en cualquier correo.
            </span>
          </label>
          {error && (
            <p
              id={`${id}-x`}
              role="alert"
              className="mt-3 text-[14px]"
              style={{ color: "#ff8f8f" }}
            >
              {error}
            </p>
          )}
        </form>
      )}
    </section>
  );
}
