/* News emails (2026-12-17, docs/plans/email-list-usage.md Feature 1; backend module marketing). OPT-IN: in a build with a
   server, sign-in and the `marketing` flag (lib/features.js, off by default), the sign-in step shows an UNTICKED box "Email
   me news from Solia Health", and You → Plan & account a switch. Only the signed-in account's own address is ever used: the
   server reads it from the account. The optional email typed during registration is never used (it stays on this device).

   Requests, each only after her tap (or, for the box, once right after the sign-in it was ticked for):
     GET <server>/api/marketing/me                         with her sign-in (Authorization: Bearer), no body
     PUT <server>/api/marketing/me  {"subscribed": bool}   with her sign-in, and nothing else in the body
   → { email: string|null, subscribed: boolean, canSubscribe: boolean, reason?: "no-email" }. No cookie (credentials
   "omit"), no referrer, never cached.

   The box's choice must survive the web's full-page sign-in redirect, so a ticked box is written to this tab's
   sessionStorage (NEWS_ASK_KEY = "1", nothing else) just before she leaves. It is read only on the load that returns from
   that redirect with a code (newsAskOnLoad), and removed on every other load, when the box is unticked, and when the
   sign-in fails, so a later sign-in with the box unticked never picks it up. A box left unticked writes nothing and sends nothing.
   Pure: no imports; the caller passes the server address, the token, fetch and the storage. */

export const MARKETING_PATH = "/api/marketing/me";
export const NEWS_ASK_KEY = "solia.newsAsk";

/** The state the server answered, cleaned; null when it isn't one. */
export function cleanNewsState(v) {
  if (!v || typeof v !== "object" || Array.isArray(v) || typeof v.subscribed !== "boolean") return null;
  const email = typeof v.email === "string" && v.email.trim() ? v.email.trim() : null;
  const canSubscribe = v.canSubscribe === true && !!email;
  return { email, subscribed: v.subscribed === true && canSubscribe, canSubscribe, reason: canSubscribe ? null : "no-email" };
}

const init = (token, extra = {}) => ({ credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store", ...extra, headers: { authorization: `Bearer ${token}`, ...(extra.headers || {}) } });

/** GET the list state for her account. → cleaned state; throws { status } / { network } on failure. */
export async function getNews(token, { base = "", fetchImpl = globalThis.fetch } = {}) {
  if (!base || !token || typeof fetchImpl !== "function") throw Object.assign(new Error("no server"), { status: 0 });
  let r;
  try { r = await fetchImpl(`${base}${MARKETING_PATH}`, init(token, { method: "GET" })); } catch { throw Object.assign(new Error("network"), { network: true }); }
  if (!r.ok) throw Object.assign(new Error("refused"), { status: r.status });
  const s = cleanNewsState(await r.json().catch(() => null));
  if (!s) throw Object.assign(new Error("bad answer"), { status: 502 });
  return s;
}

/** PUT { subscribed } for her account. → cleaned state; a 409 (no email) → { ...noEmail }; throws on other failures. */
export async function putNews(token, subscribed, { base = "", fetchImpl = globalThis.fetch } = {}) {
  if (!base || !token || typeof fetchImpl !== "function" || typeof subscribed !== "boolean") throw Object.assign(new Error("no server"), { status: 0 });
  let r;
  try { r = await fetchImpl(`${base}${MARKETING_PATH}`, init(token, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ subscribed }) })); }
  catch { throw Object.assign(new Error("network"), { network: true }); }
  if (r.status === 409) return { email: null, subscribed: false, canSubscribe: false, reason: "no-email" };
  if (!r.ok) throw Object.assign(new Error("refused"), { status: r.status });
  const s = cleanNewsState(await r.json().catch(() => null));
  if (!s) throw Object.assign(new Error("bad answer"), { status: 502 });
  return s;
}

/** Whether a session has an address the list could use (a Facebook sign-in shares none). */
export const sessionHasEmail = (s) => !!(s && typeof s.email === "string" && s.email.includes("@"));

/** Keeps a ticked box across the web redirect (true) or forgets it (false). Never throws. */
export function keepNewsAsk(on, ss = typeof sessionStorage !== "undefined" ? sessionStorage : null) {
  try { if (!ss) return; if (on) ss.setItem(NEWS_ASK_KEY, "1"); else ss.removeItem(NEWS_ASK_KEY); } catch { /* storage blocked: the box applies only without a redirect */ }
}
/** Reads and forgets the kept choice. → true when the box was ticked before the redirect. Never throws. */
export function takeNewsAsk(ss = typeof sessionStorage !== "undefined" ? sessionStorage : null) {
  try { if (!ss) return false; const v = ss.getItem(NEWS_ASK_KEY) === "1"; ss.removeItem(NEWS_ASK_KEY); return v; } catch { return false; }
}
/** At app load: the kept choice counts only when this load IS the return from a web sign-in redirect (`#oauth=<code>`).
    Any other load (a failed or abandoned sign-in, Back from the provider, a reload) forgets it unread. Either way the
    stored flag is gone afterwards. → true only for a successful-looking redirect return with the box ticked. */
export function newsAskOnLoad(hash, ss = typeof sessionStorage !== "undefined" ? sessionStorage : null) {
  if (typeof hash === "string" && /^#oauth=./.test(hash)) return takeNewsAsk(ss);
  keepNewsAsk(false, ss);
  return false;
}
/** Whether a sign-in that just finished should ask for news: the box ticked on this page right now, or (web redirect
    return only) the choice read back by newsAskOnLoad for THIS sign-in. Nothing else counts. */
export const wantsNews = ({ ticked = false, redirectAsk = false } = {}) => ticked === true || redirectAsk === true;

export const NEWS_COPY = Object.freeze({
  box: "Email me news from Solia Health",
  boxHint: "Optional. News and offers sent to your account email; unsubscribe any time. Never sold, and never shared for advertising. Your health log is never involved.",
  switchName: "Email me news from Solia Health",
  switchHint: (email) => `News and offers sent to ${email}. Turn it off any time; that takes your email off the list. Never sold, and never shared for advertising. Your health log is never involved.`,
  noEmail: "Your sign-in didn't share an email address, so Solia Health has nowhere to send news.",
  loading: "Checking your news email choice…",
  loadErr: "Couldn't reach Solia Health's server to check your news email choice. Try again when you're online.",
  retry: "Try again",
  errSave: "Couldn't reach Solia Health's server, so your news email choice didn't change. Try again when you're online.",
  onSaid: (email) => `You'll get news from Solia Health at ${email}.`,
  offSaid: "You're off Solia Health's news list.",
  askNoEmail: "Your sign-in didn't share an email address, so you weren't added to the news emails.",
  askFailed: "Couldn't add you to the news emails just now. Turn them on any time in You → Plan & account.",
});
