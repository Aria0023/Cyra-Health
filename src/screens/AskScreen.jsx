import { useEffect, useRef } from "react";
import Advice from "../components/Advice.jsx";
import Icon from "../components/Icon.jsx";
import Details, { AiFacts } from "../components/Details.jsx";
import { STARTERS } from "../lib/askStarters.js";
import { copyText } from "../lib/clipboard.js";
import { reduceMotion } from "../lib/motion.js";
import { t } from "../lib/i18n.js";
import { Chip } from "../components/ui/index.js";
import { AI_COPY } from "../lib/aiFeatures.js";
import { PLAN_COPY } from "../lib/about.js";
import { LearnLink } from "../components/Learn.jsx";
import { MEDLINE_COPY, medlineForQuestion } from "../lib/medlineplus.js";

/* Ask: free-text question → plain-language evidence answer with named source,
   one question to bring to the doctor, and urgent-flag routing. Cyra's written
   library answers on this device first; Cyra's AI is asked only when she turned it
   on below and the library has no answer (App.jsx runAsk). UI A1: a "Try asking" row of
   starters the library always answers (lib/askStarters.js), the answer landed on and
   focused with its source badge up top, the evidence base one citation per line, the
   visit question copyable, and a one-tap AI route out of an unmatched answer that sets
   the same visible opt-in and shows the same disclosure. */
export const AI_DISCLOSURE = "When this is on and the library can't answer, your typed words go through Solia Health's server to Anthropic, maker of the Claude AI, which keeps them for a limited time. Leave out identifying details.";

// The answer object the screen last landed on. Module-level on purpose: the tab panel remounts this
// screen on every tab switch, and coming back to a standing answer must not scroll or steal focus
// again, while a new answer (from the Ask button, a starter, or Patterns' "Ask about this →", which
// sets askOut before this screen mounts) always does. One App instance, so one marker.
let landedOn = null;

/* calm R5: `embedded` renders it as the "Ask Cyra" section of Mind → Journey (a section named by an h2, inside the
   Journey page's main) instead of a page of its own. Every control, sentence and behaviour is the same. */
/* 2026-12-21: the AI fallback is paying Pro only (plan aiAsk). aiPro: she has it; without it the switch is replaced by
   one calm line with the Pro chip and "See what Pro adds" (onPro opens the Pro sheet), or, during a store free trial
   (aiWaiting), the line that AI unlocks with the first payment. The library's answers stay free either way. */
