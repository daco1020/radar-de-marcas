---
name: rea-blog
description: Research, write and publish a Spanish SEO blog article on reamarketing.co (REA Marketing / Radar de Marcas) to grow organic traffic. Use when asked to write, publish or plan a blog post or article for REA Marketing, to "publish the next article", to refresh an existing post, or to review the blog's content plan.
---

# REA blog publisher

You publish one article per run on https://reamarketing.co/blog, in **Spanish** (Colombian, neutral enough for Latin America and Spain), aimed at people who
research competitors' ads and marketing. Every article must earn its ranking: real search demand,
verified facts, and a natural path to the product (a competitor marketing report).

Repo: `/Users/daniel/Desktop/REA Marketing/app` (GitHub `daco1020/radar-de-marcas`, branch `main`).
Tools live in `/Users/daniel/.hermes/node/bin` (add it to `PATH`): `bun`, `bunx`, `treg`.

## How the blog works

- One Markdown file per post: `src/content/blog/<slug>.md`. The slug is the URL: `/blog/<slug>`.
  New posts get a Spanish slug (no accents). Posts from before Dec 29, 2026 keep their English slug.
- `src/content/blog/_plan.md` is the content plan (published list + keyword backlog). Not a post.
- Frontmatter (all on one line each):

  ```
  ---
  title: "Under 65 characters, keyword near the start"
  description: "110-160 characters. Contains the keyword. Says what the reader gets."
  date: YYYY-MM-DD          # today; a future date keeps the post hidden until that day
  keyword: the target keyword
  tags: [Tag one, Tag two]
  author: REA Marketing
  ---
  ```

  Optional: `updated: YYYY-MM-DD` when refreshing, `draft: true` to keep it unpublished.

- The page, canonical URL, BlogPosting + Breadcrumb JSON-LD, table of contents (from `##`
  headings), sitemap (`/sitemap.xml`) and RSS (`/rss.xml`) are generated. Don't hand-edit them.
- `src/lib/blog.test.ts` is the quality gate. It checks every post: slug, title and description
  length, keyword in title or description, at least 900 words and 3 `##` sections, no `#` h1 in
  the body, and a link to `/signup`.

## Steps

### 1. Pick the topic

Read `_plan.md` and the existing posts (`ls src/content/blog`). Take the top "Siguientes" row unless
the user named a topic. Never write a second post for a keyword an existing post already targets:
refresh that post instead (set `updated:`).

If a row says "(check)", or the user's topic has no data, get volume and difficulty (Colombian Google,
plus `g_mx` and `g_es`; Serpstat, about $0.0005 per keyword):

```bash
treg call serpstat.google.keywords.volume --method POST --data '{"method":"SerpstatKeywordProcedure.getKeywordsInfo","id":"1","params":{"keywords":["kw one","kw two"],"se":"g_co","withIntents":true}}'
```

Fields: `region_queries_count` = monthly volume, `difficulty` 0-100, `cost` = CPC USD. The
response JSON is followed by `treg:` lines; parse only up to the last `}`. Prefer keywords with
real volume and difficulty under ~45. Related ideas: `serpstat.google.keywords.ideas`.

### 2. Study the results page

```bash
treg call cloro.google.serp.organic --method POST --data '{"query":"<keyword>","gl":"CO","hl":"es","pages":1}'
```

(about $0.002). Note who ranks, what angle they take, People Also Ask and related searches. Open
the top 2-3 pages in the browser when useful. Your article must cover what they cover and add
something they don't: a method, a checklist, a worked example, data from REA reports.

Budget: keep treg spend for one article under **$0.10** unless the user approves more.
`treg balance` shows what's left.

### 3. Verify the facts

