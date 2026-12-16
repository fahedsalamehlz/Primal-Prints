/* =====================================================================
   PRIMAL PRINTS — PACK PROOF
   Photo proof of what went into each shipping box.
   Every photo gets the order number, the item and the date/time burned
   into the picture itself. Everything is stored on this device only
   (IndexedDB); nothing is uploaded anywhere.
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
        const s = d.createObjectStore("media", { keyPath: "id" });
        s.createIndex("orderId", "orderId");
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
  const mediaFor = (orderId) => tx("media", "readonly", (s) => s.index("orderId").getAll(orderId));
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
  const fileStamp = (t) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(t));
  const safe = (s) => String(s).replace(/[^A-Za-z0-9-]+/g, "_").replace(/^_|_$/g, "").slice(0, 40) || "order";
  const itemText = (it) => it.name + (it.detail ? " — " + it.detail : "") + "  ×" + it.qty;
  function busy(on, text) { $("busy").textContent = text || "Working…"; $("busy").classList.toggle("hidden", !on); }

  /* Steps for an order: one per item, then the whole box, slip, sealed box, optional video */
  function stepsFor(o) {
    const s = o.items.map((it, i) => ({
      key: "item:" + i, title: "Item " + (i + 1) + " of " + o.items.length + ": " + it.name,
      sub: (it.detail ? it.detail + " · " : "") + "Qty " + it.qty + (it.qty > 1 ? " — show all " + it.qty + " in the photo" : ""),
      label: "ITEM " + (i + 1) + "/" + o.items.length + ": " + itemText(it), required: true
    }));
    s.push({ key: "all", title: "Everything in the open box", sub: "All items together inside the box, before closing", label: "ALL ITEMS IN BOX (" + o.items.reduce((a, b) => a + Number(b.qty), 0) + " pcs)", required: true });
    s.push({ key: "slip", title: "Packing slip / insert", sub: "Optional: slip or thank-you card on top", label: "PACKING SLIP / INSERT", required: false });
    s.push({ key: "sealed", title: "Sealed box with shipping label", sub: "Tape closed, label readable", label: "SEALED BOX + SHIPPING LABEL", required: true });
    s.push({ key: "video", title: "Packing video", sub: "Optional: one continuous clip of you packing it", label: "PACKING VIDEO", required: false, video: true });
    return s;
  }

  /* ---------------- photo stamping ---------------- */
  function loadImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const im = new Image();
      im.onload = () => resolve({ im, url });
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
  function canvasBlob(c, q) {
    return new Promise((resolve) => c.toBlob(resolve, "image/jpeg", q || 0.85));
  }
  async function stampPhoto(file, order, step, takenAt, n) {
    const { im, url } = await loadImage(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(im.naturalWidth, im.naturalHeight));
    const w = Math.round(im.naturalWidth * scale), h = Math.round(im.naturalHeight * scale);
    const fs = Math.max(18, Math.round(Math.min(w, h) * 0.034));
    const pad = Math.round(fs * 0.7);

    const head = "PRIMAL PRINTS · ORDER #" + order.orderNo + " (" + order.source + ")" + (order.buyer ? " · " + order.buyer : "");
    const meas = document.createElement("canvas").getContext("2d");
    meas.font = "600 " + fs + "px sans-serif";
    const lines = [].concat(
      wrap(meas, head, w - pad * 2),
      wrap(meas, step.label, w - pad * 2),
      wrap(meas, fmtTime(takenAt) + " · Photo " + n + (order.tracking ? " · Tracking " + order.tracking : ""), w - pad * 2)
    );
    const bandH = lines.length * Math.round(fs * 1.3) + pad * 2;

    const c = document.createElement("canvas");
    c.width = w; c.height = h + bandH;
    const ctx = c.getContext("2d");
    ctx.drawImage(im, 0, 0, w, h);
    URL.revokeObjectURL(url);
    ctx.fillStyle = "#0f0f0f"; ctx.fillRect(0, h, w, bandH);
    ctx.fillStyle = "#d32f2f"; ctx.fillRect(0, h, w, Math.max(4, Math.round(fs * 0.18)));
    ctx.font = "600 " + fs + "px sans-serif"; ctx.textBaseline = "top";
    lines.forEach((ln, i) => {
      ctx.fillStyle = i === 0 ? "#ffffff" : "#e6e6e6";
      ctx.fillText(ln, pad, h + pad + i * Math.round(fs * 1.3));
    });
    // small corner tag on the photo itself so a cropped picture still shows the order
    const tag = "#" + order.orderNo + " · " + fileStamp(takenAt);
    ctx.font = "700 " + Math.round(fs * 0.8) + "px sans-serif";
    const tw = ctx.measureText(tag).width + pad;
    ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(0, 0, tw + pad / 2, Math.round(fs * 1.4));
    ctx.fillStyle = "#fff"; ctx.fillText(tag, pad * 0.6, Math.round(fs * 0.25));
    return canvasBlob(c);
  }

  /* ---------------- proof sheet ---------------- */
  function blobImage(blob) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(blob);
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = reject;
      im.src = url;
    });
  }
  async function makeSheet(order, media) {
    const steps = stepsFor(order);
    const photos = [];
    steps.forEach((s) => media.filter((m) => m.step === s.key && m.kind === "photo").sort((a, b) => a.takenAt - b.takenAt).forEach((m) => photos.push(m)));
    const videos = media.filter((m) => m.kind === "video");

    let W = 1800;
    const cols = photos.length <= 4 ? 2 : 3;
    const gap = 16;
    const cellW = Math.floor((W - gap * (cols + 1)) / cols), cellH = Math.round(cellW * 0.8);
    const rows = Math.ceil(photos.length / cols);
    const textLines = [
      ["ORDER #" + order.orderNo, 64, "700"],
      [order.source + (order.buyer ? " · " + order.buyer : "") + (order.tracking ? " · Tracking " + order.tracking : ""), 36, "500"],
      ["Packed " + fmtTime(order.createdAt) + (order.sealedAt ? "  →  Sealed " + fmtTime(order.sealedAt) : ""), 30, "500"],
      ["CONTENTS:", 34, "700"]
    ].concat(order.items.map((it) => {
      const has = media.some((m) => m.step === "item:" + order.items.indexOf(it));
      return [(has ? "✓ " : "✗ ") + itemText(it), 34, "500"];
    })).concat([[photos.length + " photo(s)" + (videos.length ? " · " + videos.length + " video clip(s) kept separately" : "") + " · times are " + TZ.replace("_", " ") + " local", 26, "500"]]);
    const headH = 40 + textLines.reduce((a, l) => a + Math.round(l[1] * 1.35), 0) + 30;
    let H = headH + rows * (cellH + gap) + gap + 60;

    // keep under mobile canvas limits (~16.7 MP)
    const k = Math.min(1, Math.sqrt(16e6 / (W * H)));
    const c = document.createElement("canvas");
    c.width = Math.floor(W * k); c.height = Math.floor(H * k);
    const ctx = c.getContext("2d");
    ctx.scale(k, k);
    ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#d32f2f"; ctx.fillRect(0, 0, W, 14);
    ctx.textBaseline = "top";
    let y = 40;
    textLines.forEach(([t, size, weight]) => {
      ctx.font = weight + " " + size + "px sans-serif";
      ctx.fillStyle = t.startsWith("✗") ? "#c62828" : "#111111";
      ctx.fillText(t, 40, y, W - 80);
      y += Math.round(size * 1.35);
    });
    for (let i = 0; i < photos.length; i++) {
      const im = await blobImage(photos[i].blob);
      const x = gap + (i % cols) * (cellW + gap), yy = headH + Math.floor(i / cols) * (cellH + gap);
      ctx.fillStyle = "#eeeeee"; ctx.fillRect(x, yy, cellW, cellH);
      const s = Math.min(cellW / im.naturalWidth, cellH / im.naturalHeight);
      const dw = im.naturalWidth * s, dh = im.naturalHeight * s;
      ctx.drawImage(im, x + (cellW - dw) / 2, yy + (cellH - dh) / 2, dw, dh);
      URL.revokeObjectURL(im.src);
    }
    ctx.font = "500 24px sans-serif"; ctx.fillStyle = "#777";
    ctx.fillText("Primal Prints · pack proof · generated " + fmtTime(Date.now()), 40, H - 44, W - 80);
    return canvasBlob(c, 0.88);
  }

  /* ---------------- views ---------------- */
  let current = null;      // the order being edited / packed
  let draftItems = [];

  function show(view) {
    ["list", "edit", "pack"].forEach((v) => $("view-" + v).classList.toggle("hidden", v !== view));
    window.scrollTo(0, 0);
  }

  async function renderList() {
    const q = $("search").value.trim().toLowerCase();
    const orders = (await allOrders()).sort((a, b) => b.updatedAt - a.updatedAt)
      .filter((o) => !q || [o.orderNo, o.buyer, o.tracking].join(" ").toLowerCase().includes(q));
    $("orders").innerHTML = orders.length ? orders.map((o) =>
      '<div class="order-row" data-id="' + esc(o.id) + '"><div class="info"><b>#' + esc(o.orderNo) + "</b> · " + esc(o.source) +
      "<small>" + esc(o.items.length + " item(s)" + (o.buyer ? " · " + o.buyer : "") + " · " + fmtTime(o.createdAt)) + "</small></div>" +
      '<span class="badge ' + (o.sealedAt ? "sealed" : "") + '">' + (o.sealedAt ? "SEALED" : "OPEN") + "</span></div>"
    ).join("") : '<p class="muted">' + (q ? "No match." : "No orders yet. Tap “Pack a new order”.") + "</p>";
  }
  $("orders").addEventListener("click", async (e) => {
    const row = e.target.closest(".order-row");
    if (row) openPack(await getOrder(row.dataset.id));
  });
  $("search").addEventListener("input", renderList);
  $("nav-home").addEventListener("click", () => { show("list"); renderList(); });

  // catalog suggestions
  (function () {
    const names = new Set();
    try { (window.PRODUCTS || PRODUCTS).forEach((p) => names.add(p.name)); } catch (e) { /* catalog not loaded: free text still works */ }
    $("catalog").innerHTML = [...names].sort().map((n) => '<option value="' + esc(n) + '">').join("");
  })();

  function renderDraft() {
    $("items").innerHTML = draftItems.map((it, i) =>
      "<li><span>" + esc(itemText(it)) + '</span><button class="small" data-i="' + i + '">Remove</button></li>').join("");
  }
  $("items").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-i]");
    if (!b) return;
    const i = Number(b.dataset.i);
    if (current && current.id && !confirm("Remove this item? Its photos stay saved but will no longer be listed.")) return;
    draftItems.splice(i, 1); renderDraft();
  });
  $("btn-add-item").addEventListener("click", () => {
    const name = $("f-item").value.trim();
    if (!name) { $("f-item").focus(); return; }
    draftItems.push({ name, detail: $("f-detail").value.trim(), qty: Math.max(1, parseInt($("f-qty").value, 10) || 1) });
    $("f-item").value = ""; $("f-detail").value = ""; $("f-qty").value = 1;
    renderDraft(); $("f-item").focus();
  });

  function openEdit(order) {
    current = order || null;
    draftItems = order ? order.items.map((x) => Object.assign({}, x)) : [];
    $("edit-title").textContent = order ? "Edit order #" + order.orderNo : "New order";
    $("f-no").value = order ? order.orderNo : "";
    $("f-source").value = order ? order.source : "Website";
    $("f-buyer").value = order ? order.buyer : "";
    $("btn-start").textContent = order ? "Save changes →" : "Start packing →";
    renderDraft(); show("edit");
  }
  $("btn-new").addEventListener("click", () => openEdit(null));
  $("btn-edit").addEventListener("click", () => openEdit(current));

  $("btn-start").addEventListener("click", async () => {
    const orderNo = $("f-no").value.trim().replace(/^#/, "");
    if (!orderNo) { alert("Enter the order number."); $("f-no").focus(); return; }
    if ($("f-item").value.trim()) $("btn-add-item").click();       // typed but forgot to tap Add
    if (!draftItems.length) { alert("Add at least one item that goes in the box."); return; }
    const now = Date.now();
    if (!current) {
      const dup = (await allOrders()).find((o) => o.orderNo.toLowerCase() === orderNo.toLowerCase());
      if (dup && !confirm("Order #" + orderNo + " already exists. Make a second box for it?")) { openPack(dup); return; }
    }
    const o = current ? Object.assign({}, current) : { id: uid(), createdAt: now, tracking: "", sealedAt: null };
    Object.assign(o, { orderNo, source: $("f-source").value, buyer: $("f-buyer").value.trim(), items: draftItems, updatedAt: now });
    await putOrder(o);
    openPack(o);
  });

  async function openPack(o) {
    current = o;
    $("f-track").value = o.tracking || "";
    $("downloads").classList.add("hidden");
    show("pack");
    await renderPack();
  }

  const urls = [];
  async function renderPack() {
    urls.splice(0).forEach((u) => URL.revokeObjectURL(u));
    const o = current, media = await mediaFor(o.id);
    $("p-title").textContent = "Order #" + o.orderNo;
    $("p-sub").textContent = o.source + (o.buyer ? " · " + o.buyer : "") + " · " + o.items.length + " item(s)";
    $("p-badge").textContent = o.sealedAt ? "SEALED" : "OPEN";
    $("p-badge").className = "badge" + (o.sealedAt ? " sealed" : "");
    const steps = stepsFor(o);
    $("steps").innerHTML = steps.map((s) => {
      const mine = media.filter((m) => m.step === s.key).sort((a, b) => a.takenAt - b.takenAt);
      const thumbs = mine.map((m) => {
        const u = URL.createObjectURL(m.blob); urls.push(u);
        const el = m.kind === "video" ? '<video src="' + u + '#t=0.1" muted playsinline preload="metadata"></video>' : '<img src="' + u + '" alt="">';
        return '<div class="t" data-m="' + esc(m.id) + '">' + el + '<button class="x" data-del="' + esc(m.id) + '" aria-label="Delete">✕</button></div>';
      }).join("");
      return '<div class="step"><div class="step-head"><div class="tick ' + (mine.length ? "done" : "") + '">' + (mine.length ? "✓" : "") + "</div>" +
        '<div class="title"><b>' + esc(s.title) + "</b><small>" + esc(s.sub) + (s.required ? "" : "") + "</small></div>" +
        '<button class="small ' + (mine.length ? "" : "primary") + '" data-shoot="' + esc(s.key) + '">' + (s.video ? "🎥 Record" : "📷 " + (mine.length ? "Add" : "Photo")) + "</button></div>" +
        (thumbs ? '<div class="thumbs">' + thumbs + "</div>" : "") + "</div>";
    }).join("");
    const missing = steps.filter((s) => s.required && !media.some((m) => m.step === s.key));
    $("btn-seal").textContent = o.sealedAt ? "Re-make proof sheet" : "Mark box sealed & make proof sheet";
    $("btn-seal").dataset.missing = missing.map((s) => s.title).join("\n");
  }

  /* taking photos / video */
  let pendingStep = null;
  $("steps").addEventListener("click", async (e) => {
    const shoot = e.target.closest("[data-shoot]");
    if (shoot) {
      pendingStep = shoot.dataset.shoot;
      const input = pendingStep === "video" ? $("vid") : $("cam");
      input.value = ""; input.click();
      return;
    }
    const del = e.target.closest("[data-del]");
    if (del) {
      if (confirm("Delete this photo/video?")) { await delMedia(del.dataset.del); renderPack(); }
      return;
    }
    const t = e.target.closest("[data-m]");
    if (t) {
      const m = (await mediaFor(current.id)).find((x) => x.id === t.dataset.m);
      if (m) openViewer(m.blob, m.kind, fileName(current, m));
    }
  });

  async function onCapture(input) {
    const file = input.files && input.files[0];
    if (!file || !current || !pendingStep) return;
    const step = stepsFor(current).find((s) => s.key === pendingStep);
    const takenAt = Date.now();
    try {
      if (step.video) {
        busy(true, "Saving video…");
        await putMedia({ id: uid(), orderId: current.id, step: step.key, kind: "video", takenAt, blob: file, type: file.type || "video/mp4" });
      } else {
        busy(true, "Stamping photo…");
        const n = (await mediaFor(current.id)).filter((m) => m.kind === "photo").length + 1;
        const blob = await stampPhoto(file, current, step, takenAt, n);
        await putMedia({ id: uid(), orderId: current.id, step: step.key, kind: "photo", takenAt, blob, type: "image/jpeg" });
      }
      current.updatedAt = Date.now(); await putOrder(current);
    } catch (err) {
      alert("Could not save: " + (err && err.message ? err.message : err) + "\nIf the phone is low on space, free some up and try again.");
    } finally { busy(false); }
    renderPack();
  }
  $("cam").addEventListener("change", () => onCapture($("cam")));
  $("vid").addEventListener("change", () => onCapture($("vid")));

  $("f-track").addEventListener("change", async () => {
    current.tracking = $("f-track").value.trim(); current.updatedAt = Date.now();
    await putOrder(current); renderPack();
  });

  /* sealing, sharing, saving */
  function fileName(o, m, i) {
    const ext = m.kind === "video" ? ((m.type || "").includes("quicktime") ? "mov" : "mp4") : "jpg";
    return "order-" + safe(o.orderNo) + "_" + fileStamp(m.takenAt) + "_" + (i != null ? String(i + 1).padStart(2, "0") + "_" : "") + m.step.replace(":", "") + "." + ext;
  }
  async function buildSheet() {
    busy(true, "Building proof sheet…");
    try { return await makeSheet(current, await mediaFor(current.id)); } finally { busy(false); }
  }

  $("btn-seal").addEventListener("click", async () => {
    const missing = $("btn-seal").dataset.missing;
    if (missing && !confirm("Still missing:\n" + missing + "\n\nSeal anyway?")) return;
    if (!current.tracking && !confirm("No tracking number entered. Continue anyway?")) { $("f-track").focus(); return; }
    if (!current.sealedAt) { current.sealedAt = Date.now(); current.updatedAt = current.sealedAt; await putOrder(current); }
    const sheet = await buildSheet();
    await renderPack();
    openViewer(sheet, "photo", "order-" + safe(current.orderNo) + "_proof-sheet.jpg");
  });
  $("btn-sheet").addEventListener("click", async () => {
    openViewer(await buildSheet(), "photo", "order-" + safe(current.orderNo) + "_proof-sheet.jpg");
  });

  async function allFiles() {
    const media = (await mediaFor(current.id)).sort((a, b) => a.takenAt - b.takenAt);
    const files = [new File([await buildSheet()], "order-" + safe(current.orderNo) + "_proof-sheet.jpg", { type: "image/jpeg" })];
    media.forEach((m, i) => files.push(new File([m.blob], fileName(current, m, i), { type: m.type })));
    return files;
  }
  $("btn-share").addEventListener("click", async () => {
    const files = await allFiles();
    if (navigator.canShare && navigator.canShare({ files })) {
      try { await navigator.share({ files, title: "Order #" + current.orderNo + " pack proof" }); return; }
      catch (e) { if (e && e.name === "AbortError") return; }
    }
    // fallback: download links
    const box = $("downloads");
    box.innerHTML = '<p class="muted">Tap each to save:</p>' + files.map((f) => {
      const u = URL.createObjectURL(f); urls.push(u);
      return '<a href="' + u + '" download="' + esc(f.name) + '">' + esc(f.name) + "</a>";
    }).join("");
    box.classList.remove("hidden");
  });

  $("btn-delete").addEventListener("click", async () => {
    if (!confirm("Delete order #" + current.orderNo + " and ALL its photos from this phone? This cannot be undone.")) return;
    if (prompt("Type the order number to confirm:") !== current.orderNo) return;
    await deleteOrder(current.id); current = null; show("list"); renderList();
  });

  /* full-screen viewer */
  let viewerBlob = null, viewerName = "", viewerUrl = null;
  function openViewer(blob, kind, name) {
    if (viewerUrl) URL.revokeObjectURL(viewerUrl);
    viewerBlob = blob; viewerName = name; viewerUrl = URL.createObjectURL(blob);
    const isVid = kind === "video";
    $("viewer-img").classList.toggle("hidden", isVid);
    $("viewer-vid").classList.toggle("hidden", !isVid);
    if (isVid) $("viewer-vid").src = viewerUrl; else $("viewer-img").src = viewerUrl;
    $("viewer").classList.remove("hidden");
  }
  $("viewer-close").addEventListener("click", () => {
    $("viewer").classList.add("hidden"); $("viewer-vid").pause();
  });
  $("viewer-save").addEventListener("click", async () => {
    const f = new File([viewerBlob], viewerName, { type: viewerBlob.type || "image/jpeg" });
    if (navigator.canShare && navigator.canShare({ files: [f] })) {
      try { await navigator.share({ files: [f] }); return; } catch (e) { if (e && e.name === "AbortError") return; }
    }
    const a = document.createElement("a");
    a.href = viewerUrl; a.download = viewerName; document.body.appendChild(a); a.click(); a.remove();
  });

  renderList();
})();
