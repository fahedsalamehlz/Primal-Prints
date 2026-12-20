# Live USPS shipping for primalprints3d.com

The site asks a small Cloudflare Worker for the shipping rate; the Worker asks Shippo.
Your Shippo key is stored only in the Worker, never on the website.

## 1. Shippo (free account, you only pay for labels you buy)
1. Sign up at goshippo.com.
2. Settings > API > copy your **Live** API token (starts with `shippo_live_`).

## 2. Cloudflare Worker (free plan)
1. dash.cloudflare.com > Workers & Pages > Create > Worker. Name it `pp-shipping`.
2. Edit code > replace everything with `worker.js` from this folder > Deploy.
3. Worker > Settings > Variables and Secrets, add:
   - `SHIPPO_KEY` — type **Secret** — paste the Shippo live token
   - `FROM_ZIP` — `85284`
   - `FROM_CITY` — `Tempe`
   - `FROM_STATE` — `AZ`
4. Copy the Worker URL (like `https://pp-shipping.YOURNAME.workers.dev`).

## 3. Turn it on
Put that URL in `SHIP_RATE_URL` at the top of `app.js`, bump `app.js?v=` in index.html, commit.

## How it works
- Only items with a `pkg` in products.js use live rates. If any item in the cart has no `pkg`,
  or ships free, the cart uses the normal flat shipping.
- The buyer types a ZIP in the cart and gets the USPS Ground Advantage price.
- PayPal checkout is blocked until a rate is shown, and stops if the PayPal address ZIP
  doesn't match the quoted ZIP.
- If Shippo can't be reached, the cart falls back to the flat shipping amount.

## Coupon codes (one-time on every device)
The same Worker checks coupon codes, so a used code is dead on every phone and computer.
- Codes live in the KV namespace **pp-codes**, bound to the Worker as `CODES` (Worker > Settings > Bindings).
- To add a code: Storage & databases > Workers KV > pp-codes > KV Pairs > Add entry.
  - Key: the code in CAPITALS, e.g. `BUTCH15`
  - Value (JSON), e.g. `{"pct":15,"ids":["ar-6pack"],"idsLabel":"one AR-15 6-Pack Mag Holder","oneUnit":true,"fullPriceOnly":true,"exp":"2026-12-21T23:59:59-07:00","maxUses":1,"uses":0}`
  - `pct` = percent off (or `off` = dollars off, with optional `min`), `ids` = only these products,
    `oneUnit` = discount one item only, `exp` = expiry, `maxUses` = number of orders allowed (default 1).
- After an order, the site tells the Worker and `uses` goes up; the value also records the PayPal order ID.
- To kill a code early, delete its entry.
