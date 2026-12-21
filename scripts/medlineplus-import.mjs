/* Imports MedlinePlus health topic summaries into the app bundle (owner-approved 2026-12-21; lib/medlineplus.js).

   Run it where medlineplus.gov can be reached, then commit src/lib/medlineplusData.js:
     node scripts/medlineplus-import.mjs                  finds the newest health topics XML on https://medlineplus.gov/xml.html
     node scripts/medlineplus-import.mjs --url <xml url>  a given XML file (https://medlineplus.gov/... only)
     node scripts/medlineplus-import.mjs --file <path>    an XML file already downloaded (e.g. mplus_topics_YYYY-MM-DD.xml)
     add --dry-run to print what would be written
   Behind a proxy (HTTPS_PROXY / https_proxy set) the download goes through curl, which honours it (Node's own fetch does
   not); with no proxy set it uses fetch and falls back to curl. If both fail, download the XML in a browser or with curl
   and pass it with --file.

   It runs only here, at build time. The app never downloads anything from MedlinePlus: the summaries ship in the bundle.

   What it takes, per topic in lib/medlineplus.js MEDLINE_WANTED (first title that matches an English <health-topic>):
   the NLM title, the page address (https://medlineplus.gov only), the date (the topic's own last-updated attribute when
   the XML has one, else the XML file's generation date, labelled "Text as of"), the summary's closing attribution line
   (e.g. "NIH: National Heart, Lung, and Blood Institute") and the <full-summary> as blocks: "## " headings, paragraphs and
   "• " list items, word for word (tags out; inline tags leave no space, so "<a>period</a>." stays "period.").

   Trimming keeps whole units only: a heading always comes with what follows it, a sentence ending ":" always with its
   whole list, and the summary stops before a lead-in whose list could not be read (a table, say) rather than end on it.
   Units are added up to about 1,500 characters (the first unit always). When anything was left out the sheet says
   "Shortened here. The full topic is on MedlinePlus.gov."

   A topic is skipped, and every wanted topic that isn't imported is named in the output with the reason, when no title
   matches, its address isn't on medlineplus.gov, its text carries a copyright or A.D.A.M./ASHP mark (only NLM's public-
   domain summaries may ship) or a statement the app must never make (lib/medlineplus.js medlineBanned). */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { MEDLINE_WANTED, MEDLINE_NOT_PD, medlineBanned, medlineUrlOk } from "../src/lib/medlineplus.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const OUT_FILE = path.join(ROOT, "src", "lib", "medlineplusData.js");
const INDEX_URL = "https://medlineplus.gov/xml.html";
export const MAX_BLOCKS = 16;
export const MAX_CHARS = 1500;

