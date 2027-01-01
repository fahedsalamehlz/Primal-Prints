/* =====================================================================
   PRIMAL PRINTS — SHOP ENGINE
   Settings you may need to change:
   ===================================================================== */
const SETTINGS = {
  // Paste your PayPal LIVE Client ID here (PayPal Developer > Apps & Credentials).
  // Leave "" until you have it: the cart will offer "Email this order" instead.
  PAYPAL_CLIENT_ID: "BAAMHccgP5Muyl98v7GubKzWv0eY1DmBstWONgrNZsY6RoL7FibP1GdMLk2LXZrUcMVjzWXo7DtfacP4-E",
  ORDER_EMAIL: "orders@primalprints3d.com",
  WEB3FORMS_KEY: "669ec221-2130-4f5b-a39d-048bfd3c1759",   // Web3Forms public access key (emails go to orders@primalprints3d.com)
  CUSTOM_EMAIL: "custom@primalprints3d.com",
  BRAND: "Primal Prints",
  CART_KEY: "pp_cart_v2",
  // Live USPS shipping: paste your Cloudflare Worker URL here (see shipping-worker/README.md).
  // Leave "" to use the fallback "ship" amounts from products.js.
  SHIP_RATE_URL: "https://pp-shipping.fahedsalamehlz.workers.dev"
};

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const money = (n) => "$" + (Math.round(n * 100) / 100).toFixed(2);
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clean = (s, max) => String(s || "").replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
const byId = Object.fromEntries(PRODUCTS.map(p => [p.id, p]));
const catName = (id) => (CATEGORIES.find(c => c.id === id) || {}).name || "";

function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("show"), 2200);
}

/* price for a product + chosen option indexes — always computed from the catalog,
   never from anything stored in the browser */
function priceFor(p, picks) {
  let price = p.price;
  (p.options || []).forEach((o, i) => { const c = o.choices[picks[i] || 0]; if (c && typeof c.price === "number") price = c.price; });
  (p.options || []).forEach((o, i) => { const c = o.choices[picks[i] || 0]; if (c && typeof c.add === "number") price += c.add; if (c && Array.isArray(c.adds)) price += c.adds[picks[0] || 0] || 0; });
  return Math.round(price * 100) / 100;
}
function lowPrice(p) {
  let low = Infinity;
  const walk = (i, picks) => {
    if (!p.options || i === p.options.length) { low = Math.min(low, priceFor(p, picks)); return; }
    p.options[i].choices.forEach((_, k) => walk(i + 1, picks.concat(k)));
  };
  walk(0, []); return low;
}
const hasRange = (p) => (p.options || []).some(o => o.choices.some(c => "price" in c || "add" in c));
/* sale: show the regular price crossed out */
const wasHTML = (p, n) => (window.SALE_ACTIVE && p.saleF && p.saleF < 1 && !p.second) ? `<s class="was">${money(Math.round(n / p.saleF * 100) / 100)}</s>` : "";

/* ---------- shop rendering ---------- */
let activeCat = "all";

function cardHTML(p) {
  const from = hasRange(p) ? "<small>from</small>" : "";
  const badge = p.ship === 0 ? '<span class="badge free">Free U.S. shipping</span>' : "";
  return `<article class="card">
    <button class="ph" type="button" data-open="${p.id}" aria-label="View ${esc(p.name)}">
      <img src="${esc(p.images[0])}" alt="${esc(p.name)}" loading="lazy">${badge}</button>
    <div class="bd">
      <span class="cat">${esc(catName(p.cat))}</span>
      <h3>${esc(p.name)}</h3>
      <p>${esc(p.blurb)}</p>
      <div class="ft"><span class="price">${from}${wasHTML(p, lowPrice(p))}${money(lowPrice(p))}</span>
        <button class="btn small" type="button" data-open="${p.id}">${p.options || p.notes ? "Choose options" : "View"}</button></div>
    </div></article>`;
}

const SHOP = PRODUCTS.filter(p => !p.second);
const maxQty = (p) => p.sold ? 0 : (p.max || 20);

function renderFeatured() {
  $("#featured").innerHTML = SHOP.filter(p => p.featured).sort((x, y) => (x.featuredRank || 99) - (y.featuredRank || 99)).slice(0, 4).map(p =>
    `<button class="feat" type="button" data-open="${p.id}">
       <img src="${esc(p.images[0])}" alt="${esc(p.name)}" loading="lazy">
       <span class="tag">Featured</span>
       <span class="cap"><b>${esc(p.name)}</b><span>${hasRange(p) ? "from " : ""}${wasHTML(p, lowPrice(p))}${money(lowPrice(p))}</span></span>
     </button>`).join("");
}

function renderTabs() {
  const counts = {}; SHOP.forEach(p => counts[p.cat] = (counts[p.cat] || 0) + 1);
  const tabs = [{ id: "all", name: "All gear", n: SHOP.length }]
    .concat(CATEGORIES.filter(c => counts[c.id]).map(c => ({ id: c.id, name: c.name, n: counts[c.id] })));
  $("#tabs").innerHTML = tabs.map(t =>
    `<button class="tab" role="tab" type="button" data-cat="${t.id}" aria-selected="${t.id === activeCat}">${esc(t.name)}<small>${t.n}</small></button>`).join("");
}

function renderGrid() {
  const q = $("#search").value.trim().toLowerCase();
  const list = SHOP.filter(p =>
    (activeCat === "all" || p.cat === activeCat) &&
    (!q || (p.name + " " + p.blurb + " " + (p.specs || []).join(" ") + " " + catName(p.cat)).toLowerCase().includes(q)));
  // keep category order when showing everything
  const order = CATEGORIES.map(c => c.id);
  list.sort((a, b) => order.indexOf(a.cat) - order.indexOf(b.cat));
  $("#grid").innerHTML = list.map(cardHTML).join("");
  $("#empty").hidden = list.length > 0;
}

function renderSeconds() {
  const box = $("#seconds-grid"); if (!box) return;
  const items = PRODUCTS.filter(p => p.second);
  $("#seconds-empty").hidden = items.length > 0;
  box.innerHTML = items.map(p => `<article class="card second${p.sold ? " sold" : ""}">
    <button class="ph" type="button" data-open="${p.id}" aria-label="View ${esc(p.name)}">
      <img src="${esc(p.images[0])}" alt="${esc(p.name)}" loading="lazy"><span class="badge sec">${p.sold ? "Sold" : "OH SHOOT · Only 1"}</span></button>
    <div class="bd">
      <span class="cat">OH SHOOT Bin</span>
      <h3>${esc(p.name)}</h3>
      <p class="flaw"><b>The flaw:</b> ${esc(p.flaw || "Cosmetic only.")}</p>
      <div class="ft"><span class="price">${p.was ? `<s>${money(p.was)}</s>` : ""}${money(lowPrice(p))}</span>
        <button class="btn small" type="button" data-open="${p.id}"${p.sold ? " disabled" : ""}>${p.sold ? "Sold" : "View"}</button></div>
    </div></article>`).join("");
}

function renderBench() {
  if (!$("#bench-grid")) return;
  $("#bench-grid").innerHTML = IDEAS.map((idea, i) => `<article class="idea">
      <div class="ph">${idea.image ? `<img src="${esc(idea.image)}" alt="${esc(idea.name)}" loading="lazy">` : '<svg><use href="#mark"/></svg>'}
        <span class="st">${esc(idea.status)}</span></div>
      <div class="bd"><h3>${esc(idea.name)}</h3><p>${esc(idea.blurb)}</p>
        <button class="btn small ghost" type="button" data-idea="${i}">I want one</button></div>
    </article>`).join("");
}

/* ---------- product modal ---------- */
let current = null;

/* Meta Pixel events (safe if the pixel is blocked) */
const track = (ev, data) => { try { if (window.fbq) window.fbq("track", ev, Object.assign({ currency: "USD" }, data)); } catch (e) {} };
// Armanet sales tracking (ad network): one "purchased" event per paid order. No names, emails or addresses are sent.
const armanetPurchase = (orderId, t, items) => { try { if (window.Armanet && window.Armanet.sendEvent) window.Armanet.sendEvent("purchased", { orderNumber: String(orderId || Date.now()), subtotal: +t.sub.toFixed(2), shipping: +t.ship.toFixed(2), orderTotal: +t.total.toFixed(2), currency: "USD", items: items }); } catch (e) {} };

