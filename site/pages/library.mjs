/* /library/ and one page per topic (/library/<id>/), built from the app's own topics (ctx.d.library, read from
   src/lib/library.js and src/lib/library/*.js at build time). The health wording is the app's, word for word: nothing here
   shortens, reorders or rewrites it, and the whole "When to see a clinician" list is always on the page. What only the app
   can do (her log, the buttons that open a screen) becomes a plain list under "In the app". */
import { LABEL } from "./copy.mjs";
import { band, page } from "./layout.mjs";
import { STAGE_PAGES, contents, productNote, sourceItem, stagePageOf, storeButtons, toolList, topicGroups, topicHref, topicList, topicsOf, topicSrc } from "./parts.mjs";

const COPY = "src/lib/library.js LIBRARY_COPY";
const TOPICS = "src/lib/library/topics.js LIBRARY";

export const LIBRARY_TITLE = "Library · Solia Health";
export const LIBRARY_DESCRIPTION = { text: "Plain health topics for every life stage: what is going on, what can help, when to see a clinician, and the sources.", source: `${TOPICS} (every topic's parts)` };

export function libraryPage(ctx, c) {
  const { d } = ctx;
  return page(ctx, c, { path: "/library/", title: LIBRARY_TITLE, description: LIBRARY_DESCRIPTION, body: `${band("iris", `<div>
<h1>${c.t("Library", COPY)}</h1>
<p class="lead">${c.t("What is going on, what can help, and when to see a clinician. Every topic ends with its sources.", `${COPY} (talkTitle, helpsEye, seeTitle); ${TOPICS} (sources)`)}</p>
<p class="fine">${c.t("The topics are awaiting clinician review. General information, not medical advice.", `docs/CLINICIAN-REVIEW.md (every topic: "Awaiting clinician sign-off"); ${COPY}.foot`)}</p>
</div>
${contents(c, STAGE_PAGES.map((s) => [s.id, s.name, "src/lib/onboarding.js STAGE_CARDS; src/lib/modules.js", `${s.name}: topics`]))}`, { cls: "head", wrap: "ahead" })}
${STAGE_PAGES.map((s, i) => band(i % 2 ? s.tone : "plain", `<h2 id="${s.id}">${c.t(s.name, "src/lib/onboarding.js STAGE_CARDS; src/lib/modules.js")}</h2>
<div>
${topicGroups(ctx, c, topicsOf(d, s))}${i === STAGE_PAGES.length - 1 ? `
<p class="more"><a href="/sources/">${c.t("How we source our health content", "site/pages/plain.mjs sourcesPage")}</a></p>` : ""}
</div>`, { label: s.id, wrap: "sec" })).join("\n")}` });
}

/** The page of one topic, as { title, description } and its render function. */
export const topicTitle = (t) => `${t.title} · Solia Health Library`;

