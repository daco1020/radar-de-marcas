/* eslint-disable @typescript-eslint/no-explicit-any */
// Builds the HTML report (web and print versions). Ported from informes/scripts/build_generic_es.py, in English.
import { CSS, IX_CSS, IX_JS, JS } from "./plantilla";
import { corte, n, pct, pl, pyRound, xf } from "./formato";
import { MES3, difDias, min, suma, type Fecha } from "./fechas";
import type { Ventana } from "./periodo";

export type EntradaInforme = {
  CFG: { name: string; ig: string; tt: string; catalog_note?: string };
  PER: Ventana;
  M: any;
  N: any;
  PK: any;
  vol: any[];
  spend: any[];
  timeline: any[];
  ads: any[];
  tta: any[];
  tt: any[];
  ig: any[];
  /** nombre de archivo de imagen (p. ej. 'img/ad_123.jpg') → data URI; vacío si no se pudo bajar */
  img: (nombre: string) => string;
};

const NOUSD = /\s*\/?\s*(?:US|\u{1D5E8}\u{1D5E6})\s*\$\s*[\d.,\u{1D7CE}-\u{1D7FF}]*/giu;
function esc(s: unknown): string {
  return String(s ?? "")
    .replace(NOUSD, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;");
}
const fecha = (d: Fecha) => `${MES3[+d.slice(5, 7) - 1]} ${+d.slice(8, 10)}`;
const fechaLarga = (d: Fecha) => `${fecha(d)}, ${d.slice(0, 4)}`;
const cap1 = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Lowercase the first letter for mid-sentence use, keeping brand names (Meta, TikTok…) as they are. */
const low1 = (s: string) =>
  /^(Meta|TikTok|Instagram|Google)\b/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1);
function usd(x: number): string {
  const v = x * 4000;
  if (v >= 1e9) return `COP ${n(Number((v / 1e6).toFixed(0)))} million`;
  if (v >= 1e7) return `COP ${(v / 1e6).toFixed(0)} million`;
  if (v >= 1e6) return `COP ${(v / 1e6).toFixed(1)} million`.replace(".0 million", " million");
  return `COP ${n(pyRound(v / 1000) * 1000)}`;
}
const CH = [
  "Paid ads",
  "Social media collabs",
  "Owned social",
  "Site & offers",
  "Retail & prices",
  "Search & PR",
];
const CH_ES: Record<string, string> = {
  "Paid ads": "Paid ads",
  "Social media collabs": "Social media collabs",
  "Owned social": "Owned social",
  "Site & offers": "Website & offers",
  "Retail & prices": "Retail & prices",
  "Search & PR": "Search & PR",
};
const ST = [
  "Meta ads",
  "TikTok ads",
  "Paid collab posts",
  "Gifted collab posts",
  "Making owned posts",
];
const ST_ES: Record<string, string> = {
  "Meta ads": "Meta ads",
  "TikTok ads": "Boosted TikTok videos",
  "Paid collab posts": "Paid creator posts",
  "Gifted collab posts": "Products gifted to creators",
  "Making owned posts": "Producing own content",
};
const KIND_ES: Record<string, string> = {
  holiday: "seasonal",
  offer: "offer",
  launch: "launch",
  brand: "brand",
};
const TT_ES: Record<string, string> = {
  creator: "Creator",
  organic_mention: "Organic mention",
  reseller: "Reseller",
  replica_or_wholesale: "Knockoff or wholesale",
  owned: "Official account",
};

function itemEs(t: string): string {
  let m = /^Meta (\w+) · (\w+) · (.*)/s.exec(t);
  if (m) return `Meta ${m[1]} · ${KIND_ES[m[2]!] ?? m[2]} · “${m[3]}”`;
  m = /^Google (\w+) creative \(since ([\d-]+)\)/.exec(t);
  if (m)
    return `Google ad (${({ Text: "text", Image: "image", Video: "video" } as any)[m[1]!] ?? m[1]}), running since ${fechaLarga(m[2]!)}`;
  m = /^IG with @(\S+): (.*)/s.exec(t);
  if (m) return `Instagram with @${m[1]}: “${m[2]}”`;
  m = /^IG (\w+): (.*)/s.exec(t);
  if (m) return `Instagram, ${KIND_ES[m[1]!] ?? m[1]}: “${m[2]}”`;
  m = /^TikTok impulsado · (.*)/s.exec(t);
  if (m) return `Boosted TikTok video: “${m[1]}”`;
  m = /^TikTok: (.*)/s.exec(t);
  if (m) return `TikTok: “${m[1]}”`;
  return t;
}
function calCh(t: string): string {
  t = t.replace(/<[^>]+>/g, "").toLowerCase();
  if (t.startsWith("instagram")) return "ig";
  if (t.includes("tiktok")) return "tt";
  if (/\bads?\b/.test(t) || t.startsWith("meta") || t.startsWith("google")) return "ads";
  return "web";
}
const maxPor = <T>(xs: T[], f: (x: T) => number): T | null =>
  xs.length ? xs.reduce((a, b) => (f(b) > f(a) ? b : a)) : null;