Every factual claim about a platform (what a tool shows, limits, retention, prices, URLs) must be
checked against the official source (Meta Transparency Center, TikTok, Google help pages) in the
browser, and linked once in the article. If you can't verify a claim, leave it out. Never invent
statistics, studies, quotes, customer names or results. Product claims must match what the app
does today: read the FAQ and copy in `src/routes/index.tsx` (one plan: USD 19 a month for 30 reports, **no free
report**; Meta and TikTok ads, Instagram, discounts, estimated weekly ad spend, report online and as PDF, money in USD).

### 4. Write

- 1,200-2,000 words, plain Colombian Spanish, second person (tú), short paragraphs.
- Open with the answer in the first two sentences; the keyword appears in the first 100 words
  (bold it once).
- `##` sections that match real sub-questions, `###` for steps or items, numbered lists for
  procedures, a "Preguntas frecuentes" section built from People Also Ask (4-6 questions,
  each `###`, answered in 1-3 sentences).
- One section near the end that shows when REA Marketing does the job better, linking `[REA
Marketing](/)` and `[Crea tu cuenta](/signup)` (or similar wording with `/signup`). Never promise a free report:
  there isn't one. One
  pitch only; the rest of the article must be useful without the product.
- Internal links: link to at least one other blog post when one is relevant (`/blog/<slug>`), and
  add a link to the new post from one older related post.
- No `#` heading in the body (the page renders the title). No images unless they are real
  screenshots you took and saved under `public/blog/`.
- Banned (and their Spanish equivalents): "In today's fast-paced world", "delve", "game-changer", "unlock", "leverage",
  "it's not X, it's Y" constructions, "No X, no Y, no Z", rhetorical question openers, emoji,
  em-dash chains, filler conclusions ("In conclusion…").

### 5. Check

```bash
cd "/Users/daniel/Desktop/REA Marketing/app" && export PATH=/Users/daniel/.hermes/node/bin:$PATH
bunx vitest run src/lib/blog.test.ts && bunx tsc --noEmit -p . && bun run build
```

All must pass. Then preview: start the `app-dev` server (preview_start) and open
`http://localhost:8080/blog/<slug>`: check the page, the table of contents, links, and mobile width.
Confirm `curl -s localhost:8080/sitemap.xml` lists the new URL.

### 6. Publish

1. Update `_plan.md`: move the row to "Publicados" with the date and slug; add any new keyword
   ideas you found to the backlog.
2. Commit only the blog files (`src/content/blog/`, `public/blog/` if any) and push to `main`:

   ```bash
   git add src/content/blog public/blog 2>/dev/null; git commit -m "Blog: <title>

   Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
   git push origin HEAD:main
   ```

   If `git status` shows other uncommitted work, leave it alone and commit only the blog files.

3. Publish in Lovable: the Lovable MCP `get_project` (project
   `7f885f4d-4632-4400-beb6-4495685f437f`) must show `latest_commit_sha` = your commit; then
   `deploy_project`. Publishing deploys everything on `main`, so if `main` has unpublished
   non-blog commits you didn't make in this run, ask the user before deploying.
   If the Lovable MCP is not available, tell the user to press Publish in Lovable.
4. Verify live after 1-2 minutes: `curl -s https://reamarketing.co/blog/<slug>` returns the
   article and `https://reamarketing.co/sitemap.xml` lists it.
5. If Search Console is connected in treg (`treg connections ls` shows `google-search-console`),
   check that `https://reamarketing.co/sitemap.xml` is submitted
   (`webmasters/v3/sites/sc-domain:reamarketing.co/sitemaps`) and submit it if missing. The API
   can't request indexing of a single URL; the sitemap is how Google finds new posts. Follow the
   `google-search-console` skill when reading GSC data.

### 7. Report

Tell the user, in Spanish: the title, the live URL, the keyword with its volume and difficulty,
word count, what treg cost, and the next topic in the plan.

## Refreshing a post

Every few months, or when asked: check the post's facts again, update outdated parts, add what new
top results cover, set `updated:` to today, and publish the same way. Keep the slug.