const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
export const decode = (s) => String(s)
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/&([a-z]+);/gi, (m, n) => (n.toLowerCase() in ENT ? ENT[n.toLowerCase()] : m));
const attrs = (s) => Object.fromEntries([...String(s).matchAll(/([\w:-]+)="([^"]*)"/g)].map((m) => [m[1], decode(m[2])]));
/** "MM/DD/YYYY ..." or "YYYY-MM-DD" → "YYYY-MM-DD", else null. */
export function isoDate(s) {
  const v = String(s || "").trim();
  let m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(v);
  if (m) return `${m[3]}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}`;
  m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
}

const INLINE = /<\/?(a|strong|b|em|i|u|span|sup|sub|abbr|cite|code|small|mark)\b[^>]*>/gi;
/** Visible text of an HTML fragment: inline tags out with no space, other tags as a space, spaces folded. */
export const htmlText = (s) => decode(String(s).replace(INLINE, "").replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

/** The summary HTML → blocks in document order: "## " headings, paragraphs, "• " list items. A list item's own nested
    list follows it as "◦ " sub-items. */
export function summaryBlocks(html) {
  const h = decode(String(html || "")); // the XML escapes the summary's HTML once
  const out = [];
  // one token at a time: a heading, a paragraph, or a top-level list item (to its matching </li>, nested lists included)
  const re = /<(h[1-6])\b[^>]*>([\s\S]*?)<\/\1>|<p\b[^>]*>([\s\S]*?)<\/p>|<li\b[^>]*>/gi;
  let m;
  while ((m = re.exec(h))) {
    if (m[1]) { const t = htmlText(m[2]); if (t) out.push(`## ${t}`); continue; }
    if (m[3] != null) { const t = htmlText(m[3]); if (t) out.push(t); continue; }
    // a list item: find its matching </li>
    let depth = 1, i = re.lastIndex;
    const tag = /<(\/?)li\b[^>]*>/gi;
    tag.lastIndex = i;
    let t;
    while (depth && (t = tag.exec(h))) depth += t[1] ? -1 : 1;
    const end = t ? t.index : h.length;
    const inner = h.slice(i, end);
    // a nested list stays a list: its items follow as "◦ " sub-items of this one
    const nested = /<(ul|ol)\b[\s\S]*$/i.exec(inner);
    const text = htmlText(nested ? inner.slice(0, nested.index) : inner);
    if (text) out.push(`• ${text}`);
    if (nested) for (const sub of nested[0].matchAll(/<li\b[^>]*>([\s\S]*?)(?=<li\b|<\/ul>|<\/ol>|$)/gi)) { const st = htmlText(sub[1]); if (st) out.push(`◦ ${st}`); }
    re.lastIndex = t ? tag.lastIndex : h.length;
  }
  if (!out.length) { const t = htmlText(h); if (t) out.push(t); }
  return out;
}

/* The closing source line NLM puts under many summaries ("NIH: National Institute of …"): short, "Agency: name", no full stop. */
const ATTRIBUTION = /^(NIH|CDC|FDA|HHS|NLM|AHRQ|CMS|HRSA|SAMHSA|USDA|EPA|NCI|NIA|OWH|[A-Z][A-Za-z.&' ]{1,60}):\s[^.]{3,100}$/;
/** blocks → { blocks, by }: the attribution line taken off the end, if there is one. */
export function splitAttribution(blocks) {
  const last = blocks[blocks.length - 1];
  return last && !/^(## |• |◦ )/.test(last) && ATTRIBUTION.test(last) ? { blocks: blocks.slice(0, -1), by: last } : { blocks, by: null };
}

/** Blocks → units that are only ever kept or dropped whole: a heading with the unit after it; a ":" lead-in with all of its
    list items. A lead-in with no list after it (its list couldn't be read) is a broken unit: the summary stops there. */
export function units(blocks) {
  const out = [];
  let i = 0;
  const li = (b) => b.startsWith("• ") || b.startsWith("◦ ");
  const one = () => {
    const b = blocks[i];
    if (li(b)) { const u = []; while (i < blocks.length && li(blocks[i])) u.push(blocks[i++]); return { blocks: u }; }
    i++;
    if (/:$/.test(b)) {
      if (!(i < blocks.length && li(blocks[i]))) return { blocks: [b], broken: true };
      const u = [b]; while (i < blocks.length && li(blocks[i])) u.push(blocks[i++]);
      return { blocks: u };
    }
    return { blocks: [b] };
  };
  while (i < blocks.length) {
    if (blocks[i].startsWith("## ")) {
      const head = blocks[i++];
      if (i >= blocks.length || blocks[i].startsWith("## ")) { out.push({ blocks: [head], broken: true }); continue; }
      const u = one();
      out.push({ blocks: [head, ...u.blocks], broken: u.broken });
    } else out.push(one());
  }
  return out;
}

/** Blocks cut between whole units, never on a broken one; at most MAX_BLOCKS blocks and about MAX_CHARS (the first unit always). */
export function trimBlocks(blocks) {
  const us = units(blocks);
  const out = [];
  let n = 0;
  for (const u of us) {
    if (u.broken) break;
    const len = u.blocks.join("").length;
    if (out.length && (n + len > MAX_CHARS || out.length + u.blocks.length > MAX_BLOCKS)) break;
    out.push(...u.blocks); n += len;
  }
  return { blocks: out, trimmed: out.length < blocks.length };
}

/** The XML text → { date, topics: [{ title, url, language, attrs, summaryHtml }] }. */
export function parseTopicsXml(xml) {
  const root = /<health-topics\b([^>]*)>/.exec(xml);
  const date = root ? isoDate(attrs(root[1])["date-generated"]) : null;
  const topics = [];
  for (const m of xml.matchAll(/<health-topic\b([^>]*)>([\s\S]*?)<\/health-topic>/g)) {
    const a = attrs(m[1]);
    const fs_ = /<full-summary>([\s\S]*?)<\/full-summary>/.exec(m[2]);
    topics.push({ title: a.title || "", url: a.url || "", language: a.language || "", attrs: a, summaryHtml: fs_ ? fs_[1] : "" });
  }
  return { date, topics };
}

const UPDATED_ATTRS = ["date-updated", "date-modified", "date-last-updated", "last-updated", "date-reviewed"];

/** Parsed XML → { topics (app shape), skipped: [{ id, why }] } (every wanted topic is in one or the other). */
export function pickTopics(parsed, wanted = MEDLINE_WANTED) {
  const english = parsed.topics.filter((t) => /^english$/i.test(t.language || "English"));
  const topics = [], skipped = [];
  for (const w of wanted) {
    const hit = w.titles.map((title) => english.find((t) => t.title.toLowerCase() === title.toLowerCase())).find(Boolean);
    if (!hit) { skipped.push({ id: w.id, why: `no English health topic titled ${w.titles.map((t) => `"${t}"`).join(" or ")}` }); continue; }
    if (!medlineUrlOk(hit.url)) { skipped.push({ id: w.id, why: `address not on https://medlineplus.gov: ${hit.url}` }); continue; }
    const { blocks: all, by } = splitAttribution(summaryBlocks(hit.summaryHtml));
    if (!all.length) { skipped.push({ id: w.id, why: "empty summary" }); continue; }
    if (MEDLINE_NOT_PD.test([hit.title, ...all].join(" ")) || MEDLINE_NOT_PD.test(hit.summaryHtml)) { skipped.push({ id: w.id, why: "carries a copyright, A.D.A.M. or ASHP mark" }); continue; }
    const { blocks, trimmed } = trimBlocks(all);
    const bad = medlineBanned(blocks.join(" "));
    if (bad) { skipped.push({ id: w.id, why: `contains wording the app must never show: "${bad}"` }); continue; }
    const own = UPDATED_ATTRS.map((k) => isoDate(hit.attrs[k])).find(Boolean);
    const updated = own || parsed.date;
    if (!updated) { skipped.push({ id: w.id, why: "no date in the topic or the file" }); continue; }
    topics.push({ id: w.id, title: hit.title, url: new URL(hit.url).href, updated, dateLabel: own ? "Last updated" : "Text as of", by, trimmed, placeholder: false, summary: blocks });
  }
  return { topics, skipped };
}

/** The data module's source text. */
export function renderModule({ topics, xmlDate, xmlFile, importedAt }) {
  const j = (v) => JSON.stringify(v);
  const lines = [
    "/* GENERATED by scripts/medlineplus-import.mjs. Do not edit by hand: run the script again and commit the file it writes.",
    "",
    "   state \"imported\": the summaries below are the U.S. National Library of Medicine's own text from the MedlinePlus health",
    "   topics XML (public domain), kept in whole sections where long (\"## \" a heading, \"• \" a list item, \"◦ \" a sub-item). Shown with the credit,",
    "   page address and date by components/Learn.jsx (lib/medlineplus.js). */",
    "export const MEDLINEPLUS_IMPORT = Object.freeze({",
    "  state: \"imported\",",
    `  importedAt: ${j(importedAt)},`,
    `  xmlDate: ${j(xmlDate)},`,
    `  xmlFile: ${j(xmlFile)},`,
    "});",
    "",
    "const T = (o) => Object.freeze({ ...o, summary: Object.freeze(o.summary) });",
    "",
    "export const MEDLINEPLUS_TOPICS = Object.freeze([",
    ...topics.map((t) => `  T(${j({ id: t.id, title: t.title, url: t.url, updated: t.updated, dateLabel: t.dateLabel, by: t.by, trimmed: t.trimmed, placeholder: false, summary: t.summary })}),`),
    "]);",
    "",
  ];
  return lines.join("\n");
}

const PROXY = process.env.HTTPS_PROXY || process.env.https_proxy || "";
const TIP = "Tip: download the XML yourself (https://medlineplus.gov/xml.html → \"MedlinePlus Health Topic XML\", the uncompressed file) and run with --file <path>.";
const curl = (url) => execFileSync("curl", ["-fsSL", "--max-time", "300", "-A", "medlineplus-import (build script)", url], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
async function fetchText(url) {
  if (PROXY) return curl(url); // curl honours HTTPS_PROXY; Node's fetch does not
  try {
    const r = await fetch(url, { headers: { "User-Agent": "medlineplus-import (build script)" } });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.text();
  } catch (e) {
    try { return curl(url); } catch { throw new Error(`${url}: ${e.message} (fetch and curl both failed)`); }
  }
}

async function main(argv) {
  const arg = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
  let xml, xmlFile;
  if (arg("--file")) { xml = fs.readFileSync(arg("--file"), "utf8"); xmlFile = path.basename(arg("--file")); }
  else {
    try {
      let url = arg("--url");
      if (!url) {
        const html = await fetchText(INDEX_URL);
        const links = [...html.matchAll(/href="([^"]*mplus_topics_(\d{4}-\d{2}-\d{2})\.xml)"/g)].sort((a, b) => b[2].localeCompare(a[2]));
        if (!links.length) throw new Error(`no mplus_topics_YYYY-MM-DD.xml link found on ${INDEX_URL}`);
        url = new URL(links[0][1], INDEX_URL).href;
      }
      if (!medlineUrlOk(url)) throw new Error(`only https://medlineplus.gov addresses: ${url}`);
      xml = await fetchText(url); xmlFile = path.basename(new URL(url).pathname);
    } catch (e) { throw new Error(`${e.message}\n${TIP}`); }
  }
  const parsed = parseTopicsXml(xml);
  if (!parsed.topics.length) throw new Error("no <health-topic> elements found");
  const { topics, skipped } = pickTopics(parsed);
  console.error(`[medlineplus] ${xmlFile} (${parsed.date || "no date"}): ${parsed.topics.length} topics in the file`);
  for (const t of topics) console.error(`[medlineplus] imported ${t.id}: "${t.title}"${t.trimmed ? " (shortened)" : ""}`);
  for (const s of skipped) console.error(`[medlineplus] NOT imported ${s.id}: ${s.why}`);
  if (!topics.length) throw new Error("no topics matched; nothing written");
  const src = renderModule({ topics, xmlDate: parsed.date, xmlFile, importedAt: new Date().toISOString().slice(0, 10) });
  if (argv.includes("--dry-run")) { console.log(src); return; }
  fs.writeFileSync(OUT_FILE, src);
  console.error(`[medlineplus] wrote ${topics.length} of ${MEDLINE_WANTED.length} wanted topics to ${path.relative(ROOT, OUT_FILE)}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch((e) => { console.error(`[medlineplus] ${e.message}`); process.exit(1); });
}