export function armarInforme(E: EntradaInforme): string {
  const { CFG, PER, M, N, PK, vol, spend, timeline, ads, tta, tt, ig, img } = E;
  const NAME = CFG.name,
    LEG = PER.legacy,
    MESES = PER.meses,
    TIT = PER.titulo,
    TODAY = PER.TODAY;
  const S26 = PER.start["2026"],
    E26 = PER.end["2026"],
    S25 = PER.start["2025"],
    E25 = PER.end["2025"];
  const FIN = min(E26, TODAY);
  const CERRADO = (PER.month_end ?? E26) < TODAY;
  const RANGO_TXT = `${fecha(S26)} to ${fecha(FIN)}`;
  const LEIDO = `${fecha(TODAY)}, ${TODAY.slice(0, 4)}`;
  const WLAB = PER.wl,
    BFW = PER.bf["2026"];
  const wl = (w: number, def?: string) => WLAB[w] ?? def ?? `W${w}`;

  let js = JS.replace(
    "__CAP26__",
    LEG
      ? "'Sep 25 to Dec 3, 2026: all of October and November. The week of Nov 27 isn\\'t in yet.'"
      : `'${fecha(S26)} to ${fecha(E26)}, 2026: all of ${MESES}.` +
          (E26 > TODAY ? ` Weeks after ${fecha(TODAY)} aren\\'t in yet.` : "") +
          "'",
  );
  js = js.replace(
    "__CAP25__",
    LEG
      ? "'Sep 26 to Dec 4, 2025: all of October and November. Only what is still visible a year later: Google ads, Instagram posts and campaigns.'"
      : `'${fecha(S25)} to ${fecha(E25)}, 2025: all of ${MESES}. Only what is still visible a year later: Google ads, Instagram posts and campaigns.'`,
  );
  js = js.split("__MARCA__").join(NAME);

  // ---------- weeks ----------
  const weeks: Record<string, any[]> = {};
  for (const y of ["2025", "2026"] as const) {
    const wsArr: any[] = [];
    for (let w = PER.WMIN; w <= PER.WMAX; w++) {
      const start = suma(PER.D0[y], 7 * w);
      const future = start > TODAY;
      const partial = !future && suma(start, 6) > TODAY;
      const units: Record<string, number> = Object.fromEntries(CH.map((c) => [c, 0]));
      let views = 0;
      const items: Record<string, string[]> = Object.fromEntries(CH.map((c) => [c, []]));
      for (const r of vol)
        if (r.season === y && +r.week === w) {
          units[r.channel] = (units[r.channel] ?? 0) + +r.units;
          views += +r.views;
          items[r.channel] = String(r.items).split(" || ").filter(Boolean).map(itemEs).slice(0, 4);
        }
      const sp: Record<string, number[]> = Object.fromEntries(ST.map((t) => [t, [0, 0, 0]]));
      for (const r of spend)
        if (r.season === y && +r.week === w && r.type in sp) sp[r.type] = [+r.low, +r.mid, +r.high];
      let sx = M.search[y][String(w)] ?? null;
      if (partial || future) sx = null;
      wsArr.push({
        w,
        label: fecha(start),
        future,
        partial,
        units,
        views,
        items,
        spend: sp,
        search: sx,
      });
    }
    weeks[y] = wsArr;
  }
  const igc = new Map<string, any>(ig.map((r) => [r.code, r]));
  const C = M.catalog ?? null;
  const tot = M.spend_2026_total,
    sp26 = M.spend_2026;
  const spv = (t: string, i = 1) => (sp26[t] ?? [0, 0, 0])[i];
  const sum = (o: Record<string, number>) => Object.values(o).reduce((s, v) => s + v, 0);
  const best = (y: string, f: (w: any) => number) =>
    maxPor(
      weeks[y]!.filter((w) => !w.future),
      f,
    );
  const bwUnits = best("2026", (w) => sum(w.units)),
    bwSp = best("2026", (w) => ST.reduce((s, t) => s + w.spend[t][1], 0));
  const bw25 = best("2025", (w) => sum(w.units));
  const wlab = (w: any) => (WLAB[w.w] === "BF" ? "BF week" : wl(w.w)) + `, ${w.label}`;
  const R26 = [
    ["Started preparing", N.prep26 ?? "—", N.prep26_note ?? ""],
    ["Biggest push", wlab(bwUnits), `${sum(bwUnits.units)} active units`],
    [
      "Highest est. spend",
      wlab(bwSp),
      `${usd(ST.reduce((s, t) => s + bwSp.spend[t][1], 0))} (${usd(ST.reduce((s, t) => s + bwSp.spend[t][0], 0))}–${usd(ST.reduce((s, t) => s + bwSp.spend[t][2], 0))})`,
    ],
    LEG
      ? ["Result", "Too early to tell", "Final on Dec 11"]
      : !CERRADO
        ? ["Result", "Too early to tell", `Final after ${fecha(PER.month_end!)}`]
        : ["Result", "No sales data", "The brand’s sales aren’t public"],
  ];
  const R25 = [
    ["Started preparing", N.prep25 ?? "—", N.prep25_note ?? ""],
    ["Biggest push", wlab(bw25), `${sum(bw25.units)} active units`],
    ["Highest est. spend", "own content", "2025 ads are no longer in the Meta Ad Library"],
    ["Result", N.res25 ?? "Sales not public", N.res25_note ?? ""],
  ];
  const data = {
    weeks,
    CH,
    ST,
    CH_ES,
    ST_ES,
    depth: C
      ? [
          { pct: 0, n: C.full ?? 0 },
          ...Object.entries(C.depth ?? {}).map(([k, v]) => ({ pct: +k, n: v })),
        ]
      : [],
    tiers: [],
    price_sellers: {},
    ad_starts: M.meta_starts.filter(([d]: [string]) => d >= S26),
    R26,
    R25,
    WL: Object.fromEntries(Object.entries(WLAB).map(([k, v]) => [String(k), v])),
    BFW,
    SHADE: LEG ? [-4, -1] : BFW != null ? [BFW - 4, BFW - 1] : null,
    BASE_TXT: LEG ? "W-10 to W-6" : "the 7 weeks before the period",
  };

  const postCard = (
    im: string,
    views: number,
    pill: string,
    who: string,
    date: Fecha,
    src: string,
    cap: string,
    url: string,
    dupe = false,
  ) =>
    !im
      ? ""
      : `<div class="post${dupe ? " dupe" : ""}"><img src="${im}" alt="cover"><div class="meta"><div class="row"><b>${n(views)} views</b><span class="pill">${esc(pill)}</span></div><span>${esc(who)}</span><span class="muted">${fechaLarga(date)} · ${src}</span><span class="muted" style="font-size:12px">“${esc(corte(cap, 95))}”</span><a href="${url}" target="_blank" rel="noopener">Open post</a></div></div>`;
  const chartDiv = (i: number) => `<div class="chart" id="chChart${i}"></div>`;
  const moveList = (ch: string) => {
    const rows = timeline.filter((m) => m.channel === ch);
    if (!rows.length) return '<p class="muted">No dated moves on this channel.</p>';
    return (
      '<div class="moves">' +
      rows
        .map(
          (m) =>
            `<div class="move"><span class="mono">${fechaLarga(m.date)}</span><span>${esc(m.move)}</span><span class="pill seen">SEEN</span></div>`,
        )
        .join("") +
      "</div>"
    );
  };
  const weekTable = (ch: string) => {
    const types =
      (
        {
          "Paid ads": ["Meta ads", "TikTok ads"],
          "Social media collabs": ["Paid collab posts", "Gifted collab posts"],
          "Owned social": ["Making owned posts"],
        } as any
      )[ch] ?? [];
    let s =
      '<details><summary>See the week-by-week table</summary><div class="tbl"><table class="stack"><thead><tr><th>Week</th><th>What ran</th><th>Units</th><th>Est. spend (range)</th><th>Searches vs. normal</th><th>Views</th></tr></thead><tbody>';
    const omit: string[] = [];
    for (const wk of weeks["2026"]!) {
      const lab = `${wl(wk.w)} · ${wk.label}`;
      if (wk.future) {
        s += `<tr><td>${lab}</td><td colspan="5" class="muted">not in yet</td></tr>`;
        continue;
      }
      const it = wk.items[ch].slice(0, 2).join("; ") || "—";
      const sp = [0, 1, 2].map((k) =>
        types.reduce((a: number, t: string) => a + wk.spend[t][k], 0),
      );
      const spt =
        types.length && sp[1]
          ? `${usd(sp[1]!)} (${usd(sp[0]!)}–${usd(sp[2]!)})`
          : !types.length
            ? "not estimated"
            : "COP 0";
      const sxx = wk.search != null ? xf(wk.search) : wk.partial ? "not in yet" : "no data";
      const vt = ch === "Paid ads" ? "not public" : n(wk.views);
      const empty = it === "—" && wk.units[ch] === 0;
      if (empty) omit.push(wl(wk.w));
      s += `<tr${empty ? ' class="empty"' : ""}><td>${lab}</td><td>${esc(corte(it, 150))}</td><td>${wk.units[ch]}</td><td>${spt}</td><td>${sxx}</td><td>${vt}</td></tr>`;
    }
    s += "</tbody></table></div>";
    if (omit.length)
      s += `<p class="note print-only">Weeks with no activity on this channel (left out of this version): ${omit.join(", ")}.</p>`;
    return s + "</details>";
  };
  const bullets = (l: string[]) => "<ul>" + l.map((x) => `<li>${x}</li>`).join("") + "</ul>";
  const summary = (tint: string, budget: string, note: string, did: string[], when: string[]) =>
    `<div class="summary"><div class="${tint}"><span class="lbl">Estimated budget</span><span class="big">${budget}</span><span class="muted">${note}</span></div><div class="${tint}"><span class="lbl">What ${esc(NAME)} did</span>${bullets(did)}</div><div class="${tint}"><span class="lbl">When</span>${bullets(when)}</div></div>`;

  const D = difDias(TODAY, PER.D0["2026"]);
  const s26 = M.search["2026"],
    s25 = M.search["2025"];
  const H: string[] = [];
  const a = (x: string) => H.push(x);
  a(
    `<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n<title>${esc(NAME)} ${TIT}</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400..700&family=Schibsted+Grotesk:wght@500..800&family=JetBrains+Mono:wght@400;500&display=swap">`,
  );
  a(CSS);
  a(IX_CSS);
  a(
    '<nav class="toc" aria-label="Sections"><div class="in"><a href="#calendar">Calendar</a><a href="#timeline">Timeline</a><a href="#channels">Channels</a><a href="#moves">Prices and moves</a><a href="#sales">Sales</a><a href="#verdict">Verdict</a><a href="#plays">What to copy</a></div></nav><div class="wrap">',
  );
  const kpiCat = C
    ? `<div class="kpi"><span>Products on sale</span><b>${pct(C.share)}</b><span>${N.kpi_cat_note ?? ""}</span></div>`
    : '<div class="kpi"><span>Catalog</span><b>no data</b><span>no public catalog</span></div>';
  const refs = (
    LEG ? [-2, -3] : Array.from({ length: PER.WMAX - PER.WMIN + 1 }, (_, i) => PER.WMAX - i)
  ).filter((w) => s26[String(w)] != null);
  const REFW = refs.length ? refs[0]! : -2;
  const srchNow = s26[String(REFW)] ?? null,
    srchThen = s25[String(REFW)] ?? null;
  const sw = (
    LEG ? [-5, -4, -3, -2] : Array.from({ length: PER.WMAX - PER.WMIN + 1 }, (_, i) => PER.WMIN + i)
  )
    .filter((w) => s26[String(w)] != null)
    .slice(-4);
  const metaDe = M.meta_total && M.meta_total !== M.meta_ads ? ` of ${M.meta_total}` : "";
  a(`<header class="hero">
<div class="badges"><span class="pill solid">${LEG ? "D" + D : weeks["2026"]!.length + " weeks"}</span><span class="lbl">Colombia · ${TIT} · read on ${LEIDO}</span></div>
<h1>${esc(NAME)}: marketing teardown, ${TIT}</h1>
<p>${N.hero}</p>
<div class="badges"><span class="lbl">Verdict</span><span class="pill verdict">${!LEG && CERRADO ? "No sales data" : "Too early to tell"}</span><span class="muted" style="font-size:13px">${esc(N.verdict_line)}</span></div>
<div class="kpis">
<div class="kpi"><span>Active Meta ads</span><b>${M.meta_ads}${metaDe}</b><span>${N.kpi_ads_note ?? ""}</span></div>
${kpiCat}
<div class="kpi"><span>Estimated spend, ${RANGO_TXT}</span><b>${usd(tot[0 + 1])}</b><span>range ${usd(tot[0])} to ${usd(tot[2])}</span></div>
<div class="kpi"><span>Median Instagram views</span><b>${n(M.ig_median_26)}</b><span>same months of 2025: ${n(M.ig_median_25)}</span></div>
</div>
<div class="print-only toc-print"><span class="lbl">Contents</span><ol>
<li><b>${cap1(MESES)} calendar.</b> Every offer and campaign, in order.</li>
<li><b>Part 1 · What ${esc(NAME)} did.</b> The 2026 and 2025 timelines and each channel week by week.</li>
<li><b>Prices and moves.</b> Catalog discounts and every dated move.</li>
<li><b>Part 2 · Did it work?</b> Sales signals, searches and the verdict with its six tests.</li>
<li><b>What to copy and what to avoid.</b> Concrete plays to apply.</li></ol>
<p class="muted" style="font-size:12.5px">Print version: the web page’s tabs appear one after another, and weeks with no activity are left out of the weekly tables.</p></div>
</header>`);
  a(
    `<section id="calendar"><h2>${esc(NAME)}’s calendar for ${MESES}</h2><div class="card"><div class="calendar">`,
  );
  for (const c of N.calendar)
    a(
      `<div class="cal" data-ch="${calCh(c[1])}"><span class="mono">${esc(c[0])}</span><span>${c[1]}</span></div>`,
    );
  a(
    `</div><p class="note">${esc(N.calendar_note ?? "Dates taken from Instagram posts, Meta ads and the website.")}</p></div></section>`,
  );
  a(`<div class="part"><span class="lbl">Part 1</span><h2>What ${esc(NAME)} did</h2></div>`);
  const timelineBlock = (pre: string, title: string) => {
    const seg = pre
      ? ""
      : `<div class="seg"><div class="opts" role="tablist" aria-label="Season" id="seasonSeg"><button role="tab" aria-selected="true" data-s="2026">${cap1(TIT)}</button><button role="tab" aria-selected="false" data-s="2025">${cap1(MESES)} 2025</button></div></div>`;
    return `<div class="card ${pre ? "print-only" : ""}"><div class="pane-title">${title}</div>${seg}<p class="cap" id="${pre}seasonCap"></p><div class="readouts" id="${pre}readouts"></div><div class="chart" id="${pre}tlChart"></div><div class="legend" id="${pre}tlLegend"></div>
<h3 style="margin-top:6px">Where the money most likely went, in order</h3><div id="${pre}moneyOrder" class="note" style="color:var(--fg)"></div><div class="lanes" id="${pre}lanes"></div></div>`;
  };
  a(
    `<section id="timeline"><h2>Week by week: when ${esc(NAME)} pushed, where, and what it cost</h2>`,
  );
  a(timelineBlock("", cap1(TIT)));
  a(timelineBlock("p25_", cap1(MESES) + " 2025"));
  a(`<div class="note"><span><b>Rates used (all are estimates).</b> Meta ads and boosted TikTok videos: COP 92,000 per active ad per day (COP 32,000 to COP 248,000), a rate adjusted to the cost of advertising in Colombia. Own content: COP 2 million per post (COP 600,000 to 6 million). A post with a creator or co-author: COP 6 million (COP 3 to 10 million) when their size is unknown; otherwise by follower count (from COP 300,000 for accounts under 10k to COP 40 million for over a million). Gifted product: about COP 140,000.</span>
<span><b>Not estimated:</b> Google Ads (there is no budget source for Colombia; its active ads only count as units), discounts, shipping, email, SMS, WhatsApp and team hours. <b>No data:</b> 2025 Meta ads (outside the EU, the library only keeps active ones) and 2025 TikTok creators.</span></div></section>`);

  // ---------- channels ----------
  const ttv = M.tt_views,
    ttk = M.tt_kinds;
  const NA = N.channels ?? {};
  const panes: string[] = [];
  const mk = M.meta_kinds;
  const topStart = maxPor<[string, number]>(M.meta_starts, (x) => x[1]);
  let p = summary(
    "t-paid",
    usd(spv("Meta ads") + spv("TikTok ads")),
    `${usd(spv("Meta ads", 0) + spv("TikTok ads", 0))} to ${usd(spv("Meta ads", 2) + spv("TikTok ads", 2))} · ${M.meta_ads} Meta ads` +
      (M.tt_ads ? ` and ${pl(M.tt_ads, "boosted TikTok video")}` : "") +
      " × the days each has been running × COP 92,000. Google not estimated.",
    [
      `${M.meta_ads} active Meta ads${M.meta_total && M.meta_total !== M.meta_ads ? ` (${M.meta_ads} downloaded of the ${M.meta_total} the library reports)` : ""}: ` +
        Object.entries(M.meta_formats)
          .map(([k, v]) => `${v} ${k}`)
          .join(", ") +
        ".",
      `Messages: ${mk.holiday ?? 0} seasonal (Black Friday), ${mk.offer ?? 0} offer, ${mk.launch ?? 0} launch and ${mk.brand ?? 0} brand.`,
      ...(NA["Paid ads"] ?? []),
      `Google: ${M.google_ads} ads on record, ${M.google_live} seen running this week. ` +
        (M.tt_ads
          ? `TikTok: ${pl(M.tt_ads, "boosted video")} with ${n(M.tt_ads_views)} plays.`
          : "No boosted videos in the TikTok Ad Library."),
    ],
    [
      M.meta_first ? `Oldest ad still running: ${fechaLarga(M.meta_first)}.` : "No active ads.",
      topStart ? `Day with the most new ads: ${fechaLarga(topStart[0])} (${topStart[1]}).` : "—",
      "Still running.",
    ],
  );
  p += chartDiv(0) + '<h3>Real ads from the Meta Ad Library</h3><div class="ad">';
  const seenTxt = new Set<string>();
  let shown = 0;
  for (const aid of PK.ads ?? []) {
    const e = ads.find((x) => String(x.id) === String(aid));
    if (!e || seenTxt.has(corte(e.text, 60)) || shown >= 3) continue;
    seenTxt.add(corte(e.text, 60));
    shown++;
    p += `<div class="adcard"><div class="hd"><span class="av">${esc(NAME[0])}</span><span><b>${esc(NAME)}</b><br><span class="muted">Sponsored · ${esc(e.format)} · ${KIND_ES[e.kind] ?? e.kind}</span></span></div><img src="${img(`img/ad_${aid}.jpg`)}" alt="Ad"><div class="bd"><span>“${esc(corte(e.text, 140))}”</span><span class="mono muted">Running since ${fechaLarga(e.start)} · still active</span><span class="mono muted">Links to ${esc(corte(String(e.landing).replace("https://", "").replace("http://", ""), 50) || "—")}</span><a href="${e.link}" target="_blank" rel="noopener">Open in the Meta Ad Library</a></div></div>`;
  }
  p += "</div>";
  if (PK.tt_ads?.length) {
    p += '<h3>Boosted TikTok videos</h3><div class="cards cards4">';
    for (const vid of PK.tt_ads.slice(0, 4)) {
      const r = tta.find((x) => String(x.id) === String(vid));
      if (r)
        p += postCard(
          img(`img/ttad_${vid}.jpg`),
          +r.views,
          "Boosted",
          `@${CFG.tt}`,
          r.date,
          "TikTok",
          r.desc,
          r.url,
        );
    }
    p += "</div>";
  }
  p += weekTable("Paid ads") + "<h3>Dated moves</h3>" + moveList("Paid ads");
  panes.push(p);
  p = summary(
    "t-collab",
    usd(spv("Paid collab posts") + spv("Gifted collab posts")),
    `${usd(spv("Paid collab posts", 0) + spv("Gifted collab posts", 0))} to ${usd(spv("Paid collab posts", 2) + spv("Gifted collab posts", 2))} · ${M.ig_collabs_26} co-authored Instagram posts and ${ttk.creator ?? 0} creator videos on TikTok.`,
    [
      `${M.ig_collabs_26} Instagram posts co-authored with other accounts.`,
      ...(NA["Social media collabs"] ?? []),
      `On TikTok: ${ttk.creator ?? 0} creator videos (${n(ttv.creator ?? 0)} views), ${ttk.organic_mention ?? 0} organic mentions, ${ttk.reseller ?? 0} from resellers and ${ttk.replica_or_wholesale ?? 0} from knockoff or wholesale sellers.`,
    ],
    NA.collab_when ?? ["See the dated moves."],
  );
  p += chartDiv(1) + '<h3>Posts with creators and from other accounts</h3><div class="cards">';
  for (const code of (PK.ig_collab ?? []).slice(0, 3)) {
    const r = igc.get(code);
    if (r)
      p += postCard(
        img(`img/ig_${code}.jpg`),
        +r.views || 0,
        "Co-authored",
        "@" + (r.coauthors ? String(r.coauthors).split("|")[0] : CFG.ig),
        r.date,
        "Instagram",
        r.caption,
        r.url,
      );
  }
  for (const vid of (PK.tt_others ?? []).slice(0, 6)) {
    const r = tt.find((x) => String(x.id) === String(vid));
    if (r)
      p += postCard(
        img(`img/tt_${vid}.jpg`),
        +r.views || 0,
        TT_ES[r.kind] ?? r.kind,
        `@${r.author} · ${n(r.followers)} followers`,
        r.date,
        "TikTok",
        r.desc,
        r.url,
        r.kind === "replica_or_wholesale",
      );
  }
  p +=
    "</div><p class=\"note\">TikTok labels (creator, reseller, mention) are inferred from each video's text and the account's size; they are not statements from the brands.</p>" +
    weekTable("Social media collabs") +
    "<h3>Dated moves</h3>" +
    moveList("Social media collabs");
  panes.push(p);
  const t26 = M.ig_tags_26,
    t25 = M.ig_tags_25;
  p = summary(
    "t-owned",
    usd(spv("Making owned posts")),
    `${usd(spv("Making owned posts", 0))} to ${usd(spv("Making owned posts", 2))} · own posts on Instagram and TikTok × COP 2 million.`,
    [
      `${M.ig_posts_26} Instagram posts between ${fecha(S26)} and ${fecha(FIN)}, 2026, against ${M.ig_posts_25} over the same days of 2025.`,
      `By topic in 2026: ${t26.launch ?? 0} launch, ${t26.offer ?? 0} offer, ${t26.holiday ?? 0} seasonal (Black Friday) and ${t26.brand ?? 0} brand. In 2025: ${t25.launch ?? 0}, ${t25.offer ?? 0}, ${t25.holiday ?? 0} and ${t25.brand ?? 0}.`,
      `Median views per post: ${n(M.ig_median_26)}, against ${n(M.ig_median_25)} in 2025 (${M.ig_median_26 >= M.ig_median_25 ? "+" : ""}${pyRound((M.ig_median_26 / Math.max(M.ig_median_25, 1) - 1) * 100)}%). On TikTok, ${ttk.owned ?? 0} own videos with ${n(ttv.owned ?? 0)} views.`,
      ...(NA["Owned social"] ?? []),
    ],
    [
      M.ig_first_holiday_26
        ? `First seasonal post in 2026: ${fechaLarga(M.ig_first_holiday_26)}.`
        : "No Black Friday posts in 2026 so far.",
      M.ig_first_holiday_25
        ? `In 2025: ${fechaLarga(M.ig_first_holiday_25)}.`
        : "It didn't post about Black Friday on Instagram in 2025 either.",
      "Still posting.",
    ],
  );
  p += chartDiv(2) + '<h3>Most-viewed own posts</h3><div class="cards cards4">';
  for (const code of (PK.ig_top ?? []).slice(0, 4)) {
    const r = igc.get(code);
    if (r)
      p += postCard(
        img(`img/ig_${code}.jpg`),
        +r.views || 0,
        KIND_ES[r.tag] ?? r.tag,
        "@" + CFG.ig,
        r.date,
        "Instagram",
        r.caption,
        r.url,
      );
  }
  p += "</div>";
  if (PK.ig_holiday?.length) {
    p += '<h3>Offer and seasonal posts, 2025 and 2026</h3><div class="cards cards4">';
    for (const code of PK.ig_holiday.slice(0, 4)) {
      const r = igc.get(code);
      if (r)
        p += postCard(
          img(`img/ig_${code}.jpg`),
          +r.views || 0,
          KIND_ES[r.tag] ?? r.tag,
          "@" + CFG.ig,
          r.date,
          "Instagram",
          r.caption,
          r.url,
        );
    }
    p += "</div>";
  }
  p += weekTable("Owned social") + "<h3>Dated moves</h3>" + moveList("Owned social");
  panes.push(p);
  const catDid = C
    ? [
        `Catalog checked: ${CFG.catalog_note ?? ""}.`,
        `${n(C.discounted)} of ${n(C.products)} products marked down (${pct(C.share)}); typical discount ${pct(C.median_depth)}, maximum ${pct(C.max_depth)}.`,
        `Typical price: COP ${n(C.median_price / 1000)}k.`,
      ]
    : ["There is no public catalog to count."];
  p = summary(
    "t-grey",
    "Not estimated",
    "The cost of discounts and free shipping isn't public.",
    [...catDid, ...(NA["Site & offers"] ?? [])],
    NA.site_when ?? ["See the calendar."],
  );
  p +=
    chartDiv(3) + weekTable("Site & offers") + "<h3>Dated moves</h3>" + moveList("Site & offers");
  panes.push(p);
  p = summary(
    "t-grey",
    "Not estimated",
    "Costs with retailers and malls aren't public.",
    [
      ...(NA["Retail & prices"] ?? ["No retail data for this window."]),
      `On TikTok: ${ttk.reseller ?? 0} reseller videos and ${ttk.replica_or_wholesale ?? 0} from knockoff or wholesale sellers using the brand's name.`,
    ],
    ["See the dated moves."],
  );
  p +=
    chartDiv(4) +
    weekTable("Retail & prices") +
    "<h3>Dated moves</h3>" +
    moveList("Retail & prices");
  panes.push(p);
  const aiN = Object.values(M.ai).filter(Boolean).length;
  p = summary(
    "t-grey",
    "Not estimated",
    "No new paid search campaign was found.",
    [
      `Brand searches in Colombia (1× = a normal week ${LEG ? "in August and September" : "before the period"}): ${sw.map((w) => `${wl(w)} ${xf(s26[String(w)])}`).join(", ")} in 2026.`,
      `Same weeks in 2025: ${sw
        .filter((w) => s25[String(w)] != null)
        .map((w) => `${wl(w)} ${xf(s25[String(w)])}`)
        .join(", ")}` +
        (LEG
          ? `; and ${xf(s25["-1"])} the week before Black Friday 2025 and ${xf(s25["0"])} Black Friday week.`
          : "."),
      `ChatGPT names it in ${aiN} of 3 clothes-shopping questions in Colombia.`,
      ...(NA["Search & PR"] ?? []),
    ],
    LEG
      ? ["Black Friday week 2026 isn't in yet."]
      : !CERRADO
        ? ["Weeks that haven't ended yet aren't shown."]
        : ["Full period."],
  );
  p += chartDiv(5) + weekTable("Search & PR") + "<h3>Dated moves</h3>" + moveList("Search & PR");
  panes.push(p);
  a(
    '<section id="channels"><h2>Every channel, week by week</h2><div class="seg"><div class="opts" role="tablist" aria-label="Channel" id="chSeg">',
  );
  CH.forEach((c, i) =>
    a(
      `<button role="tab" aria-selected="${i === 0 ? "true" : "false"}" data-c="${i}">${esc(CH_ES[c])}</button>`,
    ),
  );
  a('</div></div><p class="cap" id="chCap"></p>');
  panes.forEach((pp, i) =>
    a(
      `<div class="pane card" data-pane="ch" data-i="${i}"${i ? " hidden" : ""}><div class="pane-title">${esc(CH_ES[CH[i]!])}</div>${pp}</div>`,
    ),
  );
  a("</section>");

  // ---------- prices and moves ----------
  a(`<section id="moves"><h2>${esc(NAME)}’s discounts and every dated move</h2>`);
  a(
    '<div class="seg"><div class="opts" role="tablist" aria-label="View" id="mvSeg"><button role="tab" aria-selected="true" data-c="0">Offers and prices</button><button role="tab" aria-selected="false" data-c="1">Patterns</button><button role="tab" aria-selected="false" data-c="2">All moves</button></div></div><p class="cap" id="mvCap"></p>',
  );
  a(
    '<div class="pane card" data-pane="mv" data-i="0"><div class="pane-title">Offers and prices</div>',
  );
  if (PK.products?.length) {
    a('<h3>Sample products, today</h3><div class="offers">');
    for (const o of PK.products.slice(0, 6)) {
      const off = o.list && o.price < o.list * 0.995 ? 1 - o.price / o.list : 0;
      const pill = off
        ? `<span class="pill" style="background:var(--accent);color:#fff;border-color:var(--accent)">-${pyRound(off * 100)}% · save COP ${n((o.list - o.price) / 1000)}k</span>`
        : '<span class="pill">full price, no discount</span>';
      a(
        `<a class="offer" href="${esc(o.link)}" target="_blank" rel="noopener" style="text-decoration:none;color:inherit"><img src="${img(o.file)}" alt="${esc(o.name)}"><div class="bd"><b>${esc(corte(o.name, 60))}</b><span class="now">COP ${n(o.price / 1000)}k</span>${off ? "<s>COP " + n(o.list / 1000) + "k</s>" : ""}${pill}</div></a>`,
      );
    }
    a("</div>");
  }
  if (C) {
    a(
      `<h3>How deep the discounts go</h3><p class="muted" style="font-size:13px">${esc(CFG.catalog_note ?? "")}, read on ${LEIDO}.</p><div class="bars" id="depthBars"></div>`,
    );
    if (C.clusters?.length) {
      a('<h3>Sale collections in the catalog</h3><div class="bars">');
      const mx = Math.max(...C.clusters.map((c: [string, number]) => c[1]));
      for (const [k, v] of C.clusters.slice(0, 8))
        a(
          `<div class="bar"><span>${esc(k)}</span><span class="tr"><span class="fill" style="display:block;width:${((v / mx) * 100).toFixed(0)}%;background:var(--paid)"></span></span><span class="mono">${n(v)} products</span></div>`,
        );
      a("</div>");
    }
  }
  a(
    '<h3>Where the offer shows up</h3><div class="tiles">' +
      N.offer_tiles
        .map(
          (t: string[]) =>
            `<div class="tile"><span class="lbl">${esc(t[0])}</span><b style="color:var(${({ Yes: "--accent", No: "--dupe" } as any)[t[1]!] ?? "--paid"})">${esc(t[1])}</b><span>${esc(t[2])}</span></div>`,
        )
        .join("") +
      "</div></div>",
  );
  a(
    `<div class="pane card" data-pane="mv" data-i="1" hidden><div class="pane-title">Patterns</div><div class="grid2"><div><h3>Meta ads launched per day</h3><p class="muted" style="font-size:13px">Ads active today, by start date since ${fecha(S26)}.</p><div id="adWaves" class="chart"></div></div><div><h3>What repeats</h3>${bullets(N.patterns)}</div></div></div>`,
  );
  a(
    '<div class="pane card" data-pane="mv" data-i="2" hidden><div class="pane-title">All moves</div><div class="tbl"><table><thead><tr><th>Date</th><th>Season</th><th>Week</th><th>Channel</th><th>Move</th><th>Evidence</th></tr></thead><tbody>',
  );
  for (const m of timeline)
    a(
      `<tr data-season="${m.season}" data-ch="${esc(CH_ES[m.channel])}"><td class="mono">${fechaLarga(m.date)}</td><td>${m.season}</td><td>${+m.week === 0 ? "BF" : "W" + m.week}</td><td>${esc(CH_ES[m.channel])}</td><td>${esc(m.move)}</td><td><span class="pill seen">SEEN</span></td></tr>`,
    );
  a("</tbody></table></div></div></section>");

  // ---------- part 2 ----------
  a('<div class="part"><span class="lbl">Part 2</span><h2>Did it work?</h2></div>');
  const catNote =
    (CFG.catalog_note ?? "").charAt(0).toUpperCase() + (CFG.catalog_note ?? "").slice(1);
  a(`<section id="sales"><h2>Sales so far: what can be counted and what can’t</h2><div class="card"><div class="tiles" style="grid-template-columns:repeat(3,minmax(0,1fr))">
<div class="tile"><span class="lbl">Catalog, ${fecha(TODAY)}</span><b>${C ? n(C.products) + " products checked" : "no data"}</b><span>${esc(catNote || "No catalog")}.${C ? (LEG ? " Units sold need a second snapshot after Nov 30." : " Units sold need a second catalog snapshot.") : ""}</span><span class="pill seen" style="justify-self:start">SEEN</span></div>
<div class="tile"><span class="lbl">Brand searches, ${wl(REFW, "W-2")}</span><b>${xf(srchNow)} normal</b><span>Same week in 2025: ${xf(srchThen)}</span><span class="pill seen" style="justify-self:start">SEEN</span></div>
<div class="tile"><span class="lbl">ChatGPT</span><b>Names it in ${aiN} of 3</b><span>Clothes-shopping questions in Colombia</span><span class="pill seen" style="justify-self:start">SEEN</span></div></div>
<p class="note">${NAME} doesn’t publish its sales. There are no public units sold on marketplaces and no traffic data for its website or stores, so no sales range is drawn: it would only show guesses.</p></div></section>`);
  a(`<section id="verdict"><h2>Verdict: did ${esc(NAME)}’s ${MESES} strategy work?</h2>
<div class="card"><div class="badges"><span class="pill verdict" style="font-size:14px">Too early to tell</span><span>${esc(N.verdict_line)}</span></div>
<div class="tbl"><table class="tests"><colgroup><col style="width:17%"><col style="width:30%"><col style="width:25%"><col style="width:17%"><col style="width:11%"></colgroup><thead><tr><th>Test</th><th>Number</th><th>Compared with</th><th>Grade</th><th>Confidence</th></tr></thead><tbody>`);
  for (const t of N.tests)
    a(
      `<tr><td><b>${t[0]}</b></td><td>${esc(t[1])}</td><td>${esc(t[2])}</td><td><span class="grade g-${t[3]}">${esc(t[4])}</span></td><td>${t[5]}</td></tr>`,
    );
  const porMonto = Object.entries(sp26 as Record<string, number[]>)
    .map((e, i) => [e, i] as const)
    .sort((x, y) => -x[0][1][1]! + y[0][1][1]! || x[1] - y[1])
    .map(([e]) => e);
  a(
    `</tbody></table></div>
<div class="grid2"><div class="tile"><span class="lbl">Estimated spend, ${RANGO_TXT}</span><b>${usd(tot[1])}</b><span>${usd(tot[0])} to ${usd(tot[2])} · ` +
      porMonto.map(([k, v]) => `${low1(ST_ES[k]!)} ${usd(v[1]!)}`).join(", ") +
      `</span></div>
<div class="tile"><span class="lbl">Estimated sales in the window</span><b>Not estimated yet</b><span>` +
      (LEG
        ? "Needs a second catalog snapshot after Nov 30"
        : !CERRADO
          ? "Needs a second catalog snapshot when the period closes"
          : "The brand’s sales aren’t public") +
      `</span></div></div>
<div class="grid2"><div><h3>What has worked</h3>` +
      bullets(N.worked) +
      "</div><div><h3>What hasn’t</h3>" +
      bullets(N.didnt) +
      "</div></div></div></section>",
  );
  const rich = N.plays.some((pl: any) => pl.pasos);
  a(
    `<section id="plays"><h2>${N.plays.length} ${N.plays.length === 1 ? "play" : "plays"} from ${esc(NAME)} to copy and ${N.skip.length} ${N.skip.length === 1 ? "thing" : "things"} to avoid</h2>` +
      (rich
        ? '<p class="muted">Each play comes from something the brand actually did this season. Below is what was seen, why it works, how to do it and what it costs, using the report\'s same COP rates.</p>'
        : "") +
      `<div class="plays${rich ? " rich" : ""}">`,
  );
  N.plays.forEach((pl: any, i0: number) => {
    const i = i0 + 1;
    if (!pl.pasos) {
      a(
        `<div class="play"><h3>${esc(pl.t)}</h3><p>${esc(pl.d)}</p><dl><dt>Evidence</dt><dd>${esc(pl.e)}</dd><dt>When to start</dt><dd>${esc(pl.w)}</dd><dt>Effort</dt><dd>${esc(pl.f)}</dd><dt>What to measure</dt><dd>${esc(pl.m)}</dd></dl></div>`,
      );
      return;
    }
    const side = (
      [
        ["Evidence", "e"],
        ["Reference cost", "costo"],
        ["When to start", "w"],
        ["Effort", "f"],
        ["What to measure", "m"],
      ] as const
    )
      .filter(([, f]) => pl[f])
      .map(([k, f]) => `<dt>${k}</dt><dd>${esc(pl[f])}</dd>`)
      .join("");
    a(`<article class="play rich"><div class="play-head"><span class="play-n">${i}</span><div><h3>${esc(pl.t)}</h3><p class="play-d">${esc(pl.d)}</p></div></div>
<div class="play-body"><div class="play-main">
${pl.que ? `<h4>What ${esc(NAME)} did <span class="pill seen">SEEN</span></h4><p>${esc(pl.que)}</p>` : ""}
${pl.por ? `<h4>Why it works <span class="pill inf">INFERRED</span></h4><p>${esc(pl.por)}</p>` : ""}
<h4>How to apply it</h4><ol>${pl.pasos.map((x: string) => `<li>${esc(x)}</li>`).join("")}</ol>
</div><aside class="play-side"><dl>${side}</dl>${pl.ojo ? `<p class="play-ojo"><b>Watch out:</b> ${esc(pl.ojo)}</p>` : ""}</aside></div></article>`);
  });
  a(
    '</div><h3>Things to avoid</h3><div class="plays plays3">' +
      N.skip
        .map(
          (s: string[]) =>
            `<div class="play" style="background:var(--grey-soft)"><h3>${esc(s[0])}</h3><p>${esc(s[1])}</p></div>`,
        )
        .join("") +
      "</div></section>",
  );
  a('</div><div class="tip" id="tip" hidden></div>');
  a("<script>const DATA=" + JSON.stringify(data).replace(/</g, "\\u003c") + ";</script>");
  const movesJs = Object.fromEntries(
    (["2025", "2026"] as const).map((y) => [
      y,
      timeline
        .filter((m) => m.season === y)
        .map((m) => ({
          date: fechaLarga(m.date),
          week: +m.week,
          channel: m.channel,
          move: m.move,
        })),
    ]),
  );
  a(js.replace("__MOVES__", JSON.stringify(movesJs).replace(/</g, "\\u003c")));
  a(IX_JS);
  return H.join("\n").replace(NOUSD, "");
}
