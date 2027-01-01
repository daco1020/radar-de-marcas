import { createFileRoute, Link } from "@tanstack/react-router";
import { BlogShell } from "@/components/BlogShell";
import { FormularioSuscripcion } from "@/components/FormularioSuscripcion";
import { fechaLarga, posts, SITE } from "@/lib/blog";

const TITULO = "Cómo analizar los anuncios de tu competencia · Blog REA Marketing";
const DESC =
  "Guías prácticas para encontrar y leer los anuncios de tu competencia: bibliotecas de Meta y TikTok, gasto estimado, campañas de temporada y jugadas para copiar.";

export const Route = createFileRoute("/blog/")({
  loader: () => ({ lista: posts().map(({ html: _h, body: _b, ...p }) => p) }),
  head: ({ loaderData }) => ({
    meta: [
      { title: TITULO },
      { name: "description", content: DESC },
      { property: "og:title", content: TITULO },
      { property: "og:description", content: DESC },
      { property: "og:url", content: `${SITE}/blog` },
    ],
    links: [
      { rel: "canonical", href: `${SITE}/blog` },
      {
        rel: "alternate",
        type: "application/rss+xml",
        href: `${SITE}/rss.xml`,
        title: "Blog de REA Marketing",
      },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Blog",
          name: "Blog de REA Marketing",
          url: `${SITE}/blog`,
          description: DESC,
          publisher: { "@type": "Organization", name: "REA Marketing", url: SITE },
          blogPost: (loaderData?.lista ?? []).map((p) => ({
            "@type": "BlogPosting",
            headline: p.title,
            url: `${SITE}/blog/${p.slug}`,
            datePublished: p.date,
          })),
        }),
      },
    ],
  }),
  component: Indice,
});

function Indice() {
  const { lista } = Route.useLoaderData();
  return (
    <BlogShell actual="blog">
      <section className="wrap pt-16 pb-24 sm:pt-24">
        <div className="max-w-[760px]">
          <p
            className="text-[13px] font-medium tracking-wide uppercase"
            style={{ color: "var(--acc)" }}
          >
            Blog
          </p>
          <h1 className="disp mt-3 text-[38px] leading-[1.05] font-semibold sm:text-[56px]">
            Los anuncios de tu competencia, explicados
          </h1>
          <p className="mut mt-5 text-[18px] leading-relaxed">
            Cómo encontrar los anuncios de tus competidores, leer lo que dicen de su presupuesto y
            sus fechas, y convertirlos en jugadas para tu marca.
          </p>
        </div>

        {lista.length === 0 ? (
          <p className="mut mt-16">Los primeros artículos están en camino.</p>
        ) : (
          <ul className="mt-14 grid gap-4 sm:grid-cols-2">
            {lista.map((p, i) => (
              <li key={p.slug} className={i === 0 ? "sm:col-span-2" : undefined}>
                <Link to="/blog/$slug" params={{ slug: p.slug }} className="card h-full p-6 sm:p-8">
                  <div className="mut flex flex-wrap items-center gap-3 text-[13px]">
                    <time dateTime={p.date}>{fechaLarga(p.date)}</time>
                    <span aria-hidden>·</span>
                    <span>{p.minutes} min de lectura</span>
                  </div>
                  <h2
                    className={
                      "disp mt-3 font-semibold leading-tight " +
                      (i === 0 ? "text-[26px] sm:text-[34px]" : "text-[22px]")
                    }
                  >
                    {p.title}
                  </h2>
                  <p className="mut mt-3 text-[15.5px] leading-relaxed">{p.description}</p>
                  {p.tags.length > 0 && (
                    <div className="mt-5 flex flex-wrap gap-2">
                      {p.tags.map((t) => (
                        <span key={t} className="chip">
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
        <FormularioSuscripcion origen="blog" className="mt-14" />
      </section>
    </BlogShell>
  );
}
