/* Solia Health website, the privacy notice at the foot of every page (site/pages/layout.mjs notice). One job: "Got it"
   hides the notice for this page view. The choice is kept in memory only: no cookie, nothing in localStorage,
   sessionStorage, IndexedDB or a cache, no request. So the notice is back on the next page load; that is accepted,
   because remembering the choice would mean storing something on her device. Without this script the notice simply
   stays, and its button (which the page ships hidden) never shows. Loaded with defer. */
(function () {
  var bar = document.getElementById("notice");
  var button = bar && bar.querySelector("button");
  if (!button) return;
  button.hidden = false;
  button.addEventListener("click", function () {
    bar.hidden = true;
    // the button is gone with the notice: hand focus to the page's content, without moving the page
    var main = document.getElementById("content");
    if (main) { main.setAttribute("tabindex", "-1"); main.focus({ preventScroll: true }); }
  });
})();