function openProduct(id) {
  const p = byId[id]; if (!p) return; current = p; fixIdx = null;
  track("ViewContent", { content_ids: [p.id], content_name: p.name, content_type: "product", value: lowPrice(p) });
  $("#m-cat").textContent = catName(p.cat);
  $("#m-title").textContent = p.name;
  $("#m-blurb").textContent = p.blurb;
  $("#m-specs").innerHTML = (p.specs || []).map(s => `<li>${esc(s)}</li>`).join("");
  setPhoto(0);
  $("#m-thumbs").innerHTML = p.images.length > 1 ? p.images.map((src, i) =>
    `<button type="button" data-photo="${i}" aria-current="${i === 0}"><img src="${esc(src)}" alt="" loading="lazy"></button>`).join("") : "";
  $("#m-options").innerHTML = (p.options || []).map((o, i) => `<label><span>${esc(o.label)} <em class="req">*</em></span>
      <select data-opt="${i}" required><option value="" selected disabled>Select ${esc(o.label.toLowerCase())}…</option>${o.choices.map((c, k) => `<option value="${k}">${esc(c.name)}${"price" in c ? " — " + money(c.price) : ""}${"add" in c ? " (+" + money(c.add) + ")" : ""}${Array.isArray(c.adds) ? " (+" + c.adds.map((a, j) => money(a) + " " + (p.options[0].choices[j].name.split(" ")[0] || "")).join(", +") + ")" : ""}</option>`).join("")}</select>
    </label>`).join("") + (p.texts || []).map((t, i) => `<label><span>${esc(t.label)} <em class="req">*</em></span>
      <input type="text" data-text="${i}" maxlength="${t.max || 20}" placeholder="${esc(t.hint || "")}" required></label>`).join("");
  $("#m-notes-wrap").hidden = !p.notes;
  $("#m-notes").value = "";
  $("#m-notes").placeholder = p.notesHint || "";
  $("#m-error").hidden = true;
  extraVals = {};
  $("#m-qty").value = 1;
  updateNotesLabel();
  $("#m-qty").max = maxQty(p) || 1;
  $("#m-qty").closest("label").hidden = maxQty(p) === 1;
  $("#m-flaw").hidden = !p.second;
  $("#m-flaw").innerHTML = p.second ? "<b>OH SHOOT:</b> " + esc(p.flaw || "Cosmetic flaw.") + " Works 100%. Only one available, final sale." : "";
  $("#m-form button[type=submit]").disabled = !!p.sold;
  $("#m-ship").textContent = (SETTINGS.SHIP_RATE_URL && p.pkg) ? "+ USPS shipping (exact cost for your ZIP in the cart)" : (p.ship === 0 ? "Free U.S. shipping (U.S. addresses only)" : "+ " + money(p.ship) + " shipping");
  { let e = document.getElementById("m-etsy"); const t = document.querySelector(".m-trust");
    if (!e && t) { e = document.createElement("p"); e.id = "m-etsy"; e.style.cssText = "margin:6px 0 0;font-size:13.5px"; t.insertAdjacentElement("afterend", e); }
    if (e) { if (p.etsy) { e.hidden = false; e.innerHTML = 'Outside the U.S.? <a href="' + p.etsy + '" target="_blank" rel="noopener">Buy this item on our Etsy shop &rarr;</a>'; } else e.hidden = true; } }
  updateModalPrice();
  show("#modal");
}
function setPhoto(i) {
  $("#m-img").src = current.images[i]; $("#m-img").alt = current.name;
  document.querySelectorAll("#m-thumbs button").forEach((b, k) => b.setAttribute("aria-current", k === i));
}
/* -1 = not chosen yet */
const picksNow = () => [...document.querySelectorAll("#m-options select")].map(s => s.value === "" ? -1 : +s.value);
/* notes are required when the product says so, or when a chosen option needs them */
function notesRequired(p, picks) {
  if (!p.notes) return false;
  if (p.notesRequired) return true;
  return (p.options || []).some((o, i) => picks[i] >= 0 && o.choices[picks[i]].requiresNotes);
}
function updateNotesLabel() {
  const req = notesRequired(current, picksNow());
  /* products with notesOnlyIfNeeded show the text box only when a chosen option needs it (e.g. Custom text) */
  if (current.notesOnlyIfNeeded) { $("#m-notes-wrap").hidden = !req; if (!req) $("#m-notes").value = ""; }
  const n = itemCount();
  $("#m-notes-label").innerHTML = (n > 1 ? "Item 1 &ndash; " : "") + esc(current.notesLabel || (current.notesHint ? "Personalization / notes" : "Notes")) + (req ? ' <em class="req">* required</em>' : " (optional)");
  renderExtras();
}

/* ---------- one personalization box per item when buying more than one ---------- */
let extraVals = {};               /* typed values kept while the quantity changes: "k:n" notes, "k:t:i" texts */
const notesShown = () => !!(current && current.notes) && !$("#m-notes-wrap").hidden;
const isPersonalized = () => !!current && (notesShown() || (current.texts || []).length > 0);
function itemCount() {
  if (!isPersonalized()) return 1;
  return Math.min(maxQty(current) || 1, Math.max(1, parseInt($("#m-qty").value, 10) || 1));
}
function saveExtras() {
  document.querySelectorAll("#m-more [data-xkey]").forEach(el => { extraVals[el.dataset.xkey] = el.value; });
}
function renderExtras() {
  saveExtras();
  const box = $("#m-more"), n = itemCount();
  /* item 1 uses the regular boxes; label the custom text fields too */
  document.querySelectorAll("#m-options input[data-text]").forEach(el => {
    const sp = el.closest("label").querySelector("span"), t = current.texts[+el.dataset.text];
    sp.innerHTML = (n > 1 ? "Item 1 &ndash; " : "") + esc(t.label) + ' <em class="req">*</em>';
  });
  if (n < 2) { box.innerHTML = ""; return; }
  const req = notesRequired(current, picksNow()), noteLbl = current.notesLabel || (current.notesHint ? "Personalization / notes" : "Notes");
  let html = "";
  for (let k = 2; k <= n; k++) {
    html += (current.texts || []).map((t, i) => `<label><span>Item ${k} &ndash; ${esc(t.label)} <em class="req">*</em></span>
      <input type="text" data-xkey="${k}:t:${i}" maxlength="${t.max || 20}" placeholder="${esc(t.hint || "")}" value="${esc(extraVals[k + ":t:" + i] || "")}"></label>`).join("");
    if (notesShown()) html += `<label><span>Item ${k} &ndash; ${esc(noteLbl)} ${req ? '<em class="req">* required</em>' : "(optional)"}</span>
      <textarea data-xkey="${k}:n" maxlength="100" rows="2" placeholder="${esc(current.notesHint || "")}">${esc(extraVals[k + ":n"] || "")}</textarea></label>`;
  }
  box.innerHTML = html;
}
/* the personalization text for item k (1 = the regular boxes) */
function itemNotes(k) {
  const get = (sel) => { const el = document.querySelector(sel); return el ? el.value : ""; };
  const texts = (current.texts || []).map((t, i) => (t.short || t.label) + ": " + clean(k === 1 ? get(`#m-options input[data-text="${i}"]`) : get(`#m-more [data-xkey="${k}:t:${i}"]`), 40));
  const note = current.notes ? (k === 1 ? $("#m-notes").value : get(`#m-more [data-xkey="${k}:n"]`)) : "";
  return clean(texts.concat(note ? [note] : []).filter(Boolean).join(" | "), 100);
}
function updateModalPrice() {
  const picks = picksNow();
  const done = picks.every(n => n >= 0);
  const n = done ? priceFor(current, picks) : lowPrice(current);
  $("#m-price").innerHTML = (!done && hasRange(current) ? "from " : "") + wasHTML(current, n) + money(n);
  updateNotesLabel();
}
function missingFields() {
  const missing = [];
  document.querySelectorAll("#m-options select").forEach((s, i) => {
    const bad = s.value === ""; s.classList.toggle("invalid", bad);
    if (bad) missing.push(current.options[i].label);
  });
  document.querySelectorAll("#m-options input[data-text]").forEach((el) => {
    const bad = !clean(el.value, 40); el.classList.toggle("invalid", bad);
    if (bad) missing.push(current.texts[+el.dataset.text].label);
  });
  const needNotes = notesRequired(current, picksNow()) && !clean($("#m-notes").value, 100);
  $("#m-notes").classList.toggle("invalid", needNotes);
  if (needNotes) missing.push((current.notesHint || "personalization").replace(/\.$/, ""));
  const reqNotes = notesRequired(current, picksNow());
  document.querySelectorAll("#m-more [data-xkey]").forEach(el => {
    const isText = el.dataset.xkey.includes(":t:");
    const bad = (isText || reqNotes) && !clean(el.value, 40);
    el.classList.toggle("invalid", bad);
    if (bad) missing.push("item " + el.dataset.xkey.split(":")[0] + " " + (isText ? current.texts[+el.dataset.xkey.split(":")[2]].label.toLowerCase() : "personalization"));
  });
  return missing;
}

