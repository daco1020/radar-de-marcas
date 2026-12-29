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
      { title: "Privacy Policy · REA Marketing" },
      {
        name: "description",
        content: "What personal data REA Marketing collects, why, who receives it and your rights.",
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
            Privacy Policy
          </h1>
          <p className="mut mt-5 text-[14px]">
            {RESPONSABLE.vigente ? (
              <>
                Last updated{" "}
                <time dateTime={RESPONSABLE.vigente}>{fechaLarga(RESPONSABLE.vigente)}</time>
              </>
            ) : (
              "Last updated [DATE]"
            )}
          </p>
          {!privacidadLista() && (
            <p className="card mt-6 p-4 text-[15px]" role="note">
              Draft. The details in brackets are missing, so this page isn't public yet.
            </p>
          )}
          <div className="prose mt-10" dangerouslySetInnerHTML={{ __html: html }} />
        </div>
      </article>
    </BlogShell>
  );
}
