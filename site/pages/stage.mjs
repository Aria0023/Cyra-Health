/* One page per life stage, plus the PCOS module (owner, 2026-12-24). Information for anyone who visits: a page never sets a
   stage in the app, where each person has exactly one. "What Solia does" is the app's own tool names and lines, taken from
   the Library's topics for that stage (every one opens a real screen: src/lib/library.js LIBRARY_PLACES,
   e2e/library-tools.spec.mjs), so a page can't promise a tool the app lacks. */
import { LABEL } from "./copy.mjs";
import { band, page, phone } from "./layout.mjs";
import { STAGE_PAGES, STAGE_LINES, PCOS_LINE, VOW, UI, go, storeButtons, toolList, contents, topicGroups, topicHref, topicsOf, topicSrc } from "./parts.mjs";

const ESTIMATE = ["Estimates, not contraception.", "src/screens/CalendarScreen.jsx (\"Estimates — not contraception.\"); src/lib/engine.js (the prediction is a range)"];
/* tools: "topic id:target"; shots: ids in site/img/shots.json with a caption; open: the page's opening lines. */
const PAGES = {
  "my-cycle": {
    open: (d) => [["See your logged periods and what's likely next at a glance.", `${UI} cal.loggedPeriodsPredictionsAndThe; src/screens/CalendarScreen.jsx`], [d.guide.patterns, "src/lib/guide.js VIEW_HINTS.patterns"]],
    note: ESTIMATE,
    tools: ["cramps:log:crm", "pms-and-mood:log:mood", "cramps:patterns:crm", "irregular-cycles:open:calendar", "spotting-between-periods:open:home-cycle", "irregular-cycles:open:period-reminder", "cramps:report", "cramps:practice:slow"],
    shots: [["home", "Home"], ["log", "Quick log"], ["calendar", "Calendar"], ["patterns", "Your patterns"], ["report", "Doctor summary"]],
  },
  "trying-to-conceive": {
    open: (d) => [["See your estimated fertile window, and note ovulation tests, mucus and temperature if you want to.", "src/lib/fertility.js FERT_COPY.settingTtc; src/lib/engine.js (the fertile window is estimated); src/lib/library/ttc.js fertile-window (all of it is optional)"], [d.guide.cycles, "src/lib/guide.js VIEW_HINTS.cycles"]],
    note: ESTIMATE,
    tools: ["fertile-window:open:calendar", "fertile-window:open:fertility", "using-ovulation-tests:open:fertility-summary", "fertile-window:open:fertile-reminder", "wait-before-pregnancy-test:open:pregnancy-test", "before-you-start-trying:open:trying", "before-you-start-trying:open:questions", "help-getting-pregnant:report"],
    shots: [["ttc-home", "Home"], ["ttc-body", "Logs"]],
  },
  pregnancy: {
    open: (d) => [[d.guide.mile, "src/lib/guide.js VIEW_HINTS.mile"], ["Log symptoms, sleep and mood from Home in a few taps.", "src/lib/routes.js LOG_ITEMS, logItemsFor; src/screens/HomeScreen.jsx (Quick log)"]],
    urgent: "your-babys-movements",
    tools: ["back-pain-in-pregnancy:open:week", "your-babys-movements:open:kicks", "morning-sickness:log:nau", "tiredness-in-pregnancy:open:fatigue", "tiredness-in-pregnancy:open:sleep", "morning-sickness:open:visits", "back-pain-in-pregnancy:open:move", "sleep-in-pregnancy:practice:winddown"],
    shots: [["preg-home", "Home"], ["preg-roadmap", "Care roadmap"]],
  },
  menopause: {
    open: (d) => [["In perimenopause, the likely dates come as a range, and it widens when your cycles do.", "src/lib/library/peri.js changing-periods-in-perimenopause (the Calendar tool's own line); src/lib/engine.js"], [`In menopause, the calendar shows ${d.app.menoCalendar.charAt(0).toLowerCase()}${d.app.menoCalendar.slice(1)}`, `${UI} cal.loggedDaysAndAnyBleeding`]],
    tools: ["hot-flashes:log:hf", "night-sweats-and-sleep:log:ns", "hot-flashes:open:heat-sleep", "changing-periods-in-perimenopause:open:cycles", "mood-changes-in-perimenopause:open:mood", "vaginal-dryness:log:dry", "hot-flashes:report", "night-sweats-and-sleep:practice:scan"],
    shots: [["peri-home", "Home in perimenopause"], ["peri-patterns", "Patterns in perimenopause"]],
  },
  pcos: {
    open: () => [["PCOS is an optional module. It adds its own cards to My Cycle, Trying to conceive and Perimenopause.", "src/lib/modules.js (the pcos module and the stages it serves); src/lib/onboarding.js (the PCOS question)"], ["Solia Health does not diagnose PCOS.", "public/legal/medical-disclaimer.html (it does not diagnose or treat any condition)"]],
    tools: ["pcos-basics:open:pcos", "pcos-basics:open:cycle-length", "pcos-long-gaps:open:home-cycle", "pcos-blood-sugar:open:test-results", "pcos-hair-and-acne:log:acn", "pcos-hair-and-acne:patterns:acn", "pcos-basics:report", "pcos-blood-sugar:practice:move"],
    shots: [["pcos-patterns", "Your patterns"]],
  },
};
const SHOT_SRC = "site/shots.mjs (the screen each picture is taken from); site/img/shots.json";