/* ---------- cart (stored in this browser only; prices are re-read from the catalog) ---------- */
function loadCart() {
  try {
    const raw = JSON.parse(localStorage.getItem(SETTINGS.CART_KEY) || "[]");
    return Array.isArray(raw) ? raw.filter(l => byId[l.id]).map(l => ({
      id: l.id, picks: Array.isArray(l.picks) ? l.picks.map(n => Math.max(0, n | 0)) : [],
      notes: clean(l.notes, 100), qty: Math.min(maxQty(byId[l.id]) || 1, Math.max(1, l.qty | 0)), need: !!l.need
    })).filter(l => !byId[l.id].sold).filter(l => (byId[l.id].options || []).every((o, i) => (l.picks[i] || 0) < o.choices.length)) : [];
  } catch (e) { return []; }
}
let cart = loadCart();
let fixIdx = null;
function saveCart() { try { localStorage.setItem(SETTINGS.CART_KEY, JSON.stringify(cart)); } catch (e) {} if (typeof cartSinceTrack === "function") cartSinceTrack(); renderCart(); }

const lineInfo = (l) => {
  const p = byId[l.id];
  const opts = (p.options || []).map((o, i) => o.label + ": " + o.choices[l.picks[i] || 0].name);
  return { p, opts, unit: priceFor(p, l.picks) };
};
const ETSY_SHOP_URL = "https://www.etsy.com/shop/PrimalPrints3D";
const FREE_US_ONLY_MSG = "Our website ships to U.S. addresses only. International buyers, please order through our Etsy shop (it calculates shipping to your country).";
function showIntlNote() { const n = document.getElementById("intl-note"); if (n) n.hidden = false; }
function hasFreeShipItem() { return cart.some(l => ((lineInfo(l).p || {}).ship || 0) === 0); }
function approveOrder(data, actions) {
        const summary = orderSummary(), total = totals().total;
        const ids = cart.map(l => l.id), items = cart.reduce((n, l) => n + l.qty, 0);
        const t0 = totals(), aItems = cart.map(l => { const { p, unit } = lineInfo(l); return { itemId: l.id, itemName: p.name.slice(0, 100), sku: l.id, price: +unit.toFixed(2), quantity: l.qty }; });
        return actions.order.capture().then((details) => {
        notifyOrder(summary, total, details, data);
        track("Purchase", { content_ids: ids, content_type: "product", num_items: items, value: total });
        try { if (window.gtag) window.gtag("event", "conversion", { send_to: "AW-18624368202/VUkcCM-Cn80dEMqc5bBF", value: +(+total).toFixed(2), currency: "USD", transaction_id: (details && details.id) || "" }); } catch (e) {}
        armanetPurchase(details && details.id, t0, aItems);
        if (coupon && coupon.code === CART5.code) { const o = lsGet("pp_cart5"); if (o) { o.used = true; lsSet("pp_cart5", o); } }
        if (coupon && coupon.server) redeemServerCode(coupon.code, details && details.id);
        if (coupon && coupon.h) { const ci = COUPONS.find(x => x.h === coupon.h); if (ci && ci.oneTime) lsSet("pp_used_codes", (lsGet("pp_used_codes") || []).concat(ci.h)); }
        coupon = null; lsSet("pp_coupon", null);
        cart = []; saveCart(); hide("#cart");
        toast("Order placed — thank you!");
        setTimeout(() => { alert("Thank you! Your order is confirmed. You'll get a PayPal receipt by email, and we'll email you when it ships."); gcrOptIn(details); }, 300);
      });
      }

/* ---------- coupon codes ----------
   Codes are stored only as SHA-256 hashes, so the code itself never appears in this file.
   off = dollars off the subtotal, min = minimum subtotal (after any sale prices). */
/* ---------- left-in-cart 5% offer ----------
   If a shopper comes back 3+ hours after first adding to their cart (cart still full), they get
   code CART5: 5% off full-price items only (never stacks with a sale), good 7 days, this browser only.
   On since Dec 19, 2026 (Arizona). */
const CART5 = { code: "CART5", pct: 5, starts: Date.parse("2026-12-19T00:00:00-07:00"), delayMs: 3 * 3600e3, validMs: 7 * 86400e3 };
const lsGet = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } };
const lsSet = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const cart5Offer = () => { const o = lsGet("pp_cart5"); return o && !o.used && Date.now() < o.exp ? o : null; };
const onSale = (p) => !!(window.SALE_ACTIVE && p.saleF && p.saleF < 1);
function cartSinceTrack() { if (!cart.length) lsSet("pp_cart_since", null); else if (!lsGet("pp_cart_since")) lsSet("pp_cart_since", Date.now()); }
function checkCart5() {
  cartSinceTrack();
  const now = Date.now(), since = lsGet("pp_cart_since");
  if (!cart.length || now < CART5.starts) return;
  if (!lsGet("pp_cart5") && since && now - since >= CART5.delayMs) lsSet("pp_cart5", { exp: now + CART5.validMs });
  const o = cart5Offer();
  if (!o || (coupon && coupon.code === CART5.code)) return;
  try { if (sessionStorage.getItem("pp_cart5_seen")) return; sessionStorage.setItem("pp_cart5_seen", "1"); } catch (e) {}
  showCart5Banner(o);
}
function showCart5Banner(o) {
  if (document.getElementById("cart5-bar")) return;
  const d = new Date(o.exp).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const bar = document.createElement("div");
  bar.id = "cart5-bar"; bar.setAttribute("role", "status");
  bar.style.cssText = "position:fixed;left:12px;right:12px;bottom:12px;z-index:9999;max-width:560px;margin:0 auto;background:#141414;color:#f4f4f4;border:1px solid #d32f2f;border-radius:10px;padding:14px 16px;display:flex;gap:12px;align-items:center;flex-wrap:wrap;box-shadow:0 8px 24px rgba(0,0,0,.5);font-size:15px";
  bar.innerHTML = '<div style="flex:1;min-width:200px"><b>Still thinking it over?</b> Here\'s 5% off the full-price items in your cart with code <b>CART5</b>, good through ' + esc(d) + '.</div>' +
    '<button type="button" data-c5-apply class="btn small">Apply 5% off</button>' +
    '<button type="button" data-c5-close aria-label="Close" style="background:none;border:0;color:#bbb;font-size:22px;cursor:pointer;padding:0 4px">&times;</button>';
  bar.addEventListener("click", (e) => {
    if (e.target.closest("[data-c5-apply]")) { useCart5(); bar.remove(); openCart(); }
    else if (e.target.closest("[data-c5-close]")) bar.remove();
  });
  document.body.appendChild(bar);
}
function useCart5() { coupon = { code: CART5.code }; lsSet("pp_coupon", coupon); renderCart(); }

