/* A stand-in for Solia Health's backend at API_BASE (e2e/lib/serve.mjs), answered inside the browser with page.route: no
   real server runs and nothing leaves the machine. `state` is the mock's memory, so a spec can change what the server
   reports between page loads (e.g. sign-in becomes configured) and read what the app sent (`state.sent`). */
import { API_BASE } from "./serve.mjs";

const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type, authorization", "access-control-allow-methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS" };
const PNG_1PX = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
export const TOKEN = `${"t".repeat(40)}.${"s".repeat(43)}`;
export const account = (provider, email, name = "") => ({ id: `acct_${provider}_0001`, provider, email, name, createdAt: "2026-11-12T10:00:00.000Z" });

export function newApiState(over = {}) {
  return {
    providers: { apple: true, google: true, facebook: true, email: true },
    code: "123456",
    sources: { oura: true, terra: true },
    evidence: null, // (body) => { status, json } for POST /api/ai/evidence
    chat: null, weekly: null, // the same for POST /api/ai/chat and /api/ai/weekly
    meal: null, // (body) => { status, json } for POST /api/ai/meal (Meal photos)
    ask: null, // (body, auth) => { status, json } for POST /api/ai/ask (Ask's AI fallback); null = the written library's 200
    promotions: null, // GET /api/promotions/active answers { version: 1, promotions: this } when set; null = 404
    catalog: null, // GET /api/shop/catalog answers this (any JSON) when set; null = 404, so the app keeps its bundled catalog
    orgs: {}, // slug → the public config GET /api/orgs/:slug/config and POST /api/orgs/join answer (upgrade-enterprise Task 3)
    orgCodes: {}, // invite code → slug
    appConfig: null, // GET /api/app-config (the owner's app settings, upgrade-enterprise Task 2) answers this when set; null = 404 (built-in defaults)
    tapStatus: 204, // POST /api/shop/tap (the anonymous shop tap count)
    feedbackStatus: 201, // POST /api/feedback (You → Help & about's feedback sheet)
    usage: null, // the GET /api/ai/usage answer ({ usage, resetsOn }), or null for 401
    usageStatus: 204, // POST /api/usage/daily (anonymous usage counts, 2026-12-17): an empty answer
    news: { email: "maya@example.com", subscribed: false }, // GET/PUT /api/marketing/me (the news list, 2026-12-17); email null = an account without one
    sent: [],
    ...over,
  };
}

