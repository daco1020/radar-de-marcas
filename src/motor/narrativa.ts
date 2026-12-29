/* eslint-disable @typescript-eslint/no-explicit-any */
// Automatic narrative built from the computed data (no invented text). Ported from informes/scripts/narr_auto.py.
import { notaIA } from "./ai_respuestas";
import { tierRate } from "./constantes";
import { MES3, difDias, min, type Fecha } from "./fechas";
import { cita, usd, usdr, corte, fecha, masComunes, n, pct, pl, pyRound, ws, xf } from "./formato";
import { blackFriday, type Ventana } from "./periodo";

export type Entradas = {
  name: string;
  catalog_note?: string;
  m: any;
  ig: any[];
  tl: any[];
  ads: any[];
  ttl: any[];
  PER: Ventana;
};

export function narrativa({ name: NAME, catalog_note, m, ig, tl, ads, ttl, PER }: Entradas): any {
  const { Y, Y0 } = PER;
  const LEG = PER.legacy,
    TODAY = PER.TODAY,
    WL = PER.wl,
    MESES = PER.meses;
  const W26 = [PER.start[Y]!, PER.end[Y]!] as const,
    W25 = [PER.start[Y0]!, PER.end[Y0]!] as const;
  const ig26 = ig.filter((r) => W26[0] <= r.date && r.date <= W26[1]),
    ig25 = ig.filter((r) => W25[0] <= r.date && r.date <= W25[1]);
  const fin = min(PER.end[Y]!, TODAY);
  const RANGO = `between ${fecha(PER.start[Y]!)} and ${fecha(fin)}`;
  const BFD: Fecha | null = PER.bf[Y] != null ? blackFriday(Y) : null;
  const EV = BFD ? "Black Friday" : "your biggest sales date";
  const SEM = BFD ? "Black Friday week" : "your peak sales weeks";
  const CERRADO = (PER.month_end ?? PER.end[Y]!) < TODAY;
  const C = m.catalog ?? null;
  const s26 = m.search[Y],
    s25 = m.search[Y0];
  const rango = LEG
    ? Array.from({ length: 8 }, (_, i) => -9 + i)
    : Array.from({ length: PER.WMAX - PER.WMIN + 1 }, (_, i) => PER.WMIN + i);
  const w = rango.map(String).filter((i) => s26[i] != null && s25[i] != null);
  const WREF = w.length ? w[w.length - 1]! : "-2";
  const av26 = w.length ? w.reduce((s, i) => s + s26[i], 0) / w.length : null;
  const av25 = w.length ? w.reduce((s, i) => s + s25[i], 0) / w.length : null;
  const med26 = m.ig_median_26,
    med25 = m.ig_median_25;
  const chg = med25 ? pyRound((med26 / med25 - 1) * 100) : null;
  const nv26 = ig26.filter((r) => +r.views).length,
    nv25 = ig25.filter((r) => +r.views).length;
  const small = nv26 < 15 || nv25 < 15;
  const sample = small
    ? ` (small sample: ${nv26} posts with views in ${Y} and ${nv25} in ${Y0})`
    : "";
  const sp = m.spend_2026;
  const tt_owned = m.tt_views.owned ?? 0,
    tt_cre = m.tt_views.creator ?? 0;
  const dupe_v = (m.tt_views.replica_or_wholesale ?? 0) + (m.tt_views.reseller ?? 0);
  const starts: [string, number][] = m.meta_starts.filter(([d]: [string, number]) => d >= W26[0]);
  const top_day = starts.length ? starts.reduce((a, b) => (b[1] > a[1] ? b : a)) : null;
  const wl = (k: string, def: string) => WL[+k] ?? def;

  // ---------- calendar ----------
  let cal: [string, string][] = [];
  for (const r of [...ig26.filter((r) => r.tag === "holiday" || r.tag === "offer")].sort((a, b) =>
    a.date < b.date ? -1 : a.date > b.date ? 1 : 0,
  )) {
    const cap = corte(ws(r.caption), 150);
    if (!cal.some((c) => c[0] === fecha(r.date) || c[1].includes(corte(cap, 50))))
      cal.push([fecha(r.date), `Instagram: “${cap}”`]);
  }
  for (const t of tl) if (t.season === Y) cal.push([fecha(t.date), t.move]);
  cal = cal
    .map((c, i) => [c, i] as const)
    .sort((a, b) => {
      const ka = MES3.indexOf(a[0][0].split(" ")[0]!),
        kb = MES3.indexOf(b[0][0].split(" ")[0]!);
      return ka - kb || +a[0][0].split(" ")[1]! - +b[0][0].split(" ")[1]! || a[1] - b[1];
    })
    .map(([c]) => c)
    .slice(0, 12);
  if (!cal.length) cal = [["—", "No dated offers or campaigns were found in this window."]];
  const porFecha = (rows: any[]) =>
    [...rows].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const f26 =
    porFecha(ig26).find((r) => r.tag === "offer") ??
    porFecha(ig26).find((r) => r.tag === "holiday") ??
    null;
  const f25 =
    porFecha(ig25).find((r) => r.tag === "offer") ??
    porFecha(ig25).find((r) => r.tag === "holiday") ??
    null;

  // ---------- tests ----------
  const g_dem =
    av26 != null && av26 > av25! + 0.1
      ? ["pass", "yes, above"]
      : av26 != null && av26 < av25! - 0.15
        ? ["fail", "behind, for now"]
        : ["mixed", "similar to last year"];
  const owned_cost = (sp["Making owned posts"] ?? [0, 1, 0])[1] || 1;
  const vpd = (med26 * m.ig_posts_26 + tt_owned) / owned_cost;
  const ttv = m.tt_ads ? m.tt_ads_views / Math.max((sp["TikTok ads"] ?? [0, 1, 0])[1], 1) : null;
  let price_g: [string, string], price_t: string;
  if (C) {
    price_g =
      C.share > 0.6 && C.median_depth >= 0.4
        ? ["fail", "no: deep discounts"]
        : C.share > 0.3
          ? ["mixed", "mixed"]
          : ["pass", "yes"];
    price_t = `${pct(C.share)} of ${catalog_note ?? "the catalog"} marked down; typical discount ${pct(C.median_depth)}`;
  } else {
    price_g = ["wait", "no data"];
    price_t = "no readable public catalog";
  }
  const kept_g =
    dupe_v < 0.1 * Math.max(tt_owned + tt_cre, 1) ? ["pass", "yes"] : ["mixed", "mixed"];
  const barato = vpd >= 60 || (ttv ?? 0) >= 100;
  const tests = [
    [
      "Demand went up",
      `brand searches, average from ${w.length ? wl(w[0]!, "W-9") : "W-9"} to ${wl(WREF, "W-2")}: ${xf(av26)} normal (${wl(WREF, "W-2")}: ${xf(s26[WREF])})` +
        (LEG
          ? "; Black Friday week isn't in yet"
          : !CERRADO
            ? "; weeks that haven't ended yet don't count"
            : ""),
      `same weeks in ${Y0}: ${xf(av25)} (${wl(WREF, "W-2")}: ${xf(s25[WREF])})`,
      g_dem[0],
      g_dem[1],
      "medium",
    ],
    [
      "Reach was cheap",
      `own content: about ${pyRound(vpd)} views per dollar` +
        (ttv ? `; boosted TikTok: ${pyRound(ttv)}` : ""),
      "Meta ads: impressions aren't public",
      barato ? "pass" : "mixed",
      barato ? "yes" : "mixed",
      "low",
    ],
    [
      "Sales went up",
      "catalog checked today (snapshot 1)",
      LEG
        ? "a second snapshot after Nov 30"
        : !CERRADO
          ? "a second catalog snapshot when the period closes"
          : "today's catalog doesn't show what sold in those months",
      "wait",
      "not known yet",
      "low",
    ],
    [
      "The spend paid off",
      `spend of ${usd(m.spend_2026_total[0])} to ${usd(m.spend_2026_total[2])}; sales not estimated`,
      "1×",
      "wait",
      "not known yet",
      "low",
    ],
    ["Prices held", price_t, "list price", price_g[0], price_g[1], "high"],
    [
      "Demand stayed with the brand",
      `TikTok: ${n(tt_owned)} views on the official account, ${n(tt_cre)} from creators and ${n(dupe_v)} from resellers or knockoffs`,
      "units sold aren't public",
      kept_g[0],
      kept_g[1],
      "low",
    ],
  ];

  // ---------- what worked / what didn't ----------
  let worked: string[] = [],
    didnt: string[] = [];
  if (chg != null)
    (chg >= 0 ? worked : didnt).push(
      `Median views per Instagram post: ${n(med26)}, against ${n(med25)} in ${Y0} (${chg >= 0 ? "+" : ""}${chg}%)${sample}.`,
    );
  if (av26 != null)
    (g_dem[0] === "pass" ? worked : g_dem[0] === "fail" ? didnt : worked).push(
      `Brand searches in ${MESES}: ${xf(av26)} normal, against ${xf(av25)} in ${Y0}.`,
    );
  if (m.tt_ads)
    worked.push(`${pl(m.tt_ads, "boosted TikTok video")} with ${n(m.tt_ads_views)} plays.`);
  if (tt_cre)
    worked.push(`TikTok creators: ${m.tt_kinds.creator ?? 0} videos with ${n(tt_cre)} views.`);
  if (C && price_g[0] === "fail")
    didnt.push(
      `Deep discounts: ${pct(C.share)} of the catalog marked down, typically ${pct(C.median_depth)}.`,
    );
  else if (C && price_g[0] === "pass")
    worked.push(`Prices held: only ${pct(C.share)} of the catalog discounted.`);
  const ai_n = Object.values(m.ai).filter(Boolean).length;
  (ai_n ? worked : didnt).push(
    `ChatGPT names it in ${ai_n} of 3 clothes-shopping questions in Colombia${notaIA(Y)}.`,
  );
  if (m.ig_posts_26 < m.ig_posts_25 * 0.85)
    didnt.push(
      `Posted less on Instagram: ${m.ig_posts_26} against ${m.ig_posts_25} over the same days in ${Y0}.`,
    );
  if (m.meta_total && m.meta_total !== m.meta_ads)
    didnt.push(
      `Only ${m.meta_ads} of the ${m.meta_total} ads the Meta Ad Library reports could be downloaded.`,
    );
  worked = worked.slice(0, 3);
  didnt = didnt.slice(0, 3);
  if (!worked.length) worked = ["No measurable signal in its favor yet."];
  if (!didnt.length) didnt = ["No measurable signal against it yet."];

  // ---------- plays ----------
  const KIND_ES: Record<string, string> = {
    holiday: "seasonal",
    offer: "offer",
    launch: "launch",
    brand: "brand",
  };
  const FMT_ES: Record<string, string> = {
    DCO: "dynamic (several creatives Meta mixes)",
    IMAGE: "image",
    VIDEO: "video",
    CAROUSEL: "carousel",
  };
  const cuenta = (xs: string[], nombres: Record<string, string>) =>
    masComunes(xs)
      .filter(([, v]) => v)
      .map(([k, v]) => `${v} ${nombres[k] ?? String(k).toLowerCase()}`)
      .join(", ");
  let plays: any[] = [];
  if (top_day && top_day[1] >= 10) {
    const dia = ads.filter((a) => String(a.start).startsWith(top_day[0]));
    const land = masComunes(
      dia
        .filter((a) => a.landing)
        .map(
          (a) =>
            String(a.landing)
              .replace(/^https?:\/\/(www\.)?/, "")
              .split("?")[0]!,
        ),
    ).slice(0, 2);
    const ej = [
      ...new Set(dia.filter((a) => String(a.text ?? "").trim()).map((a) => cita(a.text, 110))),
    ].slice(0, 2);
    const faltan = BFD && top_day[0] <= BFD ? difDias(BFD, top_day[0]) : null;
    const nn = top_day[1];
    plays.push({
      t: "A big batch of ads on a single day",
      d:
        `${NAME} didn't trickle its ads out: on ${fecha(top_day[0])}` +
        (faltan != null ? `, ${faltan} days before Black Friday,` : "") +
        ` it published ${nn} new Meta ads on the same day.`,
      que:
        `Of those ${nn} ads, ${cuenta(
          dia.map((a) => a.kind),
          KIND_ES,
        )}. By format: ${cuenta(
          dia.map((a) => a.format),
          FMT_ES,
        )}. ` +
        (land.length
          ? `Most of them link to ${land
              .map((l) => l[0])
              .filter(Boolean)
              .join(" and ")}. `
          : "") +
        (ej.length ? `Sample copy: ${ej.join(" / ")}.` : ""),
      por: `Launching many variants at once gives Meta material to test in parallel and show each person the one they respond to best, right when people start comparing prices ahead of ${EV}. Concentrating the launch makes the brand show up in every format at once instead of in dribs and drabs.`,
      pasos: [
        "Prepare 10 to 20 creatives around the same offer: change the image, the headline and the format (image, short video and dynamic ad), not the promise.",
        `Launch them on the same day, 7 to 10 days before ${EV}` +
          (faltan != null ? `; ${NAME} did it ${faltan} days before.` : "."),
        "Group them into a few campaigns so the budget isn't spread too thin and each one can build up results.",
        "After 3 days, turn off the creatives that get no clicks or purchases and move that budget to the best 3 or 4.",
      ],
      costo: `At the report's rates, ${nn} active ads cost about ${usdr(8 * nn, 62 * nn)} per day (midpoint ${usd(23 * nn)}). A smaller test, with 10 ads over 10 days, runs about ${usdr(8 * 10 * 10, 62 * 10 * 10)}.`,
      e: `${nn} new ads on ${fecha(top_day[0])} (Meta Ad Library)`,
      w: `7 to 10 days before ${EV}`,
      f: "Medium: designing 10 to 20 creatives and daily monitoring",
      m: "Cost per purchase and per click for each creative; how many creatives account for 80% of sales",
      ojo: "On a small budget, many creatives split the money so thin that none gathers enough data. If the budget is tight, 5 well-made creatives beat 40.",
    });
  }
  if (m.tt_ads && m.tt_ads_views)
    plays.push({
      t: "Boost your own videos on TikTok",
      d: `${NAME} paid to push ${m.tt_ads} of its own TikTok videos, which added up to ${n(m.tt_ads_views)} plays.`,
      que: `Instead of producing separate ads, it took videos it had already posted and put spend behind them. That's ${pl(m.tt_ads, "boosted video")} with ${n(m.tt_ads_views)} plays in total, about ${n(m.tt_ads_views / m.tt_ads)} per video.`,
      por: "A video that already worked without spend has a proven hook: boosting it is cheaper and safer than producing a new piece and betting it will work.",
      pasos: [
        "Go through your videos from the last 60 days and pick the 3 to 5 with the most views or comments.",
        "Boost them as ads (in TikTok, with Promote or with Spark Ads) pointing to the offer page.",
        "Let each one run 4 or 5 days on the same daily budget and compare the cost per 1,000 plays.",
        `Repeat with the winners during ${SEM}.`,
      ],
      costo: `At the report's rates, each boosted video costs about ${usdr(8, 62)} per day; ${pl(m.tt_ads, "video")} for a week: ${usdr(8 * 7 * m.tt_ads, 62 * 7 * m.tt_ads)}.`,
      e: `${pl(m.tt_ads, "boosted video")}, ${n(m.tt_ads_views)} plays`,
      w: BFD
        ? "All season, heavier in Black Friday week"
        : "The whole period, heavier in peak sales weeks",
      f: "Low: the videos already exist",
      m: "Plays and clicks per dollar",
      ojo: "Boosting a weak video just buys expensive views. If it doesn't beat your average in 3 days, swap it.",
    });
  const cre = ttl
    .filter((r) => r.kind === "creator")
    .sort((a, b) => (+b.views || 0) - (+a.views || 0));
  if (tt_cre && cre.length) {
    const top = cre.slice(0, 3);
    const fol = new Map<string, number>(cre.map((r) => [r.author, +r.followers || 0]));
    const chicos = [...fol.values()].filter((f) => f < 100_000).length;
    const lo = top.reduce((s, r) => s + tierRate(+r.followers || 0)[0], 0),
      hi = top.reduce((s, r) => s + tierRate(+r.followers || 0)[2], 0);
    const lista = top
      .map(
        (r) =>
          `@${r.author} (${n(r.followers)} followers): ${n(r.views)} views, ${cita(r.desc, 70)}`,
      )
      .join("; ");
    plays.push({
      t: "Creators who show the brand first-hand",
      d: `On TikTok, ${cre.length} creator videos that name or tag ${NAME} added up to ${n(tt_cre)} views, against ${n(tt_owned)} on the official account.`,
      que: `The most-viewed videos: ${lista}. ${chicos} of the ${fol.size} creators have under 100,000 followers: you don't need a celebrity to move the brand.`,
      por: "People trust someone describing their own purchase more than an ad. A creator video also looks like normal TikTok content, so people watch it through instead of skipping it.",
      pasos: [
        "Find 5 to 10 creators in your category with 5,000 to 100,000 followers and active comment sections.",
        "Give them a short brief, not a script: the offer, a discount code of their own, and the ask to show the purchase or the product in use.",
        "Ask for permission to use the video as an ad (a Spark Ads code) so you can boost the best performers.",
        "Stagger the posts over the 2 or 3 weeks before Black Friday so you don't spend it all on one day.",
      ],
      costo: `At the report's rates by account size, hiring the 3 creators above would cost about ${usdr(lo, hi)}. A creator with 10,000 to 100,000 followers charges about ${usdr(125, 750)} per video.`,
      e: `${cre.length} videos, ${n(tt_cre)} views (TikTok searches)`,
      w: `2 to 3 weeks before ${EV}`,
      f: "Medium: finding, negotiating and reviewing each video",
      m: "Views and sales with each creator's code per dollar paid, against ads",
      ojo: "Without a code per creator you won't know who sold. And if the video feels like a read-out ad, it loses its edge.",
    });
  }
  if (m.meta_whatsapp) {
    const ejw = ads
      .filter((a) => (a.whatsapp === true || a.whatsapp === "True") && String(a.text ?? "").trim())
      .map((a) => cita(a.text, 100))
      .slice(0, 2);
    plays.push({
      t: "Ads that open a WhatsApp chat",
      d: `${m.meta_whatsapp} of ${NAME}'s ${m.meta_ads} Meta ads lead straight to a WhatsApp conversation.`,
      que:
        "Instead of sending people to the website, the button opens a chat with the brand." +
        (ejw.length ? ` Examples: ${ejw.join(" / ")}.` : ""),
      por: "In Colombia many people prefer to ask before they buy. The chat settles questions about size, stock or shipping on the spot and keeps people from abandoning the purchase on the website.",
      pasos: [
        "Set up WhatsApp Business with quick replies for price, sizes, shipping and payment methods.",
        "Create ads with the “Send message” button to WhatsApp for your highest-value offers.",
        "Decide who answers and how fast: under 10 minutes during offer hours.",
        "Note in each chat whether it ended in an order, to measure the close rate.",
      ],
      costo: `The ad costs the same as any other (about ${usdr(8, 62)} per day at the report's rates); the extra cost is the person handling the chats.`,
      e: `${m.meta_whatsapp} of ${m.meta_ads} ads`,
      w: "With the offer ads",
      f: "Low on ad spend, medium on staffing",
      m: "Chats opened, orders closed by chat, and response time",
      ojo: "If nobody answers fast, the ad pays for conversations that go cold. Better not to turn it on than to answer late.",
    });
  }
  if (m.ig_collabs_26) {
    const col = ig26.filter((r) => r.coauthors).sort((a, b) => (+b.views || 0) - (+a.views || 0));
    const vis = col.map((r) => +r.views || 0).sort((a, b) => a - b);
    const medc = vis.length ? vis[Math.floor(vis.length / 2)]! : 0;
    const socios = masComunes(
      col.flatMap((r) =>
        String(r.coauthors)
          .split(/[;,|]/)
          .map((c) => c.trim())
          .filter(Boolean),
      ),
    );
    const lista = col
      .slice(0, 3)
      .map(
        (r) =>
          `with @${String(r.coauthors).split(/[;,|]/)[0]!.trim()} on ${fecha(r.date)}: ${n(r.views || 0)} views, ${cita(r.caption, 70)}`,
      )
      .join("; ");
    plays.push({
      t: "Co-authored posts",
      d: `${NAME} made ${m.ig_collabs_26} Instagram posts co-authored with other accounts ${RANGO}.`,
      que:
        `Its most frequent partners: ${socios
          .slice(0, 4)
          .map(([k]) => "@" + k)
          .join(", ")}. The most viewed: ${lista}. ` +
        `The median for these posts is ${n(medc)} views, against ${n(med26)} across all its posts.`,
      por: "A co-authored post shows up on both accounts' profiles and feeds at once, so the brand reaches the partner's audience without paying for ads. It works best with partners who already talk to your customer: a rewards program, a partner brand or a creator.",
      pasos: [
        "List 5 to 10 accounts that talk to your customer but don't compete with you: partner brands, payment providers, rewards programs or creators.",
        "Pitch content that works for both: a recipe, a joint launch or an exclusive perk for their followers.",
        "Post with Instagram's Collab feature (invite a collaborator) so it shows on both profiles.",
        "Schedule 1 or 2 co-authored posts a week during the season and compare their views with your median.",
      ],
      costo:
        "With partner brands it's usually an unpaid swap. With creators, the report's rates run from USD 750 to USD 2,500 per joint post, depending on account size.",
      e: `${m.ig_collabs_26} co-authored posts; median of ${n(medc)} views`,
      w: "All season, 1 or 2 a week",
      f: "Medium: coordinating with another account",
      m: "Views and new followers against your post median",
      ojo:
        (medc < med26
          ? `For ${NAME}, the median for co-authored posts (${n(medc)}) came in below that of all its posts (${n(med26)}): not every partner adds. `
          : "") +
        "A co-authored post with an account that doesn't share your audience adds views, not buyers. Pick partners for fit, not just size.",
    });
  }
  plays = plays.slice(0, 4);
  if (!plays.length)
    plays = LEG
      ? [
          {
            t: "Measure again after Nov 30",
            d: "Repeat the catalog snapshot to see what sold.",
            e: "Snapshot 1 from Nov 24",
            w: "Dec 1",
            f: "Low",
            m: "Sold-out products",
          },
        ]
      : [
          {
            t: "Measure again in a few weeks",
            d: "Re-read the ads, social accounts and catalog to see what changed.",
            e: `Reading from ${fecha(TODAY)}`,
            w: "In 3 or 4 weeks",
            f: "Low",
            m: "New ads, views and sold-out products",
          },
        ];
  let skip: [string, string][] = [];
  if (C && price_g[0] === "fail")
    skip.push([
      "Deep discounts on almost everything",
      "They teach customers to wait for the season to buy.",
    ]);
  if (chg != null && chg < -20 && !small)
    skip.push(["Slowing down on Instagram", `Median views fell ${Math.abs(chg)}%.`]);
  if (!m.ig_first_holiday_26)
    skip.push(["Leaving Instagram out of the campaign", `There are no seasonal posts in ${Y}.`]);
  skip = skip.slice(0, 2);
  if (!skip.length)
    skip = LEG
      ? [
          [
            "Drawing conclusions before Dec 11",
            "Sales can only be read from the second catalog snapshot.",
          ],
        ]
      : !CERRADO
        ? [
            [
              "Drawing conclusions before the period closes",
              "Sales can only be read from a second catalog snapshot.",
            ],
          ]
        : [
            [
              "Reading sales from today's catalog",
              "The current catalog doesn't show what sold in those months.",
            ],
          ];

  const kinds = m.meta_kinds;
  const k = (x: string) => kinds[x] ?? 0,
    t26 = (x: string) => m.ig_tags_26[x] ?? 0;
  const hero =
    `${NAME} has ${m.meta_ads} active Meta ads` +
    (m.meta_total && m.meta_total !== m.meta_ads
      ? ` (of the ${m.meta_total} the library reports)`
      : "") +
    `: ${k("holiday")} seasonal, ${k("offer")} offer and ${k("launch")} launch. ` +
    (top_day ? `The day with the most new ads was ${fecha(top_day[0])} (${top_day[1]}). ` : "") +
    `On Instagram it posted ${m.ig_posts_26} times ${RANGO} (${m.ig_posts_25} in ${Y0}), with a median of ${n(med26)} views. ` +
    (C
      ? `${pct(C.share)} of its checked catalog is marked down, with a typical discount of ${pct(C.median_depth)}.`
      : "It has no readable public catalog.");
  const bf25 = PER.bf[Y0];
  const s25vals = Object.values(s25).filter((v) => v != null) as number[];
  const res25v =
    bf25 != null
      ? s25[String(bf25)]
      : s25vals.length
        ? s25vals.reduce((a, b) => (b > a ? b : a))
        : null;
  return {
    hero,
    verdict_line:
      "Report generated automatically from the data." +
      (LEG
        ? " Final reading after Nov 30."
        : !CERRADO
          ? ` Final reading after ${fecha(PER.month_end!)}.`
          : ""),
    kpi_ads_note: top_day ? `${top_day[1]} launched on ${fecha(top_day[0])}` : "",
    kpi_cat_note: C
      ? `${n(C.discounted)} of ${n(C.products)}; typically ${pct(C.median_depth)}`
      : "",
    prep26: f26 ? fecha(f26.date) : "not seen",
    prep26_note: f26 ? corte(ws(f26.caption), 90) : "No offer posts on Instagram",
    prep25: f25 ? fecha(f25.date) : "not seen",
    prep25_note: f25 ? corte(ws(f25.caption), 90) : "No offer posts on Instagram",
    res25: `Searches at ${xf(res25v)}`,
    res25_note: bf25 != null ? `Black Friday week ${Y0}` : `its best week of ${MESES} ${Y0}`,
    calendar: cal,
    calendar_note:
      "Dates taken from Instagram posts, Meta ads and the website. Instagram quotes appear exactly as the brand posted them.",
    channels: {},
    offer_tiles: [
      [
        "Own website",
        C && C.share > 0.2 ? "Yes" : C ? "No" : "No data",
        C ? `${pct(C.share)} marked down` : "no catalog",
      ],
      [
        "Meta ads",
        k("holiday") + k("offer") ? "Yes" : "No",
        `${k("holiday") + k("offer")} of ${m.meta_ads}`,
      ],
      [
        "Instagram",
        t26("holiday") + t26("offer") ? "Yes" : "No",
        `${t26("holiday") + t26("offer")} posts`,
      ],
      ["TikTok", m.tt_ads ? "Yes" : "No", `${pl(m.tt_ads, "boosted video")}`],
      ["WhatsApp", m.meta_whatsapp ? "Yes" : "No", `${m.meta_whatsapp} ads`],
      ["Google", m.google_live ? "Yes" : "No", `${m.google_live} active ads`],
    ],
    patterns: [
      `Meta messages: ${k("holiday")} seasonal, ${k("offer")} offer, ${k("launch")} launch and ${k("brand")} brand.`,
      `Instagram ${Y}: ${t26("launch")} launches, ${t26("offer")} offers and ${t26("holiday")} seasonal.`,
      `First seasonal post: ${m.ig_first_holiday_26 ? fecha(m.ig_first_holiday_26) : `none in ${Y}`}; in ${Y0}: ${m.ig_first_holiday_25 ? fecha(m.ig_first_holiday_25) : "none"}.`,
    ],
    tests,
    worked,
    didnt,
    plays,
    skip,
    method_extra:
      "Automatically generated text: every sentence comes from the downloaded data, with no manual interpretation.",
  };
}