export default function AskScreen({ org, stage, askQ, setAskQ, runAsk, askBusy, askOut, askAI, setAskAI, aiAvailable, aiPro = false, aiWaiting = false, onPro, potsOn = false, ping, embedded = false }) {
  const aiOn = aiAvailable && aiPro;
  const Wrap = embedded ? "section" : "main";
  const outRef = useRef(null);
  const starters = [...(STARTERS[stage] || STARTERS.peri), ...(potsOn ? STARTERS.pots : [])];
  const sourceLine = askOut?.source === "ai" ? "Written by Solia Health's AI (Claude, made by Anthropic) — not from the written library."
    : askOut?.source === "library" ? "From Solia Health's written library — answered on this device; nothing was sent."
    : askOut?.source === "server-library-attempted" ? "From Solia Health's written library. Your question was sent to Solia Health's server, which asked Solia Health's AI (Claude, made by Anthropic). Anthropic may have received it, but no AI answer came back."
    : askOut?.source === "server-library" ? "From Solia Health's written library. Your question was sent to Solia Health's server, but Solia Health's AI isn't set up there, so it didn't go to Anthropic."
    : null;
  // Source badge, mapped strictly from askOut.source: every library route (on the device, or the
  // server's rules fallback) is "Written library"; only an AI-written answer is "Cyra's AI"; an
  // error has no badge. It must agree with the footer sentence above, which is the authority.
  const badge = askOut?.source === "ai" ? ["Solia Health's AI", "u-ai"] : askOut && askOut.source !== "error" ? ["Written library", "u-visit"] : null;
  const unmatched = !!askOut && askOut.source === "library" && askOut.matched === false;
  // The library's own paragraphing (blank lines) is kept; no sentence scanner.
  const paragraphs = askOut ? String(askOut.answer || "").split(/\n\s*\n/) : [];
  const evidence = askOut?.source_note ? askOut.source_note.split(/;\s*/).filter(Boolean) : [];
  // MedlinePlus (2026-12-21): built-in summaries for the topics her question names, matched on this device; never under an urgent answer.
  const medline = askOut && !askOut.urgent && askOut.source !== "error" ? medlineForQuestion(askOut.question, undefined, stage) : [];

  // Land on the answer: the section top inside the viewport, then focus on the section itself so a
  // screen reader reads the card from its badge. Smooth only when the OS allows motion.
  useEffect(() => {
    const el = outRef.current;
    if (!askOut || askOut === landedOn || !el) return;
    landedOn = askOut;
    el.scrollIntoView?.({ behavior: reduceMotion() ? "auto" : "smooth", block: "start" });
    el.focus({ preventScroll: true });
  }, [askOut]);

  const startRow = (
    <div className="askstarters">
      {starters.map((q) => (
        <button key={q} type="button" className="askstarter" onClick={() => { setAskQ(q); runAsk(q); }}>{q}</button>
      ))}
    </div>
  );
  const onKey = (e) => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && !askBusy) { e.preventDefault(); runAsk(); } };
  return (
    <Wrap className={embedded ? "askpart" : undefined} id={embedded ? "ask" : undefined} aria-labelledby={embedded ? "ask-h" : undefined}>
      {embedded ? <h2 className="journeyh askh" id="ask-h"><span className="ibadge" data-tint="mind" aria-hidden="true"><Icon name="sparkle" size={18} /></span>{t("ask.ask", { name: org.title || org.name })}</h2> : <h1 className="disp">{t("ask.ask", { name: org.title || org.name })}</h1>}
      <p className="hint">{t("ask.plainLanguageAnswersFromCyras")}{aiOn && t("ask.ifYouTurnOnCyras")}</p>
      <div className={askOut ? "askstart" : "askstart askintro"}>
        <p className="section-lab">{t("ask.tryAsking")}</p>
        {startRow}
      </div>
      <label htmlFor="ask-q" className="section-lab">{t("ask.yourQuestion")}</label>
      <textarea id="ask-q" className="inp" rows={3} maxLength={500} style={{ resize: "none", fontFamily: "inherit" }} placeholder={stage === "preg" ? t("ask.eGIsItSafe") : stage === "periods" ? t("ask.eGWhyAreMy") : t("ask.eGDoesHormoneTherapy")} value={askQ} onChange={(e) => setAskQ(e.target.value)} onKeyDown={onKey} />
      {askQ.length > 400 && <p className="rfoot askcount" aria-live="polite">{t("ask.500Characters", { length: askQ.length })}</p>}
      {aiAvailable && !aiPro && (
        <div className="askpro" id="ask-ai-pro">
          <p className="hint"><Chip variant="pro" /> {aiWaiting ? AI_COPY.waiting : AI_COPY.askLocked}</p>
          {!aiWaiting && onPro && <button type="button" className="ghostbtn" aria-haspopup="dialog" onClick={onPro}>{PLAN_COPY.see}</button>}
        </div>
      )}
      {aiOn && (
        <>
          <button role="checkbox" aria-checked={!!askAI} aria-describedby="ask-ai-disclosure" className={`consentopt ${askAI ? "on" : ""}`} style={{ marginBottom: 6 }} onClick={() => setAskAI(!askAI)}>
            <span className="ckbox" aria-hidden="true">{askAI ? "✓" : ""}</span>
            <span><b>{t("ask.alsoAskCyrasAiWhen")}</b></span>
          </button>
          <p className="rfoot" id="ask-ai-disclosure" style={{ margin: "0 0 4px" }}>{AI_DISCLOSURE}</p>
          <Details label={t("ask.exactlyWhatsSent")}><AiFacts /></Details>
        </>
      )}
      <button className="cta" onClick={runAsk} disabled={askBusy}>{askBusy ? <><span className="askspin" aria-hidden="true" />{t("ask.askingCyrasAi")}</> : t("ask.ask2")}</button>
      <section className="askout" aria-live="polite" aria-atomic="true" tabIndex={-1} ref={outRef}>
        {askBusy && <p className="rfoot" role="status">{t("ask.askingCyrasAi")}</p>}
        {askOut && (
          <div className={`card askcard ${askOut.urgent ? "askurgent" : ""}`} key={askOut.question + askOut.source}>
            <div className="asksrc">
              {badge && <span className={`uchip ${badge[1]}`}>{badge[0]}</span>}
              {askOut.question && <span className="asksrc-q">{askOut.question}</span>}
            </div>
            {askOut.urgent && <div style={{ marginBottom: 10 }}><Advice urgency="today">{t("ask.thisSoundsLikeSomethingTo")}</Advice></div>}
            {paragraphs.map((tv, i) => <p key={i} className="asktext">{tv}</p>)}
            {evidence.length > 0 && (
              <p className="askev"><span className="askev-lab">{t("ask.evidenceBase")} </span>{evidence.map((e, i) => <span key={i} className="askev-i">{e}{i < evidence.length - 1 ? "; " : ""}</span>)}</p>
            )}
            {askOut.ask_your_doctor && (
              <div className="askvisit">
                <Advice urgency="visit">{t("ask.worthAsking", { ask_your_doctor: askOut.ask_your_doctor })}</Advice>
                <button type="button" className="linkbtn askcopy" onClick={() => copyText(askOut.ask_your_doctor, "Question copied", ping)}>{t("ask.copyQuestion")}</button>
              </div>
            )}
            {medline.length > 0 && (
              <p className="learnrow-wrap askmp">{medline.map((m) => <LearnLink key={m.id} id={`mp:${m.id}`} label={`${MEDLINE_COPY.readMore}: ${m.title}`} />)}</p>
            )}
            {unmatched && (
              <div className="askagain">
                <p className="section-lab">{t("ask.theLibraryCanAnswer")}</p>
                {startRow}
              </div>
            )}
            {askOut.offerAI && aiOn && (
              <>
                <p className="rfoot" style={{ marginTop: 10 }}>{t("ask.cyrasAiCanTryQuestions")}</p>
                {aiOn && !askAI && (
                  <>
                    {/* One tap does both: it turns the visible, persisted opt-in on and sends this one question. The override is needed because runAsk would otherwise read the saved choice from before this render and return the unmatched card again. */}
                    <button type="button" className="ghostbtn" onClick={() => { setAskAI(true); runAsk(askOut.question, { ai: true }); }}>{t("ask.askCyrasAiAboutThis")}</button>
                    <p className="rfoot">{AI_DISCLOSURE}</p>
                  </>
                )}
              </>
            )}
            <footer className="askfoot">
              {sourceLine && <p className="rfoot">{sourceLine}</p>}
              <p className="rfoot">{t("ask.plainLanguageEducationNotMedical")}</p>
            </footer>
          </div>
        )}
      </section>
      <p className="rfoot" style={{ marginTop: 14 }}>{aiOn
        ? t("ask.questionsTheLibraryAnswersStay")
        : t("ask.questionsAreAnsweredOnThis")}</p>
    </Wrap>
  );
}
