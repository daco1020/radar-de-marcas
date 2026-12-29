// Guarda métricas, narrativa y HTML del motor sobre los datos locales de un informe, para comparar antes y después
// de un cambio. Uso: bun scripts/instantanea.ts <carpeta del informe> <clave> <carpeta de salida>
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "fs";
import { join } from "path";
import type { Almacen } from "../src/motor/almacen";
import { calcular } from "../src/motor/calculo";
import { armarInforme } from "../src/motor/informe";
import { narrativa } from "../src/motor/narrativa";
import { ventana } from "../src/motor/periodo";

const [dir, key, salida] = process.argv.slice(2) as [string, string, string];
const cfg = JSON.parse(readFileSync(join(dir, "..", "_multi", "brands.json"), "utf8"))[key];
const A: Almacen = {
  async leer(n: string) {
    const p = join(dir, n);
    return existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : null;
  },
  async escribir() {},
  async listar(pref: string) {
    const [d, f] = pref.split("/");
    return readdirSync(join(dir, d!))
      .filter((x) => x.startsWith(f!) && x.endsWith(".json"))
      .sort()
      .map((x) => `${d}/${x}`);
  },
};
function csv(p: string) {
  if (!existsSync(p)) return null;
  const [h, ...ls] = readFileSync(p, "utf8").trim().split(/\r?\n/);
  const ks = h!.split(",");
  return ls.map((l) => Object.fromEntries(l.split(",").map((v, i) => [ks[i], v])));
}
const PER = ventana(cfg.period ?? "oct-nov-2026", cfg.read_date ?? "2026-11-24");
const r = await calcular(
  A,
  { key, name: cfg.name, domain: cfg.domain, ig: cfg.ig, tt: cfg.tt, name_rx: cfg.name_rx },
  PER,
  csv(join(dir, "data/search_weekly.csv")),
);
const N = narrativa({
  name: cfg.name,
  catalog_note: cfg.catalog_note,
  m: r.metrics,
  ig: r.ig_owned,
  tl: r.timeline,
  ads: r.meta_ads,
  ttl: r.tiktok_labeled,
  PER,
});
const PK = JSON.parse(readFileSync(join(dir, "data/img_picks.json"), "utf8"));
const html = armarInforme({
  CFG: { name: cfg.name, ig: cfg.ig, tt: cfg.tt, catalog_note: cfg.catalog_note },
  PER,
  M: r.metrics,
  N,
  PK,
  vol: r.volume_weekly,
  spend: r.spend_weekly,
  timeline: r.timeline,
  ads: r.meta_ads,
  tta: r.tiktok_ads,
  tt: r.tiktok_labeled,
  ig: r.ig_owned,
  img: (n) => n,
});
mkdirSync(salida, { recursive: true });
writeFileSync(join(salida, `${key}.json`), JSON.stringify({ PER, r, N }, null, 1));
writeFileSync(join(salida, `${key}.html`), html);
console.log("ok", key, PER.period, html.length);
