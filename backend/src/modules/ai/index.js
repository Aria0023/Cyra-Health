// AI proxy: the app never talks to Anthropic directly and never holds a key.
// Task 3 adds POST /api/ai/evidence {question, summary?} (Pro "Ask with evidence": the web search tool limited to
// evidence sites, answers with numbered sources; evidence.js).
// Calm R8 adds POST /api/ai/weekly {summary} and POST /api/ai/chat {summary, question, history?}
// (Pro, her own switch, the exact body previewed in the app before every send; see tasks.js),
// and GET /api/ai/status → {ready} (true when a key is set; it reads nothing from the request).
// weekly and chat have no rules fallback: without ANTHROPIC_API_KEY they answer 503
// {error:"ai-not-configured"} and nothing is forwarded. Their bodies are capped at 16 kB (413),
// re-checked (400) and never logged or stored: a failure logs only its kind.
// The original task: POST /api/ai/ask {question[, stage]} (see tasks.js). The app
// answers questions from its on-device evidence library first and calls this only
// when the person has turned on "Also ask Cyra's AI when the library has no answer"
// and the library has no match. The question text is forwarded to Anthropic verbatim
// (trimmed to 500 characters): free text carries whatever she typed. 2026-12-21: ask is metered like the other AI tasks
// (usage.js kind "ask": paying Pro only, 20 a month, within the spend budget), so the app sends her session token with it. This module
// stores no question, answer or summary. The one thing it keeps is the monthly allowance (usage.js): how many evidence
// questions, chat messages and weekly write-ups each signed-in account has had this month (counts only), and
// GET /api/ai/usage reports them. 2026-12-20: the allowance is for paying Pro customers only (proStatus.js asks
// RevenueCat, with her account number only, and remembers the answer in memory for 10 minutes; nothing on disk).
// 2026-12-21: each account also has a monthly spend budget by plan; her row adds what her requests cost (usage.js). The client address is used only in memory for the rate limit, as
// a salted hash (salt changes daily) that is dropped about a minute (60-65 s) after the
// last request. welcome / route / insight are no longer mounted — the app makes its
// welcome and life-stage routing on the device, so POST /api/ai/{welcome,route,insight}
// answer 404.
//
// 2026-11-19: writeText / ctx.aiWrite (below) lend the same client to the insights module for the owners' weekly
// report, written from business totals only (docs/plans/tracking-reports.md Task 4). Nothing from a user goes that way.
//
// 2026-11-19: spend.js keeps what each answered request used (token and web-search totals per UTC day and kind, nothing
// about who asked or what was said), for the portal's AI costs estimate (docs/plans/launch-tools.md Task 2).
//
// 2026-11-19: POST /api/ai/meal { image } (Pro "Meal photos", her own switch; meal.js): the one request that carries a
// photo. She sees the exact image before every send. The photo and the answer are never stored or logged; only the
// month's count (usage.js, kind "meal") and the day's token totals (spend.js, kind "meal") are kept.
//
// Provider selection: ANTHROPIC_API_KEY set → Claude via the official SDK, one attempt
// (no retry) with a 12-second limit — inside the app's 15-second wait — and the
// server-side refusal fallback on. Otherwise, or on any API error / refusal /
// malformed output, the deterministic library answers (HTTP 200, provider: "rules").
import Anthropic from "@anthropic-ai/sdk";
import { TASKS } from "./tasks.js";
import { mountEvidence } from "./evidence.js";
import { mountMeal } from "./meal.js";
import { rateLimiter } from "../../core/memory.js";
import { usageMeter, limitsFrom, trialLimitsFrom, budgetsFrom } from "./usage.js";
import { spendRecorder, cleanPrices } from "./spend.js";
import { proChecker } from "./proStatus.js";
import { revenueCat } from "../subscriptions/revenuecat.js";

export const basePath = "/api/ai";

async function callClaude(client, model, task, value, onUsage = null) {
  const response = await client.beta.messages.create({
    model,
    max_tokens: task.maxTokens || 1024,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: task.system,
    output_config: { effort: task.effort || "low", format: { type: "json_schema", schema: task.schema } },
    messages: task.messages ? task.messages(value) : [{ role: "user", content: task.prompt(value) }],
  });
  onUsage?.(response.usage); // spend totals (spend.js): token counts only, also for a refusal or a truncated answer
  if (response.stop_reason === "refusal") throw Object.assign(new Error("model declined"), { cat: `model declined (${String(response.stop_details?.category || "unspecified").slice(0, 40)})` });
  if (response.stop_reason === "max_tokens") throw Object.assign(new Error("model output truncated"), { cat: `output truncated at max_tokens (${response.usage?.output_tokens ?? "?"} tokens)` });
  const text = response.content.filter((b) => b.type === "text").map((b) => b.text).join("");
  return task.clean(JSON.parse(text));
}

