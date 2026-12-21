import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MEDLINEPLUS_TOPICS, MEDLINEPLUS_IMPORT } from "./medlineplusData.js";
import {
  MEDLINE_COPY, MEDLINE_CREDIT, MEDLINE_WANTED, MEDLINE_IDS, MEDLINE_BANNED, MEDLINE_NOT_PD, MEDLINE_PREVIEW,
  medlineShown, medlineOf, medlineFor, medlineForLearn, medlineForQuestion, medlineBlocks, medlineDate, medlineDateLine, medlineUrlOk,
} from "./medlineplus.js";
import { LEARN_IDS } from "./learn.js";
import { summaryBlocks, trimBlocks, parseTopicsXml, pickTopics, renderModule, isoDate, MAX_BLOCKS } from "../../scripts/medlineplus-import.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (p) => fs.readFileSync(path.resolve(here, p), "utf8");

test("every bundled summary has its page address on medlineplus.gov, the credit, a date (or is a flagged placeholder) and stays short", () => {
  assert.equal(MEDLINE_CREDIT, "Source: MedlinePlus.gov, U.S. National Library of Medicine");
  assert.equal(MEDLINE_COPY.credit, MEDLINE_CREDIT);
  assert.ok(MEDLINEPLUS_TOPICS.length >= 8);
  assert.ok(["placeholder", "imported"].includes(MEDLINEPLUS_IMPORT.state));
  for (const t of MEDLINEPLUS_TOPICS) {
    assert.ok(MEDLINE_IDS.includes(t.id), `${t.id} is a wanted topic`);
    assert.ok(medlineUrlOk(t.url), `${t.id}: https medlineplus.gov address`);
    assert.ok(t.title && t.title.length < 80, `${t.id}: a title`);
    assert.ok(Array.isArray(t.summary) && t.summary.length >= 1 && t.summary.length <= MAX_BLOCKS, `${t.id}: 1 to ${MAX_BLOCKS} blocks`);
    assert.ok(t.summary.join(" ").length <= 1600, `${t.id}: a few paragraphs at most`);
    if (t.placeholder) {
      assert.equal(MEDLINEPLUS_IMPORT.state, "placeholder", "placeholders only in a placeholder file");
      assert.match(t.summary[0], /^Placeholder:/, `${t.id}: clearly marked`);
      assert.equal(medlineDateLine(t), MEDLINE_COPY.noDate);
    } else {
      assert.ok(medlineDate(t.updated), `${t.id}: a real date`);
      assert.ok(["Last updated", "Text as of"].includes(t.dateLabel), `${t.id}: a date label`);
      assert.match(medlineDateLine(t), /^(Last updated|Text as of) [A-Z][a-z]+ \d{1,2}, \d{4}$/);
    }
  }
  assert.equal(new Set(MEDLINEPLUS_TOPICS.map((t) => t.id)).size, MEDLINEPLUS_TOPICS.length);
});

