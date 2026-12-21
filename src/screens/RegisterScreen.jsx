import StageArt, { stageArtKey } from "../components/StageArt.jsx";
import { ACCOUNTS_HERE } from "../lib/cloudBackup.js";
import { useEffect, useId, useRef, useState } from "react";
import { CADENCE, stagePalettes } from "../lib/constants.js";
import { hasServer } from "../lib/api.js";
import { support as reminderSupport } from "../lib/notifications.js";
import { isNative } from "../lib/native.js";
import { TERMS_URL, PRIVACY_URL, POLICY_LINKS_READY, openExternal } from "../lib/links.js";
import { allFlagGroups } from "../lib/pulse.js";
import { reduceMotion } from "../lib/motion.js";
import { paletteFor } from "../lib/appearance.js";
import { localDay } from "../lib/engine.js";
import { stageCardsFor, ORG_COPY } from "../lib/org.js";
import DueFromPeriod from "../components/DueFromPeriod.jsx";
import { REG_STAGE, STAGE_LABELS, STEP_COPY, CYCLE_LENS, PCOS_ANSWERS, regSteps, missingFor, dueDateBounds, toggleStage, primaryStage, cleanStages, stageSummary } from "../lib/onboarding.js";
import { MODULE_FRAMING } from "../lib/modules.js";
import { IBadge } from "../components/ui/index.js";
import { FEATURES, remindersInBuild } from "../lib/features.js";
import { serverSees, consentDeleteFact, consentDetails, consentBackupFact } from "../lib/disclosures.js";
import Details, { WebReminderFacts } from "../components/Details.jsx";
import { ChipRow } from "../components/AnswerChips.jsx";
import Icon from "../components/Icon.jsx";
import SignInStep from "../components/SignInStep.jsx";
import { signinOff } from "../lib/signin.js";
import { t } from "../lib/i18n.js";
import { stepCopy } from "../locales/index.js";
import ImportHistory from "../components/ImportHistory.jsx";

/* Phase 2: registration (L11, spec §4.2) — phase-first, 4 steps (3 for Menopause & beyond), routed by
   lib/onboarding.js regSteps(primary stage): Stage (pick all that fit) → Device → Cycle (My Cycle, Trying to conceive, Perimenopause) |
   Pregnancy (Pregnant) | nothing (Menopause & beyond) → Consent. Required: a stage, a typical cycle length (cycle
   stages only) and the consent box. Everything else can be skipped; the remaining answers (age band, ZIP,
   regularity, reproductive history, health background, goals, sleep, activity) live in Settings → About you
   (components/AboutYou.jsx) and are never asked here. Red state appears only after the user taps Continue with
   required fields missing; optional fields never turn red.
   Task 1 (owner request 2026-11-12): in a build with the signin flag, "Create your account" (components/SignInStep.jsx)
   comes first: Apple, Google, Facebook or an email code; while sign-in is required and the server has one the only skip
   is the guest window's "Try it first" (lib/guest.js, 2026-11-16; none with VITE_GUEST_HOURS=0), else
   "Continue without an account" with the reason. The account holds how she signed in, her email and name; every answer
   on these steps is still stored only on this device (App.jsx finishReg), never in the account. Registration data
   reaches Cyra's server only through opt-ins: the check-in cadence (sent for web push along with the Settings
   reminder time and the browser's time zone); the coarse life-stage group in anonymous weekly counts; and, with
   a sign-in, the account record above. A finished sign-in (native or after a web redirect) lands on the stage step. Answers also leave inside an encrypted backup the
   user saves (minus the ZIP and the age band). No registration answer goes into a POTS report or spreadsheet
   (lib/potsReport.js reads POTS data and app state only; tested). The first name is added only if she ticks it.
   UI O1: the short path first (inputs, then Anonymous Mode, then the providers 3-up with Apple leftmost, both
   detail panels last); the chosen stage's palette from the moment she picks it (App.jsx regPal); each step slides
   in, scrolls to the top and hands focus to its heading; the progress strip is a progressbar; "None" answers are
   exclusive. The check-in rhythm grid sits under "Remind me on this device" and shows only while it is ticked.
   L4 (feature flags, lib/features.js): the provider row (Apple first), its note and "Exactly what's shared" exist
   only in builds with signin (off by default: production mounts no oauth module). The weekly-counts consent row
   needs counts and a server; "Remind me" on the web needs webReminders and a server; the cadence question shows
   only where this build has reminders (phones always). Every flag-dependent sentence ("What Cyra's server sees",
   the fifth consent fact, "The details") comes from lib/disclosures.js, and equals the pre-L4 text when every flag
   is on. */
