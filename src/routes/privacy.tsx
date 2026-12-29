import { createFileRoute, notFound } from "@tanstack/react-router";
import { BlogShell } from "@/components/BlogShell";
import { fechaLarga, SITE } from "@/lib/blog";
import { PRIVACIDAD_VISIBLE, privacidadHtml, privacidadLista, RESPONSABLE } from "@/lib/privacidad";

export const Route = createFileRoute("/privacy")({
  loader: () => {
    if (!PRIVACIDAD_VISIBLE) throw notFound();
    return { html: privacidadHtml() };
  },
  head: () => ({
    meta: [
      { title: "Política de privacidad · REA Marketing" },
      {
        name: "description",
        content:
          "Qué datos personales recoge REA Marketing, para qué, quién los recibe y cuáles son tus derechos.",
      },
    ],
    links: [{ rel: "canonical", href: `${SITE}/privacy` }],
  }),
  component: Privacidad,
});

function Privacidad() {
  const { html } = Route.useLoaderData();
  return (
    <BlogShell>
      <article className="wrap pt-12 pb-24 sm:pt-16">
        <div className="mx-auto max-w-[720px]">
          <h1 className="disp text-[36px] leading-[1.06] font-semibold sm:text-[50px]">
            Política de privacidad
          </h1>
          <p className="mut mt-5 text-[14px]">
            {RESPONSABLE.vigente ? (
              <>
                Última actualización:{" "}
                <time dateTime={RESPONSABLE.vigente}>{fechaLarga(RESPONSABLE.vigente)}</time>
              </>
            ) : (
              "Última actualización: [FECHA]"
            )}
          </p>
          {!privacidadLista() && (
            <p className="card mt-6 p-4 text-[15px]" role="note">
              Borrador. Faltan los datos entre corchetes, así que esta página todavía no es pública.
            </p>
          )}
          <div className="prose mt-10" dangerouslySetInnerHTML={{ __html: html }} />
        </div>
      </article>
    </BlogShell>
  );
}
