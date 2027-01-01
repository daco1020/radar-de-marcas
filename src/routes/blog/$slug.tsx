import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { BlogShell, CtaInforme } from "@/components/BlogShell";
import { FormularioSuscripcion } from "@/components/FormularioSuscripcion";
import { fechaLarga, post, posts, SITE } from "@/lib/blog";

export const Route = createFileRoute("/blog/$slug")({
  loader: ({ params }) => {
    const p = post(params.slug);
    if (!p) throw notFound();
    const otros = posts()
      .filter((x) => x.slug !== p.slug)
      .slice(0, 2)
      .map(({ slug, title, description }) => ({ slug, title, description }));
    return { p, otros };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const { p } = loaderData;
    const url = `${SITE}/blog/${p.slug}`;
    return {
      meta: [
        { title: `${p.title} · REA Marketing` },
        { name: "description", content: p.description },
        { property: "og:type", content: "article" },
        { property: "og:title", content: p.title },
        { property: "og:description", content: p.description },
        { property: "og:url", content: url },
        { property: "article:published_time", content: p.date },
        ...(p.updated ? [{ property: "article:modified_time", content: p.updated }] : []),
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "BlogPosting",
                headline: p.title,
                description: p.description,
                datePublished: p.date,
                dateModified: p.updated ?? p.date,
                wordCount: p.words,
                keywords: [p.keyword, ...p.tags].join(", "),
                mainEntityOfPage: url,
                author: { "@type": "Organization", name: p.author, url: SITE },
                publisher: { "@type": "Organization", name: "REA Marketing", url: SITE },
                inLanguage: "es",
              },
              {
                "@type": "BreadcrumbList",
                itemListElement: [
                  { "@type": "ListItem", position: 1, name: "Inicio", item: SITE },
                  { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE}/blog` },
                  { "@type": "ListItem", position: 3, name: p.title, item: url },
                ],
              },
            ],
          }),
        },
      ],
    };
  },
  component: Articulo,
});

function Articulo() {
  const { p, otros } = Route.useLoaderData();
  return (
    <BlogShell actual="blog">
      <article className="wrap pt-12 pb-24 sm:pt-16">
        <div className="mx-auto max-w-[720px]">
          <Link to="/blog" className="navlink inline-flex items-center gap-1.5 text-[14px]">
            <ArrowLeft className="size-4" aria-hidden /> Todos los artículos
          </Link>
          <h1 className="disp mt-6 text-[36px] leading-[1.06] font-semibold sm:text-[50px]">
            {p.title}
          </h1>
          <p className="mut mt-5 text-[19px] leading-relaxed">{p.description}</p>
          <div className="mut mt-6 flex flex-wrap items-center gap-3 text-[14px]">
            <span style={{ color: "var(--fg)" }}>{p.author}</span>
            <span aria-hidden>·</span>
            <time dateTime={p.date}>{fechaLarga(p.date)}</time>
            {p.updated && (
              <>
                <span aria-hidden>·</span>
                <span>
                  Actualizado el <time dateTime={p.updated}>{fechaLarga(p.updated)}</time>
                </span>
              </>
            )}
            <span aria-hidden>·</span>
            <span>{p.minutes} min de lectura</span>
          </div>

          {p.headings.length >= 3 && (
            <nav
              className="toc card mt-10 p-6"
              aria-label="En este artículo"
              style={{ background: "transparent" }}
            >
              <p className="text-[13px] font-medium tracking-wide uppercase mut">
                En este artículo
              </p>
              <ol className="mt-3 space-y-2 text-[15px]">
                {p.headings.map((h) => (
                  <li key={h.id}>
                    <a href={`#${h.id}`}>{h.text}</a>
                  </li>
                ))}
              </ol>
            </nav>
          )}

          <div className="prose mt-10" dangerouslySetInnerHTML={{ __html: p.html }} />

          <CtaInforme />
          <FormularioSuscripcion origen="articulo" className="mt-6" />

          {otros.length > 0 && (
            <section className="mt-16">
              <h2 className="disp text-[22px] font-semibold">Sigue leyendo</h2>
              <ul className="mt-5 grid gap-4 sm:grid-cols-2">
                {otros.map((o) => (
                  <li key={o.slug}>
                    <Link to="/blog/$slug" params={{ slug: o.slug }} className="card h-full p-6">
                      <p className="disp text-[18px] leading-snug font-semibold">{o.title}</p>
                      <p className="mut mt-2 text-[14.5px] leading-relaxed">{o.description}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </article>
    </BlogShell>
  );
}