export const stageTitle = (s) => `${s.name} · Solia Health`;
export const stageDescription = (s) => {
  const lines = s.keys.length ? s.keys.map((k) => STAGE_LINES[k]) : [PCOS_LINE];
  return { text: `${s.name} in Solia Health: ${lines.map(([t], i) => (i ? t : t.charAt(0).toLowerCase() + t.slice(1))).join(" ")}`, source: lines.map(([, x]) => x).join("; ") };
};

export function stagePage(id) {
  const s = STAGE_PAGES.find((x) => x.id === id), P = PAGES[id];
  return (ctx, c) => {
    const { d } = ctx;
    const tools = P.tools.map((key) => {
      const [topicId, ...rest] = key.split(":"), target = rest.join(":");
      const topic = d.library.topics.find((t) => t.id === topicId), tool = topic?.tools.find((x) => x.target === target);
      if (!tool) throw new Error(`[solia] the app no longer offers "${key}": update site/pages/stage.mjs`);
      return { tool, topic };
    });
    const urgent = P.urgent && d.library.topics.find((t) => t.id === P.urgent);
    const art = d.stages.find((x) => x.key === s.art).art;
    const lines = s.keys.length ? s.keys.map((k) => STAGE_LINES[k]) : [PCOS_LINE];
    return page(ctx, c, { path: `/${s.id}/`, title: stageTitle(s), titleSource: "src/lib/onboarding.js STAGE_CARDS; src/lib/modules.js", description: stageDescription(s), body: `${band(s.tone, `<div>
<p class="crumb"><a href="/?site=1#stages">${c.t("Five life stages", "src/lib/onboarding.js STAGE_CARDS")}</a></p>
<h1>${c.t(s.name, "src/lib/onboarding.js STAGE_CARDS; src/lib/modules.js")}</h1>
${s.keys.length > 1
    ? s.keys.map((k) => { const x = d.stages.find((y) => y.key === k); return `<p class="lead"><b>${c.t(x.label, "src/lib/onboarding.js STAGE_CARDS")}:</b> ${c.t(...STAGE_LINES[k])}</p>`; }).join("\n")
    : `<p class="lead">${c.t(...lines[0])}</p>`}
${storeButtons(ctx, c)}
</div>
<div class="bigart">${art}</div>`, { cls: "head", wrap: "ahead", attrs: ` data-stage="${s.art}"` })}
${band("plain", `${contents(c, [["does", "What Solia does"], ["screens", "Screens"], ["topics", "From the Library"], ["promise", "Your privacy"]], `<nav class="railnote" aria-labelledby="others">
<p id="others" class="rail-h">${c.t("Other stages", LABEL)}</p>
<ul>
${STAGE_PAGES.filter((x) => x !== s).map((x) => `<li><a href="/${x.id}/">${c.t(x.name, "src/lib/onboarding.js STAGE_CARDS; src/lib/modules.js")}</a></li>`).join("\n")}
</ul>
</nav>
`)}
<div class="body">
<section aria-labelledby="does">
<h2 id="does">${c.t("What Solia does", LABEL)}</h2>
${P.open(d).map(([text, src], i) => `<p${i ? "" : ' class="open"'}>${c.t(text, src)}</p>`).join("\n")}
${toolList(ctx, c, tools)}
${urgent ? `<p class="ask">${c.t(urgent.help.ask, topicSrc(urgent))} <a href="${topicHref(urgent)}#clinician">${c.t(urgent.help.link, topicSrc(urgent))}</a></p>` : ""}
<p class="fine">${P.note ? `${c.t(...P.note)} ` : ""}${c.t("Your first 7 days include all logging and tracking. After that, logging is part of Pro.", "src/lib/trial.js TRIAL_DAYS, canLog; src/components/ProSheet.jsx FREE_KEEPS_TRIAL, proAddsFor (PRO_LOG)")}</p>
</section>
</div>`, { wrap: "read" })}
${band(s.tone, `<h2 id="screens">${c.t("Screens", LABEL)}</h2>
<div class="text">
<div class="plates">
${P.shots.map(([shot, name]) => `<div class="plate">${phone(ctx, c, shot)}<h3>${c.t(name, SHOT_SRC)}</h3></div>`).join("\n")}
</div>
<p class="fine">${c.t("Real screens, with example data.", "site/shots.mjs (captured from the app with the demo seed, VITE_DEMO_SEED)")}</p>
</div>`, { label: "screens", wrap: "sec" })}
${band("plain", `<h2 id="topics">${c.t("From the Library", LABEL)}</h2>
<div>
${topicGroups(ctx, c, topicsOf(d, s))}
${go(ctx, c, "/library/", "See the whole Library")}
</div>`, { label: "topics", wrap: "sec" })}
${band("sky", `<h2 id="promise">${c.t(d.splash.privacyTitle, `${UI} splash.yourPrivacyPlainly`)}</h2>
<div class="text">
<p class="open">${c.t(...VOW.line)}</p>
<p>${c.t(...VOW.fact(d))} ${c.t(...VOW.choose)} ${c.t(...VOW.trackers)}</p>
${go(ctx, c, "/privacy/", "Privacy in plain words")}
</div>`, { label: "promise", wrap: "sec" })}` });
  };
}