test("no banned diagnostic wording and nothing that isn't NLM's public-domain text, in the summaries or the app's own lines", () => {
  const own = Object.values(MEDLINE_COPY).filter((v) => typeof v === "string" && v !== MEDLINE_COPY.notEndorsed).join(" ");
  for (const t of MEDLINEPLUS_TOPICS) {
    const s = [t.title, ...t.summary].join(" ");
    assert.doesNotMatch(s, MEDLINE_BANNED, t.id);
    assert.doesNotMatch(s, MEDLINE_NOT_PD, t.id);
  }
  assert.doesNotMatch(own, MEDLINE_BANNED);
  assert.doesNotMatch(own, /\b(you have|diagnos(e|is) you|endorse[sd]? (by|Solia)|recommended by (NLM|MedlinePlus|the National Library))\b/i);
  assert.match(MEDLINE_COPY.foot, /^This is general information, not a diagnosis\./);
  assert.match(MEDLINE_COPY.notEndorsed, /isn't affiliated with or endorsed by/);
  assert.match(MEDLINE_COPY.leaves, /Leaves Solia Health and opens medlineplus\.gov in your browser\. MedlinePlus sees that visit/);
  assert.match(MEDLINE_COPY.lead, /Reading one sends nothing/);
  // the banned list catches what it is for, and leaves NLM's ordinary wording alone
  assert.match("This means you have PCOS.", MEDLINE_BANNED);
  assert.match("You have endometriosis.", MEDLINE_BANNED);
  assert.doesNotMatch("If you have heavy bleeding, talk to your health care provider.", MEDLINE_BANNED);
});

test("placeholders are listed only in a preview (QA) build; the shipping list carries only imported text", () => {
  assert.equal(MEDLINE_PREVIEW, false, "Node has no devGallery flag");
  for (const t of medlineShown(false)) assert.equal(t.placeholder, false);
  assert.equal(medlineShown(true).length, MEDLINEPLUS_TOPICS.length);
  if (MEDLINEPLUS_IMPORT.state === "placeholder") { assert.equal(medlineShown(false).length, 0); assert.equal(medlineOf("pcos"), null); assert.deepEqual(medlineFor({}), []); }
  assert.equal(medlineOf("pcos", true).id, "pcos");
  assert.equal(medlineOf("nope", true), null);
});

test("the wanted list covers the topics the app tracks, and every Learn link points at a real explainer", () => {
  for (const id of ["menstruation", "periodpain", "heavybleeding", "pms", "endometriosis", "pcos", "menopause", "hotflashes", "birthcontrol", "pregnancy", "infertility", "anemia", "insomnia", "sleepdisorders", "fibroids"]) assert.ok(MEDLINE_IDS.includes(id), id);
  for (const w of MEDLINE_WANTED) { assert.ok(w.titles.length >= 1); for (const l of w.learn) assert.ok(LEARN_IDS.includes(l), `${w.id} → learn.${l}`); }
  assert.deepEqual(medlineForLearn("irregular", true).map((t) => t.id), ["pcos"]);
});

test("medlineFor lists each shown topic once, her stage's first", () => {
  for (const o of [{ stage: "periods" }, { stage: "periods", ttc: true }, { stage: "peri" }, { stage: "peri", meno: true }, { stage: "preg" }, { stage: "periods", pcos: true }]) {
    const ids = medlineFor(o, true).map((t) => t.id);
    assert.deepEqual([...ids].sort(), medlineShown(true).map((t) => t.id).sort(), JSON.stringify(o));
  }
  assert.equal(medlineFor({ stage: "preg" }, true)[0].id, "pregnancy");
  assert.equal(medlineFor({ stage: "peri" }, true)[0].id, "menopause");
  assert.equal(medlineFor({ stage: "periods", ttc: true }, true)[0].id, "infertility");
  assert.equal(medlineFor({ stage: "periods", pcos: true }, true)[0].id, "pcos");
  assert.equal(medlineFor({ stage: "periods" }, true)[0].id, "menstruation");
});

test("an Ask question brings up at most two named topics, matched on the device", () => {
  assert.deepEqual(medlineForQuestion("Could my cramps be endometriosis?", true).map((t) => t.id), ["periodpain", "endometriosis"]);
  assert.deepEqual(medlineForQuestion("Does PCOS affect fertility?", true).map((t) => t.id), ["pcos"]);
  assert.deepEqual(medlineForQuestion("", true), []);
  assert.deepEqual(medlineForQuestion("Is my watch accurate?", true), []);
  assert.ok(medlineForQuestion("heavy periods and clots and fibroids and iron", true).length <= 2);
});

test("blocks group list items; dates never shift; only medlineplus.gov opens", () => {
  assert.deepEqual(medlineBlocks({ summary: ["Intro:", "• a", "• b", "After."] }), [{ p: "Intro:" }, { ul: ["a", "b"] }, { p: "After." }]);
  assert.equal(medlineDate("2026-03-04"), "March 4, 2026");
  assert.equal(medlineDate("2026-13-01"), null);
  assert.equal(medlineUrlOk("https://medlineplus.gov/pcos.html"), true);
  assert.equal(medlineUrlOk("http://medlineplus.gov/pcos.html"), false);
  assert.equal(medlineUrlOk("https://medlineplus.gov.evil.example/x"), false);
  assert.equal(medlineUrlOk("javascript:alert(1)"), false);
});

/* A made-up XML in the official file's shape (no real NLM text). */
const FIXTURE = `<?xml version="1.0" encoding="UTF-8"?>
<health-topics total="3" date-generated="03/14/2026 02:30:00">
<health-topic title="Endometriosis" url="https://medlineplus.gov/endometriosis.html" id="1" language="English" date-created="01/01/2001">
<full-summary>&lt;p&gt;First test paragraph &amp;amp; more.&lt;/p&gt;&lt;p&gt;Signs include:&lt;/p&gt;&lt;ul&gt;&lt;li&gt;One&lt;/li&gt;&lt;li&gt;Two&lt;/li&gt;&lt;/ul&gt;&lt;p&gt;Last.&lt;/p&gt;</full-summary>
</health-topic>
<health-topic title="Endometriosis" url="https://medlineplus.gov/spanish/endometriosis.html" id="2" language="Spanish"><full-summary>&lt;p&gt;Otro.&lt;/p&gt;</full-summary></health-topic>
<health-topic title="Menopause" url="https://medlineplus.gov/menopause.html" id="3" language="English"><full-summary>&lt;p&gt;Text © Someone Else.&lt;/p&gt;</full-summary></health-topic>
<health-topic title="Insomnia" url="https://example.com/insomnia.html" id="4" language="English"><full-summary>&lt;p&gt;Test.&lt;/p&gt;</full-summary></health-topic>
<health-topic title="Pregnancy" url="https://medlineplus.gov/pregnancy.html" id="5" language="English" date-updated="02/01/2026"><full-summary>&lt;p&gt;This means you have something.&lt;/p&gt;</full-summary></health-topic>
<health-topic title="Infertility" url="https://medlineplus.gov/infertility.html" id="6" language="English" date-updated="02/01/2026"><full-summary>&lt;p&gt;Fine test text.&lt;/p&gt;</full-summary></health-topic>
</health-topics>`;

test("the import script parses the official XML shape, keeps English NLM text, refuses copyrighted, off-site or banned text", () => {
  assert.equal(isoDate("03/14/2026 02:30:00"), "2026-03-14");
  const parsed = parseTopicsXml(FIXTURE);
  assert.equal(parsed.date, "2026-03-14");
  assert.equal(parsed.topics.length, 6);
  const { topics, skipped } = pickTopics(parsed);
  const endo = topics.find((t) => t.id === "endometriosis");
  assert.deepEqual(endo.summary, ["First test paragraph & more.", "Signs include:", "• One", "• Two", "Last."]);
  assert.equal(endo.updated, "2026-03-14"); assert.equal(endo.dateLabel, "Text as of"); assert.equal(endo.placeholder, false);
  const inf = topics.find((t) => t.id === "infertility");
  assert.equal(inf.updated, "2026-02-01"); assert.equal(inf.dateLabel, "Last updated");
  const why = Object.fromEntries(skipped.map((s) => [s.id, s.why]));
  assert.match(why.menopause, /copyright/);
  assert.match(why.insomnia, /not on https:\/\/medlineplus\.gov/);
  assert.match(why.pregnancy, /MEDLINE_BANNED/);
  assert.match(why.pcos, /no English health topic/);
  // the module it writes loads and has the same shape as the bundled one
  const src = renderModule({ topics, xmlDate: parsed.date, xmlFile: "mplus_topics_2026-03-14.xml", importedAt: "2026-03-15" });
  assert.match(src, /state: "imported"/);
  assert.match(src, /^\/\* GENERATED by scripts\/medlineplus-import\.mjs/);
});

test("summaries are cut only at a block boundary, never on a list's lead-in", () => {
  assert.deepEqual(summaryBlocks("&lt;p&gt;A&lt;/p&gt;"), ["A"]);
  const long = Array.from({ length: 10 }, (_, i) => `Paragraph ${i} ${"x".repeat(300)}`);
  const cut = trimBlocks(long);
  assert.ok(cut.trimmed && cut.blocks.length >= 1 && cut.blocks.join("").length <= 1400);
  assert.deepEqual(trimBlocks(["a", "b"]), { blocks: ["a", "b"], trimmed: false });
  const lead = trimBlocks(["x".repeat(700), "Signs include:", "y".repeat(800)]);
  assert.deepEqual(lead.blocks, ["x".repeat(700)]);
});

test("the summary is registered for clinician review and the privacy audit, and the policy says what a tap does", () => {
  const review = read("../../docs/CLINICIAN-REVIEW.md"), audit = read("../../docs/PRIVACY-AUDIT.md"), privacy = read("../../public/legal/privacy.html");
  assert.ok(review.includes("## MedlinePlus health topic summaries"));
  for (const s of [MEDLINE_COPY.foot, MEDLINE_COPY.leaves, MEDLINE_COPY.notEndorsed]) assert.ok(review.includes(s), s);
  assert.ok(audit.includes("## MedlinePlus summaries built into the app"));
  assert.match(privacy, /MedlinePlus/);
  assert.match(privacy, /opens medlineplus\.gov in your browser/);
});