const COUPONS = [
  { h: "390e240b126ce5787b5b0e472e003c01ccf98ae0d192282539fcc68b0521c0cc", pct: 15, min: 0, fullPriceOnly: true, noBundles: true, exp: "2027-01-16T00:00:00-07:00" },  /* NYE15: 15% off full-price items (not bundles), New Year promo, extended: ends Jan 15, 2027 11:59 PM Arizona */
  { h: "b1a84f796f327f1fcb3d902bfad3659669b296f09852001545dfb57f2e2c8d85", off: 40, min: 0 },  /* one-time $40 code, Dec 2026 — remove after it is used */
  { h: "ecddeb60a3fe2da02aca0f27182e3a540eca88f0ebb0c8b50872a5a0e04f3598", pct: 10, min: 0, ids: ["bundle-retirement"], fullPriceOnly: true },  /* 10% off the Police Retirement Gift Bundle only, website only */
  { h: "22b0493861832fff303c27eb48a8c1436174fb13675ced0361a01ae698154379", pct: 10, min: 0, fullPriceOnly: true, noBundles: true },  /* WELCOME10: 10% off full-price items, from the Omnisend signup popup */
  { h: "2bc7d4744f090be480812b8acee55c3e6766a95770d6f221b4b360dba7e04082", pct: 10, min: 0, ids: ["ar-6pack"], idsLabel: "the AR-15 6-Pack Mag Holder", fullPriceOnly: true }  /* SIXPACK10: 10% off the AR-15 6-Pack Mag Holder only, Dec 2026 ad */
];
let coupon = null;
try { coupon = JSON.parse(localStorage.getItem("pp_coupon") || "null"); } catch (e) {}
if (coupon && coupon.code !== CART5.code && !coupon.server && !COUPONS.some(c => c.h === coupon.h)) coupon = null;
/* one-time codes are kept on the pp-shipping Worker (KV), so a used code is dead on every device */
const CODE_API = SETTINGS.SHIP_RATE_URL ? SETTINGS.SHIP_RATE_URL.replace(/\/$/, "") + "/code/" : "";
async function serverCode(code) {
  if (!CODE_API) return null;
  try { const r = await fetch(CODE_API + "check", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) });
        const j = await r.json(); return j && j.valid ? j.rules : (j && j.reason ? { bad: j.reason } : null); } catch (e) { return null; }
}
function redeemServerCode(code, orderId) {
  if (!CODE_API || !code) return;
  try { fetch(CODE_API + "redeem", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, orderId: orderId || String(Date.now()) }) }); } catch (e) {}
}
async function hashCode(code) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(code));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
}
async function applyCoupon() {
  const inp = $("#c-code"), msg = $("#c-code-msg");
  const code = (inp.value || "").trim().toUpperCase();
  if (!code) { msg.textContent = "Enter a code."; return; }
  if (code === CART5.code) { if (cart5Offer()) { inp.value = ""; useCart5(); } else msg.textContent = "That code isn't valid or has expired."; return; }
  const h = await hashCode(code), c = COUPONS.find(x => x.h === h);
  if (!c) {
    msg.textContent = "Checking code...";
    const r = await serverCode(code);
    if (!r || r.bad) { msg.textContent = r && r.bad === "used" ? "That code has already been used." : r && r.bad === "expired" ? "That code has expired." : "That code isn't valid."; return; }
    coupon = { code, server: true, rules: r };
    lsSet("pp_coupon", coupon); msg.textContent = ""; inp.value = ""; renderCart(); return;
  }
  if ((c.exp && Date.now() > c.exp) || (c.oneTime && (lsGet("pp_used_codes") || []).includes(c.h))) { msg.textContent = "That code isn't valid."; return; }
  coupon = { h: c.h, code };
  try { localStorage.setItem("pp_coupon", JSON.stringify(coupon)); } catch (e) {}
  inp.value = ""; renderCart();
}
function removeCoupon() { coupon = null; try { localStorage.removeItem("pp_coupon"); } catch (e) {} renderCart(); }
function couponInfo() {
  if (!coupon) return null;
  if (coupon.code === CART5.code) return cart5Offer() ? { pct: CART5.pct, min: 0, fullPriceOnly: true, noBundles: true } : null;
  const c = coupon.server ? Object.assign(coupon.rules && !coupon.rules.ids ? { noBundles: true } : {}, coupon.rules) : (COUPONS.find(c => c.h === coupon.h) || null);  /* server codes without a product list never discount bundles */
  const exp = c && c.exp ? (typeof c.exp === "number" ? c.exp : Date.parse(c.exp)) : 0;
  return c && exp && Date.now() > exp ? null : c;
}

/* ---------- live shipping (only when SETTINGS.SHIP_RATE_URL is set and every item has a pkg) ---------- */
let shipQuote = null; try { shipQuote = JSON.parse(localStorage.getItem("pp_shipq") || "null"); } catch (e) {}
function liveShipOn() { return !!SETTINGS.SHIP_RATE_URL && cart.length > 0 && cart.every(l => (lineInfo(l).p || {}).pkg) && !hasFreeShipItem(); }
function cartPkg() {
  let oz = 0, L = 0, W = 0, H = 0;
  cart.forEach(x => { const xp = lineInfo(x).p, xc = (xp.options || []).map((o, i) => o.choices[x.picks[i] || 0]).find(c => c && c.pkg);
    const k = (xc && xc.pkg) || xp.pkg, d = [k.l, k.w, k.h].sort((a, b) => b - a);
    oz += k.oz * x.qty; L = Math.max(L, d[0]); W = Math.max(W, d[1]); H += d[2] * x.qty; });
  return { oz, l: L, w: W, h: Math.min(H, 60) };
}
function cartSig() { const k = cartPkg(); return [k.oz, k.l, k.w, k.h].join("x"); }
function liveShip() { return liveShipOn() && shipQuote && shipQuote.sig === cartSig() ? shipQuote.amount : null; }
function flatShip() { let s = 0; cart.forEach(l => { s = Math.max(s, (lineInfo(l).p || {}).ship || 0); }); return s; }
function getShipQuote() {
  const inp = document.getElementById("c-zip"), zip = ((inp && inp.value) || "").replace(/\D/g, "").slice(0, 5);
  const note = document.getElementById("c-ship-note");
  if (zip.length !== 5) { if (note) note.textContent = "Enter a 5-digit U.S. ZIP code."; return; }
  if (note) note.textContent = "Getting USPS rate…";
  const sig = cartSig(), k = cartPkg();
  fetch(SETTINGS.SHIP_RATE_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ zip, oz: k.oz, l: k.l, w: k.w, h: k.h }) })
    .then(r => r.json().then(j => ({ ok: r.ok, j })))
    .then(({ ok, j }) => {
      if (!ok || typeof j.amount !== "number") throw new Error((j && j.error) || "rate error");
      shipQuote = { zip, sig, amount: j.amount, service: j.service || "USPS" };
    })
    .catch(() => { shipQuote = { zip, sig, amount: flatShip(), service: "Standard shipping", fallback: true }; })
    .then(() => { try { localStorage.setItem("pp_shipq", JSON.stringify(shipQuote)); } catch (e) {} renderCart(); });
}
document.addEventListener("click", (e) => { if (e.target.closest && e.target.closest("[data-ship-quote]")) { e.preventDefault(); getShipQuote(); } });
document.addEventListener("keydown", (e) => { if (e.target && e.target.id === "c-zip" && e.key === "Enter") { e.preventDefault(); getShipQuote(); } });

function totals() {
  let sub = 0, ship = 0;
  cart.forEach(l => { const { p, unit } = lineInfo(l); sub += unit * l.qty; ship = Math.max(ship, p.ship || 0); });
  if (liveShipOn()) { const ls = liveShip(); ship = ls === null ? 0 : ls; }
  sub = Math.round(sub * 100) / 100;
  const c = couponInfo();
  let disc = 0;
  /* NO STACKING: every code (percent or dollar, local or server) skips sale-priced items and OH SHOOT Bin items.
     Only one code can be on an order at a time. Bundles are skipped unless the code is made for that bundle. */
  const okLine = (l, p) => !onSale(p) && !p.second && !(c.noBundles && p.cat === "bundles") && !(c.ids && !c.ids.includes(l.id));
  if (c && c.pct) cart.forEach(l => { const { p, unit } = lineInfo(l); if (okLine(l, p)) disc += unit * (c.oneUnit ? Math.min(1, l.qty) : l.qty) * c.pct / 100; });
  else if (c) { let elig = 0; cart.forEach(l => { const { p, unit } = lineInfo(l); if (okLine(l, p)) elig += unit * l.qty; }); if (elig > 0 && elig >= (c.min || 0)) disc = Math.min(c.off, elig); }
  disc = Math.round(disc * 100) / 100;
  return { sub, ship, disc, total: Math.round((sub - disc + ship) * 100) / 100 };
}

function addToCart() {
  const missing = missingFields();
  if (missing.length) {
    $("#m-error").textContent = "Please choose: " + missing.join(", ");
    $("#m-error").hidden = false;
    const first = document.querySelector("#m-form .invalid"); if (first) first.focus();
    return;
  }
  $("#m-error").hidden = true;
  const picks = picksNow();
  if (current.sold) { toast("Sorry, that one has sold."); return; }
  const cap = maxQty(current);
  const qty = Math.min(cap, Math.max(1, parseInt($("#m-qty").value, 10) || 1));
  const inCart = cart.filter(l => l.id === current.id).reduce((n, l) => n + l.qty, 0);
  if (inCart >= cap) { hide("#modal"); toast(cap === 1 ? "That one-of-a-kind item is already in your cart" : "Already at the limit in your cart"); return; }
  /* personalized items get one cart line per item, each with its own text; identical ones merge */
  const lines = isPersonalized() && qty > 1 ? Array.from({ length: qty }, (_, i) => ({ notes: itemNotes(i + 1), qty: 1 })) : [{ notes: itemNotes(1), qty }];
  let room = cap - inCart;
  lines.forEach(({ notes, qty: q }) => {
    q = Math.min(q, room); if (q < 1) return; room -= q;
    const same = cart.find(l => !l.need && l.id === current.id && l.notes === notes && JSON.stringify(l.picks) === JSON.stringify(picks));
    if (same) same.qty = Math.min(cap, same.qty + q); else cart.push({ id: current.id, picks, notes, qty: q });
  });
  if (fixIdx !== null && cart[fixIdx] && cart[fixIdx].need && cart[fixIdx].id === current.id) cart.splice(fixIdx, 1);
  const wasFix = fixIdx !== null; fixIdx = null;
  saveCart(); hide("#modal"); toast("Added to cart");
  if (wasFix) { const n = cart.findIndex(l => l.need); if (n >= 0) setTimeout(() => fixLine(n), 400); else setTimeout(openCart, 400); }
  track("AddToCart", { content_ids: [current.id], content_name: current.name, content_type: "product", value: Math.round(priceFor(current, picks) * qty * 100) / 100 });
}