/** What went wrong, as a fixed category (never the request or the answer). */
export const errorKind = (e) => (e instanceof Anthropic.RateLimitError ? "rate-limited" : e instanceof Anthropic.AuthenticationError ? "bad API key" : e instanceof Anthropic.APIConnectionTimeoutError ? "timed out" : e instanceof Anthropic.APIConnectionError ? "connection error" : e instanceof Anthropic.APIError ? `API ${e.status}` : e?.cat || e?.constructor?.name || "error");

/**
 * One plain-text answer from Claude for a server-side job that is not one of the app's tasks (the owners' weekly report,
 * insights/report.js: business totals only, never anything from a user). The same client and model as the tasks above,
 * effort "low", no thinking parameter (adaptive thinking is the model's default and can't be turned off), the
 * server-side refusal fallback on. Throws an Error with a fixed `cat` on a refusal, a truncated answer or an API error,
 * so the caller can fall back; it never logs.
 */
export async function writeText(client, model, { system, prompt, maxTokens = 4000, timeoutMs = 60_000, onUsage = null } = {}) {
  let response;
  try {
    response = await client.beta.messages.create({
      model,
      max_tokens: maxTokens,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system,
      output_config: { effort: "low" },
      messages: [{ role: "user", content: prompt }],
    }, { timeout: timeoutMs });
  } catch (e) { throw Object.assign(new Error("ai call failed"), { cat: errorKind(e) }); }
  onUsage?.(response.usage);
  if (response.stop_reason === "refusal") throw Object.assign(new Error("model declined"), { cat: `model declined (${String(response.stop_details?.category || "unspecified").slice(0, 40)})` });
  if (response.stop_reason === "max_tokens") throw Object.assign(new Error("model output truncated"), { cat: `output truncated at max_tokens (${response.usage?.output_tokens ?? "?"} tokens)` });
  return response.content.filter((b) => b.type === "text").map((b) => b.text).join("");
}

