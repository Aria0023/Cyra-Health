// Cyra Health — backend (reference implementation).
// Modular: features load from the config's "modules" list. With NODE_ENV=production
// that is config/app.json — push and ai, what the app's default build calls (local-first
// L4); oauth, integrations, pulse and backup are mounted there only by listing them,
// for a build whose VITE_FEATURES offers them — and the server refuses to start without
// real ADMIN_KEY and AUTH_SECRET values. Otherwise config/app-dev.json loads every
// module, including the partner/referral demo (/r/:code) and the ops console at /.
// Plug-and-play: partners are JSON files in config/partners/.
// Customizable: fee models, attribution windows, storage driver — all config.
import path from "path";
import express from "express";
import { loadConfig, mountModules, ConfigError } from "./src/core/registry.js";
import { createStore } from "./src/core/store.js";
import { appSeen } from "./src/core/appSeen.js";

const root = new URL(".", import.meta.url).pathname;
let config;
try {
  config = loadConfig(root);
} catch (e) {
  if (e instanceof ConfigError) {
    console.error(e.message);
    process.exit(1);
  }
  throw e;
}
const store = createStore(config);
const ctx = { config, store, onShutdown: [] }; // modules push cleanup that must run before exit

const app = express();
app.set("trust proxy", 1); // Render / any reverse proxy: req.ip is the client, not the proxy

// CORS: the static app lives on another origin. CORS_ORIGIN = comma-separated allowlist; unset = any origin (no credentials are ever sent).
const origins = (process.env.CORS_ORIGIN || "*").split(",").map((s) => s.trim()).filter(Boolean);
// The portal's Readiness page shows WHEN an app origin last called this server (core/appSeen.js): one time, in memory.
const seen = appSeen({ origins });
ctx.appLastSeen = seen.last;
app.use(seen.middleware);
app.use((req, res, next) => {
  const origin = req.get("origin");
  if (origin && (origins.includes("*") || origins.includes(origin))) {
    res.set("access-control-allow-origin", origins.includes("*") ? "*" : origin);
    res.set("vary", "origin");
    res.set("access-control-allow-methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS"); // PUT: the backup module's replace
    res.set("access-control-allow-headers", "content-type, authorization, x-admin-key, x-cyra-signature, x-cyra-account, x-cyra-base"); // x-cyra-*: the backup module's accounts (calm R9)
    res.set("access-control-expose-headers", "x-cyra-version, x-cyra-updated");
    res.set("access-control-max-age", "600");
  }
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});
const keepRaw = (req, res, buf) => {
  req.rawBody = buf; // keep raw body for webhook HMAC verification
};
// Terra's daily/sleep payloads can be larger than the 100 kB default; a refused delivery would
// lose those readings. The route only keeps four fields per day from them (integrations).
app.use("/api/integrations/terra/webhook", express.json({ limit: "5mb", verify: keepRaw }), (err, req, res, next) => {
  // A body that can't be parsed: answer without Express's default handler, which would log
  // part of the (health) payload. Only the error type is logged.
  if (!err) return next();
  console.warn(`[cyra] terra webhook: ${String(err.type || "bad body").slice(0, 40)}`);
  res.status(err.status === 413 ? 413 : 400).json({ error: "body could not be read" });
});
// Meal photos (docs/plans/meal-photos.md): the one AI request that carries a photo, so the one path with a larger cap
// (a 1 MB image is about 1.4 MB as base64; the route re-checks the decoded size). Mounted before the 32 kB AI parser,
// which then leaves the already-parsed body alone. A parse failure never reaches Express's default handler.
app.use("/api/ai/meal", express.json({ limit: "1500kb" }), (err, req, res, next) => {
  if (!err) return next();
  console.warn(`[cyra] ai/meal: ${String(err.type || "bad body").slice(0, 40)}`);
  res.status(err.status === 413 ? 413 : 400).json({ error: err.status === 413 ? "image too large" : "body could not be read" });
});
// Cyra's AI (calm R8): its own parser with a 32 kB cap, and a parse failure answered without Express's default
// handler, which would log part of the body (a summary or a question). Only the error type is logged.
app.use("/api/ai", express.json({ limit: "32kb" }), (err, req, res, next) => {
  if (!err) return next();
  console.warn(`[cyra] ai: ${String(err.type || "bad body").slice(0, 40)}`);
  res.status(err.status === 413 ? 413 : 400).json({ error: "body could not be read" });
});
// Feedback from the app (docs/plans/launch-tools.md Task 3): free text, so the same care. Its own parser with an 8 kB cap
// (a 2000-character message fits several times over), and a parse failure never reaches Express's default handler.
app.use("/api/feedback", express.json({ limit: "8kb" }), (err, req, res, next) => {
  if (!err) return next();
  console.warn(`[cyra] feedback: ${String(err.type || "bad body").slice(0, 40)}`);
  res.status(err.status === 413 ? 413 : 400).json({ error: "body could not be read" });
});
// The email list (docs/plans/email-list-usage.md): email addresses, so the same care. Its own parsers (8 kB JSON for the
// app's switch, 4 kB urlencoded for the website form and the one-click unsubscribe), and a parse failure never reaches
// Express's default handler. Anonymous usage counts: a tiny fixed body, 2 kB. Only the error type is logged.
const ownParser = (name) => (err, req, res, next) => {
  if (!err) return next();
  console.warn(`[cyra] ${name}: ${String(err.type || "bad body").slice(0, 40)}`);
  res.status(err.status === 413 ? 413 : 400).json({ error: "body could not be read" });
};
app.use("/api/marketing", express.json({ limit: "8kb" }), express.urlencoded({ extended: false, limit: "4kb" }), ownParser("marketing"));
app.use("/api/usage", express.json({ limit: "2kb" }), ownParser("usage"));
// All of these ignore application/octet-stream bodies, so the backup module's own raw parser gets those bytes untouched.
app.use(express.json({ verify: keepRaw }));
app.use(express.urlencoded({ extended: false })); // Apple Sign-In posts its callback as a form

if (config.opsConsole) { // development only; /portal is the portal module's (its own security headers)
  const ops = express.static(path.join(root, "public"));
  app.use((req, res, next) => (req.path === "/portal" || req.path.startsWith("/portal/") ? next() : ops(req, res, next)));
}
app.get("/health", (req, res) => res.json({ ok: true, service: "cyra-backend" }));
if (config.modules.includes("referrals")) {
  const { redirectHandler } = await import("./src/modules/referrals/index.js");
  app.get("/r/:code", (req, res) => redirectHandler(ctx, req, res));
}

await mountModules(app, ctx);

const port = Number(process.env.PORT) || config.port || 3000;
app.listen(port, () => console.log(`[cyra] backend listening on :${port} (${config.production ? "production" : "development"}: ${config.modules.join(", ")})`));
// Deploys and restarts send SIGTERM: run each module's cleanup first (integrations revokes
// Oura grants no device collected), at most 8 seconds, then exit.
let stopping = false;
for (const sig of ["SIGTERM", "SIGINT"]) process.on(sig, async () => {
  if (stopping) return; stopping = true;
  await Promise.race([Promise.allSettled(ctx.onShutdown.map((fn) => fn())), new Promise((r) => setTimeout(r, 8000).unref())]);
  process.exit(0);
});
