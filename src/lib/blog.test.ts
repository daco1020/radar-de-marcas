import { describe, expect, it } from "vitest";
import { crearPost, leerFrontmatter, slugify, todosLosPosts } from "./blog";

describe("blog parsing", () => {
  it("reads frontmatter with quotes, lists and booleans", () => {
    const { data, body } = leerFrontmatter(
      '---\ntitle: "A: title"\ntags: [ads, "meta"]\ndraft: false\n---\nHello',
    );
    expect(data).toEqual({ title: "A: title", tags: ["ads", "meta"], draft: false });
    expect(body).toBe("Hello");
  });

  it("gives h2 headings ids and opens external links in a new tab", () => {
    const p = crearPost(
      "x",
      "---\ntitle: T\n---\n## First **step**\n[Meta](https://facebook.com) and [home](/)\n",
    );
    expect(p.headings).toEqual([{ id: "first-step", text: "First step" }]);
    expect(p.html).toContain('<h2 id="first-step">First <strong>step</strong></h2>');
    expect(p.html).toContain('href="https://facebook.com" target="_blank" rel="noopener"');
    expect(p.html).toContain('<a href="/">home</a>');
  });

  it("slugifies", () => {
    expect(slugify("Meta Ad Library: the 2026 guide!")).toBe("meta-ad-library-the-2026-guide");
  });
});

// Quality gate for every post in src/content/blog. The rea-blog skill must keep these green.
describe.each(todosLosPosts().map((p) => [p.slug, p] as const))("post %s", (slug, p) => {
  it("has a clean slug", () => expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/));
  it("has a title of 20-65 characters", () => {
    expect(p.title.length).toBeGreaterThanOrEqual(20);
    expect(p.title.length).toBeLessThanOrEqual(65);
  });
  it("has a meta description of 110-160 characters", () => {
    expect(p.description.length).toBeGreaterThanOrEqual(110);
    expect(p.description.length).toBeLessThanOrEqual(160);
  });
  it("has a valid date and a target keyword", () => {
    expect(p.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(p.keyword.length).toBeGreaterThan(2);
  });
  it("is long enough and structured", () => {
    expect(p.words).toBeGreaterThanOrEqual(900);
    expect(p.headings.length).toBeGreaterThanOrEqual(3);
  });
  it("does not repeat the title as an h1 in the body", () => {
    expect(p.body).not.toMatch(/^# /m);
  });
  it("links to the product", () => expect(p.body).toMatch(/\]\(\/signup\)/));
  it("uses the keyword in the title or description", () => {
    const k = p.keyword.toLowerCase();
    expect(`${p.title} ${p.description}`.toLowerCase()).toContain(k);
  });
});
