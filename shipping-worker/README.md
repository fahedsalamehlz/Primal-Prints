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
