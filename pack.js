/* =====================================================================
   PRIMAL PRINTS — PACK PROOF
   Snap photos of what goes in the box, then the shipping label.
   Every photo gets a box code and the date/time burned into it; the
   tracking number is read from the label's barcode. Everything stays on
   this device (IndexedDB); nothing is uploaded anywhere.
   ===================================================================== */
(function () {
  "use strict";

  const TZ = "America/Phoenix";
  const MAX_SIDE = 2000;          // long side of a saved photo, in pixels
  const $ = (id) => document.getElementById(id);

  /* ---------------- storage (IndexedDB) ---------------- */
  let dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise((resolve, reject) => {
      const req = indexedDB.open("pp-pack-proof", 1);
      req.onupgradeneeded = () => {
        const d = req.result;
        d.createObjectStore("orders", { keyPath: "id" });
        d.createObjectStore("media", { keyPath: "id" }).createIndex("orderId", "orderId");
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbp;
  }
  async function tx(store, mode, fn) {
    const d = await db();
    return new Promise((resolve, reject) => {
      const t = d.transaction(store, mode);
      const out = fn(t.objectStore(store));
      t.oncomplete = () => resolve(out && "result" in out ? out.result : out);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error || new Error("Storage full or blocked"));
    });
  }
  const putOrder = (o) => tx("orders", "readwrite", (s) => s.put(o));
  const getOrder = (id) => tx("orders", "readonly", (s) => s.get(id));
  const allOrders = () => tx("orders", "readonly", (s) => s.getAll());
  const putMedia = (m) => tx("media", "readwrite", (s) => s.put(m));
  const delMedia = (id) => tx("media", "readwrite", (s) => s.delete(id));
  const mediaFor = (orderId) => tx("media", "readonly", (s) => s.index("orderId").getAll(orderId))
    .then((a) => a.sort((x, y) => x.takenAt - y.takenAt));
  async function deleteOrder(id) {
    const media = await mediaFor(id);
    await tx("media", "readwrite", (s) => media.forEach((m) => s.delete(m.id)));
    await tx("orders", "readwrite", (s) => s.delete(id));
  }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  /* ---------------- helpers ---------------- */
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmtTime = (t) => new Date(t).toLocaleString("en-US", {
    timeZone: TZ, weekday: "short", month: "short", day: "numeric", year: "numeric",
    hour: "numeric", minute: "2-digit", second: "2-digit", timeZoneName: "short"
  });
  const parts = (t) => Object.fromEntries(new Intl.DateTimeFormat("en-US", {
    timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
  }).formatToParts(new Date(t)).map((p) => [p.type, p.value]));
  const dateStamp = (t) => { const p = parts(t); return p.year + "-" + p.month + "-" + p.day; };
  const boxCode = (t) => { const p = parts(t); return p.month + p.day + "-" + p.hour + p.minute + p.second; };
  const safe = (s) => String(s).replace(/[^A-Za-z0-9-]+/g, "_").replace(/^_|_$/g, "").slice(0, 40) || "box";
  const nameOf = (o) => o.orderNo ? "Order #" + o.orderNo : "Box " + o.code;
  const fileBase = (o) => (o.orderNo ? "order-" + safe(o.orderNo) : "box-" + o.code) + (o.tracking ? "_" + safe(o.tracking) : "");
  function busy(on, text) { $("busy").textContent = text || "Working…"; $("busy").classList.toggle("hidden", !on); }

  /* ---------------- stamping ---------------- */
  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(src);
      const im = new Image();
      im.onload = () => { resolve(im); };
      im.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Could not read that photo")); };
      im.src = url;
    });
  }
  function wrap(ctx, text, maxW) {
    const words = text.split(" "), lines = [];
    let line = "";
    words.forEach((w) => {
      const test = line ? line + " " + w : w;
      if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test;
    });
    if (line) lines.push(line);
    return lines;
  }
  const toBlob = (c, q) => new Promise((resolve) => c.toBlob(resolve, "image/jpeg", q || 0.85));

  /* source: an <img>, <video> or <canvas> with its pixel size; returns a stamped JPEG blob */
  async function stamp(source, sw, sh, order, what, takenAt) {
    const scale = Math.min(1, MAX_SIDE / Math.max(sw, sh));
    const w = Math.round(sw * scale), h = Math.round(sh * scale);
    const fs = Math.max(18, Math.round(Math.min(w, h) * 0.034));
    const pad = Math.round(fs * 0.7), lh = Math.round(fs * 1.3);
    const meas = document.createElement("canvas").getContext("2d");
    meas.font = "600 " + fs + "px sans-serif";
    const lines = [].concat(
      wrap(meas, "PRIMAL PRINTS · BOX " + order.code + (order.orderNo ? " · ORDER #" + order.orderNo : ""), w - pad * 2),
      wrap(meas, what, w - pad * 2),
      wrap(meas, fmtTime(takenAt), w - pad * 2)
    );
    const bandH = lines.length * lh + pad * 2;
    const c = document.createElement("canvas");
    c.width = w; c.height = h + bandH;
    const ctx = c.getContext("2d");
    ctx.drawImage(source, 0, 0, w, h);
    ctx.fillStyle = "#0f0f0f"; ctx.fillRect(0, h, w, bandH);
    ctx.fillStyle = "#d32f2f"; ctx.fillRect(0, h, w, Math.max(4, Math.round(fs * 0.18)));
    ctx.font = "600 " + fs + "px sans-serif"; ctx.textBaseline = "top";
    lines.forEach((ln, i) => { ctx.fillStyle = i ? "#e6e6e6" : "#fff"; ctx.fillText(ln, pad, h + pad + i * lh); });
    // corner tag so a cropped picture still shows which box it is
    const tag = "BOX " + order.code + " · " + dateStamp(takenAt);
    ctx.font = "700 " + Math.round(fs * 0.8) + "px sans-serif";
    ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(0, 0, ctx.measureText(tag).width + pad * 1.5, Math.round(fs * 1.4));
    ctx.fillStyle = "#fff"; ctx.fillText(tag, pad * 0.6, Math.round(fs * 0.25));
    return toBlob(c);
  }

  /* ---------------- barcode → tracking number ---------------- */
  let zxingP = null;
  function loadZXing() {
    if (window.ZXing) return Promise.resolve(window.ZXing);
    if (!zxingP) zxingP = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "zxing.min.js?v=0.21.3";
      s.onload = () => resolve(window.ZXing);
      s.onerror = () => { zxingP = null; reject(new Error("barcode reader did not load")); };
      document.head.appendChild(s);
    });
    return zxingP;
  }
  /* Turn raw barcode text into a tracking number.
     USPS labels encode "420" + ZIP (5 or 9) + tracking; UPS is 1Z…; the rest is used as-is. */
  function parseTracking(raw) {
    const t = String(raw).replace(/[\x00-\x1f]/g, "").trim();
    if (/^1Z[0-9A-Z]{16}$/i.test(t)) return t.toUpperCase();
    if (/^420\d+$/.test(t)) {
      for (const z of [5, 9]) {
        const rest = t.slice(3 + z);
        if (/^9\d+$/.test(rest) && [20, 22, 26, 30, 34].includes(rest.length)) return rest;
      }
      return t.slice(8);
    }
    return t;
  }
  function looksLikeTracking(t) {
    return /^1Z[0-9A-Z]{16}$/.test(t) || /^\d{12,34}$/.test(t) || /^[A-Z]{2}\d{9}[A-Z]{2}$/.test(t);
  }
  /* Find likely barcode spots: areas full of strong stripes running one way.
     Returns up to 3 boxes in full-size pixel coordinates. */
  function findBarcodes(src, sideways) {
    const sw = 480, k = sw / src.width, sh = Math.max(8, Math.round(src.height * k));
    const c = document.createElement("canvas"); c.width = sw; c.height = sh;
    const g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(src, 0, 0, sw, sh);
    const px = g.getImageData(0, 0, sw, sh).data, L = new Float32Array(sw * sh);
    for (let i = 0; i < L.length; i++) L[i] = px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11;
    const S = new Float32Array(sw * sh);
    for (let y = 1; y < sh - 1; y++) for (let x = 1; x < sw - 1; x++) {
      const i = y * sw + x;
      const gx = Math.abs(L[i + 1] - L[i - 1]), gy = Math.abs(L[i + sw] - L[i - sw]);
      S[i] = Math.max(0, sideways ? gy - gx : gx - gy);
    }
    // box blur via an integral image
    const I = new Float64Array((sw + 1) * (sh + 1));
    for (let y = 0; y < sh; y++) { let row = 0; for (let x = 0; x < sw; x++) { row += S[y * sw + x]; I[(y + 1) * (sw + 1) + x + 1] = I[y * (sw + 1) + x + 1] + row; } }
    // blur wider across the bars than along them, so gaps between bars don't split a barcode
    const rx = sideways ? 5 : 14, ry = sideways ? 14 : 5, B = new Float32Array(sw * sh);
    let max = 0;
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
      const x0 = Math.max(0, x - rx), x1 = Math.min(sw, x + rx + 1), y0 = Math.max(0, y - ry), y1 = Math.min(sh, y + ry + 1);
      const v = (I[y1 * (sw + 1) + x1] - I[y0 * (sw + 1) + x1] - I[y1 * (sw + 1) + x0] + I[y0 * (sw + 1) + x0]) / ((x1 - x0) * (y1 - y0));
      B[y * sw + x] = v; if (v > max) max = v;
    }
    const boxes = [], seen = new Uint8Array(sw * sh), thr = max * 0.45;
    for (let n = 0; n < 3; n++) {
      let best = -1, bv = thr;
      for (let i = 0; i < B.length; i++) if (!seen[i] && B[i] > bv) { bv = B[i]; best = i; }
      if (best < 0) break;
      let x0 = sw, x1 = 0, y0 = sh, y1 = 0, count = 0;
      const stack = [best]; seen[best] = 1;
      while (stack.length) {
        const i = stack.pop(), x = i % sw, y = (i / sw) | 0; count++;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        for (const j of [i - 1, i + 1, i - sw, i + sw]) {
          if (j >= 0 && j < B.length && !seen[j] && B[j] > thr && Math.abs((j % sw) - x) <= 1) { seen[j] = 1; stack.push(j); }
        }
      }
      if (count < 30) continue;
      const mx = (x1 - x0) * (sideways ? 0.4 : 0.12) + 8, my = (y1 - y0) * (sideways ? 0.12 : 0.4) + 8;
      x0 = Math.max(0, x0 - mx); x1 = Math.min(sw, x1 + mx); y0 = Math.max(0, y0 - my); y1 = Math.min(sh, y1 + my);
      boxes.push([x0 / k, y0 / k, (x1 - x0) / k, (y1 - y0) / k].map(Math.round));
    }
    return boxes;
  }

  async function readTracking(src) {
    // 1) the phone's own barcode reader, if it has one (most Android phones)
    if ("BarcodeDetector" in window) {
      try {
        const found = await new window.BarcodeDetector().detect(src);
        for (const f of found) { const t = parseTracking(f.rawValue); if (looksLikeTracking(t)) return t; }
      } catch (e) { /* fall through to our own reader */ }
    }
    // 2) find the barcode in the photo, crop to it, then read it with ZXing
    const Z = await loadZXing();
    const hints = new Map();
    hints.set(Z.DecodeHintType.POSSIBLE_FORMATS, [Z.BarcodeFormat.CODE_128, Z.BarcodeFormat.CODE_39, Z.BarcodeFormat.ITF,
      Z.BarcodeFormat.DATA_MATRIX, Z.BarcodeFormat.PDF_417, Z.BarcodeFormat.QR_CODE]);
    hints.set(Z.DecodeHintType.TRY_HARDER, true);
    const reader = new Z.MultiFormatReader(); reader.setHints(hints);
    const piece = (x, y, w, h, rot, k) => {
      const cw = Math.max(1, Math.round(w * k)), ch = Math.max(1, Math.round(h * k));
      const c = document.createElement("canvas");
      c.width = rot ? ch : cw; c.height = rot ? cw : ch;
      const g = c.getContext("2d");
      if (rot) { g.translate(ch, 0); g.rotate(Math.PI / 2); }
      g.drawImage(src, x, y, w, h, 0, 0, cw, ch);
      return c;
    };
    const tryOne = (c) => {
      return decodeCanvas(Z, reader, c);
    };
    const started = Date.now();
    for (const rot of [false, true]) {
      for (const [x, y, w, h] of findBarcodes(src, rot)) {
        for (const k of [1, 0.7, 0.5, 1.5]) {
          const kk = Math.min(k, 2000 / Math.max(w, h));
          const t = tryOne(piece(x, y, w, h, rot, kk));
          if (t) return t;
        }
        await new Promise((res) => setTimeout(res, 0));   // keep the screen responsive
      }
    }
    // 3) last resort: the whole photo
    if (Date.now() - started < 8000) return tryOne(piece(0, 0, src.width, src.height, false, Math.min(1, 1600 / Math.max(src.width, src.height))));
    return null;
  }

  /* Decode one canvas: try both of ZXing's binarizers (the global one copes better with glare on a plastic bag). */
  function decodeCanvas(Z, reader, c) {
    const lum = new Z.HTMLCanvasElementLuminanceSource(c);
    for (const B of [Z.HybridBinarizer, Z.GlobalHistogramBinarizer]) {
      try {
        const t = parseTracking(reader.decode(new Z.BinaryBitmap(new B(lum))).getText());
        if (looksLikeTracking(t)) return t;
      } catch (e) { reader.reset(); }
    }
    return null;
  }

  /* ---------------- live barcode scanner ----------------
     Reads frames straight from the camera, cropped to the guide box, until a tracking number decodes.
     Much more reliable than one still photo on iPhone (no built-in BarcodeDetector there). */
  let scanStream = null, scanOn = false;
  async function startScan() {
    $("scan").classList.remove("hidden");
    $("scan-box").classList.remove("ok");
    $("scan-hint").innerHTML = "Hold the phone 4–8 inches away so the long barcode fills the box.<br>Tilt it a little if the plastic bag shines.";
    let Z;
    try {
      Z = await loadZXing();
      scanStream = await navigator.mediaDevices.getUserMedia({
        audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } }
      });
    } catch (e) {
      stopScan();
      alert("The camera isn't available here. Type the tracking number instead.");
      return;
    }
    const v = $("scan-video");
    v.srcObject = scanStream;
    await v.play().catch(() => {});
    const reader = new Z.MultiFormatReader();
    const hints = new Map();
    hints.set(Z.DecodeHintType.POSSIBLE_FORMATS, [Z.BarcodeFormat.CODE_128, Z.BarcodeFormat.ITF, Z.BarcodeFormat.CODE_39]);
    hints.set(Z.DecodeHintType.TRY_HARDER, true);
    reader.setHints(hints);
    const c = document.createElement("canvas");
    const g = c.getContext("2d", { willReadFrequently: true });
    const det = ("BarcodeDetector" in window) ? new window.BarcodeDetector() : null;
    scanOn = true;
    let tick = 0;
    while (scanOn) {
      await new Promise((r) => setTimeout(r, 90));
      if (!scanOn || !v.videoWidth) continue;
      tick++;
      // map the on-screen guide box to video pixels (video is object-fit: cover)
      const vr = v.getBoundingClientRect(), br = $("scan-box").getBoundingClientRect();
      const sc = Math.max(vr.width / v.videoWidth, vr.height / v.videoHeight);
      const ox = (v.videoWidth * sc - vr.width) / 2, oy = (v.videoHeight * sc - vr.height) / 2;
      let x = (br.left - vr.left + ox) / sc, y = (br.top - vr.top + oy) / sc, w = br.width / sc, h = br.height / sc;
      // every other frame, look at a taller area in case the barcode sits a bit outside the box
      if (tick % 2 === 0) { y -= h * 0.5; h *= 2; }
      x = Math.max(0, x); y = Math.max(0, y); w = Math.min(v.videoWidth - x, w); h = Math.min(v.videoHeight - y, h);
      const k = Math.min(1, 1400 / w);   // never enlarge: upscaling blurs the bars
      c.width = Math.round(w * k); c.height = Math.round(h * k);
      g.drawImage(v, x, y, w, h, 0, 0, c.width, c.height);
      let t = null;
      if (det) {
        try { for (const f of await det.detect(c)) { const p = parseTracking(f.rawValue); if (looksLikeTracking(p)) { t = p; break; } } } catch (e) {}
      }
      if (!t) t = decodeCanvas(Z, reader, c);
      // then zoom in on the stripes themselves: label borders and text next to the bars can throw the reader off
      if (!t) {
        for (const [bx, by, bw, bh] of findBarcodes(c, false)) {
          for (const kk of [1, 0.7]) {
            const p = document.createElement("canvas");
            p.width = Math.max(1, Math.round(bw * kk)); p.height = Math.max(1, Math.round(bh * kk));
            p.getContext("2d").drawImage(c, bx, by, bw, bh, 0, 0, p.width, p.height);
            t = decodeCanvas(Z, reader, p);
            if (t) break;
          }
          if (t) break;
        }
      }
      // every few frames, also run the slower full-photo reader on the whole frame (copes better with glare)
      if (!t && tick % 4 === 0) {
        const full = document.createElement("canvas");
        full.width = v.videoWidth; full.height = v.videoHeight;
        full.getContext("2d").drawImage(v, 0, 0);
        try { t = await readTracking(full); } catch (e) {}
      }
      if (t && scanOn) {
        $("scan-box").classList.add("ok");
        if (navigator.vibrate) navigator.vibrate(80);
        await new Promise((r) => setTimeout(r, 250));
        stopScan();
        $("f-track").value = t;
        await saveField();
        const msg = $("track-found");
        msg.classList.remove("hidden");
        msg.textContent = "✓ Scanned from the label barcode";
        msg.style.color = "";
        return;
      }
    }
  }
  function stopScan() {
    scanOn = false;
    if (scanStream) scanStream.getTracks().forEach((t) => t.stop());
    scanStream = null; $("scan-video").srcObject = null;
    $("scan").classList.add("hidden");
  }
  $("btn-scan").addEventListener("click", startScan);
  $("scan-cancel").addEventListener("click", stopScan);

  /* ---------------- views ---------------- */
  let current = null;
  const urls = [];
  const freeUrls = () => urls.splice(0).forEach((u) => URL.revokeObjectURL(u));
  const objUrl = (b) => { const u = URL.createObjectURL(b); urls.push(u); return u; };

  function show(view) {
    ["list", "pack"].forEach((v) => $("view-" + v).classList.toggle("hidden", v !== view));
    window.scrollTo(0, 0);
  }

  async function renderList() {
    freeUrls();
    const q = $("search").value.trim().toLowerCase();
    const orders = (await allOrders()).sort((a, b) => b.createdAt - a.createdAt)
      .filter((o) => !q || [o.orderNo, o.tracking, o.code, dateStamp(o.createdAt)].join(" ").toLowerCase().includes(q));
    const rows = [];
    for (const o of orders.slice(0, 100)) {
      const media = await mediaFor(o.id);
      const first = media.find((m) => m.kind === "photo");
      rows.push('<div class="order-row" data-id="' + esc(o.id) + '">' + (first ? '<img src="' + objUrl(first.blob) + '" alt="">' : "") +
        '<div class="info"><b>' + esc(nameOf(o)) + "</b><small>" + esc((o.tracking || "no tracking yet") + " · " + fmtTime(o.createdAt)) + "</small></div>" +
        '<span class="badge ' + (o.sealedAt ? "sealed" : "") + '">' + (o.sealedAt ? "SHIPPED" : "OPEN") + "</span></div>");
    }
    $("orders").innerHTML = rows.length ? rows.join("") : '<p class="muted">' + (q ? "No match." : "No boxes yet. Tap “Pack a box”.") + "</p>";
  }
  $("orders").addEventListener("click", async (e) => {
    const row = e.target.closest(".order-row");
    if (row) openPack(await getOrder(row.dataset.id));
  });
  $("search").addEventListener("input", renderList);
  $("nav-home").addEventListener("click", goHome);
  function goHome() { current = null; show("list"); renderList(); }

  async function openPack(o) {
    current = o;
    $("downloads").classList.add("hidden");
    show("pack");
    await renderPack();
  }
  async function renderPack() {
    freeUrls();
    const o = current, media = await mediaFor(o.id);
    $("p-title").textContent = nameOf(o);
    $("p-sub").textContent = fmtTime(o.createdAt) + " · " + media.length + " photo(s)/video";
    $("p-badge").textContent = o.sealedAt ? "SHIPPED" : "OPEN";
    $("p-badge").className = "badge" + (o.sealedAt ? " sealed" : "");
    $("f-track").value = o.tracking || "";
    $("f-no").value = o.orderNo || "";
    $("thumbs").innerHTML = media.map((m) => {
      const u = objUrl(m.blob);
      const el = m.kind === "video" ? '<video src="' + u + '#t=0.1" muted playsinline preload="metadata"></video>' : '<img src="' + u + '" alt="">';
      return '<div class="t ' + (m.step === "label" ? "label" : "") + '" data-m="' + esc(m.id) + '">' + el +
        '<button class="x" data-del="' + esc(m.id) + '" aria-label="Delete">✕</button></div>';
    }).join("") || '<p class="muted">No photos yet.</p>';
  }

  async function newBox() {
    const now = Date.now();
    const o = { id: uid(), code: boxCode(now), createdAt: now, updatedAt: now, orderNo: "", tracking: "", sealedAt: null };
    await putOrder(o);
    return o;
  }
  $("btn-new").addEventListener("click", async () => { current = await newBox(); openCamera(); });
  $("btn-more").addEventListener("click", () => openCamera());

  /* ---------------- live camera ---------------- */
  let stream = null, shots = 0, queue = Promise.resolve(), camFallback = false;

  async function openCamera() {
    shots = (await mediaFor(current.id)).filter((m) => m.kind === "photo").length;
    $("cam-title").textContent = nameOf(current);
    updateCount();
    $("cam-last").textContent = "✕"; $("cam-done-t").textContent = shots ? "Done" : "Cancel";
    $("cam").classList.remove("hidden");
    if (stream) return;
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error("no camera API");
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 2560 }, height: { ideal: 1920 } }
      });
      $("cam-video").srcObject = stream;
      await $("cam-video").play().catch(() => {});
      camFallback = false;
    } catch (e) {
      // no live camera (permission denied / old browser): each tap opens the phone's camera app instead
      camFallback = true;
      $("cam-hint").innerHTML = "Tap the white button to open the camera for each photo.<br>Last, tap 🏷️ and snap the shipping label up close.";
    }
  }
  function stopCamera() {
    if (stream) stream.getTracks().forEach((t) => t.stop());
    stream = null; $("cam-video").srcObject = null;
    $("cam").classList.add("hidden");
  }
  function updateCount() { $("cam-count").textContent = shots + (shots === 1 ? " photo" : " photos"); }
  function flash() { const f = $("flash"); f.classList.add("on"); requestAnimationFrame(() => requestAnimationFrame(() => f.classList.remove("on"))); }

  /* grab the current frame (or a picked file) into a canvas */
  async function grabFrame() {
    const v = $("cam-video");
    const c = document.createElement("canvas");
    c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext("2d").drawImage(v, 0, 0);
    return c;
  }
  function pickFile() {
    return new Promise((resolve) => {
      const inp = $("cam-file");
      inp.value = "";
      inp.onchange = async () => {
        const f = inp.files && inp.files[0];
        if (!f) return resolve(null);
        const im = await loadImage(f);
        const c = document.createElement("canvas");
        c.width = im.naturalWidth; c.height = im.naturalHeight;
        c.getContext("2d").drawImage(im, 0, 0);
        URL.revokeObjectURL(im.src);
        resolve(c);
      };
      inp.click();
    });
  }

  async function capture(isLabel) {
    if (!camFallback && !$("cam-video").videoWidth) return;   // camera still starting
    const takenAt = Date.now();
    const frame = camFallback ? await pickFile() : await grabFrame();
    if (!frame) return;
    if (!camFallback) flash();
    const order = current;
    shots++; updateCount();
    $("cam-done-t").textContent = "Done";
    const n = shots;
    const job = queue.then(async () => {
      const blob = await stamp(frame, frame.width, frame.height, order, isLabel ? "SHIPPING LABEL / SEALED BOX" : "CONTENTS · PHOTO " + n, takenAt);
      await putMedia({ id: uid(), orderId: order.id, step: isLabel ? "label" : "contents", kind: "photo", takenAt, blob, type: "image/jpeg" });
      if (!isLabel) { $("cam-last").innerHTML = '<img src="' + objUrl(blob) + '" alt="">'; }
    }).catch((err) => alert("Could not save a photo: " + (err && err.message || err) + "\nIf the phone is low on space, free some up."));
    queue = job;
    if (isLabel) {
      busy(true, "Reading label…");
      let tracking = null;
      try { tracking = await readTracking(frame); } catch (e) { /* reader failed to load: type it instead */ }
      await job;
      order.sealedAt = order.sealedAt || takenAt;
      if (tracking) order.tracking = tracking;
      order.updatedAt = Date.now();
      await putOrder(order);
      busy(false);
      stopCamera();
      await openPack(order);
      const msg = $("track-found");
      msg.classList.remove("hidden");
      msg.textContent = tracking ? "✓ Read from the label barcode" : "Couldn’t read the barcode from the photo. Tap ▥ Scan barcode and hold it up to the label, or type the number. The label photo is saved.";
      msg.style.color = tracking ? "" : "#e0b050";
    }
  }
  $("cam-shoot").addEventListener("click", () => capture(false));
  $("cam-label").addEventListener("click", () => capture(true));
  $("cam-done").addEventListener("click", async () => {
    await queue;
    stopCamera();
    const media = await mediaFor(current.id);
    if (!media.length) { await deleteOrder(current.id); goHome(); return; }
    openPack(current);
  });

  /* ---------------- box summary actions ---------------- */
  async function saveField() {
    current.tracking = $("f-track").value.trim();
    current.orderNo = $("f-no").value.trim().replace(/^#/, "");
    current.updatedAt = Date.now();
    await putOrder(current);
    $("p-title").textContent = nameOf(current);
  }
  $("f-track").addEventListener("change", saveField);
  $("f-no").addEventListener("change", saveField);

  $("thumbs").addEventListener("click", async (e) => {
    const del = e.target.closest("[data-del]");
    if (del) {
      if (confirm("Delete this photo?")) { await delMedia(del.dataset.del); renderPack(); }
      return;
    }
    const t = e.target.closest("[data-m]");
    if (t) {
      const m = (await mediaFor(current.id)).find((x) => x.id === t.dataset.m);
      if (m) viewer(m.blob, m.kind);
    }
  });

  $("btn-video").addEventListener("click", () => { $("vid").value = ""; $("vid").click(); });
  $("vid").addEventListener("change", async () => {
    const f = $("vid").files && $("vid").files[0];
    if (!f) return;
    busy(true, "Saving video…");
    try {
      await putMedia({ id: uid(), orderId: current.id, step: "video", kind: "video", takenAt: Date.now(), blob: f, type: f.type || "video/mp4" });
    } catch (err) { alert("Could not save the video: " + (err && err.message || err)); }
    busy(false); renderPack();
  });

  $("btn-delete").addEventListener("click", async () => {
    if (!confirm("Delete " + nameOf(current) + " and ALL its photos from this phone? This cannot be undone.")) return;
    await deleteOrder(current.id); goHome();
  });

  /* ---------------- proof sheet + sharing ---------------- */
  async function makeSheet(order, media) {
    const photos = media.filter((m) => m.kind === "photo");
    const videos = media.filter((m) => m.kind === "video");
    const W = 1800, gap = 16, cols = photos.length <= 4 ? 2 : 3;
    const cellW = Math.floor((W - gap * (cols + 1)) / cols), cellH = Math.round(cellW * 1.05);
    const rows = Math.ceil(photos.length / cols);
    const lines = [
      [order.orderNo ? "ORDER #" + order.orderNo : "BOX " + order.code, 64, "700"],
      [(order.tracking ? "Tracking " + order.tracking : "Tracking: see label photo") + (order.orderNo ? " · Box " + order.code : ""), 38, "600"],
      ["First photo " + fmtTime(photos.length ? photos[0].takenAt : order.createdAt), 30, "500"],
      [order.sealedAt ? "Label photo " + fmtTime(order.sealedAt) : "Label photo not taken", 30, "500"],
      [photos.length + " photo(s)" + (videos.length ? " · " + videos.length + " video clip(s) attached separately" : "") + " · Arizona time", 26, "500"]
    ];
    const headH = 40 + lines.reduce((a, l) => a + Math.round(l[1] * 1.35), 0) + 24;
    const H = headH + rows * (cellH + gap) + gap + 60;
    const k = Math.min(1, Math.sqrt(16e6 / (W * H)));   // stay under phone canvas limits
    const c = document.createElement("canvas");
    c.width = Math.floor(W * k); c.height = Math.floor(H * k);
    const ctx = c.getContext("2d");
    ctx.scale(k, k);
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#d32f2f"; ctx.fillRect(0, 0, W, 14);
    ctx.textBaseline = "top";
    let y = 40;
    lines.forEach(([t, size, weight]) => {
      ctx.font = weight + " " + size + "px sans-serif"; ctx.fillStyle = "#111";
      ctx.fillText(t, 40, y, W - 80); y += Math.round(size * 1.35);
    });
    for (let i = 0; i < photos.length; i++) {
      const im = await loadImage(photos[i].blob);
      const x = gap + (i % cols) * (cellW + gap), yy = headH + Math.floor(i / cols) * (cellH + gap);
      ctx.fillStyle = "#eee"; ctx.fillRect(x, yy, cellW, cellH);
      const s = Math.min(cellW / im.naturalWidth, cellH / im.naturalHeight);
      const dw = im.naturalWidth * s, dh = im.naturalHeight * s;
      ctx.drawImage(im, x + (cellW - dw) / 2, yy + (cellH - dh) / 2, dw, dh);
      URL.revokeObjectURL(im.src);
    }
    ctx.font = "500 24px sans-serif"; ctx.fillStyle = "#777";
    ctx.fillText("Primal Prints · pack proof · made " + fmtTime(Date.now()), 40, H - 44, W - 80);
    return toBlob(c, 0.88);
  }

  let readyFiles = null;
  $("btn-share").addEventListener("click", async () => {
    if (readyFiles) {   // second tap after iOS refused a slow share
      const ready = readyFiles; readyFiles = null;
      $("btn-share").textContent = "⬆︎ Share / Save proof";
      navigator.share({ files: ready, title: nameOf(current) + " pack proof" }).catch(() => {});
      return;
    }
    await saveField();
    busy(true, "Building proof…");
    let files;
    try {
      const media = await mediaFor(current.id);
      const base = fileBase(current);
      files = [new File([await makeSheet(current, media)], base + "_proof.jpg", { type: "image/jpeg" })];
      media.forEach((m, i) => files.push(new File([m.blob], base + "_" + String(i + 1).padStart(2, "0") + "_" + m.step +
        (m.kind === "video" ? ((m.type || "").includes("quicktime") ? ".mov" : ".mp4") : ".jpg"), { type: m.type })));
    } finally { busy(false); }
    if (navigator.canShare && navigator.canShare({ files })) {
      try { await navigator.share({ files, title: nameOf(current) + " pack proof" }); return; }
      catch (e) {
        if (e && e.name === "AbortError") return;
        // iOS sometimes refuses to share after slow work; a second tap shares straight away
        if (e && e.name === "NotAllowedError") { readyFiles = files; $("btn-share").textContent = "⬆︎ Tap again to share"; return; }
      }
    }
    $("downloads").innerHTML = '<p class="muted" style="margin-top:0">Tap each to save:</p>' +
      files.map((f) => '<a href="' + objUrl(f) + '" download="' + esc(f.name) + '">' + esc(f.name) + "</a>").join("");
    $("downloads").classList.remove("hidden");
  });
  /* simple full-screen viewer */
  function viewer(blob, kind) {
    const u = URL.createObjectURL(blob);
    const d = document.createElement("div");
    d.className = "cam";
    d.innerHTML = (kind === "video" ? '<video controls playsinline style="flex:1;min-height:0;width:100%"></video>' : '<img alt="" style="flex:1;min-height:0;width:100%;object-fit:contain">') +
      '<div class="bottom"><button class="primary" style="width:100%">Close</button></div>';
    d.firstChild.src = u;
    d.querySelector("button").onclick = () => { URL.revokeObjectURL(u); d.remove(); };
    document.body.appendChild(d);
  }

  renderList();
})();