export function topicPage(topicId) {
  return (ctx, c) => {
    const { d } = ctx, L = d.library, K = L.copy;
    const t = L.topics.find((x) => x.id === topicId);
    if (!t) throw new Error(`[solia] the Library has no topic "${topicId}" any more`);
    const src = topicSrc(t), stage = stagePageOf(t), now = t.seeClinician.now;
    const own = t.seeClinician.own ? now.slice(0, t.seeClinician.own) : now, also = t.seeClinician.own ? now.slice(t.seeClinician.own) : [];
    const list = (items) => `<ul>\n${items.map((x) => `<li>${c.t(x, src)}</li>`).join("\n")}\n</ul>`;
    const others = topicsOf(d, stage).filter((x) => x.id !== t.id);
    const parts = [["talk", K.talkTitle, `${COPY}.talkTitle`], ["points", K.pointsEye, `${COPY}.pointsEye`], ["helps", K.helpsEye, `${COPY}.helpsEye`], ["clinician", K.seeTitle, `${COPY}.seeTitle`], ["app", "In the app", LABEL], ...(t.items.length ? [["products", "Products", LABEL]] : []), ["sources", K.sources, `${COPY}.sources`]];
    const h2 = (id) => { const p = parts.find((x) => x[0] === id); return `<h2 id="${id}">${c.t(p[1], p[2])}</h2>`; };
    return page(ctx, c, { path: topicHref(t), title: topicTitle(t), titleSource: src, description: { text: t.summary, source: src }, at: topicHref(t), body: `${band(stage.tone, `<div>
<p class="crumb"><a href="/library/">${c.t("Library", COPY)}</a> <a href="/${stage.id}/">${c.t(stage.name, "src/lib/onboarding.js STAGE_CARDS; src/lib/modules.js")}</a></p>
<h1>${c.t(t.title, src)}</h1>
<p class="lead">${c.t(t.summary, src)}</p>
<p class="date">${c.t(L.checked(t.checked), `${COPY}.checked; ${src}`)}</p>
<p class="ask">${c.t(t.help.ask, src)} <a href="#clinician">${c.t(t.help.link, src)}</a></p>
</div>`, { cls: "head", wrap: "ahead" })}
${band("plain", `${contents(c, parts, `<div class="track">
<p class="track-h">${c.t("Track this in the app", LABEL)}</p>
${storeButtons(ctx, c)}
</div>
`)}
<article class="body">
<section aria-labelledby="talk">
${h2("talk")}
${t.talk.map((x, i) => `<p${i ? "" : ' class="open"'}>${c.t(x, src)}</p>`).join("\n")}
</section>
<section aria-labelledby="points">
${h2("points")}
<ul class="keep">
${t.points.map((x) => `<li>${c.t(x, src)}</li>`).join("\n")}
</ul>
</section>
<section aria-labelledby="helps">
${h2("helps")}
<ul class="helps">
${t.helps.map((x) => `<li><h3>${c.t(x.title, src)}</h3> <span class="ev ev-${x.tone}">${c.t(x.label, src)}</span><p>${c.t(x.body, src)}</p></li>`).join("\n")}
</ul>
<p class="fine">${c.t(K.labels, `${COPY}.labels`)} <a href="/sources/#labels">${c.t("What the labels mean", "site/pages/plain.mjs sourcesPage")}</a></p>
</section>
<section class="see" aria-labelledby="clinician">
${h2("clinician")}
<div class="see-in">
<div class="see-now">
<h3>${c.t(K.seeNow, `${COPY}.seeNow`)}</h3>
${list(own)}
${also.length ? `<h3>${c.t(K.seeAlso, `${COPY}.seeAlso`)}</h3>\n${list(also)}` : ""}
</div>
<div>
<h3>${c.t(K.seeSoon, `${COPY}.seeSoon`)}</h3>
${list(t.seeClinician.soon)}
</div>
</div>
</section>
<section aria-labelledby="app">
${h2("app")}
${toolList(ctx, c, t.tools.map((tool) => ({ tool, topic: t })))}
</section>
${t.items.length ? `<section aria-labelledby="products">
${h2("products")}
<ul class="names">
${t.items.map((p) => `<li><b>${c.t(p.name, `src/lib/shop.js SHOP_ITEMS ${p.id}; ${src}`)}</b> <span>${c.t(d.soldBy(p.brand), `src/lib/shop.js SHOP_ITEMS ${p.id}, SHOP_PAGE_COPY.soldBy`)}</span></li>`).join("\n")}
</ul>
<div class="fine">
${productNote(d, c)}
</div>
</section>
` : ""}<section class="src" aria-labelledby="sources">
${h2("sources")}
<p class="date">${c.t(L.checked(t.checked), `${COPY}.checked; ${src}`)}</p>
<ol>
${t.sources.map((s) => sourceItem(ctx, c, s, src)).join("\n")}
</ol>
<p class="fine">${c.t(K.foot, `${COPY}.foot`)} ${c.t("This topic is awaiting clinician review.", "docs/CLINICIAN-REVIEW.md (every topic: \"Awaiting clinician sign-off\")")}</p>
<p class="more"><a href="/sources/">${c.t("How we source our health content", "site/pages/plain.mjs sourcesPage")}</a></p>
</section>
<section aria-labelledby="more">
<h2 id="more">${c.t("More topics", LABEL)}</h2>
${topicList(ctx, c, others, { two: true })}
</section>
</article>`, { wrap: "read" })}` });
  };
}
