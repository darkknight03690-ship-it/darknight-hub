/* Boot Night Desk: live Supabase catalogue when config.js is filled, else data.js. */
import { configIsLive, createBackend, loadCatalogue } from "./backend.js";
import { bindLive } from "./actions.js";

function startApp() {
  if (window.__ND_BOOTED) return;
  window.__ND_BOOTED = true;
  if (window.NDApp && window.NDApp.start) window.NDApp.start();
}

/* If the ES module never loads (CDN blocked), fall back to data.js.
   Do not race a live catalogue fetch — that path starts the app itself. */
window.addEventListener("DOMContentLoaded", function () {
  setTimeout(function () {
    if (!window.__ND_BOOTED && !window.__ND_MODULE_OK) startApp();
  }, 8000);
});

(async function () {
  window.__ND_MODULE_OK = true;
  var cfg = window.ND_CONFIG || {};
  if (!configIsLive(cfg)) {
    startApp();
    return;
  }
  try {
    var sb = createBackend(cfg);
    window.ND_SUPABASE = sb;
    var live = await Promise.race([
      loadCatalogue(sb),
      new Promise(function (_, reject) {
        setTimeout(function () { reject(new Error("catalogue timed out")); }, 20000);
      })
    ]);
    window.ND = live;
    startApp();
    bindLive(sb, live);
  } catch (err) {
    console.warn("Night Desk backend unavailable; using data.js", err);
    startApp();
  }
})();