function renderCart() {
  const n = cart.reduce((a, l) => a + l.qty, 0);
  $("#cart-count").textContent = n;
  const box = $("#cart-items");
  if (!cart.length) {
    box.innerHTML = '<p class="cart-empty">Your cart is empty.<br><a href="#shop" data-close-cart>Browse the gear</a></p>';
    $("#cart-foot").hidden = true; return;
  }
  $("#cart-foot").hidden = false;
  box.innerHTML = cart.map((l, i) => {
    const { p, opts, unit } = lineInfo(l);
    return `<div class="ci"><img src="${esc(p.images[0])}" alt="">
      <div><h4>${esc(p.name)}</h4>
        ${l.need ? `<div class="opt" style="color:#ffb74d">Options and personalization not chosen yet</div><button type="button" class="btn small" data-fix="${i}" style="margin:6px 0">Choose options</button>` : opts.map(o => `<div class="opt">${esc(o)}</div>`).join("")}
        ${l.notes ? `<div class="opt">Notes: ${esc(l.notes)}</div>` : ""}
        <div class="q"><button type="button" data-dec="${i}" aria-label="Fewer">−</button><span>${l.qty}</span><button type="button" data-inc="${i}" aria-label="More"${l.qty >= maxQty(p) ? " disabled" : ""}>+</button>
          <button class="rm" type="button" data-rm="${i}">Remove</button></div></div>
      <div class="lp">${money(unit * l.qty)}</div></div>`;
  }).join("");
  const t = totals();
  $("#c-sub").textContent = money(t.sub);
  if (liveShipOn()) {
    const q = liveShip(), z = (shipQuote && shipQuote.zip) || "";
    $("#c-ship").innerHTML = `<span style="display:inline-flex;gap:6px;align-items:center"><input id="c-zip" inputmode="numeric" maxlength="5" placeholder="ZIP" value="${esc(z)}" style="width:70px;padding:4px 6px;border-radius:6px;border:1px solid var(--line);background:var(--panel);color:#fff"><button type="button" class="btn small" data-ship-quote style="padding:4px 10px">${q === null ? "Get rate" : "Update"}</button><b>${q === null ? "" : money(q)}</b></span><div id="c-ship-note" class="fine" style="margin-top:4px">${q === null ? "Enter your ZIP for the exact USPS shipping cost." : esc(shipQuote.service) + " to " + esc(z)}</div>`;
  } else $("#c-ship").textContent = t.ship ? money(t.ship) : "Free";
  $("#c-total").textContent = money(t.total) + (liveShipOn() && liveShip() === null ? " + shipping" : "");
  const c = couponInfo(), row = $("#c-disc-row"), msg = $("#c-code-msg");
  if (row) {
    row.hidden = !c;
    if (c) {
      $("#c-disc-label").innerHTML = "Coupon " + esc(coupon.code) + ' <button type="button" data-rm-coupon style="background:none;border:0;color:var(--muted);text-decoration:underline;cursor:pointer;font-size:12px;padding:0 4px">remove</button>';
      $("#c-disc").textContent = t.disc ? "−" + money(t.disc) : "—";
      msg.textContent = t.disc ? "" : (c.ids ? "Code " + coupon.code + " only applies to " + (c.idsLabel || "the Police Retirement Gift Bundle") + " (full price)." : (c.pct || !c.min) ? "Code " + coupon.code + " only applies to full-price items (not sale items, OH SHOOT Bin items" + (c.noBundles ? " or bundles" : "") + ")." : "Code " + coupon.code + " needs " + money(c.min) + " or more in full-price items.");
    } else if (msg.textContent.startsWith("Code ")) msg.textContent = "";
  }
}

/* ---------- checkout ---------- */
function orderSummary() {
  const t = totals();
  return cart.map(l => {
    const { p, opts, unit } = lineInfo(l);
    return `${l.qty} x ${p.name} — ${money(unit)} each\n   ${opts.join("; ")}${l.notes ? "\n   Notes: " + l.notes : ""}`;
  }).join("\n\n") + `\n\nSubtotal: ${money(t.sub)}${t.disc ? `\nCoupon ${coupon.code}: -${money(t.disc)}` : ""}\nShipping: ${t.ship ? money(t.ship) : "Free"}\nTotal: ${money(t.total)}`;
}

/* PayPal order body, shared by the PayPal buttons and the Apple Pay / Google Pay buttons.
   ship = null lets PayPal use the buyer's PayPal address; otherwise {name, address} from the wallet. */
function orderBody(ship) {
  const t = totals();
  const o = {
    intent: "CAPTURE",
    purchase_units: [{
      description: SETTINGS.BRAND + " order" + (t.disc ? " (coupon " + coupon.code + ")" : ""),
      amount: { currency_code: "USD", value: t.total.toFixed(2),
        breakdown: { item_total: { currency_code: "USD", value: t.sub.toFixed(2) },
                     shipping: { currency_code: "USD", value: t.ship.toFixed(2) },
                     ...(t.disc ? { discount: { currency_code: "USD", value: t.disc.toFixed(2) } } : {}) } },
      items: cart.map(l => {
        const { p, opts, unit } = lineInfo(l);
        /* options + nameplate text go in the item NAME too, because PayPal's payment email shows the name but not the description */
        const extra = clean(opts.map(o => o.split(": ")[1]).join(", ") + (l.notes ? " | " + l.notes : ""), 127);
        const nm = extra ? (p.name.slice(0, Math.max(20, 124 - extra.length)) + " - " + extra).slice(0, 127) : p.name.slice(0, 127);
        return { name: nm, quantity: String(l.qty), category: "PHYSICAL_GOODS",
          unit_amount: { currency_code: "USD", value: unit.toFixed(2) },
          description: extra };
      })
    }],
    application_context: { brand_name: SETTINGS.BRAND, shipping_preference: ship ? "SET_PROVIDED_ADDRESS" : "GET_FROM_FILE", user_action: "PAY_NOW" }
  };
  if (ship) o.purchase_units[0].shipping = ship;
  return o;
}

let paypalLoaded = false, paypalRendered = false;
function setupCheckout() {
  const ph = document.getElementById("c-phone");
  if (ph && !ph.dataset.wired) {
    ph.dataset.wired = "1";
    try { ph.value = localStorage.getItem("pp_phone") || ""; } catch (e) {}
    ph.addEventListener("change", () => { try { localStorage.setItem("pp_phone", custPhone()); } catch (e) {} });
  }
  if (!SETTINGS.PAYPAL_CLIENT_ID) { $("#checkout-fallback").hidden = false; return; }
  if (paypalRendered || !cart.length) return;
  const render = () => {
    if (!window.paypal || paypalRendered) return;
    paypalRendered = true;
    window.paypal.Buttons({
      style: { layout: "vertical", color: "gold", shape: "rect", label: "paypal" },
      onClick: (data, actions) => { if (cart.some(l => l.need)) { toast("Choose options for every item in your cart first"); return actions.reject(); }
        if (liveShipOn() && liveShip() === null) { toast("Enter your ZIP code in the cart to get the shipping cost first"); return actions.reject(); }
        if (coupon && coupon.server) return serverCode(coupon.code).then((r) => {
          if (!r || r.bad) { const c0 = coupon.code; removeCoupon(); toast("Code " + c0 + (r && r.bad === "used" ? " has already been used." : " is no longer valid.")); return actions.reject(); }
          coupon.rules = r; lsSet("pp_coupon", coupon); renderCart(); return actions.resolve(); });
        return actions.resolve(); },
      createOrder: (data, actions) => actions.order.create(orderBody(null)),
      onShippingAddressChange: (data, actions) => {
        const cc = data && data.shippingAddress && data.shippingAddress.countryCode;
        if (cc && cc !== "US") {
          toast(FREE_US_ONLY_MSG); showIntlNote();
          return actions.reject(data.errors && data.errors.COUNTRY_ERROR);
        }
        const pz = String((data && data.shippingAddress && data.shippingAddress.postalCode) || "").slice(0, 5);
        if (liveShipOn() && shipQuote && pz && pz !== shipQuote.zip) {
          toast("Shipping was priced for ZIP " + shipQuote.zip + ". Close PayPal and update the ZIP in your cart.");
          return actions.reject(data.errors && data.errors.ADDRESS_ERROR);
        }
      },
      onApprove: (data, actions) => actions.order.get().then((o) => {
        const pu0 = (o && o.purchase_units && o.purchase_units[0]) || {};
        const cc = pu0.shipping && pu0.shipping.address && pu0.shipping.address.country_code;
        if (cc && cc !== "US") { showIntlNote(); alert(FREE_US_ONLY_MSG); return; }
        const pz = String((pu0.shipping && pu0.shipping.address && pu0.shipping.address.postal_code) || "").slice(0, 5);
        if (liveShipOn() && shipQuote && pz && pz !== shipQuote.zip) { alert("Shipping was priced for ZIP " + shipQuote.zip + " but your PayPal address is ZIP " + pz + ". Please update the ZIP in your cart and check out again. You have not been charged."); return; }
        return approveOrder(data, actions);
      }),
      onError: () => toast("Payment didn't go through. Please try again.")
    }).render("#paypal-buttons");
    try { setupWallets(); } catch (e) { /* wallets are optional; PayPal still works */ }
  };
  if (paypalLoaded) return render();
  const s = document.createElement("script");
  s.src = "https://www.paypal.com/sdk/js?client-id=" + encodeURIComponent(SETTINGS.PAYPAL_CLIENT_ID) +
          "&currency=USD&intent=capture&enable-funding=venmo&components=buttons,applepay,googlepay";
  s.onload = () => { paypalLoaded = true; render(); };
  s.onerror = () => { $("#checkout-fallback").hidden = false; };
  document.head.appendChild(s);
}

