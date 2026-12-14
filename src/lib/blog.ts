import { marked } from "marked";

/**
 * Blog posts live as Markdown files in src/content/blog/<slug>.md, each with a frontmatter block.
 * Files starting with "_" (the content plan) are not posts. The rea-blog skill writes new posts here;
 * publishing is a commit + a Lovable publish, so every post is rendered on the server (good for SEO).
 */

export const SITE = "https://reamarketing.co";

export type Post = {
  slug: string;
  title: string;
  description: string;
  date: string; // YYYY-MM-DD
  updated?: string | undefined;
  keyword: string;
  tags: string[];
  author: string;
  draft: boolean;
  body: string; // Markdown
  html: string;
  words: number;
  minutes: number;
  headings: { id: string; text: string }[];
};

const archivos = import.meta.glob(["../content/blog/*.md", "!../content/blog/_*.md"], {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

export function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Minimal frontmatter reader: `key: value` lines, values optionally quoted, `[a, b]` lists. */
export function leerFrontmatter(texto: string): { data: Record<string, unknown>; body: string } {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(texto);
  if (!m) return { data: {}, body: texto };
  const data: Record<string, unknown> = {};
  for (const linea of (m[1] ?? "").split(/\r?\n/)) {
    const kv = /^([A-Za-z_][\w-]*):\s*(.*)$/.exec(linea);
    if (!kv) continue;
    let v: unknown = (kv[2] ?? "").trim();
    const s = v as string;
    if (/^\[.*\]$/.test(s)) {
      v = s
        .slice(1, -1)
        .split(",")
        .map((x) => x.trim().replace(/^["']|["']$/g, ""))
        .filter(Boolean);
    } else if (/^(true|false)$/.test(s)) {
      v = s === "true";
    } else {
      v = s.replace(/^"(.*)"$/, "$1").replace(/^'(.*)'$/, "$1");
    }
    data[kv[1] ?? ""] = v;
  }
  return { data, body: texto.slice(m[0].length) };
}

export function crearPost(slug: string, texto: string): Post {
  const { data, body } = leerFrontmatter(texto);
  const headings: Post["headings"] = [];
  const renderer = new marked.Renderer();
  renderer.heading = ({ tokens, depth }) => {
    const text = tokens.map((t) => ("text" in t ? t.text : t.raw)).join("");
    const inner = marked.parseInline(tokens.map((t) => t.raw).join("")) as string;
    const id = slugify(text);
    if (depth === 2) headings.push({ id, text });
    return `<h${depth} id="${id}">${inner}</h${depth}>\n`;
  };
  renderer.link = ({ href, title, tokens }) => {
    const inner = marked.parseInline(tokens.map((t) => t.raw).join("")) as string;
    const externo = /^https?:\/\//.test(href) && !href.startsWith(SITE);
    const t = title ? ` title="${title}"` : "";
    return externo
      ? `<a href="${href}"${t} target="_blank" rel="noopener">${inner}</a>`
      : `<a href="${href}"${t}>${inner}</a>`;
  };
  const html = marked.parse(body, { renderer, gfm: true, async: false }) as string;
  const words = body
    .replace(/[#>*_`|\-[\]()!]/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;
  return {
    slug,
    title: String(data["title"] ?? slug),
    description: String(data["description"] ?? ""),
    date: String(data["date"] ?? ""),
    updated: data["updated"] ? String(data["updated"]) : undefined,
    keyword: String(data["keyword"] ?? ""),
    tags: Array.isArray(data["tags"]) ? (data["tags"] as string[]) : [],
    author: String(data["author"] ?? "REA Marketing"),
    draft: data["draft"] === true,
    body,
    html,
    words,
    minutes: Math.max(1, Math.round(words / 230)),
    headings,
  };
}

const TODOS: Post[] = Object.entries(archivos)
  .map(([ruta, texto]) => crearPost(ruta.split("/").pop()!.replace(/\.md$/, ""), texto))
  .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

/** Published posts (not drafts, not dated in the future), newest first. */
export function posts(hoy = new Date().toISOString().slice(0, 10)): Post[] {
  return TODOS.filter((p) => !p.draft && p.date <= hoy);
}

/** Every post file, drafts included (for the content checks). */
export function todosLosPosts(): Post[] {
  return TODOS;
}

export function post(slug: string): Post | undefined {
  return posts().find((p) => p.slug === slug);
}

export function fechaLarga(iso: string) {
  const [y = 2026, m = 1, d = 1] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}
