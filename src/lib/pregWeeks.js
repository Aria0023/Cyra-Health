/* Pregnancy week by week (2026-12-23). Pure: no React, no storage, no network. One entry per week of pregnancy, 4 to
   41 (41 also serves 42), plus one "early weeks" entry for weeks 0 to 3. The week itself always comes from her due
   date (lib/pregnancy.js pregProgress); with no due date nothing here is shown.

   What an entry holds, and where it comes from:
   - len / wt: a TYPICAL length and weight for that week, rounded. Weeks 8 to 19 are head to bottom (crown-rump);
     from week 20 head to heel. They are textbook-style averages written from general knowledge, NOT taken from the
     MedlinePlus article the week note uses, and NOT measurements of her pregnancy. Every one is listed for checking
     in docs/CLINICIAN-REVIEW.md "Pregnancy week by week" and the card says "typical, not a measurement of yours".
   - like / likeCm: Solia Health's own size comparison. The theme is "things around the home you can pick up": it is
     not food, it does not depend on a season or a country's produce, and each object has a size that can be checked
     (likeCm; a unit test holds it within 15% of len).
   - dev: what is usually developing; notice: what she may notice; ask: one thing she could raise at a visit.
     General, mainstream wording; no diagnosis, no diet advice, and nothing stated as a fact about HER baby.
   - The "often offered around now" lines are not written here: they are read from PRENATAL (lib/constants.js), the
     same schedule the care roadmap shows, so the two can never disagree. */
import { PRENATAL, prenatalWhen } from "./constants.js";
import { TERM_DAYS } from "./pregnancy.js";

export const WEEK_MIN = 4;
export const WEEK_MAX = 41;

