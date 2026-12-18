/* The partner portal's Email list and Usage pages (docs/plans/email-list-usage.md), OWNER ONLY. Email list: the
   addresses people chose to give for news from Solia Health (the app's switch, or the website sign-up they confirmed),
   with a CSV export for the owner's email tool. Usage: anonymous daily usage totals, every number already masked by the
   server (any sum under 10 arrives as "fewer than 10", others rounded to the nearest 5, and any that could reveal a hidden
   one by subtraction as "hidden"; this page never sees the real number). Built with the DOM helpers
   portal.js hands over (textContent only, never innerHTML). Talks only to this origin's /api/marketing and /api/usage.
   Both modules are built switched off: when the server doesn't mount one, its page says so. */

const SOURCE_WORD = { app: "App switch", website: "Website sign-up" };
const STATUS_WORD = { subscribed: "Subscribed", pending: "Waiting for confirmation" };
const PLATFORM_WORD = { ios: "iPhone", android: "Android", web: "Web" };
const PLAN_WORD = { free: "Free", pro: "Pro" };
const AREA_WORD = { home: "Home", body: "Body", mind: "Mind", patterns: "Patterns", you: "You", profile: "You → Profile", privacy: "You → Privacy & your data", ai: "You → AI", plan: "You → Plan & account", app: "You → App", help: "You → Help & about", pro: "Pro", feedback: "You → Feedback", settings: "You → Settings" };

