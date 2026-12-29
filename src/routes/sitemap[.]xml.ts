import { createFileRoute } from "@tanstack/react-router";
import { posts, SITE } from "@/lib/blog";
import { privacidadLista } from "@/lib/privacidad";

// Sitemap for search engines. New blog posts show up here as soon as they are published.
export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: () => {
        const lista = posts();
        const ultimo = lista[0]?.updated ?? lista[0]?.date;
        const urls = [
          { loc: `${SITE}/`, prioridad: "1.0" },
          { loc: `${SITE}/blog`, lastmod: ultimo, prioridad: "0.8" },
          ...lista.map((p) => ({
            loc: `${SITE}/blog/${p.slug}`,
            lastmod: p.updated ?? p.date,
            prioridad: "0.7",
          })),
          { loc: `${SITE}/signup`, prioridad: "0.5" },
          ...(privacidadLista() ? [{ loc: `${SITE}/privacy`, prioridad: "0.2" }] : []),
        ];
        const xml =
          '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
          urls
            .map(
              (u) =>
                `  <url><loc>${u.loc}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ""}<priority>${u.prioridad}</priority></url>`,
            )
            .join("\n") +
          "\n</urlset>\n";
        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