export function mount(router, ctx, { rc: rcOpt = null, clock = Date.now } = {}) {
  const { config } = ctx;
  const model = process.env.AI_MODEL || config.ai?.model || "claude-opus-5-5";
  const key = process.env.ANTHROPIC_API_KEY;
  const timeout = Number(config.ai?.timeoutMs) > 0 ? Number(config.ai.timeoutMs) : 12_000;
  const client = key ? new Anthropic({ apiKey: key, timeout, maxRetries: 0 }) : null;
  const allow = rateLimiter({ perMinute: config.ai?.perMinute || 20 });
  // 2026-12-20 / 2026-12-21 (owner decisions): AI is for paying customers only, within a monthly spend budget by plan.
  // proStatus.js asks RevenueCat (5-second limit; the answer kept in memory 10 minutes) whether a signed-in account is in
  // a paid Pro period and on which plan; usage.js applies the counts (config.ai.monthly, or config.ai.trialMonthly when
  // not paying: none by default) and the budget (config.ai.monthlyBudgetUsd), priced like the portal's AI costs page
  // (ctx.aiPricesNow, an owner's edit, else config.ai.prices). ctx.aiProOnly / ctx.aiMeter feed the portal.
  const pro = proChecker({ rc: rcOpt || revenueCat({ timeoutMs: 5000 }), store: ctx.store, clock });
  const basePrices = cleanPrices(config.ai?.prices);
  const meter = usageMeter({ store: ctx.store, who: (req) => (ctx.accountWho ? ctx.accountWho(req) : null), signinReady: () => !!ctx.accountSigninReady?.(), requireSignin: config.ai?.signinRequired !== false,
    limits: limitsFrom(config.ai?.monthly), trialLimits: trialLimitsFrom(config.ai?.trialMonthly), budgets: budgetsFrom(config.ai?.monthlyBudgetUsd),
    statusOf: (id) => pro.status(id), prices: async () => (ctx.aiPricesNow ? await ctx.aiPricesNow() : basePrices), clock });
  ctx.aiProOnly = pro;
  ctx.aiMeter = meter;
  // The monthly allowance applies to every AI task. 2026-12-21 (owner decision: no AI in the free version): "ask" (the app's
  // "Also ask Solia Health's AI" fallback) is metered too, as its own kind: paying Pro only, counted, within the spend
  // budget. Without a key it still answers from the written library (its rules fallback), which is not AI and not counted.
  const METERED = new Set(["weekly", "chat", "ask"]);
  // Shared with the insights module (the owners' weekly report): present only when a key is set, so "no key" is a plain
  // template there. Read at call time, so the mount order of the two modules doesn't matter.
  // Spend totals (spend.js, docs/plans/launch-tools.md Task 2): what each answered request used, summed per UTC day and
  // kind. Token and web-search counts only; never who asked or what was said. ctx.onAiSpend (insights: the budget alert)
  // is read at call time, so the mount order doesn't matter.
  const spend = spendRecorder({ store: ctx.store, onRecord: () => ctx.onAiSpend?.() });
  ctx.aiSpend = spend;
  if (client) ctx.aiWrite = (args) => writeText(client, model, { ...args, onUsage: (u) => spend.record("report", u) });
  console.log(`[cyra] ai provider: ${client ? model : "rules fallback (ANTHROPIC_API_KEY not set)"}; tasks: ${Object.keys(TASKS).join(", ")}, evidence, meal`);

  // Whether this server can reach Cyra's AI at all (the app shows "AI isn't set up on this server yet" when not).
  router.get("/status", (req, res) => { res.set("cache-control", "no-store"); res.json({ ready: !!client }); });

  // This month's allowance for the person asking: { usage: { evidence|chat|weekly|meal|ask: { used, limit } }, plan, budgetUsed,
  // resetsOn } (plan "paid" | "trial"; each limit is the one that applies to her; budgetUsed a share, never dollars).
  router.get("/usage", async (req, res) => {
    res.set("cache-control", "no-store");
    if (!allow(req.ip)) return res.status(429).json({ error: "too many requests — try again in a minute" });
    const u = await meter.usage(req);
    if (!u.ok) return res.status(u.status).json(u.body);
    res.json({ usage: u.usage, plan: u.plan, budgetUsed: u.budgetUsed, resetsOn: u.resetsOn });
  });

  // Task 3, "Ask with evidence" (Pro): its own client (a web-searching answer takes longer than the 12 s ask: 60 s, one
  // attempt) and its own, tighter rate limit. See evidence.js.
  const evTimeout = Number(config.ai?.evidenceTimeoutMs) > 0 ? Number(config.ai.evidenceTimeoutMs) : 60_000;
  const evClient = key ? new Anthropic({ apiKey: key, timeout: evTimeout, maxRetries: 0 }) : null;
  mountEvidence(router, { client: evClient, model, allow: rateLimiter({ perMinute: config.ai?.evidencePerMinute || 6 }), meter, onUsage: (u) => spend.record("evidence", u) });

  // Meal photos (Pro; meal.js): its own client (reading a photo can take longer than the 12 s ask: 30 s, one attempt)
  // and its own, tighter rate limit. server.js gives this one path a larger body parser.
  const mealTimeout = Number(config.ai?.mealTimeoutMs) > 0 ? Number(config.ai.mealTimeoutMs) : 30_000;
  const mealClient = key ? new Anthropic({ apiKey: key, timeout: mealTimeout, maxRetries: 0 }) : null;
  mountMeal(router, { client: mealClient, model, allow: rateLimiter({ perMinute: config.ai?.mealPerMinute || 6 }), meter, onUsage: (u) => spend.record("meal", u) });

  for (const [name, task] of Object.entries(TASKS)) {
    router.post(`/${name}`, async (req, res) => {
      if (!allow(req.ip)) return res.status(429).json({ error: "too many requests — try again in a minute" });
      if (!task.fallback) {
        let size = 0; try { size = JSON.stringify(req.body || {}).length; } catch { size = Infinity; }
        if (size > 16_384) return res.status(413).json({ error: "body too large" });
      }
      const input = task.validate(req.body || {});
      if (input.error) return res.status(400).json({ error: input.error });
      const early = task.preflight ? task.preflight(input.value) : null;
      if (early) return res.json({ provider: "safety", ...early });
      if (!client) return task.fallback ? res.json({ provider: "rules", ...task.fallback(input.value) }) : res.status(503).json({ error: "ai-not-configured" });
      const gate = METERED.has(name) ? await meter.check(req, name) : null;
      if (gate && !gate.ok) return res.status(gate.status).json(gate.body);
      try {
        const out = await callClaude(client, model, task, input.value, (u) => { spend.record(name, u); gate?.charge(u); });
        const usage = gate ? await gate.commit() : undefined;
        res.json({ provider: model, ...out, ...(usage ? { usage } : {}) });
      } catch (e) {
        const kind = errorKind(e);
        if (!task.fallback) { console.warn(`[cyra] ai/${name}: ${kind} — no answer`); return res.status(502).json({ error: "no-answer" }); }
        console.warn(`[cyra] ai/${name}: ${kind} — serving rules fallback`);
        res.json({ provider: "rules", degraded: true, ...task.fallback(input.value) });
      } finally { gate?.end?.(); }
    });
  }
}