// The icon beside each data fact on the consent step (decorative; the sentence is unchanged).
const FACT_ICONS = ["lock", "share", "heart", "clipboard", "trash", "file"];

export default function RegisterScreen({ reg, setReg, regStep, setRegStep, regTouched, setRegTouched, cadence, setCadence, finishReg, onBackToSplash, scheme = "light", signinStep = null, org = null, orgJoin = null, history = null }) {
  const steps = regSteps(reg.stage, { signin: !!signinStep });
  const key = steps[Math.min(regStep, steps.length - 1)];
  // A build with sign-in and a server has accounts: the Device step's "There's no Solia Health account" can't be said there.
  // While sign-in is switched off (no server, or none set up on it) the first step says so instead of "Create your account".
  const copyKey = key === "account" && signinStep && hasServer() ? "deviceSignin" : key === "signin" && signinStep && signinOff(signinStep.mode) ? "signinOff" : key;
  const rs = stepCopy(copyKey, STEP_COPY[copyKey]);
  const uid = useId();
  const labId = (k) => `${uid}-${k}`;
  const [dir, setDir] = useState("fwd"); // which way the step slides in
  const [histOpen, setHistOpen] = useState(false); // "Coming from another app?" on the cycle step
  const headRef = useRef(null);
  // Each step opens at the top with its heading focused (preventScroll, so the smooth scroll owns the motion).
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: reduceMotion() ? "auto" : "smooth" });
    headRef.current?.focus({ preventScroll: true });
  }, [regStep]);
  const miss = missingFor(key, reg);
  const bad = (k) => !!regTouched[key] && miss.includes(k);
  const rup = (k, v) => setReg((x) => ({ ...x, [k]: v }));
  // Stage cards are multi-pick (lib/onboarding.js toggleStage); reg.stage is always the one primary card.
  const picked = cleanStages(reg.stages && reg.stages.length ? reg.stages : reg.stage ? [reg.stage] : []);
  const pickStage = (lbl) => setReg((x) => {
    const stages = toggleStage(x.stages && x.stages.length ? x.stages : x.stage ? [x.stage] : [], lbl);
    return { ...x, stages, stage: primaryStage(stages) };
  });
  const summary = stageSummary(picked);
  // Anonymous Mode on: the name and email go, and their fields and the providers are hidden.
  const toggleAnon = () => setReg((x) => (x.anon ? { ...x, anon: false } : { ...x, anon: true, name: "", email: "" }));

  /* Consent choices: each one is shown only where it can do what it says. Reminders: on the
     phone, or in a browser that can show them when this build has a server. Weekly counts:
     only when this build has a server to count them. Nothing is pre-ticked. */
  const isNativeBuild = isNative();
  const remindKind = reminderSupport(); // "native" | "web" | "none"
  const webReminders = !isNativeBuild && remindKind === "web" && hasServer() && FEATURES.webReminders;
  const consentRows = [
    (isNativeBuild || webReminders) && ["notifOptin", "Remind me on this device", isNativeBuild ? "Scheduled on this phone — no server involved. No phone number, no texts, ever." : "A plain reminder, nothing about your health in it. Solia Health's server keeps this browser's push address and your reminder schedule; turning reminders off erases them. No phone number, no texts, ever."],
    hasServer() && FEATURES.counts && ["research", "Share anonymous weekly counts", "Solia Health's server gets your life stage group and which of a few symptoms you logged, each at most once a week. No dates, values or name. Counts already added can't be taken back."],
    // Until the published Terms and Privacy Policy can be linked, the box asks only for
    // agreement to what this screen itself says.
    ["terms", POLICY_LINKS_READY ? "I agree to the Terms & Privacy Policy" : "I agree to how Solia Health handles my data, as described above", POLICY_LINKS_READY ? "Nothing here is pre-ticked, and every optional choice can be changed later in Settings." : "Plain language, no dark patterns."],
  ].filter(Boolean);
  const opensIn = isNativeBuild ? "opens in your browser" : "opens in a new tab";
  const PolicyLink = ({ url, children }) => (
    <a className="linkbtn" href={url} target="_blank" rel="noopener noreferrer" aria-label={`${children} (${opensIn})`}
      style={{ display: "inline-flex", alignItems: "center", padding: "0 4px" }}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); openExternal(url); }}>{children}</a>
  );
  // The rhythm question (where this build has reminders) sits under "Remind me" and shows only while it is ticked.
  const rhythmHere = remindersInBuild(isNativeBuild);
  const b = key === "pregnancy" ? dueDateBounds(localDay()) : null;

  const go = (n, d) => { setDir(d); setRegStep(n); };
  const advance = () => {
    if (miss.length) {
      setRegTouched((tv) => ({ ...tv, [key]: true }));
      // The first marked field comes into view; the summary line below announces itself (role=alert).
      setTimeout(() => document.querySelector(".labErr, .inpErr, .err")?.scrollIntoView({ block: "center", behavior: reduceMotion() ? "auto" : "smooth" }), 0);
      return;
    }
    if (regStep < steps.length - 1) go(regStep + 1, "fwd"); else finishReg();
  };
  const back = () => { if (regStep > 0) go(regStep - 1, "back"); else onBackToSplash?.(); };

  return (
    <main className="obwrap">
      {org ? <span className="mark orgmark"><span className="orgname">{org.name}</span><span className="sub">{ORG_COPY.poweredBy}</span></span> : <span className="mark">{t("onb.cyra")}<span className="sub">{t("onb.health")}</span></span>}
      <div className="prog" role="progressbar" aria-label={t("onb.setUpProgress")} aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={regStep + 1} style={{ marginTop: 14 }}>{steps.map((k, i) => <span key={k} className={i <= regStep ? "on" : ""} />)}</div>
      <div className="stepno">{t("onb.stepOf", { v0: regStep + 1, length: steps.length, short: rs.short })}</div>
      <div className={`regstep ${dir}`} key={regStep}>
      <h1 className="disp" tabIndex={-1} ref={headRef}>{rs.title}</h1>
      <p className="hint">{rs.sub}</p>

      {key === "signin" && signinStep && <SignInStep {...signinStep} onSkip={() => go(regStep + 1, "fwd")} />}

      {key === "stage" && (
        <>
          <div role="group" aria-label={t("onb.stagesPickAll")} className={`regcards ${bad("stage") ? "err" : ""}`}>
            {stageCardsFor(org).map(([lbl, d]) => {
              const on = picked.includes(lbl);
              return (
                <button key={lbl} type="button" aria-pressed={on} className={`stagecard hasart ${on ? "on" : ""}`} onClick={() => pickStage(lbl)}>
                  <StageArt k={stageArtKey({ card: lbl })} small />
                  <b>{lbl}</b><span>{d}</span>
                  <span className="swatch-dot" aria-hidden="true" style={{ background: paletteFor(stagePalettes(REG_STAGE[lbl], STAGE_LABELS[lbl])[0], scheme).primary }} />
                  {on && <Icon name="check" size={18} className="stagecheck" />}
                </button>
              );
            })}
          </div>
          <p className="hint stagesummary" aria-live="polite">{summary || t("onb.stagesAloneNote")}</p>
          {/* 2026-11-25 (upgrade-enterprise Task 3): an optional invite code from a clinic or employer (builds with a
              server); a joined organization shows only its stages above. */}
          {orgJoin}
          {org && <p className="hint regorg">{ORG_COPY.cardIn(org.name)}</p>}
        </>
      )}

      {/* Calm R2: "Living with PCOS?" — optional (Continue works with nothing picked); a second tap clears the answer.
          Yes or "I suspect it" turns the PCOS module on at finishReg (lib/onboarding.js pcosModuleFrom). */}
      {key === "pcos" && (
        <>
          <div role="group" aria-label={t("onb.livingWithPcosOptional")} className="pcosopts">
            {PCOS_ANSWERS.map(([id]) => (
              <button key={id} type="button" aria-pressed={reg.pcos === id} className={`mc pcosopt ${reg.pcos === id ? "on" : ""}`} onClick={() => rup("pcos", reg.pcos === id ? null : id)}>
                {reg.pcos === id && <Icon name="check" size={16} />}{t(`onb.pcos.${id}`)}
              </button>
            ))}
          </div>
          <div className="pcosnote">
            <IBadge icon="sparkle" tint="body" size={34} />
            <p>{MODULE_FRAMING}</p>
          </div>
        </>
      )}

      {key === "account" && (
        <>
          {!reg.anon && (
            <>
              <input className="inp" placeholder={t("onb.firstNameOptional")} aria-label={t("onb.firstNameOptional")} autoComplete="off" value={reg.name} onChange={(e) => rup("name", e.target.value)} />
              <input className="inp" placeholder={t("onb.emailOptional")} aria-label={t("onb.emailOptionalKeptOnlyOn")} type="email" autoComplete="off" value={reg.email} onChange={(e) => rup("email", e.target.value)} />
              <p className="rfoot inphelp">{t("onb.keptOnlyOnThisDevice")}</p>
            </>
          )}
          <button className="ghostbtn quiet" aria-pressed={!!reg.anon} onClick={toggleAnon}>{reg.anon ? t("onb.anonymousModeOn") : t("onb.continueInAnonymousModeInstead")}</button>
          <Details label={t("onb.whatCyrasServerSees")}>
            <ul>{serverSees(FEATURES, hasServer(), ACCOUNTS_HERE).map((tv) => <li key={tv}>{tv}</li>)}</ul>
          </Details>
        </>
      )}

      {key === "cycle" && (
        <>
          <ChipRow id={labId("cycleLen")} label={t("onb.typicalCycleLength")} options={CYCLE_LENS} value={reg.cycleLen} onPick={(v) => rup("cycleLen", v)} bad={bad("cycleLen")} />
          <p className="lab">{t("onb.firstDayOfYourLast")}</p>
          <input className="inp" type="date" aria-label={t("onb.firstDayOfYourLast2")} value={reg.lastPeriod} onChange={(e) => rup("lastPeriod", e.target.value)} />
          {/* Bring your history (2026-12-21): optional and closed until she opens it; the step continues without it. */}
          {history && (
            <>
              <button type="button" className="ghostbtn quiet" aria-expanded={histOpen} aria-controls="reg-history" onClick={() => setHistOpen((v) => !v)}>{t("imp.onbToggle")}</button>
              <div id="reg-history" className="plaincard reghistory" hidden={!histOpen}>{histOpen && <ImportHistory {...history} idp="reg-imp" level={2} />}</div>
            </>
          )}
        </>
      )}

      {key === "pregnancy" && (
        <>
          <p className="lab" id={labId("due")}>{t("onb.whenIsYourBabyDue")}</p>
          <input className="inp" type="date" aria-labelledby={labId("due")} min={b.min} max={b.max} value={reg.dueDate} onChange={(e) => rup("dueDate", e.target.value)} />
          <p className="rfoot">{t("onb.notSureYetLeaveIt")}</p>
          <DueFromPeriod idp="reg-due" todayIso={localDay()} onDue={(d) => rup("dueDate", d)} />
          {/* A Clue download holds her due date (2026-12-21, lib/importHistory.js readDownload): offered while the field is empty. */}
          {history && (
            <>
              <button type="button" className="ghostbtn quiet" aria-expanded={histOpen} aria-controls="reg-history" onClick={() => setHistOpen((v) => !v)}>{t("imp.onbToggle")}</button>
              <div id="reg-history" className="plaincard reghistory" hidden={!histOpen}>{histOpen && <ImportHistory {...history} idp="reg-imp" level={2} due={{ wanted: !reg.dueDate, onSet: (d) => rup("dueDate", d) }} />}</div>
            </>
          )}
        </>
      )}

      {key === "consent" && (
        <>
          <div className="consentcard">
            <b>{t("onb.whatCyraDoesWithYour")}</b>
            <ul className="rlist icons" style={{ marginTop: 6 }}>
              {[
                "Your health log is stored on this device, and your patterns are worked out here.",
                "Nothing about your health leaves this device unless you turn on a feature that sends it, or take it out yourself.",
                "Never sold. Care partners get nothing from Solia Health about you.",
                "Doctor sharing happens only when you send it or save a file yourself.",
                consentDeleteFact(FEATURES, isNativeBuild),
                consentBackupFact(ACCOUNTS_HERE),
              ].map((txt, i) => <li key={i}><Icon name={FACT_ICONS[i]} className="labico" />{txt}</li>)}
            </ul>
            <Details label={t("onb.theDetails")}>
              <ul>{consentDetails(FEATURES, isNativeBuild).map((tv) => <li key={tv}>{tv}</li>)}</ul>
            </Details>
          </div>
          {consentRows.map(([k, t2, d]) => [
            <button key={k} role="checkbox" aria-checked={!!(reg[k])} aria-controls={k === "notifOptin" && rhythmHere && reg.notifOptin ? labId("cadwrap") : undefined} className={`consentopt ${reg[k] ? "on" : ""} ${k === "terms" && bad("terms") ? "inpErr" : ""}`} style={{ marginBottom: 9 }} onClick={() => rup(k, !reg[k])}>
              <span className="ckbox">{reg[k] ? "✓" : ""}</span>
              <span><b>{t2}</b><br />{d}</span>
            </button>,
            k === "notifOptin" && webReminders && <Details key={`${k}-more`} label={t("onb.exactlyWhatsKept")}><WebReminderFacts /></Details>,
            k === "notifOptin" && rhythmHere && reg.notifOptin && (
              <div key={`${k}-rhythm`} className="cadwrap" id={labId("cadwrap")}>
                <p className="lab" id={labId("cadence")}>{t("onb.howOftenShouldCyraCheck")}</p>
                <div className="regcards cadgrid" role="group" aria-labelledby={labId("cadence")} style={{ marginBottom: 14 }}>
                  {CADENCE.map((cd) => (
                    <button key={cd.id} aria-pressed={cadence === cd.id} className={`stagecard ${cadence === cd.id ? "on" : ""}`} onClick={() => setCadence(cd.id)}><b>{cd.label}</b><span>{cd.desc}</span></button>
                  ))}
                </div>
                <p className="rfoot" style={{ marginBottom: 14 }}>{t("onb.youCanChangeThisAnytime")}</p>
              </div>
            ),
            k === "research" && (
              <Details key={`${k}-more`} label={t("onb.exactlyWhatsSent")}>
                <ul>
                  <li>{t("onb.theSymptomsThatCountBy", { v0: allFlagGroups() })}</li>
                  <li>{t("onb.sentAtMostOnceA")}</li>
                  <li>{t("onb.onceAWeekIsCounted")}</li>
                  <li>{t("onb.noDatesValuesNameOr")}</li>
                  <li>{t("onb.theyreAddedToTheWeekly")}</li>
                </ul>
              </Details>
            ),
          ])}
          {/* The documents sit next to the box, never inside it: opening one doesn't tick it. */}
          {POLICY_LINKS_READY ? (
            <p className="rfoot" style={{ margin: "-4px 0 9px", display: "flex", flexWrap: "wrap", alignItems: "center" }}>
              <PolicyLink url={TERMS_URL}>{t("onb.readTheTerms")}</PolicyLink>
              <span aria-hidden="true">·</span>
              <PolicyLink url={PRIVACY_URL}>{t("onb.readThePrivacyPolicy")}</PolicyLink>
            </p>
          ) : TERMS_URL || PRIVACY_URL ? (
            <p className="rfoot" style={{ margin: "-4px 0 9px", display: "flex", flexWrap: "wrap", alignItems: "center" }}>
              {TERMS_URL ? <PolicyLink url={TERMS_URL}>{t("onb.readTheTerms")}</PolicyLink> : <PolicyLink url={PRIVACY_URL}>{t("onb.readThePrivacyPolicy")}</PolicyLink>}
              <span>{t("onb.cyras")} {TERMS_URL ? t("onb.privacyPolicy") : t("onb.terms")} {t("onb.isntPublishedYetALater")}</span>
            </p>
          ) : (
            <p className="rfoot" style={{ margin: "0 0 9px" }}>{t("onb.cyrasTermsAndPrivacyPolicy")}</p>
          )}
        </>
      )}

      {regTouched[key] && miss.length > 0 && (
        <p className="errhint" role="alert">{t("onb.aFewFieldsStillNeed")}</p>
      )}
      </div>

      <div className="nav">
        <button className="back" onClick={back}>{t("onb.back")}</button>
        {(key !== "signin" || signinStep?.signedIn) && <button className="cta" onClick={advance}>{regStep < steps.length - 1 ? t("onb.continue") : (miss.length ? t("onb.completeRequiredFields") : t("onb.enterCyra"))}</button>}
      </div>
    </main>
  );
}