/* [week, len cm, weight g (0 = too small to give), like, likeCm, dev[], notice[], ask] */
const ROWS = [
  [4, 0.1, 0, "a grain of sand", 0.1, ["The ball of cells settles into the lining of the uterus.", "The layers that will become the placenta and the embryo begin to separate."], ["A missed period is often the first sign.", "Many people notice nothing at all yet."], "When would you like to see me for a first visit?"],
  [5, 0.2, 0, "a pinhead", 0.2, ["The brain, spinal cord and heart begin to form.", "The neural tube, which becomes the brain and spine, is closing."], ["Tiredness and tender breasts are common.", "Feeling sick can begin around now, at any time of day."], "Which of my regular medicines and supplements should I keep taking?"],
  [6, 0.5, 0, "a small bead", 0.5, ["Arm and leg buds start to grow.", "The heart is beating at a regular rhythm."], ["Nausea, with or without vomiting, is common.", "You may need to pass urine more often."], "What can I do if I can't keep food or drink down?"],
  [7, 1, 0, "a shirt button", 1, ["The eyes and ears continue to form.", "The arm and leg buds lengthen."], ["Smells and tastes can seem stronger.", "Mood can swing more than usual."], "Which symptoms should make me call you between visits?"],
  [8, 1.6, 1, "a small coin", 1.8, ["Hands and feet begin to form.", "The lungs start to form."], ["Tiredness is often at its strongest in these weeks.", "Mild cramping without bleeding is common."], "Which blood tests will you do at my first visit, and what are they for?"],
  [9, 2.3, 2, "a postage stamp", 2.5, ["Elbows develop and toes can be seen.", "All of the essential organs have begun to grow."], ["Clothes may start to feel tighter at the waist.", "Bloating and constipation are common."], "Is a dating scan planned, and when?"],
  [10, 3.1, 4, "a paperclip", 3.3, ["Facial features become more distinct.", "From the end of this week the embryo is called a fetus."], ["Nausea is often still present.", "Some people notice more saliva or a metallic taste."], "What screening tests are available to me, and are they optional?"],
  [11, 4.1, 7, "a tea light candle", 3.8, ["The face is well formed.", "The eyelids close; they usually stay closed until about week 28."], ["Headaches can come and go.", "You may feel warmer than usual."], "How much activity and exercise is right for me now?"],
  [12, 5.4, 14, "a house key", 5.5, ["Nails appear on the fingers and toes.", "The fingers can curl into a fist."], ["For many people nausea starts to ease around now.", "The top of the uterus may be felt just above the pubic bone by your clinician."], "What did my first scan and blood tests show?"],
  [13, 7.4, 23, "a lipstick tube", 7.5, ["The limbs are long and thin.", "The first hard bone tissue is forming."], ["Energy often begins to return.", "You may need the toilet a little less often."], "Is there anything in my history that changes how often you want to see me?"],
  [14, 8.7, 43, "a bank card, end to end", 8.6, ["The neck is more defined.", "Fine hair called lanugo begins to grow on the skin."], ["Appetite often returns.", "A stuffy nose or nosebleeds can appear."], "Which vaccines do you recommend in pregnancy, and when?"],
  [15, 10.1, 70, "a bar of soap", 10, ["Muscle and bone keep developing.", "The bones become harder."], ["A dark line down the abdomen can appear.", "Gums may bleed more easily when brushing."], "Should I see a dentist during pregnancy?"],
  [16, 11.6, 100, "a pocket comb", 12, ["Movements such as stretching begin.", "Sucking motions can be seen on a scan."], ["Aches low in the abdomen as ligaments stretch are common.", "Some people feel first flutters now; many do not yet."], "When should I expect to feel movement, given my history?"],
  [17, 13, 140, "a teaspoon", 13.5, ["Fat begins to form under the skin.", "The skeleton keeps hardening."], ["Your bump may begin to show.", "Vivid dreams are common."], "What sleeping positions do you suggest as I get bigger?"],
  [18, 14.2, 190, "a ballpoint pen", 14.5, ["The ears stand out from the head.", "Hearing is developing."], ["Dizziness on standing up quickly can happen.", "Leg cramps may start, often at night."], "When is my anatomy scan, and what does it look at?"],
  [19, 15.3, 240, "a banknote", 15.5, ["A waxy coating called vernix starts to cover the skin.", "Movements become stronger."], ["A fluttering low in the abdomen may be the first movements you feel.", "Backache can begin."], "What can I do for back or pelvic pain?"],
  [20, 25.6, 300, "a tablet computer's long side", 25, ["Hearing has developed.", "From this week length is usually given head to heel, which is why the figure jumps."], ["Many people have felt movement by now; with a first pregnancy it can be later.", "Heartburn can start."], "Were all parts of the anatomy scan seen clearly, or is a repeat needed?"],
  [21, 26.7, 360, "a dinner plate", 27, ["Movements are more active.", "The bone marrow is getting ready to make blood cells."], ["Movements may feel like taps or rolls.", "Ankles and feet can swell a little by evening."], "How much swelling is expected, and what kind should I report?"],
  [22, 27.8, 430, "a sheet of writing paper, top to bottom", 28, ["Eyebrows and lashes appear.", "Muscles keep developing."], ["Movement is usually easier to recognise now.", "Stretch marks may appear."], "What should I know about the signs of early labour?"],
  [23, 28.9, 500, "a wooden spoon", 30, ["The bone marrow begins to make blood cells.", "The lower airways of the lungs develop."], ["Tightenings that come and go without pain (Braxton Hicks) can begin.", "Breathlessness on stairs is common."], "How do I tell practice tightenings from labour?"],
  [24, 30, 600, "a school ruler", 30, ["Fat stores begin to build.", "The lungs keep developing but are not ready to work outside the womb."], ["Movements often settle into times of day.", "Itchy skin over the bump is common."], "When is my glucose screening, and how should I prepare?"],
  [25, 34.6, 660, "a shoebox", 33, ["The skin is still thin and is slowly filling out.", "Hands can grasp."], ["Trouble sleeping is common.", "Heartburn and indigestion may increase."], "Which heartburn remedies are safe for me?"],
  [26, 35.6, 760, "a violin's body", 35.5, ["All parts of the eyes are developed.", "Air sacs form in the lungs."], ["Loud noises may be followed by a movement.", "Pins and needles in the hands can occur."], "What does my blood pressure look like so far?"],
  [27, 36.6, 875, "a laptop, side to side", 36, ["The brain is growing rapidly.", "The nervous system can now control some body functions."], ["Leg cramps and restless legs are common at night.", "You may feel hiccups as small rhythmic movements."], "Which vaccines are due in the third trimester?"],
  [28, 37.6, 1000, "a large chopping board", 38, ["The eyelids can open and close.", "Periods of sleep and wakefulness can be seen."], ["Getting to know the usual pattern of movements matters from now on.", "Backache and pelvic pressure are common."], "What should I do, and whom do I call, if the movements change?"],
  [29, 38.6, 1150, "a bowling pin", 38, ["Muscles and lungs continue to mature.", "The head grows to make room for the brain."], ["Movements can feel stronger, like pushes.", "Varicose veins or piles can appear."], "How often will my visits be from here?"],
  [30, 39.9, 1320, "a sofa cushion", 40, ["Fat keeps building under the skin.", "The bone marrow now makes the red blood cells."], ["Tiredness often returns.", "Shortness of breath as the uterus rises is common."], "Is my iron level where you want it?"],
  [31, 41.1, 1500, "a coat hanger", 42, ["Growth is quick in these weeks.", "The bones are fully developed but still soft."], ["Passing urine more often returns.", "Leaking a little urine on coughing or laughing is common."], "Would pelvic floor exercises help me, and how do I do them?"],
  [32, 42.4, 1700, "a place mat's long side", 43, ["A lot of fat is being gained.", "The lungs are not yet fully mature."], ["Tightenings may be more noticeable.", "Sleep can be broken."], "What are my options for where and how to give birth?"],
  [33, 43.7, 1920, "a computer keyboard", 44, ["The bones harden, although the skull stays soft and flexible.", "Body fat keeps increasing."], ["Movements may feel different as space gets tighter, but should not become fewer.", "Swollen feet and ankles are common."], "Which kinds of swelling or headache should I report straight away?"],
  [34, 45, 2150, "a tabloid newspaper page, top to bottom", 44, ["The fine body hair begins to go.", "Fingernails reach the fingertips."], ["Pelvic pressure can increase.", "You may tire quickly."], "What pain relief choices will I have in labour?"],
  [35, 46.2, 2380, "a rolling pin with its handles", 45, ["Weight is around 2.5 kilograms (5\u00bd pounds) and still rising.", "Sleeping patterns are definite."], ["Heartburn and breathlessness can be at their peak.", "Tightenings are common."], "When should I come in or call once contractions start?"],
  [36, 47.4, 2620, "a small backpack", 46, ["The heart and blood vessels are complete.", "Muscles and bones are fully developed."], ["The baby may settle lower in the pelvis, which can ease breathing.", "You may need the toilet more often again."], "Which way is the baby lying, and does it matter yet?"],
  [37, 48.6, 2860, "a large pizza box, side to side", 48, ["A pregnancy is considered early term from this week.", "The lungs are usually close to mature."], ["A thick mucus discharge, sometimes streaked with blood, can appear.", "Nesting energy or tiredness: both are common."], "What are the signs that my waters have broken?"],
  [38, 49.8, 3080, "a bed pillow's short side", 50, ["The fine body hair is mostly gone.", "Head hair is thicker."], ["Tightenings may become more regular.", "Sleep is often difficult."], "What happens if I go past my due date?"],
  [39, 50.7, 3290, "a soprano ukulele", 53, ["A pregnancy is considered full term from this week.", "Fat continues to be laid down."], ["Pressure low in the pelvis is common.", "Loose stools can occur before labour."], "Who should I call, at any hour, when I think labour has started?"],
  [40, 51.2, 3460, "a small cabin bag", 55, ["Birth could happen any day now.", "Only a small share of babies arrive on the due date itself."], ["Waiting can be tiring and emotional.", "Movements should carry on as usual right up to labour."], "What is the plan if labour has not started in the next week?"],
  [41, 51.7, 3600, "a small cabin bag", 55, ["A normal pregnancy lasts anywhere from 37 to 42 weeks.", "Growth continues, more slowly."], ["Extra checks are often offered from now.", "Movements should stay at their usual pattern."], "What monitoring do you suggest now, and when would you offer induction?"],
];