export function listViews(L) {
  const { h, api, show, msgBox, tell, fmtTime, table, td, num, download, windowSeg, barChart } = L;

  /** The page for a module this server doesn't run (404), or one waiting for its disk (503). */
  const offPanel = (what, err) => h("div", { class: "panel", "data-off": "" },
    h("h2", {}, err.status === 503 ? `${what} waiting for persistent storage` : `${what} turned off on this server`),
    h("p", {}, err.status === 503 ? `${err.message} Set DATA_DIR to a persistent disk in Render → cyra-backend → Environment, then redeploy.` : `It is built switched off until the server has a persistent disk. To turn it on, see the Readiness page and docs/plans/email-list-usage.md, "Turning it on".`));

  /* ----- Email list ----- */
  let elStatus = "";
  async function renderEmailList(note = null) {
    let r;
    try { r = await api("GET", "/api/marketing/list"); }
    catch (err) { if (err.status === 404 || err.status === 503) return show("Email list", offPanel("The email list is", err)); throw err; }
    const box = msgBox();
    const fail = (err) => tell(box, err.message, "err");
    const redraw = (n) => renderEmailList(n).catch(fail);
    const rows = r.rows.filter((x) => !elStatus || x.status === elStatus);
    const del = (x) => h("button", { type: "button", class: "btn small danger", "aria-label": `Delete ${x.email}`, onclick: async () => {
      if (!confirm(`Delete ${x.email} from Solia Health's email list? If they asked to be removed, also remove them from your email tool.`)) return;
      try { await api("DELETE", `/api/marketing/${encodeURIComponent(x.id)}`); await redraw(`Deleted ${x.email}.`); } catch (err) { fail(err); }
    } }, "Delete");
    show("Email list",
      h("p", { class: "lead" }, "The addresses people chose to give for news from Solia Health: from the app's \"Email me news\" switch, or a website sign-up they confirmed from their inbox."),
      box,
      h("div", { class: "panel ownerbox", "data-warnings": "" },
        h("h2", {}, "Before you send"),
        h("ul", {},
          h("li", {}, "Everyone here opted in: in the app with a switch that starts off, or on the website and then by the link in a confirmation email. Write only about Solia Health."),
          h("li", {}, "Export again right before each send, so anyone who unsubscribed or deleted their account since is left out."),
          h("li", {}, "Delete old exports from your computer and your email tool once a send is done."),
          h("li", {}, "Every email must carry that person's unsubscribe link from the export and your postal address."))),
      h("ul", { class: "stats", "aria-label": "Email list" },
        h("li", { "data-stat": "el-subscribed" }, h("b", {}, num(r.totals.subscribed)), h("span", {}, "Subscribed")),
        h("li", { "data-stat": "el-pending" }, h("b", {}, num(r.totals.pending)), h("span", {}, "Waiting for confirmation")),
        h("li", { "data-stat": "el-app" }, h("b", {}, num(r.totals.app)), h("span", {}, "From the app")),
        h("li", { "data-stat": "el-website" }, h("b", {}, num(r.totals.website)), h("span", {}, "From the website"))),
      h("div", { class: "acts" }, h("button", { type: "button", class: "btn", onclick: () => download("/api/marketing/list.csv", "solia-email-list.csv", box) }, "Export subscribed addresses (CSV)")),
      h("div", { class: "seg", role: "group", "aria-label": "Status" }, [["", "All"], ["subscribed", "Subscribed"], ["pending", "Waiting"]].map(([v, l]) =>
        h("button", { type: "button", "aria-pressed": String(elStatus === v), onclick: () => { elStatus = v; redraw(); } }, l))),
      rows.length
        ? table("Addresses on the email list", ["Email", "Source", "Status", "Signed up", "Confirmed", h("span", { class: "sr-only" }, "Action")], rows.map((x) => h("tr", { "data-address": x.id, "data-status": x.status },
          h("th", { scope: "row" }, x.email), td(SOURCE_WORD[x.source] || x.source), td(STATUS_WORD[x.status] || x.status), td(fmtTime(x.consentAt)), td(x.confirmedAt ? fmtTime(x.confirmedAt) : "Not yet"), td(del(x)))))
        : h("p", { class: "note", "data-empty": "" }, r.rows.length ? "No addresses match this filter." : "Nobody has signed up yet."),
      h("p", { class: "note" }, "The export holds subscribed addresses only, with the date and an unsubscribe link for each. A website sign-up nobody confirms is deleted after 48 hours. Unsubscribing deletes the address, and an account's address is deleted with the account. The list is never sold, and never shared for advertising, and nothing here says anything about anyone's health. Viewing, exporting and deleting are recorded in Activity, without the addresses."));
    if (note) tell(document.querySelector(".msgbox"), note);
  }

  /* ----- Usage: anonymous daily totals, masked by the server ----- */
  let usageDays = 30;
  async function renderUsage() {
    let r;
    try { r = await api("GET", `/api/usage/totals?days=${usageDays}`); }
    catch (err) { if (err.status === 404 || err.status === 503) return show("Usage", offPanel("Usage counts are", err)); throw err; }
    const box = msgBox();
    const dimTable = (caption, head, list, word) => (list.length
      ? table(caption, [head, "Devices"], list.map((x) => h("tr", { "data-value": x.value }, h("th", { scope: "row" }, word[x.value] || x.value), td(x.text, true))))
      : h("p", { class: "note" }, "None in this period."));
    const shown = (list, word) => list.filter((x) => x.n !== null).map((x) => ({ label: word[x.value] || x.value, value: x.n }));
    show("Usage",
      h("p", { class: "lead" }, "How many devices used the app each day, from people who turned on \"Share anonymous usage counts\". Totals only: nothing here says who, and nothing about anyone's health."),
      box,
      windowSeg(usageDays, (d) => { usageDays = d; renderUsage().catch((e) => tell(box, e.message, "err")); }),
      h("ul", { class: "stats", "aria-label": "Usage" },
        h("li", { "data-stat": "usage-devices" }, h("b", {}, r.devices.text), h("span", {}, `Daily counts, ${r.from} to ${r.to} (UTC)`))),
      barChart("Areas opened (only numbers of 10 or more)", shown(r.dims.areas, AREA_WORD)),
      h("h2", {}, "Areas opened"),
      dimTable("Devices by area opened", "Area", r.dims.areas, AREA_WORD),
      h("h2", {}, "Platform"),
      dimTable("Devices by platform", "Platform", r.dims.platform, PLATFORM_WORD),
      h("h2", {}, "Free or Pro"),
      dimTable("Devices by plan", "Plan", r.dims.plan, PLAN_WORD),
      h("h2", {}, "App version"),
      dimTable("Devices by app version", "Version", r.dims.version, {}),
      h("details", { class: "panel guide" }, h("summary", {}, `The ${r.days} days as a table`),
        table("Devices per day", ["Day (UTC)", "Devices"], r.series.map((s) => h("tr", { "data-day": s.day }, h("th", { scope: "row" }, s.day), td(s.text, true))))),
      h("div", { class: "acts" }, h("button", { type: "button", class: "btn", onclick: () => download(`/api/usage/totals.csv?days=${usageDays}`, `solia-usage-${usageDays}d.csv`, box) }, "Export CSV")),
      h("p", { class: "note" }, `Any number under ${num(r.small)} shows as "fewer than ${num(r.small)}", here and in the export; every other number is rounded to the nearest 5; and a number that could be used to work out a hidden one by subtraction (from the total, the days or the other rows of a list) shows as "hidden". Totals are added up before they are rounded or hidden. A device that shares counts sends at most one message a day: its platform, app version, free or Pro, and which of these areas were opened on the last earlier day it used the app. The server keeps only one total per day for each of those, for 400 days; never the message, an id, an address or anything she logged. Each list is counted on its own: nothing here can be combined to pick anyone out.`));
  }

  return { renderEmailList, renderUsage };
}
