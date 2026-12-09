// Nodo Investigador compartido: corre en GitHub Actions y guarda data/knowledge.json (visible para todo el equipo).
// Usa solo fuentes públicas (Wikipedia). No inventa datos: si no hay resultado, no escribe nada.
import fs from "node:fs";
const FILE = "data/knowledge.json";
const hash32 = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(16) };
const kid = (type, key) => "K-" + hash32(type + "|" + key);
const clip = (s, n) => String(s || "").slice(0, n);

// Tomamos los temas directamente de js/nodes.js para mantener una sola lista.
const src = fs.readFileSync("js/nodes.js", "utf8");
const m = src.match(/const TOPICS=\[([\s\S]*?)\n\];/);
if (!m) { console.error("No se encontró TOPICS en js/nodes.js"); process.exit(1) }
const TOPICS = Function(`return [${m[1]}]`)();

let kb = {};
try { kb = Object.fromEntries(JSON.parse(fs.readFileSync(FILE, "utf8")).map(e => [e.id, e])) } catch {}

async function get(u) {
  const r = await fetch(u, { headers: { "User-Agent": "satelite-rf-gantt/1.0 (equipo RF; investigacion publica)" } });
  if (!r.ok) throw new Error(r.status + " " + u);
  return r.json();
}
async function wiki(q) {
  for (const lang of ["es", "en"]) {
    try {
      const j = await get(`https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&srlimit=3&format=json`);
      for (const h of (j.query?.search || [])) {
        const s = await get(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(String(h.title).replace(/ /g, "_"))}`);
        if (!s || s.type === "disambiguation" || !s.extract) continue;
        return { title: s.title || h.title, text: clip(s.extract, 1200), url: s.content_urls?.desktop?.page || `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(h.title)}` };
      }
    } catch (e) { console.warn("fallo", lang, q, e.message) }
  }
  return null;
}

let added = 0, updated = 0;
for (const t of TOPICS) {
  const id = kid("research", t.q), prev = kb[id];
  const stale = !prev || Date.now() - (prev.t || 0) > 7 * 864e5; // refresca cada 7 días
  if (!stale) continue;
  const r = await wiki(t.q);
  if (!r) continue;
  kb[id] = { id, type: "research", topic: t.q, title: clip(r.title, 200), text: r.text, url: r.url, conf: "enciclopedia", rel: "", group: t.dom, tasks: t.hint.slice(0, 6), by: "nodo Investigador (workflow)", t: Date.now(), v: ((prev && prev.v) || 0) + 1, sig: t.why };
  prev ? updated++ : added++;
  await new Promise(r => setTimeout(r, 400));
}
fs.writeFileSync(FILE, JSON.stringify(Object.values(kb), null, 1) + "\n");
console.log(`research: +${added} nuevas, ${updated} actualizadas, total ${Object.keys(kb).length}`);
