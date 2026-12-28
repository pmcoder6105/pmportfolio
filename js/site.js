/* Shared behaviour: theme toggle (remembered), keyboard shortcuts. */
(function () {
  var root = document.documentElement;
  var KEY = "pm-theme";

  function current() { return root.getAttribute("data-theme") === "dark" ? "dark" : "light"; }

  function apply(theme) {
    if (theme === "dark") root.setAttribute("data-theme", "dark");
    else root.removeAttribute("data-theme");
    var btn = document.querySelector(".theme-toggle");
    if (btn) {
      btn.setAttribute("aria-label", theme === "dark" ? "Switch to cream paper" : "Switch to night board");
      btn.title = btn.getAttribute("aria-label");
    }
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "dark" ? "#15171a" : "#f3eee3");
    window.dispatchEvent(new CustomEvent("themechange", { detail: { theme: theme } }));
  }

  function toggle() {
    var next = current() === "dark" ? "light" : "dark";
    try { localStorage.setItem(KEY, next); } catch (e) {}
    apply(next);
  }

  document.addEventListener("DOMContentLoaded", function () {
    apply(current());
    var btn = document.querySelector(".theme-toggle");
    if (btn) btn.addEventListener("click", toggle);

    // Keyboard: 1–7 jump to pages in nav order, 0 home, d toggles theme.
    var links = Array.prototype.slice.call(document.querySelectorAll(".nav-links a[data-key]"));
    var home = document.querySelector(".nav-name");
    document.addEventListener("keydown", function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      var t = e.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
      if (e.key === "d" || e.key === "D") { toggle(); return; }
      if (e.key === "0" && home) { window.location.href = home.getAttribute("href"); return; }
      var hit = links.filter(function (a) { return a.getAttribute("data-key") === e.key; })[0];
      if (hit) window.location.href = hit.getAttribute("href");
    });
  });

  window.pmTheme = { current: current, toggle: toggle };
})();