export const EARLY = Object.freeze({
  week: 0, early: true, len: 0, wt: 0, measure: null, like: "", likeCm: 0,
  dev: ["Pregnancy is counted from the first day of the last period, so the first two weeks come before conception.", "Around week 3 a fertilised egg divides into a ball of cells as it travels toward the uterus."],
  notice: ["There is usually nothing to notice yet."],
  ask: "Is there anything I should start or stop now that I am pregnant?",
});

export const WEEKS = Object.freeze(ROWS.map(([week, len, wt, like, likeCm, dev, notice, ask]) => Object.freeze({ week, len, wt, measure: week < 8 ? "len" : week < 20 ? "crl" : "ch", like, likeCm, dev: Object.freeze(dev), notice: Object.freeze(notice), ask })));

/** The entry for a whole week: weeks 0 to 3 share EARLY, 41 and 42 share week 41. null for anything else. */
export function weekEntry(week) {
  if (!Number.isInteger(week) || week < 0 || week > 42) return null;
  if (week < WEEK_MIN) return EARLY;
  return WEEKS[Math.min(week, WEEK_MAX) - WEEK_MIN];
}

const r1 = (x) => (Math.round(x * 10) / 10).toString();
/** "about 30 cm (11.8 in), head to heel", "about 1 mm"; "" for the early entry. */
export function lengthLabel(e) {
  if (!e || !e.len) return "";
  if (e.len < 1) return `about ${Math.round(e.len * 10)} mm`;
  const how = e.measure === "crl" ? ", head to bottom" : e.measure === "ch" ? ", head to heel" : "";
  return `about ${r1(e.len)} cm (${r1(e.len / 2.54)} in)${how}`;
}
/** "about 600 g (1 lb 5 oz)", "about 3.5 kg (7 lb 10 oz)", or "" when too small to give. */
export function weightLabel(e) {
  if (!e || !e.wt) return "";
  const oz = Math.round(e.wt / 28.3495);
  const imp = oz < 16 ? `${Math.max(1, oz)} oz` : `${Math.floor(oz / 16)} lb${oz % 16 ? ` ${oz % 16} oz` : ""}`;
  return `about ${e.wt >= 1000 ? `${r1(e.wt / 1000)} kg` : `${e.wt} g`} (${imp})`;
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** The seven calendar days week `week` falls on for her: { from, to }, from her due date. null without a valid due
    date or week. Week 22 runs from day 154 to day 160 of the 280. */
export function weekDates(week, dueIso) {
  if (!Number.isInteger(week) || week < 0 || week > 42 || !ISO.test(dueIso || "")) return null;
  const due = new Date(`${dueIso}T12:00:00`);
  if (Number.isNaN(due.getTime()) || iso(due) !== dueIso) return null;
  const at = (n) => { const x = new Date(due.getTime()); x.setDate(x.getDate() - TERM_DAYS + n); x.setHours(12, 0, 0, 0); return iso(x); };
  return { from: at(week * 7), to: at(week * 7 + 6) };
}

/** What the care roadmap lists for this week, as short lines: "Anatomy scan (Weeks 18–22)". Daily habits, the
    any-week item and after-birth items are left out. */
export function offeredAround(week) {
  if (!Number.isInteger(week)) return [];
  return PRENATAL.flatMap((g) => g.items)
    .filter((m) => m.kind !== "habit" && m.kind !== "vitamin" && m.to <= 42 && week >= m.from && week <= m.to)
    .map((m) => ({ id: m.id, text: `${m.label} (${prenatalWhen(m).toLowerCase()})` }));
}

/** Whether a browsed week is before, at, or after the week she is in. */
export const weekWhen = (week, nowWeek) => (week === nowWeek ? "now" : week < nowWeek ? "past" : "ahead");

/** The illustration's numbers for a week, 0..1: how far through the 40 weeks, and the soft form's share of the ring.
    The form grows with the typical length (a square-root curve, so the early weeks are not invisible). */
export function weekArt(week) {
  const w = Math.max(0, Math.min(42, Number.isInteger(week) ? week : 0));
  const e = weekEntry(w);
  const len = e && e.len ? e.len : 0.05;
  return { progress: Math.min(1, w / 40), scale: Math.max(0.12, Math.min(1, Math.sqrt(len / 52))), lean: ((w * 37) % 40) - 20 };
}

export const WEEK_COPY = Object.freeze({
  heading: "Week by week",
  weekOf: (w) => (w < WEEK_MIN ? "Weeks 0 to 3" : w >= 41 ? "Week 41 and after" : `Week ${w}`),
  now: "This week",
  past: "Earlier",
  ahead: "Ahead",
  yours: (range) => `For you: ${range}`,
  size: "Typical size",
  like: (thing) => `About as long as ${thing}.`,
  typical: "Typical figures for this week, not a measurement of your pregnancy. Babies vary, and your care team's measurements are the ones that count.",
  dev: "What is usually developing",
  notice: "What you may notice",
  noticeFoot: "Common, not a checklist: you may have none of these. Anything that worries you is worth a call to your care team.",
  ask: "To ask at your next visit",
  offered: "Often offered around now",
  offeredFoot: "From your care roadmap. What you are offered, and when, is for you and your care team to decide.",
  more: (w) => (w < 4 ? "More about these weeks" : `More about week ${Math.min(w, 41)}`),
  prev: "Previous week",
  next: "Next week",
  back: "Back to this week",
  status: (w, when) => `${WEEK_COPY.weekOf(w)}, ${when === "now" ? "this week" : when === "past" ? "earlier" : "ahead"}`,
  about: "About these figures",
  aboutText: "The sizes are typical averages written by Solia Health from general obstetric references, not taken from your scans. The size comparisons are Solia Health's own. Nothing on this card is worked out from anything you logged, and nothing is sent anywhere.",
});
