/* =====================================================================
   PRIMAL PRINTS — LIVE SHIPPING RATES (Cloudflare Worker)
   The website asks this worker for a USPS rate; the worker asks Shippo.
   Your Shippo key lives ONLY here, as a Worker secret — never on the site.

   Set in Cloudflare (Workers > your worker > Settings > Variables):
     SHIPPO_KEY  (Secret)  your Shippo LIVE API token  "shippo_live_..."
     FROM_ZIP    (Text)    ZIP you ship from, e.g. 85284
     FROM_CITY   (Text)    e.g. Tempe
     FROM_STATE  (Text)    e.g. AZ
     PAYPAL_SECRET (Secret) PayPal live REST app secret (for Apple Pay / Google Pay)
   ===================================================================== */
const ALLOWED_ORIGINS = ["https://primalprints3d.com", "https://www.primalprints3d.com"];
const PREFERRED = ["usps_ground_advantage", "usps_priority"];   // first one found wins
const PP_API = "https://api-m.paypal.com";
const PP_CLIENT = "BAAMHccgP5Muyl98v7GubKzWv0eY1DmBstWONgrNZsY6RoL7FibP1GdMLk2LXZrUcMVjzWXo7DtfacP4-E";
async function ppToken(env) {
  const r = await fetch(PP_API + "/v1/oauth2/token", { method: "POST",
    headers: { "Authorization": "Basic " + btoa(PP_CLIENT + ":" + String(env.PAYPAL_SECRET || "").trim()), "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials" });
  const j = await r.json(); if (!r.ok || !j.access_token) throw new Error("paypal auth failed");
  return j.access_token;
}

export default {
  async fetch(request, env, ctx) {
    const origin = request.headers.get("Origin") || "";
    const cors = {
      "Access-Control-Allow-Origin": ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Vary": "Origin"
    };
    const reply = (obj, status = 200) =>
      new Response(JSON.stringify(obj), { status, headers: { ...cors, "Content-Type": "application/json" } });

    if (request.method === "OPTIONS") return new Response(null, { headers: cors });
    if (request.method !== "POST") return reply({ error: "POST only" }, 405);
    if (!ALLOWED_ORIGINS.includes(origin)) return reply({ error: "origin not allowed" }, 403);

    let q;
    try { q = await request.json(); } catch (e) { return reply({ error: "bad json" }, 400); }

    /* ---------- coupon codes (one-time across every phone and computer) ----------
       Codes live in the KV namespace bound as CODES. Key = the code in CAPITALS (e.g. BUTCH15).
       Value = JSON, e.g. {"pct":15,"ids":["ar-6pack"],"oneUnit":true,"fullPriceOnly":true,
                           "exp":"2026-12-21T23:59:59-07:00","maxUses":1,"uses":0}
       pct = percent off, or off = dollars off (with optional min). ids = only these products.
       maxUses = how many orders can use it (default 1). uses/orders are filled in automatically. */
    const path = new URL(request.url).pathname;

    /* ---------- Apple Pay / Google Pay: create + capture PayPal orders (secret stays here) ---------- */
    if (path === "/pay/ready") return reply({ ok: !!env.PAYPAL_SECRET });
    if (path === "/pay/create" || path === "/pay/capture") {
      if (!env.PAYPAL_SECRET) return reply({ error: "payments not set up" }, 503);
      let tok;
      try { tok = await ppToken(env); } catch (e) { return reply({ error: "paypal auth failed" }, 502); }
      const H = { "Authorization": "Bearer " + tok, "Content-Type": "application/json" };
      if (path === "/pay/create") {
        const o = q.order;
        if (!o || !Array.isArray(o.purchase_units) || !o.purchase_units.length) return reply({ error: "bad order" }, 400);
        const r = await fetch(PP_API + "/v2/checkout/orders", { method: "POST", headers: H, body: JSON.stringify(o) });
        const j = await r.json();
        return r.ok ? reply({ id: j.id }) : reply({ error: "create failed", detail: j.details || j.message || null }, 502);
      }
      const id = String(q.id || "").replace(/[^A-Za-z0-9]/g, "").slice(0, 40);
      if (!id) return reply({ error: "bad id" }, 400);
      const r = await fetch(PP_API + "/v2/checkout/orders/" + id + "/capture", { method: "POST", headers: H });
      const j = await r.json();
      return reply(j, r.ok ? 200 : 502);
    }
    if (path === "/code/check" || path === "/code/redeem") {
      if (!env.CODES) return reply({ error: "codes not set up" }, 503);
      const code = String(q.code || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 40);
      if (!code) return reply({ valid: false });
      let rec = null;
      try { rec = JSON.parse((await env.CODES.get(code)) || "null"); } catch (e) { rec = null; }
      if (!rec) return reply({ valid: false });
      const maxUses = Number(rec.maxUses || 1), uses = Number(rec.uses || 0);
      const expired = rec.exp && Date.now() > Date.parse(rec.exp);
      const orders = Array.isArray(rec.orders) ? rec.orders : [];
      if (path === "/code/redeem") {
        const orderId = String(q.orderId || "").slice(0, 40);
        if (!orderId) return reply({ ok: false }, 400);
        if (orders.includes(orderId)) return reply({ ok: true });
        rec.uses = uses + 1; rec.orders = orders.concat(orderId); rec.lastUsed = new Date().toISOString();
        await env.CODES.put(code, JSON.stringify(rec));
        return reply({ ok: true });
      }
      if (expired) return reply({ valid: false, reason: "expired" });
      if (uses >= maxUses) return reply({ valid: false, reason: "used" });
      const rules = {};
      ["pct", "off", "min", "ids", "oneUnit", "fullPriceOnly", "idsLabel", "exp"].forEach(k => { if (rec[k] !== undefined) rules[k] = rec[k]; });
      return reply({ valid: true, rules });
    }

    const zip = String(q.zip || "").trim().slice(0, 5);
    const oz = Number(q.oz), l = Number(q.l), w = Number(q.w), h = Number(q.h);
    if (!/^\d{5}$/.test(zip)) return reply({ error: "Enter a 5-digit U.S. ZIP code" }, 400);
    if (!(oz > 0 && oz <= 1120 && l > 0 && w > 0 && h > 0 && l <= 60 && w <= 60 && h <= 60))
      return reply({ error: "bad package" }, 400);

    // cache identical quotes for 12 hours (saves Shippo calls)
    const cacheKey = new Request("https://rates.cache/" + [zip, Math.ceil(oz), Math.ceil(l), Math.ceil(w), Math.ceil(h)].join("/"));
    const cache = caches.default;
    const hit = await cache.match(cacheKey);
    if (hit) { const j = await hit.json(); return reply(j); }

    const body = {
      address_from: { city: env.FROM_CITY, state: env.FROM_STATE, zip: env.FROM_ZIP, country: "US" },
      address_to: { zip, country: "US" },
      parcels: [{ length: String(l), width: String(w), height: String(h), distance_unit: "in",
                  weight: String(Math.ceil(oz)), mass_unit: "oz" }],
      async: false
    };
    let data;
    try {
      const r = await fetch("https://api.goshippo.com/shipments/", {
        method: "POST",
        headers: { "Authorization": "ShippoToken " + String(env.SHIPPO_KEY || "").trim(), "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      const txt = await r.text();
      try { data = JSON.parse(txt); } catch (e) {
        console.log("Shippo HTTP " + r.status + ": " + txt.slice(0, 200));
        return reply({ error: "rate service unavailable", shippo_status: r.status }, 502);
      }
      if (!r.ok) {
        console.log("Shippo HTTP " + r.status + ": " + txt.slice(0, 200));
        return reply({ error: "rate service unavailable", shippo_status: r.status }, 502);
      }
    } catch (e) {
      const k = String(env.SHIPPO_KEY || "").trim();
      return reply({ error: "rate service unavailable", why: String(e && e.name), header_issue: /header/i.test(String(e && e.message)),
                     key_len: k.length, key_kind: k.startsWith("shippo_live_") ? "live" : k.startsWith("shippo_test_") ? "test" : "other",
                     key_ascii: /^[\x21-\x7e]*$/.test(k) }, 502);
    }

    const rates = (data && data.rates) || [];
    const usps = rates.filter(r => (r.provider || "").toUpperCase() === "USPS");
    let pick = null;
    for (const tok of PREFERRED) { pick = usps.find(r => r.servicelevel && r.servicelevel.token === tok); if (pick) break; }
    if (!pick && usps.length) pick = usps.sort((a, b) => a.amount - b.amount)[0];
    if (!pick) return reply({ error: "no USPS rate for that ZIP" }, 502);

    const out = { zip, amount: Math.round(Number(pick.amount) * 100) / 100,
                  service: (pick.servicelevel && pick.servicelevel.name) || "USPS", days: pick.estimated_days || null };
    ctx.waitUntil(cache.put(cacheKey, new Response(JSON.stringify(out), { headers: { "Cache-Control": "max-age=43200" } })));
    return reply(out);
  }
};
