// Apply the saved appearance before the page paints (prevents a light/dark flash).
// Light is the default; "system" follows the device setting.
(function () {
  var pref = "light";
  try { pref = localStorage.getItem("tilawa.theme") || "light"; } catch (e) { /* storage unavailable */ }
  var dark = pref === "dark" || (pref === "system" && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
})();
