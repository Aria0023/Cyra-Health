/* Solia Health website, the one script on "/" (docs/plans/website.md Task 1). It does one thing: no request, no cookie,
   nothing stored, nothing read from this device.
   She goes to the app at /app/ (keeping the query and the hash) only when
     - the page runs as an installed app (its own window from the home screen or app list), or
     - the address carries an app link: a hash route (#/…), a sign-in return (#oauth=…) or an organization link (?org=…).
   Everyone else sees the website, including a browser that already holds a Solia Health record (owner, 2026-12-01:
   "Site goes directly to app"; her log is untouched and still opens at /app/). ?site=1 always shows the website.
   Loaded from <head> without defer. */
(function () {
  var loc = window.location, query = loc.search || "", hash = loc.hash || "";
  if (/[?&]site=1(&|$)/.test(query)) return;
  var standalone = false;
  try { standalone = window.matchMedia("(display-mode: standalone)").matches || window.matchMedia("(display-mode: fullscreen)").matches || window.navigator.standalone === true; } catch (e) { standalone = false; }
  if (standalone || /^#(\/|oauth=)/.test(hash) || /[?&]org=/.test(query)) loc.replace("/app/" + query + hash);
})();
