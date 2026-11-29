/* Christmas order-by notice. Shows through Dec 12 (Arizona time), then turns itself off. */
(function () {
  var today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Phoenix" }).format(new Date());
  if (today < "2026-11-20" || today > "2026-12-12") return;
  var b = document.createElement("div");
  b.setAttribute("role", "note");
  b.style.cssText = "background:#14361f;color:#fff;text-align:center;padding:8px 16px;font:600 14px/1.35 system-ui,sans-serif;border-bottom:1px solid #1f5a33";
  b.textContent = "🎄 Order by Dec 12 to get it before Christmas (U.S. orders).";
  var put = function () { document.body.prepend(b); };
  if (document.body) put(); else document.addEventListener("DOMContentLoaded", put);
})();
