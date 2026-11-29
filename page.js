/* Primal Prints: keeps static product/guide page prices in sync with products.js + sale.js */
(function () {
  if (typeof PRODUCTS === "undefined") return;
  const byId = {}; PRODUCTS.forEach((p) => (byId[p.id] = p));
  const m = (n) => "$" + n.toFixed(2);
  function priceFor(p, picks) { let price = p.price;
    (p.options || []).forEach((o, i) => { const c = o.choices[picks[i] || 0]; if (c && typeof c.price === "number") price = c.price; });
    (p.options || []).forEach((o, i) => { const c = o.choices[picks[i] || 0]; if (c && typeof c.add === "number") price += c.add; });
    return Math.round(price * 100) / 100; }
  function range(p) { let lo = Infinity, hi = -Infinity;
    const w = (i, k) => { if (!p.options || i === p.options.length) { const v = priceFor(p, k); lo = Math.min(lo, v); hi = Math.max(hi, v); return; }
      p.options[i].choices.forEach((_, j) => w(i + 1, k.concat(j))); }; w(0, []); return { lo, hi }; }
  document.querySelectorAll("[data-price],[data-price-card]").forEach((el) => {
    const p = byId[el.dataset.price || el.dataset.priceCard]; if (!p) return;
    const r = range(p), from = r.lo !== r.hi ? "From " : "";
    const now = r.lo, f = p.saleF || 1, was = Math.round((now / f) * 100) / 100;
    if (el.dataset.price) el.innerHTML = from + m(now) + (f < 1 ? "<s>" + m(was) + "</s><span class=\"tag\">" + Math.round((1 - f) * 100) + "% off</span>" : "");
    else el.textContent = from + m(now);
  });
  // Meta pixel: product view with the catalog ID, so catalog retargeting ads can match it.
  const one = document.querySelector("[data-price]");
  if (one && byId[one.dataset.price] && window.fbq) { const p = byId[one.dataset.price];
    try { window.fbq("track", "ViewContent", { content_ids: [p.id], content_name: p.name, content_type: "product", currency: "USD", value: range(p).lo }); } catch (e) {} }
})();
