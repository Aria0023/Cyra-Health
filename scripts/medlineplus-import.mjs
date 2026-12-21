/* Imports MedlinePlus health topic summaries into the app bundle (owner-approved 2026-12-21; lib/medlineplus.js).

   Run it where medlineplus.gov can be reached, then commit src/lib/medlineplusData.js:
     node scripts/medlineplus-import.mjs                  finds the newest health topics XML on https://medlineplus.gov/xml.html
     node scripts/medlineplus-import.mjs --url <xml url>  a given XML file (https://medlineplus.gov/... only)
     node scripts/medlineplus-import.mjs --file <path>    an XML file already downloaded (e.g. mplus_topics_YYYY-MM-DD.xml)
     add --dry-run to print what would be written

   It runs only here, at build time. The app never downloads anything from MedlinePlus: the summaries ship in the bundle.

   What it takes, per topic in lib/medlineplus.js MEDLINE_WANTED (first title that matches an English <health-topic>):
   the NLM title, the page address (https://medlineplus.gov only), the date (the topic's own last-updated attribute when
   the XML has one, else the XML file's generation date, labelled "Text as of"), and the <full-summary>, cut at a
   paragraph boundary to at most 6 blocks and about 1,400 characters (the sheet then says it was shortened and links the
   full page). The text is otherwise kept word for word. A topic is skipped, and named in the output, when no title
   matches, its address isn't on medlineplus.gov, or its text carries a copyright or A.D.A.M./ASHP mark (only NLM's
   public-domain summaries may ship) or a statement the app must never make (MEDLINE_BANNED). */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MEDLINE_WANTED, MEDLINE_BANNED, MEDLINE_NOT_PD, medlineUrlOk } from "../src/lib/medlineplus.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const OUT_FILE = path.join(ROOT, "src", "lib", "medlineplusData.js");
const INDEX_URL = "https://medlineplus.gov/xml.html";
export const MAX_BLOCKS = 6;
export const MAX_CHARS = 1400;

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

/** The summary HTML → blocks: paragraphs as text, list items as "• text". Tags out, spaces folded. */
export function summaryBlocks(html) {
  const h = decode(String(html || "")); // the XML escapes the summary's HTML once
  const text = (s) => decode(s.replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
  const out = [];
  const re = /<(p|li|h[1-6])\b[^>]*>([\s\S]*?)<\/\1>/gi;
  let m;
  while ((m = re.exec(h))) { const t = text(m[2]); if (t) out.push(m[1].toLowerCase() === "li" ? `• ${t}` : t); }
  if (!out.length) { const t = text(h); if (t) out.push(t); }
  return out;
}

/** Blocks cut at a block boundary: at most MAX_BLOCKS and about MAX_CHARS (always at least the first block). */
export function trimBlocks(blocks) {
  const out = [];
  let n = 0;
  for (const b of blocks) {
    if (out.length >= MAX_BLOCKS || (out.length && n + b.length > MAX_CHARS)) break;
    out.push(b); n += b.length;
  }
  // never end on a sentence that introduces a list we cut off
  while (out.length > 1 && /:$/.test(out[out.length - 1]) && out.length < blocks.length) out.pop();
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

/** Parsed XML → { topics (app shape), skipped: [{ id, why }] }. */
export function pickTopics(parsed, wanted = MEDLINE_WANTED) {
  const english = parsed.topics.filter((t) => /^english$/i.test(t.language || "English"));
  const topics = [], skipped = [];
  for (const w of wanted) {
    const hit = w.titles.map((title) => english.find((t) => t.title.toLowerCase() === title.toLowerCase())).find(Boolean);
    if (!hit) { skipped.push({ id: w.id, why: `no English health topic titled ${w.titles.join(" / ")}` }); continue; }
    if (!medlineUrlOk(hit.url)) { skipped.push({ id: w.id, why: `address not on https://medlineplus.gov: ${hit.url}` }); continue; }
    const all = summaryBlocks(hit.summaryHtml);
    const joined = [hit.title, ...all].join(" ");
    if (!all.length) { skipped.push({ id: w.id, why: "empty summary" }); continue; }
    if (MEDLINE_NOT_PD.test(joined) || MEDLINE_NOT_PD.test(hit.summaryHtml)) { skipped.push({ id: w.id, why: "carries a copyright, A.D.A.M. or ASHP mark" }); continue; }
    const { blocks, trimmed } = trimBlocks(all);
    if (MEDLINE_BANNED.test(blocks.join(" "))) { skipped.push({ id: w.id, why: "contains wording the app must never show (MEDLINE_BANNED)" }); continue; }
    const own = UPDATED_ATTRS.map((k) => isoDate(hit.attrs[k])).find(Boolean);
    const updated = own || parsed.date;
    if (!updated) { skipped.push({ id: w.id, why: "no date in the topic or the file" }); continue; }
    topics.push({ id: w.id, title: hit.title, url: new URL(hit.url).href, updated, dateLabel: own ? "Last updated" : "Text as of", trimmed, placeholder: false, summary: blocks });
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
    "   topics XML (public domain), cut at a paragraph boundary where long. Shown with the credit, page address and date by",
    "   components/Learn.jsx (lib/medlineplus.js). */",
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
    ...topics.map((t) => `  T(${j({ id: t.id, title: t.title, url: t.url, updated: t.updated, dateLabel: t.dateLabel, trimmed: t.trimmed, placeholder: false, summary: t.summary })}),`),
    "]);",
    "",
  ];
  return lines.join("\n");
}

async function fetchText(url) {
  const r = await fetch(url, { headers: { "User-Agent": "medlineplus-import (build script)" } });
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  return r.text();
}

async function main(argv) {
  const arg = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
  let xml, xmlFile;
  if (arg("--file")) { xml = fs.readFileSync(arg("--file"), "utf8"); xmlFile = path.basename(arg("--file")); }
  else {
    let url = arg("--url");
    if (!url) {
      const html = await fetchText(INDEX_URL);
      const links = [...html.matchAll(/href="([^"]*mplus_topics_(\d{4}-\d{2}-\d{2})\.xml)"/g)].sort((a, b) => b[2].localeCompare(a[2]));
      if (!links.length) throw new Error(`no mplus_topics_YYYY-MM-DD.xml link found on ${INDEX_URL}`);
      url = new URL(links[0][1], INDEX_URL).href;
    }
    if (!medlineUrlOk(url)) throw new Error(`only https://medlineplus.gov addresses: ${url}`);
    xml = await fetchText(url); xmlFile = path.basename(new URL(url).pathname);
  }
  const parsed = parseTopicsXml(xml);
  if (!parsed.topics.length) throw new Error("no <health-topic> elements found");
  const { topics, skipped } = pickTopics(parsed);
  for (const s of skipped) console.log(`[medlineplus] skipped ${s.id}: ${s.why}`);
  if (!topics.length) throw new Error("no topics matched; nothing written");
  const src = renderModule({ topics, xmlDate: parsed.date, xmlFile, importedAt: new Date().toISOString().slice(0, 10) });
  if (argv.includes("--dry-run")) { console.log(src); return; }
  fs.writeFileSync(OUT_FILE, src);
  console.log(`[medlineplus] wrote ${topics.length} topics to ${path.relative(ROOT, OUT_FILE)} from ${xmlFile} (${parsed.date || "no date"})`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch((e) => { console.error(`[medlineplus] ${e.message}`); process.exit(1); });
}