/* ---------- Apple Pay + Google Pay (through PayPal; order create/capture runs on the Worker) ----------
   Shown only when the Worker says payments are set up and the buyer's device supports the wallet.
   Any failure here just hides the wallet buttons; the PayPal buttons are not touched. */
const PAY_API = SETTINGS.SHIP_RATE_URL ? SETTINGS.SHIP_RATE_URL.replace(/\/$/, "") + "/pay/" : "";
let walletsRendered = false;
function payPost(path, obj) {
  return fetch(PAY_API + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(obj || {}) })
    .then(r => r.json().then(j => { if (!r.ok) throw new Error((j && j.error) || "request failed"); return j; }));
}
function loadScript(src) {
  return new Promise((res, rej) => { const s = document.createElement("script"); s.src = src; s.async = true; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
}
function walletBox() {
  let box = document.getElementById("wallet-buttons");
  if (!box) {
    const pp = document.getElementById("paypal-buttons"); if (!pp) return null;
    box = document.createElement("div"); box.id = "wallet-buttons";
    box.style.cssText = "display:flex;flex-direction:column;gap:10px;margin-bottom:10px";
    pp.parentNode.insertBefore(box, pp);
  }
  return box;
}
/* same checks the PayPal button does on click (sync part) */
function walletPrecheck() {
  if (!cart.length) return false;
  if (cart.some(l => l.need)) { toast("Choose options for every item in your cart first"); return false; }
  if (liveShipOn() && liveShip() === null) { toast("Enter your ZIP code in the cart to get the shipping cost first"); return false; }
  return true;
}
/* one-time server codes: re-check right before paying (async part) */
function walletCodeCheck() {
  if (!(coupon && coupon.server)) return Promise.resolve(true);
  return serverCode(coupon.code).then((r) => {
    if (!r || r.bad) { const c0 = coupon.code; removeCoupon(); toast("Code " + c0 + (r && r.bad === "used" ? " has already been used." : " is no longer valid.")); return false; }
    coupon.rules = r; lsSet("pp_coupon", coupon); renderCart(); return true;
  });
}
/* returns an error message, or "" if this address is OK */
function walletAddrProblem(country, zip) {
  if (country && String(country).toUpperCase() !== "US") return FREE_US_ONLY_MSG;
  const z = String(zip || "").slice(0, 5);
  if (liveShipOn() && shipQuote && z && z !== shipQuote.zip) return "Shipping was priced for ZIP " + shipQuote.zip + ". Close this and update the ZIP in your cart.";
  return "";
}
/* capture on the Worker, then run the normal thank-you / email / tracking flow */
function walletFinish(orderId, contact) {
  return payPost("capture", { id: orderId }).then((d) => {
    if (!d || d.status !== "COMPLETED") throw new Error("capture not completed");
    d.payer = d.payer || {};
    if (!d.payer.email_address && contact.email) d.payer.email_address = contact.email;
    if (!d.payer.name && (contact.given || contact.sur)) d.payer.name = { given_name: contact.given || "", surname: contact.sur || "" };
    if (!d.payer.phone && contact.phone) d.payer.phone = { phone_number: { national_number: String(contact.phone).replace(/\D/g, "").slice(-10) } };
    return approveOrder({ orderID: orderId }, { order: { capture: () => Promise.resolve(d) } });
  });
}

function setupWallets() {
  if (walletsRendered || !PAY_API || !window.paypal) return;
  walletsRendered = true;
  payPost("ready").then((r) => {
    if (!r || !r.ok) return;
    if (window.ApplePaySession && window.paypal.Applepay) setupApplePay().catch(() => {});
    if (window.paypal.Googlepay) setupGooglePay().catch(() => {});
  }).catch(() => {});
}

/* ----- Apple Pay (Safari on iPhone / Mac) ----- */
async function setupApplePay() {
  if (!ApplePaySession.canMakePayments()) return;
  const ap = window.paypal.Applepay();
  const cfg = await ap.config();
  if (!cfg || !cfg.isEligible) return;
  const box = walletBox(); if (!box) return;
  const btn = document.createElement("button");
  btn.type = "button"; btn.setAttribute("aria-label", "Pay with Apple Pay");
  btn.style.cssText = "-webkit-appearance:-apple-pay-button;-apple-pay-button-type:buy;-apple-pay-button-style:black;width:100%;height:45px;border-radius:4px;cursor:pointer;border:0";
  box.appendChild(btn);
  btn.addEventListener("click", () => {
    if (!walletPrecheck()) return;
    const total = () => ({ label: SETTINGS.BRAND, amount: totals().total.toFixed(2), type: "final" });
    const session = new ApplePaySession(4, {
      countryCode: cfg.countryCode || "US", currencyCode: "USD",
      merchantCapabilities: cfg.merchantCapabilities, supportedNetworks: cfg.supportedNetworks,
      requiredShippingContactFields: ["postalAddress", "name", "email", "phone"],
      requiredBillingContactFields: ["postalAddress", "name"],
      total: total()
    });
    session.onvalidatemerchant = (e) => {
      walletCodeCheck().then((ok) => {
        if (!ok) { session.abort(); return; }
        return ap.validateMerchant({ validationUrl: e.validationURL }).then((v) => session.completeMerchantValidation(v.merchantSession));
      }).catch(() => { try { session.abort(); } catch (x) {} toast("Apple Pay isn't available right now. Please use PayPal or card."); });
    };
    session.onshippingcontactselected = (e) => {
      const c = e.shippingContact || {}, bad = walletAddrProblem(c.countryCode, c.postalCode);
      session.completeShippingContactSelection(bad
        ? { newTotal: total(), errors: [new ApplePayError("shippingContactInvalid", "postalAddress", bad)] }
        : { newTotal: total() });
    };
    session.onpaymentauthorized = async (e) => {
      const p = e.payment || {}, c = p.shippingContact || {};
      try {
        const bad = walletAddrProblem(c.countryCode, c.postalCode);
        if (bad) throw new Error(bad);
        const lines = c.addressLines || [];
        const ship = { name: { full_name: [c.givenName, c.familyName].filter(Boolean).join(" ").slice(0, 300) },
          address: { address_line_1: lines[0] || "", address_line_2: lines[1] || "", admin_area_2: c.locality || "",
                     admin_area_1: c.administrativeArea || "", postal_code: c.postalCode || "", country_code: "US" } };
        const { id } = await payPost("create", { order: orderBody(ship) });
        await ap.confirmOrder({ orderId: id, token: p.token, billingContact: p.billingContact, shippingContact: p.shippingContact });
        await walletFinish(id, { email: c.emailAddress, given: c.givenName, sur: c.familyName, phone: c.phoneNumber });
        session.completePayment(ApplePaySession.STATUS_SUCCESS);
      } catch (err) {
        session.completePayment(ApplePaySession.STATUS_FAILURE);
        toast((err && /ZIP|U\.S\.|Etsy/.test(err.message)) ? err.message : "Payment didn't go through. Please try again or use PayPal.");
      }
    };
    session.oncancel = () => {};
    session.begin();
  });
}

/* ----- Google Pay (Chrome / Android) ----- */
async function setupGooglePay() {
  if (!(window.google && window.google.payments)) await loadScript("https://pay.google.com/gp/p/js/pay.js");
  const gp = window.paypal.Googlepay();
  const cfg = await gp.config();
  if (!cfg || !cfg.isEligible) return;
  const base = { apiVersion: 2, apiVersionMinor: 0 };
  const client = new google.payments.api.PaymentsClient({
    environment: "PRODUCTION",
    paymentDataCallbacks: {
      onPaymentDataChanged: (d) => {
        const a = d.shippingAddress || {}, bad = walletAddrProblem(a.countryCode, a.postalCode);
        return Promise.resolve(bad ? { error: { reason: "SHIPPING_ADDRESS_UNSERVICEABLE", message: bad.slice(0, 120), intent: "SHIPPING_ADDRESS" } } : {});
      },
      onPaymentAuthorized: async (pd) => {
        try {
          const a = pd.shippingAddress || {}, bad = walletAddrProblem(a.countryCode, a.postalCode);
          if (bad) throw new Error(bad);
          if (!(await walletCodeCheck())) throw new Error("code");
          const parts = String(a.name || "").trim().split(/\s+/);
          const ship = { name: { full_name: String(a.name || "").slice(0, 300) },
            address: { address_line_1: a.address1 || "", address_line_2: [a.address2, a.address3].filter(Boolean).join(" "), admin_area_2: a.locality || "",
                       admin_area_1: a.administrativeArea || "", postal_code: a.postalCode || "", country_code: "US" } };
          const { id } = await payPost("create", { order: orderBody(ship) });
          const r = await gp.confirmOrder({ orderId: id, paymentMethodData: pd.paymentMethodData });
          if (r && r.status === "PAYER_ACTION_REQUIRED") await gp.initiatePayerAction({ orderId: id });
          await walletFinish(id, { email: pd.email, given: parts[0], sur: parts.slice(1).join(" "), phone: a.phoneNumber });
          return { transactionState: "SUCCESS" };
        } catch (err) {
          return { transactionState: "ERROR", error: { intent: "PAYMENT_AUTHORIZATION", reason: "PAYMENT_DATA_INVALID",
            message: (err && /ZIP|U\.S\.|Etsy/.test(err.message)) ? err.message.slice(0, 120) : "Payment didn't go through. Please try again or use PayPal." } };
        }
      }
    }
  });
  const ready = await client.isReadyToPay(Object.assign({}, base, { allowedPaymentMethods: cfg.allowedPaymentMethods }));
  if (!ready || !ready.result) return;
  const box = walletBox(); if (!box) return;
  const btn = client.createButton({ buttonColor: "black", buttonType: "buy", buttonSizeMode: "fill",
    onClick: () => {
      if (!walletPrecheck()) return;
      client.loadPaymentData(Object.assign({}, base, {
        allowedPaymentMethods: cfg.allowedPaymentMethods, merchantInfo: cfg.merchantInfo,
        transactionInfo: { countryCode: "US", currencyCode: "USD", totalPriceStatus: "FINAL", totalPrice: totals().total.toFixed(2), totalPriceLabel: "Total" },
        callbackIntents: ["PAYMENT_AUTHORIZATION", "SHIPPING_ADDRESS"],
        shippingAddressRequired: true, shippingAddressParameters: { allowedCountryCodes: ["US"], phoneNumberRequired: true },
        emailRequired: true
      })).catch(() => {});
    } });
  const wrap = document.createElement("div"); wrap.style.height = "45px"; wrap.appendChild(btn); box.appendChild(wrap);
}

/* ---------- Google Customer Reviews survey opt-in (shown after a completed order) ---------- */
function gcrOptIn(d) {
  try {
    const pu = (d && d.purchase_units && d.purchase_units[0]) || {};
    const email = d && d.payer && d.payer.email_address;
    if (!email || !d.id) return;
    const country = (pu.shipping && pu.shipping.address && pu.shipping.address.country_code) || "US";
    const eta = new Date(Date.now() + 10 * 864e5).toISOString().slice(0, 10);
    window.renderOptIn = function () {
      window.gapi.load("surveyoptin", function () {
        window.gapi.surveyoptin.render({ merchant_id: 5920287460, order_id: String(d.id), email: email,
          delivery_country: country, estimated_delivery_date: eta });
      });
    };
    const s = document.createElement("script");
    s.src = "https://apis.google.com/js/platform.js?onload=renderOptIn"; s.async = true; s.defer = true;
    document.head.appendChild(s);
  } catch (e) { /* never block the thank-you */ }
}

/* ---------- send an email to the shop through Web3Forms (retries once) ---------- */
function sendShopEmail(fields) {
  const body = JSON.stringify(Object.assign({ access_key: SETTINGS.WEB3FORMS_KEY, from_name: "Primal Prints Website" }, fields));
  const go = () => fetch("https://api.web3forms.com/submit", {
    method: "POST", keepalive: true,
    headers: { "Content-Type": "application/json", "Accept": "application/json" }, body
  }).then(r => r.json()).then(j => { if (!j || !j.success) throw new Error("send failed"); return j; });
  return go().catch(() => new Promise(res => setTimeout(res, 2000)).then(go));
}

/* ---------- order notification email (to SETTINGS.ORDER_EMAIL via Web3Forms) ---------- */
function notifyOrder(summary, total, d, data) {
  try {
    const pu = (d && d.purchase_units && d.purchase_units[0]) || {};
    const sh = pu.shipping || {}, a = sh.address || {}, payer = (d && d.payer) || {};
    const cap = ((pu.payments && pu.payments.captures) || [])[0] || {};
    const buyer = (sh.name && sh.name.full_name) ||
      [payer.name && payer.name.given_name, payer.name && payer.name.surname].filter(Boolean).join(" ") || "Customer";
    const shipTo = [sh.name && sh.name.full_name, a.address_line_1, a.address_line_2,
      [a.admin_area_2, a.admin_area_1, a.postal_code].filter(Boolean).join(", "), a.country_code].filter(Boolean).join("\n");
    sendShopEmail({
        subject: "New order: " + buyer + " (" + money(total) + ")",
        "Order": summary,
        "Customer": buyer,
        "Customer email": payer.email_address || "",
        "Customer phone": custPhone() || (payer.phone && payer.phone.phone_number && payer.phone.phone_number.national_number) || "Not given",
        "Ship to": shipTo || "See PayPal transaction",
        "PayPal transaction ID": cap.id || "",
        "PayPal order ID": (d && d.id) || (data && data.orderID) || "",
        "Payment status": cap.status || (d && d.status) || ""
    }).catch(() => {});
  } catch (e) { /* the sale already went through; never block the thank-you */ }
}

function custPhone() {
  const el = document.getElementById("c-phone");
  return el ? el.value.replace(/[^\d+()\- .]/g, "").trim().slice(0, 20) : "";
}

function emailOrder() {
  if (cart.some(l => l.need)) { toast("Choose options for every item in your cart first"); return; }
  const body = "Hi, I'd like to order:\n\n" + orderSummary() + "\n\nMy name:\nShip to address:\nPhone: " + custPhone() + "\n";
  location.href = "mailto:" + SETTINGS.ORDER_EMAIL + "?subject=" + encodeURIComponent("Order request — " + SETTINGS.BRAND) + "&body=" + encodeURIComponent(body);
}

/* sign someone up through the Omnisend newsletter form already on the page */
function joinNewsletter(email) {
  try {
    const box = document.querySelector('[id^="omnisend-embedded"]');
    const inp = box && box.querySelector('input[type="email"], input[id*="emailField"]');
    if (!inp) return false;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(inp, email);
    inp.dispatchEvent(new Event("input", { bubbles: true }));
    inp.dispatchEvent(new Event("change", { bubbles: true }));
    const btn = box.querySelector('button[type="submit"], [id*="submit"] button, button');
    if (btn) { btn.click(); return true; }
  } catch (e) {}
  return false;
}

/* ---------- custom order form (sends straight from the site via FormSubmit) ---------- */
function submitCustom(e) {
  e.preventDefault();
  const f = e.target, v = (n) => clean(f.elements[n].value, 1500);
  if (!v("name") || !v("email") || !v("details")) { toast("Please add your name, email and what you need."); return; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v("email"))) { toast("Please check your email address."); return; }
  if (f.elements._honey && f.elements._honey.value) return; // bot
  const btn = f.querySelector('button[type="submit"]'), label = btn.textContent;
  btn.disabled = true; btn.textContent = "Sending…";
  const body = `Name: ${v("name")}\nEmail: ${v("email")}\nQuantity: ${v("qty") || 1}\nColors: ${v("colors") || "-"}\nNeeded by: ${v("date") || "-"}\nReference: ${v("link") || "-"}\n\nDetails:\n${v("details")}`;
  const fallback = () => {
    btn.disabled = false; btn.textContent = label;
    toast("Couldn't send. Opening your email app instead…");
    location.href = "mailto:" + SETTINGS.CUSTOM_EMAIL + "?subject=" + encodeURIComponent("Custom order request from " + v("name")) + "&body=" + encodeURIComponent(body);
  };
  // FormSubmit can take 30+ seconds to answer. Send with keepalive so it finishes in the
  // background, and show "sent" after a few seconds unless it fails fast.
  const wantsNews = !!(f.elements.news && f.elements.news.checked);
  if (wantsNews) joinNewsletter(v("email"));
  let settled = false;
  const showDone = () => {
    if (settled) return; settled = true;
    const done = document.createElement("div");
    done.className = "form form-done";
    done.innerHTML = `<h3>Request sent ✓</h3><p>Thanks, ${v("name").split(" ")[0].replace(/[<>&"]/g, "")}. We'll email a quote to <b></b> within 24–48 hours.</p><p class="fine">Didn't get a reply? Check your spam folder or email <a href="mailto:${SETTINGS.CUSTOM_EMAIL}">${SETTINGS.CUSTOM_EMAIL}</a>.</p>`;
    done.querySelector("b").textContent = v("email");
    f.replaceWith(done);
    toast("Quote request sent");
  };
  const fail = () => { if (settled) return; settled = true; fallback(); };
  sendShopEmail({
      subject: "Custom quote request: " + v("name"),
      replyto: v("email"),
      "Name": v("name"), email: v("email"),
      "Newsletter": wantsNews ? "Yes - add to list" : "No",
      "Quantity": v("qty") || "1", "Colors": v("colors") || "-",
      "Needed by": v("date") || "-", "Reference": v("link") || "-",
      "What to make": v("details")
  }).then(showDone).catch(fail);
  setTimeout(showDone, 3500);
}

/* ---------- overlays ---------- */
let lastFocus = null;
function show(sel) { lastFocus = document.activeElement; $(sel).hidden = false; document.body.style.overflow = "hidden"; const x = $(sel + " .x"); if (x) x.focus(); }
function hide(sel) { $(sel).hidden = true; if ($("#modal").hidden && $("#cart").hidden) document.body.style.overflow = ""; if (lastFocus && lastFocus.focus) lastFocus.focus(); }
function openCart() {
  renderCart(); show("#cart"); setupCheckout();
  if (cart.length) track("InitiateCheckout", { content_ids: cart.map(l => l.id), num_items: cart.reduce((n, l) => n + l.qty, 0), value: totals().total });
}

/* ---------- events ---------- */
document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-open],[data-photo],[data-cat],[data-close],[data-inc],[data-dec],[data-rm],[data-idea],[data-close-cart],[data-fix]");
  if (t) {
    if (t.dataset.open) openProduct(t.dataset.open);
    else if (t.dataset.photo) setPhoto(+t.dataset.photo);
    else if (t.dataset.cat) { activeCat = t.dataset.cat; renderTabs(); renderGrid(); }
    else if ("close" in t.dataset) hide("#" + t.closest(".overlay").id);
    else if ("closeCart" in t.dataset) hide("#cart");
    else if (t.dataset.inc) { const l = cart[+t.dataset.inc]; l.qty = Math.min(maxQty(byId[l.id]) || 1, l.qty + 1); saveCart(); }
    else if (t.dataset.dec) { const l = cart[+t.dataset.dec]; if (l.qty > 1) { l.qty--; saveCart(); } }
    else if (t.dataset.rm) { cart.splice(+t.dataset.rm, 1); saveCart(); }
    else if (t.dataset.fix) { fixLine(+t.dataset.fix); }
    else if (t.dataset.idea) {
      const idea = IDEAS[+t.dataset.idea];
      const f = $("#custom-form"); f.elements.details.value = "I'm interested in: " + idea.name + ". ";
      location.hash = "#custom"; f.elements.name.focus();
    }
    return;
  }
  if (e.target.classList.contains("overlay")) hide("#" + e.target.id);
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape") { if (!$("#modal").hidden) hide("#modal"); else if (!$("#cart").hidden) hide("#cart"); } });
$("#m-options").addEventListener("change", (e) => { e.target.classList.remove("invalid"); updateModalPrice(); });
$("#m-notes").addEventListener("input", (e) => e.target.classList.remove("invalid"));
$("#m-qty").addEventListener("input", () => { if (current) updateNotesLabel(); });
$("#m-qty").addEventListener("change", () => { if (current) updateNotesLabel(); });
$("#m-more").addEventListener("input", (e) => { e.target.classList.remove("invalid"); if (e.target.dataset.xkey) extraVals[e.target.dataset.xkey] = e.target.value; });
$("#m-options").addEventListener("input", (e) => { if (e.target.dataset.text) e.target.classList.remove("invalid"); });
$("#m-form").addEventListener("submit", (e) => { e.preventDefault(); addToCart(); });
$("#cart-open").addEventListener("click", openCart);
$("#email-order").addEventListener("click", emailOrder);
$("#c-code-form").addEventListener("submit", (e) => { e.preventDefault(); applyCoupon(); });
$("#c-disc-row").addEventListener("click", (e) => { if (e.target.closest("[data-rm-coupon]")) removeCoupon(); });
$("#custom-form").addEventListener("submit", submitCustom);
$("#search").addEventListener("input", renderGrid);