/** Routes every request to API_BASE on this page (or context) through `state`. */
export async function mockApi(target, state) {
  await target.route(`${API_BASE}/**`, async (route) => {
    const req = route.request();
    const u = new URL(req.url());
    const method = req.method();
    if (method === "OPTIONS") return route.fulfill({ status: 204, headers: CORS });
    let body = null; try { body = req.postDataJSON(); } catch { body = null; }
    state.sent.push({ method, path: u.pathname, search: u.search, body, auth: req.headers().authorization || null, cookie: req.headers().cookie || null, referer: req.headers().referer || null, headers: Object.keys(req.headers()) });
    const json = (status, obj) => route.fulfill({ status, headers: { ...CORS, "content-type": "application/json" }, body: JSON.stringify(obj) });
    const p = u.pathname;
    if (p === "/api/accounts/config") return json(200, { providers: state.providers });
    if (p === "/api/accounts/email/start") return json(200, { sent: true });
    if (p === "/api/accounts/email/verify") return body?.code === state.code ? json(200, { token: TOKEN, account: account("email", body.email) }) : json(401, { error: "that code isn't right", why: "wrong" });
    const start = /^\/api\/oauth\/(apple|google|facebook)\/start$/.exec(p);
    if (start) return route.fulfill({ status: 302, headers: { location: `${u.searchParams.get("return")}#oauth=mockcode-${start[1]}` } });
    if (p === "/api/accounts/provider") {
      const id = /^mockcode-(apple|google|facebook)$/.exec(body?.code || "")?.[1];
      return id ? json(200, { token: TOKEN, account: account(id, id === "facebook" ? "" : `maya@${id}.example`, "Maya Lin") }) : json(404, { error: "code unknown" });
    }
    if (p === "/api/accounts/sign-out") return route.fulfill({ status: 204, headers: CORS });
    if (p === "/api/accounts/me" && method === "GET") return req.headers().authorization === `Bearer ${TOKEN}` ? json(200, { account: account("email", "maya@x.example") }) : json(401, { error: "not signed in" }); // "the account is in use" (Task 2)
    if (p === "/api/accounts/me" && method === "DELETE") return route.fulfill({ status: 204, headers: CORS });
    if (p === "/api/integrations/sources") return json(200, state.sources);
    if (p === "/api/ai/status") return json(200, { ready: true });
    if (p === "/api/ai/usage") return state.usage ? json(200, state.usage) : json(401, { error: "not signed in" });
    if (p === "/api/ai/chat" && state.chat) { const r = state.chat(body); return json(r.status, r.json); }
    if (p === "/api/ai/weekly" && state.weekly) { const r = state.weekly(body); return json(r.status, r.json); }
    if (p === "/api/ai/evidence" && state.evidence) { const r = state.evidence(body); return json(r.status, r.json); }
    if (p === "/api/ai/meal" && state.meal) { const r = state.meal(body); return json(r.status, r.json); }
    if (p === "/api/promotions/active") return state.promotions == null ? json(404, { error: "not in the mock" }) : json(200, { version: 1, promotions: state.promotions });
    if (p === "/api/shop/tap" && method === "POST") return route.fulfill({ status: state.tapStatus || 204, headers: CORS }); // the anonymous tap count: an empty answer
    if (p === "/api/usage/daily" && method === "POST") return route.fulfill({ status: state.usageStatus || 204, headers: CORS });
    if (p === "/api/marketing/me" && (method === "GET" || method === "PUT")) {
      if (req.headers().authorization !== `Bearer ${TOKEN}`) return json(401, { error: "not signed in" });
      const n = state.news;
      if (method === "PUT") {
        if (!n.email) return json(409, { reason: "no-email" });
        if (typeof body?.subscribed !== "boolean" || Object.keys(body).length !== 1) return json(400, { error: "bad body" });
        n.subscribed = body.subscribed;
      }
      return json(200, n.email ? { email: n.email, subscribed: n.subscribed, canSubscribe: true } : { email: null, subscribed: false, canSubscribe: false, reason: "no-email" });
    }
    if (p === "/api/feedback" && method === "POST") return json(state.feedbackStatus || 201, state.feedbackStatus && state.feedbackStatus >= 400 ? { error: "refused" } : { ok: true });
    const orgCfg = /^\/api\/orgs\/([a-z0-9-]+)\/config$/.exec(p);
    if (orgCfg && method === "GET") return state.orgs[orgCfg[1]] ? json(200, state.orgs[orgCfg[1]]) : json(404, { error: "unknown organization" });
    if (p === "/api/orgs/join" && method === "POST") { const slug = body?.slug ?? state.orgCodes[String(body?.code || "")]; return state.orgs[slug] ? json(200, { org: state.orgs[slug], account: !!req.headers().authorization }) : json(404, { error: "unknown" }); }
    if (p === "/api/orgs/leave" && method === "POST") return route.fulfill({ status: 204, headers: CORS });
    if (p === "/api/app-config") return state.appConfig == null ? json(404, { error: "not in the mock" }) : json(200, state.appConfig);
    if (p === "/api/shop/catalog") return state.catalog == null ? json(404, { error: "not in the mock" }) : json(200, state.catalog);
    if (/^\/api\/shop\/images\/[a-f0-9]{24}$/.test(p)) return route.fulfill({ status: 200, headers: { ...CORS, "content-type": "image/png", "cache-control": "public, max-age=31536000, immutable" }, body: PNG_1PX });
    if (p === "/api/ai/ask" && state.ask) { const r = state.ask(body, req.headers().authorization || null); return json(r.status, r.json); }
    if (p === "/api/ai/ask") return json(200, { provider: "rules", answer: "A written answer.", source_note: null, ask_your_doctor: null, urgent: false });
    return json(404, { error: "not in the mock" });
  });
}