renderFeatured(); renderTabs(); renderGrid(); renderSeconds(); renderBench(); renderCart();
checkCart5();
document.addEventListener("visibilitychange", () => { if (!document.hidden) checkCart5(); });

/* ---------- direct product links (e.g. primalprints3d.com/#shield-coin) ---------- */
/* Meta / Instagram Shop checkout links: /checkout?products=ID:QTY,ID:QTY
   Everything goes straight into the cart and the cart opens. Items that need a size, color or
   personalization are marked "Choose options" and must be finished before PayPal will open. */
function fixLine(i) {
  const l = cart[i]; if (!l) return;
  hide("#cart");
  openProduct(l.id); fixIdx = i;
  const q = document.getElementById("m-qty"); if (q) q.value = l.qty;
}
function openFromMetaCheckout() {
  const raw = new URLSearchParams(location.search).get("products");
  if (!raw) return false;
  try { history.replaceState(null, "", location.pathname); } catch (e) {}
  const want = raw.split(",").map(s => { const [a, b] = s.split(":"); return { id: decodeURIComponent(a || "").trim(), qty: Math.max(1, parseInt(b, 10) || 1) }; }).filter(w => byId[w.id] && !byId[w.id].sold);
  if (!want.length) return false;
  want.forEach(w => { const p = byId[w.id], q = Math.min(maxQty(p) || 1, w.qty);
    const need = !!((p.options || []).length || (p.texts || []).length || notesRequired(p, []));
    const same = cart.find(l => l.id === w.id && !l.notes && !!l.need === need && (need || !(l.picks || []).length));
    if (same) same.qty = Math.min(maxQty(p) || 1, same.qty + q);
    else cart.push({ id: w.id, picks: (p.options || []).map(() => 0), notes: "", qty: q, need });
  });
  saveCart(); openCart();
  if (cart.some(l => l.need)) toast("Tap \"Choose options\" on each item to finish your order");
  return true;
}
function openFromHash() {
  if (openFromMetaCheckout()) return;
  const id = decodeURIComponent(location.hash.slice(1)) || new URLSearchParams(location.search).get("item") || "";
  if (!byId[id]) return;
  const card = document.querySelector('#grid [data-open="' + id + '"]');
  if (card) card.scrollIntoView({ block: "center" });
  openProduct(id);
}
openFromHash();
window.addEventListener("hashchange", openFromHash);
/* ?quote=plaque (from the plaque page): start the custom form with the plaque details to fill in */
(function () {
  if (new URLSearchParams(location.search).get("quote") !== "plaque") return;
  const f = document.querySelector("#custom-form"); if (!f || f.elements.details.value) return;
  f.elements.details.value = "Custom patch / badge wall plaque\nDepartment or unit: \nSize (about 11 in or 13.5 in): \nName, rank or badge # to add: \n(I'll email a photo of the patch to hello@primalprints3d.com)";
})();
