/* J.A.R.V.I.S. Command Hub v0.2.13 BETA — Fast Food Collabs, M26 Pokemon, Home Alone & Pattern A Folder Nav */

// 1. Home Alone artwork is embedded directly as URL-encoded white-studio SVGs in window.HOME_ALONE_DATA (data.js)

// 2. Core-bridged Collab Chain registry & clean renderer (invoked by app.js after core state init)
window._jchAttachCollabsCore = function (_c) {
  "use strict";
  const ffCollabs = _c.ffCollabs;
  const escapeHTML = _c.escapeHTML;
  const saveJSON = _c.saveJSON;
  const STORAGE_KEY_COLLABS = _c.STORAGE_KEY_COLLABS;
  const openDetail = _c.openDetail;
  const showToast = _c.showToast;


  document.addEventListener("submit", (e) => {
    if (e.target && e.target.id === "addCollabCleanForm") {
      e.preventDefault();
      ffCollabs.unshift({
        id: "ff-" + Date.now(),
        chain: (document.getElementById("cfcChain")?.value || "").trim(),
        title: (document.getElementById("cfcTitle")?.value || "").trim(),
        dates: (document.getElementById("cfcEnd")?.value || "").trim(),
        details: ""
      });
      saveJSON(STORAGE_KEY_COLLABS, ffCollabs);
      openDetail("deadlines", "deadlines");
      showToast("COLLAB ADDED");
    }
  });


  window._jchGetChainStats = function (p) {
    const map = (typeof window._jchGetCollabOwned === "function") ? window._jchGetCollabOwned() : {};
    const keys = ["toys", "cards", "boxes", "cups", "merch", "menu"];
    const col = (p && p.collections) || {};
    let total = 0, owned = 0, skipped = 0;
    keys.forEach(k => {
      const items = col[k] || [];
      items.forEach((_, idx) => {
        total++;
        const raw = map[p.id + "::" + k + "::" + idx];
        const st = raw === true ? "owned" : (raw === "owned" || raw === "skip" ? raw : "need");
        if (st === "owned") owned++;
        else if (st === "skip") skipped++;
      });
    });
    const missing = Math.max(0, total - owned - skipped);
    return { total, owned, missing, skipped, isComplete: (missing === 0 && owned > 0) };
  };

  // Override Fast Food Collabs tab renderer with clickable chain tiles + COLLECTION COMPLETE diagonal stamp!
  /* === v0.2.13 BETA: Unified image recovery handler (retries root/lowercase path, then styled badge fallback) === */
window._jchImgErr = function (el) {
  if (!el || !el.getAttribute) return;
  const step = Number(el.getAttribute("data-err-step") || "0");
  const orig = el.getAttribute("data-orig-src") || el.getAttribute("src") || "";
  if (!el.getAttribute("data-orig-src") && orig) el.setAttribute("data-orig-src", orig);
  const clean = orig.replace(/^\.\//, "").replace(/^\/+/, "");
  if (step === 0 && clean) {
    el.setAttribute("data-err-step", "1");
    el.src = clean;
    return;
  }
  if (step === 1 && clean) {
    el.setAttribute("data-err-step", "2");
    el.src = "./" + clean.toLowerCase();
    return;
  }
  const alt = (el.getAttribute("alt") || "ITEM").trim();
  const safeLabel = alt.slice(0, 18).replace(/[&<>"]/g, "");
  el.onerror = null;
  el.style.display = "none";
  if (el.parentNode && !el.parentNode.querySelector(".jch-img-fallback")) {
    const fb = document.createElement("div");
    fb.className = "jch-img-fallback";
    fb.textContent = safeLabel;
    fb.style.cssText = "display:flex;align-items:center;justify-content:center;width:100%;height:100%;min-height:48px;padding:6px;text-align:center;font-size:10px;font-weight:700;letter-spacing:0.04em;border-radius:8px;background:rgba(15,23,42,0.72);border:1px solid rgba(56,189,248,0.35);color:#cbd5e1;";
    el.parentNode.appendChild(fb);
  }
};

// v0.2.13 BETA: Automatic date-driven Previous Collabs -> Year grouping helper
window.groupPreviousCollabsByYear = function (items) {
  const buckets = {};
  (Array.isArray(items) ? items : []).forEach(function (it) {
    if (!it) return;
    let yr = it.year ? String(it.year) : "";
    if (!yr && it.endDate && /^(\d{4})-/.test(String(it.endDate))) yr = String(it.endDate).slice(0, 4);
    if (!yr && it.dates) {
      const m = String(it.dates).match(/\b(20\d{2})\b/);
      if (m) yr = m[1];
    }
    if (!yr) yr = String(new Date().getFullYear());
    if (!buckets[yr]) buckets[yr] = [];
    buckets[yr].push(it);
  });
  return buckets;
};

// v0.2.13 BETA: In-App Custom Collab Photo Importer (IndexedDB: jch_custom_collabs_v1)
window.JCH_CUSTOM_COLLABS_DB = "jch_custom_collabs_v1";
window.JCH_CUSTOM_COLLABS_LS = "jch_custom_collabs_ls_v1";
window._jchCustomCollabsCache = window._jchCustomCollabsCache || [];
window._jchAddCollabDrawerOpen = !!window._jchAddCollabDrawerOpen;

function _jchOpenCollabIdb() {
  return new Promise(function (resolve) {
    if (typeof indexedDB === "undefined") { resolve(null); return; }
    try {
      const req = indexedDB.open(window.JCH_CUSTOM_COLLABS_DB, 1);
      req.onupgradeneeded = function (e) {
        const db = e.target.result;
        if (!db.objectStoreNames.contains("collabs")) db.createObjectStore("collabs", { keyPath: "id" });
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { resolve(null); };
    } catch (_) { resolve(null); }
  });
}

window.jchNormalizeCollabProfile = function (raw) {
  if (!raw || typeof raw !== "object") return null;
  const baseId = String(raw.id || raw.chain || "custom-collab").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (!baseId) return null;
  const cols = (raw.collections && typeof raw.collections === "object") ? raw.collections : {};
  const normCols = {
    toys: Array.isArray(cols.toys) ? cols.toys : [],
    cards: Array.isArray(cols.cards) ? cols.cards : [],
    boxes: Array.isArray(cols.boxes) ? cols.boxes : [],
    cups: Array.isArray(cols.cups) ? cols.cups : [],
    merch: Array.isArray(cols.merch) ? cols.merch : [],
    menu: Array.isArray(cols.menu) ? cols.menu : []
  };
  const _yr = Number(raw.year || 2026);
  return {
    id: baseId,
    chain: String(raw.chain || raw.currentTitle || baseId),
    badge: String(raw.badge || "COLLAB"),
    currentTitle: String(raw.currentTitle || raw.chain || baseId),
    deadline: String(raw.deadline || "TBD"),
    year: _yr,
    isPrevious: !!(raw.isPrevious || (_yr > 1990 && _yr < 2026)),
    endDate: raw.endDate ? String(raw.endDate) : "",
    imageUrl: raw.imageUrl ? String(raw.imageUrl) : "",
    collections: normCols,
    itemThumbs: (raw.itemThumbs && typeof raw.itemThumbs === "object") ? raw.itemThumbs : {},
    previous: Array.isArray(raw.previous) ? raw.previous : []
  };
};
window.jchImportFullCollabProfile = function (raw) {
  const profile = window.jchNormalizeCollabProfile(raw);
  if (!profile) return Promise.resolve(null);
  return window.jchSaveCustomCollab(profile).then(function () { return profile; });
};
window.jchHydrateCustomCollabs = function () {
  let list = [];
  try {
    const raw = localStorage.getItem(window.JCH_CUSTOM_COLLABS_LS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) list = parsed;
    }
  } catch (_) {}
  if (list.length) {
    window._jchCustomCollabsCache = list.slice();
    if (Array.isArray(window.FF_CHAIN_PROFILES)) {
      list.forEach(function (prof) {
        if (!prof || !prof.id) return;
        const fi = window.FF_CHAIN_PROFILES.findIndex(x => x.id === prof.id);
        if (fi >= 0) window.FF_CHAIN_PROFILES[fi] = Object.assign({}, window.FF_CHAIN_PROFILES[fi], prof);
        else window.FF_CHAIN_PROFILES.push(prof);
      });
    }
  }
  return list;
};

window.jchDeleteCustomCollab = function (id) {
  const cleanId = String(id || "").trim();
  if (!cleanId) return Promise.resolve(false);
  window._jchCustomCollabsCache = (window._jchCustomCollabsCache || []).filter(x => x && x.id !== cleanId);
  try { localStorage.setItem(window.JCH_CUSTOM_COLLABS_LS, JSON.stringify(window._jchCustomCollabsCache)); } catch (_) {}
  if (Array.isArray(window.FF_CHAIN_PROFILES)) {
    const fi = window.FF_CHAIN_PROFILES.findIndex(x => x && x.id === cleanId);
    if (fi >= 0) window.FF_CHAIN_PROFILES.splice(fi, 1);
  }
  return _jchOpenCollabIdb().then(function (db) {
    if (!db) return true;
    return new Promise(function (res) {
      try {
        const tx = db.transaction("collabs", "readwrite");
        tx.objectStore("collabs").delete(cleanId);
        tx.oncomplete = function () { res(true); };
        tx.onerror = function () { res(false); };
      } catch (_) { res(false); }
    });
  });
};

window.jchNormalizeCollabImage = function (url) {
  if (!url || /^data:image\//i.test(url) || /^assets\//i.test(url)) return Promise.resolve(url || "");
  return new Promise(function (resolve) {
    try {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = function () {
        try {
          const size = 600, pad = 24;
          const cv = document.createElement("canvas");
          cv.width = size; cv.height = size;
          const ctx = cv.getContext("2d");
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, size, size);
          const sc = Math.min((size - pad * 2) / (img.width || 1), (size - pad * 2) / (img.height || 1));
          const dw = img.width * sc, dh = img.height * sc;
          ctx.drawImage(img, (size - dw) / 2, (size - dh) / 2, dw, dh);
          resolve(cv.toDataURL("image/jpeg", 0.86));
        } catch (_) { resolve(url); }
      };
      img.onerror = function () { resolve(url); };
      img.src = url;
    } catch (_) { resolve(url); }
  });
};

window.jchSaveCustomCollab = function (profile) {
  if (!profile || !profile.id) return Promise.resolve(false);
  const norm = window.jchNormalizeCollabProfile(profile) || profile;
  const idx = window._jchCustomCollabsCache.findIndex(x => x.id === norm.id);
  if (idx >= 0) window._jchCustomCollabsCache[idx] = norm;
  else window._jchCustomCollabsCache.push(norm);
  try { localStorage.setItem(window.JCH_CUSTOM_COLLABS_LS, JSON.stringify(window._jchCustomCollabsCache)); } catch (_) {}
  if (Array.isArray(window.FF_CHAIN_PROFILES)) {
    const _chainSlug = String(norm.chain || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
    const _hostIdx = window.FF_CHAIN_PROFILES.findIndex(x => x && (x.id === norm.id || String(x.chain || "").toLowerCase().replace(/[^a-z0-9]+/g, "") === _chainSlug));
    if (norm.isPrevious && _hostIdx >= 0) {
      const host = window.FF_CHAIN_PROFILES[_hostIdx];
      if (!Array.isArray(host.previous)) host.previous = [];
      const pIdx = host.previous.findIndex(px => px && px.id === norm.id);
      const prevEntry = { id: norm.id, title: norm.currentTitle, year: norm.year, deadline: norm.deadline, endDate: norm.endDate, imageUrl: norm.imageUrl, collections: norm.collections, itemThumbs: norm.itemThumbs };
      if (pIdx >= 0) host.previous[pIdx] = prevEntry;
      else host.previous.push(prevEntry);
    } else if (_hostIdx >= 0 && window.FF_CHAIN_PROFILES[_hostIdx].id === norm.id) {
      window.FF_CHAIN_PROFILES[_hostIdx] = Object.assign({}, window.FF_CHAIN_PROFILES[_hostIdx], norm);
    } else {
      window.FF_CHAIN_PROFILES.push(norm);
    }
  }
  return _jchOpenCollabIdb().then(function (db) {
    if (!db) return true;
    return new Promise(function (res) {
      try {
        const tx = db.transaction("collabs", "readwrite");
        tx.objectStore("collabs").put(profile);
        tx.oncomplete = function () { res(true); };
        tx.onerror = function () { res(false); };
      } catch (_) { res(false); }
    });
  });
};

window.jchExportCustomCollabs = function () { return window._jchCustomCollabsCache.slice(); };
window.jchImportCustomCollabs = function (arr) {
  if (!Array.isArray(arr)) return;
  arr.forEach(function (c) { window.jchSaveCustomCollab(c); });
};

function _jchResizeWhiteFramedJpeg(file) {
  return new Promise(function (resolve) {
    const reader = new FileReader();
    reader.onload = function () {
      const img = new Image();
      img.onload = function () {
        const size = 600;
        const cv = document.createElement("canvas");
        cv.width = size; cv.height = size;
        const ctx = cv.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, size, size);
        const pad = 24;
        const sc = Math.min((size - pad * 2) / img.width, (size - pad * 2) / img.height);
        const dw = img.width * sc, dh = img.height * sc;
        ctx.drawImage(img, (size - dw) / 2, (size - dh) / 2, dw, dh);
        resolve(cv.toDataURL("image/jpeg", 0.86));
      };
      img.onerror = function () { resolve(""); };
      img.src = reader.result;
    };
    reader.onerror = function () { resolve(""); };
    reader.readAsDataURL(file);
  });
}

if (typeof document !== "undefined") {
  document.addEventListener("click", function (e) {
    if (e.target && e.target.closest && e.target.closest("#toggleAddCollabDrawer")) {
      window._jchAddCollabDrawerOpen = !window._jchAddCollabDrawerOpen;
      if (typeof window.openDetail === "function") window.openDetail("deadlines", "collabs");
    }
  });
  document.addEventListener("submit", function (e) {
    const form = e.target;
    if (!form || form.id !== "addCollabForm") return;
    e.preventDefault();
    const chain = (document.getElementById("acChain") && document.getElementById("acChain").value || "").trim();
    const title = (document.getElementById("acTitle") && document.getElementById("acTitle").value || "").trim();
    const yr = (document.getElementById("acYear") && document.getElementById("acYear").value || "").trim() || String(new Date().getFullYear());
    const endDate = (document.getElementById("acEndDate") && document.getElementById("acEndDate").value || "").trim();
    const fileInput = document.getElementById("acPhotos");
    const files = (fileInput && fileInput.files) ? Array.from(fileInput.files) : [];
    if (!chain || !title) return;
    const slug = chain.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "custom";
    Promise.all(files.map(_jchResizeWhiteFramedJpeg)).then(function (dataUrls) {
      const imgs = dataUrls.filter(Boolean);
      const profile = {
        id: "custom-" + slug + "-" + Date.now(),
        chain: chain,
        badge: yr + " CUSTOM",
        currentTitle: title,
        deadline: endDate || ("Through " + yr),
        year: Number(yr) || new Date().getFullYear(),
        endDate: endDate,
        previewImg: imgs[0] || "",
        items: imgs.map((u, i) => ({ name: title + " #" + (i + 1), img: u })),
        prevCollabs: []
      };
      window.jchSaveCustomCollab(profile).then(function () {
        window._jchAddCollabDrawerOpen = false;
        if (typeof window.showToast === "function") window.showToast("Saved Collab: " + chain);
        if (typeof window.openDetail === "function") window.openDetail("deadlines", "collabs");
      });
    });
  });
}

window.renderCollabsCleanHtml = function () {
    const _drawer = window._jchAddCollabDrawerOpen
      ? '<form class="add-collab-drawer" id="addCollabForm">' +
          '<input type="text" id="acChain" placeholder="Restaurant / Chain" required>' +
          '<input type="text" id="acTitle" placeholder="Collab Title" required>' +
          '<input type="number" id="acYear" placeholder="Year" value="' + new Date().getFullYear() + '" min="2020" max="2035">' +
          '<input type="date" id="acEndDate" aria-label="End Date">' +
          '<label class="uplinks-file-lbl">Photos (600px white-framed JPEG) <input type="file" id="acPhotos" accept="image/*" multiple></label>' +
          '<button type="submit" class="btn primary sm">Save Collab</button>' +
        '</form>'
      : '';
    return (
      '<div class="collabs-toolbar">' +
        '<span class="collabs-toolbar-lbl">Active Chains (' + window.FF_CHAIN_PROFILES.length + ')</span>' +
        '<button type="button" class="btn primary sm" id="toggleAddCollabDrawer" aria-expanded="' + (window._jchAddCollabDrawerOpen ? "true" : "false") + '">+ Add Collab</button>' +
      '</div>' +
      _drawer +
      '<div class="ff-chain-grid" id="ffChainTilesGrid">' +
        window.FF_CHAIN_PROFILES.map(p => {
          const st = window._jchGetChainStats(p);
          return '<button type="button" class="ff-chain-tile' + (st.isComplete ? ' is-complete' : '') + '" data-open-kind="collab-chain" data-open-id="' + escapeHTML(p.id) + '">' +
            (st.isComplete ? '<span class="ff-complete-stamp" aria-hidden="true">COLLECTION COMPLETE</span>' : '') +
            '<div class="ff-chain-head">' +
              '<span class="ff-chain-name">' + escapeHTML(p.chain) + '</span>' +
              '<span class="ff-chain-badge">' + escapeHTML(p.badge) + '</span>' +
            '</div>' +
            '<div class="ff-chain-collab">' + escapeHTML(p.currentTitle) + '</div>' +
            '<div class="ff-chain-due">' + escapeHTML(p.deadline) + '</div>' +
            '<div class="ff-chain-owned-row" style="font-family:var(--font-mono); font-size:0.65rem; color:var(--accent); margin-top:3px;">Owned: ' + st.owned + ' / ' + st.total + ' &middot; Missing: ' + st.missing + (st.skipped ? (' &middot; Skip: ' + st.skipped) : '') + '</div>' +
          '</button>';
        }).join("") +
      '</div>' +
      '<div style="font-family:var(--font-mono); font-size:0.62rem; color:var(--dim); margin-top:10px;">Tap a chain tile above for preview photo, toys/cards/boxes/cups/merch &amp; previous 2026 collab dates.</div>'
    );
  };

  // Chain Detail Modal (TOP: preview image + toys/boxes/merch; BOTTOM: previous 2026 collabs with dates)


  // ══ v0.0.28 Collector Feature: Per-item Owned / Need Toggle (localStorage: jch_collab_owned_v28) ══
  const STORAGE_KEY_COLLAB_OWNED = "jch_collab_owned_v28";
  window._jchGetCollabOwned = function () {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_COLLAB_OWNED);
      const parsed = raw ? JSON.parse(raw) : {};
      return (parsed && typeof parsed === "object") ? parsed : {};
    } catch (_) { return {}; }
  };
  window._jchToggleCollabOwned = function (key, chainId) {
    const map = window._jchGetCollabOwned();
    const curRaw = map[key];
    const cur = curRaw === true ? "owned" : (curRaw === "owned" || curRaw === "skip" ? curRaw : "need");
    const next = cur === "need" ? "owned" : (cur === "owned" ? "skip" : "need");
    map[key] = next;
    try { localStorage.setItem(STORAGE_KEY_COLLAB_OWNED, JSON.stringify(map)); } catch (_) {}
    if (chainId && typeof openDetail === "function") {
      openDetail("collab-chain", chainId);
    }
    return next;
  };
  // v0.0.54: Legacy .ff-owned-badge listener removed; handled in-place by jch-inplace-toggle-v45b


};

// 3. M26 Pokemon 30th Anniversary (Cards, Happy Meal Boxes, Mini Box Keychain Toys, 3D Tilt)
(function () {
  "use strict";
  const escapeHTML = function (s) {
    return (typeof window.escapeHTML === "function")
      ? window.escapeHTML(s)
      : String(s == null ? "" : s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
  };
  const openDetail = function () {
    if (typeof window.openDetail === "function") return window.openDetail.apply(window, arguments);
  };
  const showToast = function () {
    if (typeof window.showToast === "function") return window.showToast.apply(window, arguments);
  };

  // ══ v0.0.46 M26 Pokémon 30th Anniversary (Nov 10 – Dec 14, 2026): All 15 Individual Cards ══
  const STORAGE_KEY_M26 = "jch_m26_owned_v31";


  window._jchGetM26State = function () {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_M26);
      const parsed = raw ? JSON.parse(raw) : {};
      return (parsed && typeof parsed === "object") ? parsed : {};
    } catch (_) { return {}; }
  };
  window._jchGetM26Stats = function () {
    const map = window._jchGetM26State();
    const total = window.M26_POKEMON_CARDS.length;
    let owned = 0, skipped = 0;
    window.M26_POKEMON_CARDS.forEach(c => {
      const st = map[c.num] || "need";
      if (st === "owned") owned++;
      else if (st === "skip") skipped++;
    });
    const missing = Math.max(0, total - owned - skipped);
    return { total, owned, missing, skipped, pct: total ? Math.round((owned / total) * 100) : 0, isComplete: (missing === 0 && owned > 0) };
  };
  window._jchToggleM26Card = function (num, reopenModal) {
    const map = window._jchGetM26State();
    const cur = map[num] || "need";
    const next = cur === "need" ? "owned" : (cur === "owned" ? "skip" : "need");
    map[num] = next;
    try { localStorage.setItem(STORAGE_KEY_M26, JSON.stringify(map)); } catch (_) {}
    if (reopenModal && typeof openDetail === "function") openDetail("collab-chain", "mcdonalds");
    return next;
  };
  document.addEventListener("click", (e) => {
    const toggleBtn = e.target.closest("button.m26-sbadge, .m26-sbadge");
    if (!toggleBtn) return;
    const card = toggleBtn.closest("[data-m26-num]");
    if (!card) return;
    e.stopPropagation();
    const next = window._jchToggleM26Card(Number(card.dataset.m26Num), false);
    card.classList.remove("is-owned", "is-skip", "is-need");
    card.classList.add("is-" + next);
    toggleBtn.textContent = next === "owned" ? "\u2713 OWNED" : (next === "skip" ? "SKIP" : "NEED");
    if (typeof window._jchUpdateParentStatsV54 === "function") window._jchUpdateParentStatsV54(card);
    if (typeof window._jchInstantShelfSlotV53 === "function") window._jchInstantShelfSlotV53(card);
    if (typeof showToast === "function") showToast(next === "owned" ? "M26: OWNED" : (next === "skip" ? "M26: SKIP" : "M26: NEED"));
  });


  // === v0.0.46: Pokémon 30th Anniversary 3 Happy Meal Boxes (Pikachu, Umbreon, Torchic) ===

  const KEY_PKBOX = "jch_m26_boxes_v32";
  window._jchGetPkBoxMap = function() {
    try { return JSON.parse(localStorage.getItem(KEY_PKBOX) || "{}") || {}; } catch (_) { return {}; }
  };
  document.addEventListener("click", (e) => {
    if (e.target && e.target.closest && e.target.closest("img.ff-zoomable")) return;
    const toggleBtn = e.target && e.target.closest ? e.target.closest("button.pkbox-badge, .pkbox-badge") : null;
    if (!toggleBtn) return;
    const card = toggleBtn.closest("[data-pkbox-id]");
    if (!card) return;
    e.stopPropagation();
    const id = card.dataset.pkboxId;
    const map = window._jchGetPkBoxMap();
    const cur = map[id] || "need";
    const next = cur === "need" ? "owned" : (cur === "owned" ? "skip" : "need");
    map[id] = next;
    try { localStorage.setItem(KEY_PKBOX, JSON.stringify(map)); } catch (_) {}
    card.classList.toggle("is-owned", next === "owned");
    card.classList.toggle("is-skip", next === "skip");
    const badge = card.querySelector(".pkbox-badge");
    if (badge) badge.innerHTML = next === "owned" ? "&#10003; OWNED" : (next === "skip" ? "SKIP" : "NEED");
    if (typeof window._jchUpdateParentStatsV54 === "function") window._jchUpdateParentStatsV54(card);
    if (typeof window._jchInstantShelfSlotV53 === "function") window._jchInstantShelfSlotV53(card);
    if (typeof showToast === "function") showToast("BOX " + id.toUpperCase() + ": " + next.toUpperCase());
  });



  // v0.0.54: Legacy [data-toggle-subtile] accordion listener removed (owned by Pattern A folderPath)

  // === v0.0.46: All 15 McDonald's Pokémon 30th Anniversary Mini Happy Meal Box Keychain Toys ===

  const KEY_PKTOYS = "jch_m26_toys_v37";
  window._jchGetPkToyMap = function() {
    try { return JSON.parse(localStorage.getItem(KEY_PKTOYS) || "{}") || {}; } catch (_) { return {}; }
  };
  document.addEventListener("click", (e) => {
    if (e.target && e.target.closest && e.target.closest("img.ff-zoomable")) return;
    const toggleBtn = e.target && e.target.closest ? e.target.closest("button.pktoy-badge") : null;
    if (!toggleBtn) return;
    const card = toggleBtn.closest("[data-pktoy-id]");
    if (!card) return;
    e.stopPropagation();
    const id = card.dataset.pktoyId;
    const map = window._jchGetPkToyMap();
    const cur = map[id] || "need";
    const next = cur === "need" ? "owned" : (cur === "owned" ? "skip" : "need");
    map[id] = next;
    try { localStorage.setItem(KEY_PKTOYS, JSON.stringify(map)); } catch (_) {}
    card.classList.toggle("is-owned", next === "owned");
    card.classList.toggle("is-skip", next === "skip");
    toggleBtn.innerHTML = next === "owned" ? "&#10003; OWNED" : (next === "skip" ? "SKIP" : "NEED");
    if (typeof window._jchUpdateParentStatsV54 === "function") window._jchUpdateParentStatsV54(card);
    if (typeof window._jchInstantShelfSlotV53 === "function") window._jchInstantShelfSlotV53(card);
    if (typeof showToast === "function") showToast("TOY " + id.toUpperCase() + ": " + next.toUpperCase());
  });

  // === v0.0.46: Enhanced Pokémon 30th Renderer (.poke-card + .holo-confetti on 7 HOLO + 15 Mini Box Keychain Toys!) ===
  window._jchRenderM26Html = function () {
    const cards = window.M26_POKEMON_CARDS || [];
    const boxes = window.M26_POKEMON_BOXES || [];
    const toys  = window.M26_POKEMON_TOYS || [];
    const map   = (typeof window._jchGetM26State === "function") ? window._jchGetM26State() : {};
    const bmap  = (typeof window._jchGetPkBoxMap === "function") ? window._jchGetPkBoxMap() : {};
    const tmap  = window._jchGetPkToyMap();
    const holoCards = cards.filter(c => c.holo);
    const regCards  = cards.filter(c => !c.holo);

    function calcStats(list, getState) {
      let o = 0, sk = 0;
      list.forEach(item => {
        const s = getState(item);
        if (s === "owned") o++; else if (s === "skip") sk++;
      });
      const tot = list.length;
      const miss = Math.max(0, tot - o - sk);
      const pct = tot ? Math.round((o / tot) * 100) : 0;
      return { o, sk, tot, miss, pct, done: (miss === 0 && o > 0) };
    }

    const stHolo = calcStats(holoCards, c => map[c.num] || "need");
    const stReg  = calcStats(regCards,  c => map[c.num] || "need");
    const stToys = calcStats(toys,      t => tmap[t.id] || "need");
    const stBox  = calcStats(boxes,     b => bmap[b.id] || "need");
    const stAll  = {
      o: stHolo.o + stReg.o + stToys.o + stBox.o,
      sk: stHolo.sk + stReg.sk + stToys.sk + stBox.sk,
      tot: stHolo.tot + stReg.tot + stToys.tot + stBox.tot,
      miss: stHolo.miss + stReg.miss + stToys.miss + stBox.miss
    };
    stAll.pct = stAll.tot ? Math.round((stAll.o / stAll.tot) * 100) : 0;
    stAll.done = (stAll.miss === 0 && stAll.o > 0);

    const renderCard = (c) => {
      const s = map[c.num] || "need";
      const cls = (s === "owned" ? " is-owned" : (s === "skip" ? " is-skip" : "")) + (c.holo ? " holo-confetti" : "");
      const badge = s === "owned" ? "&#10003; OWNED" : (s === "skip" ? "SKIP" : "NEED");
      return '<div class="m26-card poke-card' + cls + '" data-tilt data-m26-num="' + c.num + '">' +
        '<div class="poke-img-wrap">' +
          '<img loading="eager" decoding="async" onerror="window._jchImgErr(this)" class="ff-zoomable" src="' + (window.resolveAssetUrl ? window.resolveAssetUrl(c.image || c.img || "") : (c.image || c.img || "")) + '" alt="#' + c.num + ' ' + c.name + '" data-lb-title="#' + c.num + ' ' + c.name + '" data-lb-badge="' + (c.holo ? 'HOLO' : 'REGULAR') + '" data-lb-sub="McDonald\x27s M26 Pokémon 30th Anniversary · ' + s.toUpperCase() + '" data-lb-desc="Pokémon 30th Anniversary Happy Meal promo card #' + c.num + ' ' + c.name + ' (' + (c.holo ? 'Confetti-Holo Foil Rare' : 'Regular Non-Holo') + ', Nov 10 – Dec 14, 2026)." title="Tap to expand photo">' +
        '</div>' +
        '<span class="m26-rbadge ' + (c.holo ? 'holo' : 'reg') + '">' + (c.holo ? 'HOLO' : 'REGULAR') + '</span>' +
        '<span class="m26-cname">#' + c.num + ' ' + c.name + '</span>' +
        '<button type="button" class="m26-sbadge" aria-label="Toggle card status">' + badge + '</button>' +
      '</div>';
    };

    const renderToy = (t) => {
      const ts = tmap[t.id] || "need";
      const tcls = ts === "owned" ? " is-owned" : (ts === "skip" ? " is-skip" : "");
      const tbadge = ts === "owned" ? "&#10003; OWNED" : (ts === "skip" ? "SKIP" : "NEED");
      return '<div class="pkbox-card' + tcls + '" data-pktoy-id="' + t.id + '">' +
        '<img loading="eager" decoding="async" onerror="window._jchImgErr(this)" class="ff-zoomable" src="' + (window.resolveAssetUrl ? window.resolveAssetUrl(t.image || t.img || "") : (t.image || t.img || "")) + '" alt="' + t.name + ' Mini Box Keychain" data-lb-title="' + t.name + ' Mini Box Keychain" data-lb-badge="HAPPY MEAL TOY" data-lb-sub="Pokémon 30th Anniversary · ' + ts.toUpperCase() + '" data-lb-desc="McDonald\x27s Pokémon 30th Anniversary miniature Happy Meal box keychain toy featuring ' + t.name + ' (extendable keyring, Nov 10 – Dec 14, 2026)." title="Tap to expand toy photo">' +
        '<span class="pkbox-name">' + t.name + '</span>' +
        '<button type="button" class="pktoy-badge pkbox-badge" aria-label="Toggle toy status">' + tbadge + '</button>' +
      '</div>';
    };

    const renderBox = (b) => {
      const bs = bmap[b.id] || "need";
      const bcls = bs === "owned" ? " is-owned" : (bs === "skip" ? " is-skip" : "");
      const bbadge = bs === "owned" ? "&#10003; OWNED" : (bs === "skip" ? "SKIP" : "NEED");
      return '<div class="pkbox-card' + bcls + '" data-pkbox-id="' + b.id + '">' +
        '<img loading="eager" decoding="async" onerror="window._jchImgErr(this)" class="ff-zoomable" src="' + (window.resolveAssetUrl ? window.resolveAssetUrl(b.image || b.img || "") : (b.image || b.img || "")) + '" alt="' + b.name + '" data-lb-title="' + b.name + '" data-lb-badge="HAPPY MEAL BOX" data-lb-sub="Pokémon 30th Anniversary · ' + bs.toUpperCase() + '" data-lb-desc="' + b.desc + '" title="Tap to expand box photo">' +
        '<span class="pkbox-name">' + b.name + '</span>' +
        '<button type="button" class="pkbox-badge" aria-label="Toggle box status">' + bbadge + '</button>' +
      '</div>';
    };

    const makeSubTile = (key, title, thumbSrc, st, bodyHtml, openByDefault) =>
      '<div class="ff-subtile' + (openByDefault ? ' is-open' : '') + '" data-subtile="' + key + '">' +
        '<button type="button" class="ff-subtile-head" data-toggle-subtile="' + key + '">' +
          '<div class="ff-subtile-left">' +
            (thumbSrc ? '<img loading="eager" decoding="async" onerror="window._jchImgErr(this)" class="ff-subtile-banner" src="' + (window.resolveAssetUrl ? window.resolveAssetUrl(thumbSrc) : thumbSrc) + '" alt="' + title + '">' : '') +
            '<div class="ff-subtile-meta">' +
              '<div class="ff-subtile-title">' + title + (st.done ? '<span class="ff-subtile-complete">COLLECTION COMPLETE</span>' : '') + '</div>' +
              '<div class="ff-subtile-counts">Owned: ' + st.o + ' / ' + st.tot + ' &middot; Missing: ' + st.miss + ' &middot; Skipped: ' + st.sk + ' (' + st.pct + '%)</div>' +
              '<div class="ff-subtile-mini-prog"><i style="width:' + st.pct + '%;"></i></div>' +
            '</div>' +
          '</div>' +
          '<span class="ff-subtile-chev">' + (openByDefault ? '&#8250;' : '&#8250;') + '</span>' +
        '</button>' +
        '<div class="ff-subtile-body">' + bodyHtml + '</div>' +
      '</div>';

    const pkThumb  = (boxes[0] && (boxes[0].image || boxes[0].img)) || (toys[0] && (toys[0].image || toys[0].img)) || "";
    const holoTh   = (holoCards[0] && (holoCards[0].image || holoCards[0].img)) || "";
    const regTh    = (regCards[0] && (regCards[0].image || regCards[0].img)) || "";
    const toyTh    = (toys[0] && (toys[0].image || toys[0].img)) || "";

    return '<div class="ff-subtile-list">' +
      makeSubTile("pk30", "Pokémon 30th Anniversary (2026)", pkThumb, stAll,
        '<div class="ff-subtile-list">' +
          makeSubTile("pk30-holo", "Holo Cards (" + holoCards.length + ")", holoTh, stHolo, '<div class="m26-grid">' + holoCards.map(renderCard).join("") + '</div>', false) +
          makeSubTile("pk30-reg",  "Regular Cards (" + regCards.length + ")", regTh, stReg, '<div class="m26-grid">' + regCards.map(renderCard).join("") + '</div>', false) +
          makeSubTile("pk30-minitoys", "Mini Box Keychains (" + toys.length + " Toys)", toyTh, stToys, '<div class="pkbox-grid">' + toys.map(renderToy).join("") + '</div>', false) +
          makeSubTile("pk30-toys", "Full-Size Happy Meal Boxes (" + boxes.length + ")", pkThumb, stBox, '<div class="pkbox-grid">' + boxes.map(renderBox).join("") + '</div>', false) +
        '</div>',
        false
      ) +
    '</div>';
  };

  // === v0.0.46: Smooth 3D Card Tilt (-12deg to +12deg) & --mx/--my foil specular glare ===
  document.addEventListener("pointermove", (e) => {
    const card = e.target && e.target.closest ? e.target.closest(".poke-card[data-tilt]") : null;
    if (!card || !card.getBoundingClientRect) return;
    const r = card.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const px = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    const py = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
    card.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
    card.style.setProperty("--my", (py * 100).toFixed(1) + "%");
    card.style.setProperty("--ry", ((px - 0.5) * 24).toFixed(1) + "deg");
    card.style.setProperty("--rx", ((0.5 - py) * 24).toFixed(1) + "deg");
  });
  document.addEventListener("pointerleave", (e) => {
    const card = e.target && e.target.closest ? e.target.closest(".poke-card[data-tilt]") : null;
    if (!card) return;
    card.style.setProperty("--rx", "0deg");
    card.style.setProperty("--ry", "0deg");
    card.style.setProperty("--mx", "50%");
    card.style.setProperty("--my", "50%");
  }, true);

  // === v0.0.46: Apply .holo-confetti inside Stage 1/2 Lightbox when zooming a HOLO card ===


})();

// 4. Standalone Collabs Modules (white-studio-v42, collab-menus-v43, omit-empty-cats-v44, separate-collabs-v44b, inplace-toggle-v45b, collab-shelf-v46)
// Module: jch-white-studio-v42
(function () {
  "use strict";
  function _tagWhiteStudioThumbs() {
    const titleEl = document.getElementById("detailTitle");
    const t = titleEl ? titleEl.textContent.toLowerCase() : "";
    const isWhiteChain = t.indexOf("burger king") !== -1 || t.indexOf("mcdonald") !== -1;
    if (!isWhiteChain) return;
    document.querySelectorAll("#detailBody .ff-item-thumb").forEach(function (img) {
      if (img.closest && img.closest(".poke-card")) return; // keep M26 cards dark
      const txt = ((img.closest && img.closest(".ff-item-row, .ff-card, li")) ? img.closest(".ff-item-row, .ff-card, li").textContent : "").toLowerCase();
      if (txt.indexOf("snoopy") !== -1 || txt.indexOf("charlie brown") !== -1 || txt.indexOf("lucy") !== -1 ||
          txt.indexOf("sally brown") !== -1 || txt.indexOf("linus") !== -1 || txt.indexOf("uno") !== -1 || txt.indexOf("torchic box") !== -1) {
        img.classList.add("is-white-studio");
        img.style.background = "#ffffff";
      }
    });
  }
  /* v0.2.13: removed competing #detailBody MutationObserver */
})();

// Module: jch-collab-menus-v43
(function () {
  "use strict";
  function _organizeMcdonaldsCollabs() {
    const titleEl = document.getElementById("detailTitle");
    if (!titleEl || titleEl.textContent.toLowerCase().indexOf("mcdonald") === -1) return;
    const db = document.getElementById("detailBody");
    if (!db) return;
    const topList = db.querySelector(":scope > .ff-subtile-list");
    if (!topList) return;

    // 1. Scan ALL .ff-subtile nodes inside #detailBody (not just the first .ff-subtile-list!)
    const allTiles = Array.prototype.slice.call(db.querySelectorAll(".ff-subtile"));
    let pokemonTile = db.querySelector('[data-subtile="pk30"]');
    let prevTile = db.querySelector('[data-subtile="prev-mcdonalds"]');
    let unoTile = null;
    let homeAloneTile = db.querySelector('[data-collab-key="mcd-home-alone"]');

    allTiles.forEach(function (t) {
      const subAttr = (t.getAttribute("data-subtile") || "").toLowerCase();
      const head = t.querySelector(":scope > .ff-subtile-head");
      const txt = (head ? head.textContent : t.textContent).toLowerCase();
      if (!pokemonTile && (subAttr === "pk30" || txt.indexOf("pokémon 30th") !== -1 || txt.indexOf("pokemon 30th") !== -1)) pokemonTile = t;
      else if (!prevTile && (subAttr === "prev-mcdonalds" || txt.indexOf("previous 2026") !== -1 || txt.indexOf("previous collab") !== -1)) prevTile = t;
      else if (!homeAloneTile && txt.indexOf("home alone") !== -1) homeAloneTile = t;
      else if (!unoTile && txt.indexOf("uno") !== -1) unoTile = t;
    });

    // 2. If Home Alone isn't yet a separate top-level tile, pull its items into a dedicated Home Alone tile
    if (!homeAloneTile && unoTile) {
      const homeRows = [];
      unoTile.querySelectorAll(".ff-owned-item, .ff-item-row, li").forEach(function (row) {
        const rt = (row.textContent || "").toLowerCase();
        if (rt.indexOf("home alone") !== -1 || rt.indexOf("little nero") !== -1 ||
            rt.indexOf("lovely cheese pizza") !== -1 || rt.indexOf("everything sundae") !== -1 ||
            rt.indexOf("mcshaker") !== -1) {
          homeRows.push(row);
        }
      });
      if (homeRows.length > 0) {
        homeAloneTile = document.createElement("div");
        homeAloneTile.className = "ff-subtile is-collapsed";
        homeAloneTile.setAttribute("data-collab-key", "mcd-home-alone");
        const headBtn = document.createElement("button");
        headBtn.type = "button";
        headBtn.className = "ff-subtile-head";
        headBtn.innerHTML =
          '<div style="display:flex;flex-direction:column;gap:3px;min-width:0;flex:1;">' +
            '<span class="ff-subtile-title">Home Alone Adult Meal</span>' +
            '<span class="ff-subtile-meta">Active Holiday &bull; ' + homeRows.length + ' items</span>' +
          '</div>' +
          '<span class="ff-subtile-chev">&#8250;</span>';
        const body = document.createElement("div");
        body.className = "ff-subtile-body";
        const innerList = document.createElement("div");
        innerList.className = "ff-subtile-list";
        const subFolder = document.createElement("div");
        subFolder.className = "ff-subtile is-collapsed";
        const sfHead = document.createElement("button");
        sfHead.type = "button";
        sfHead.className = "ff-subtile-head";
        sfHead.innerHTML =
          '<span class="ff-subtile-title">Home Alone Items (' + homeRows.length + ')</span>' +
          '<span class="ff-subtile-chev">&#8250;</span>';
        const sfBody = document.createElement("div");
        sfBody.className = "ff-subtile-body";
        homeRows.forEach(function (r) { sfBody.appendChild(r); });
        subFolder.appendChild(sfHead);
        subFolder.appendChild(sfBody);
        innerList.appendChild(subFolder);
        body.appendChild(innerList);
        homeAloneTile.appendChild(headBtn);
        homeAloneTile.appendChild(body);
        topList.insertBefore(homeAloneTile, prevTile || null);
      }
    }

    // 3. Move Pokémon 30th Anniversary tile INSIDE Previous 2026 Collabs (preserving all nested sub-folders & localStorage!)
    if (prevTile && !prevTile.getAttribute("data-folder-id")) {
      prevTile.setAttribute("data-folder-id", "prev-mcdonalds");
    }
    if (pokemonTile && prevTile && !prevTile.contains(pokemonTile)) {
      let prevBody = prevTile.querySelector(":scope > .ff-subtile-body");
      if (!prevBody) {
        prevBody = document.createElement("div");
        prevBody.className = "ff-subtile-body";
        prevTile.appendChild(prevBody);
      }
      let prevInner = prevBody.querySelector(":scope > .ff-subtile-list");
      if (!prevInner) {
        prevInner = document.createElement("div");
        prevInner.className = "ff-subtile-list";
        prevBody.insertBefore(prevInner, prevBody.firstChild);
      }
      prevTile.setAttribute("data-folder-id", "prev-mcdonalds");
      pokemonTile.setAttribute("data-folder-id", "pk30");
      pokemonTile.classList.add("is-collapsed");
      pokemonTile.querySelectorAll(".ff-subtile").forEach(function (st) {
        st.classList.add("is-collapsed");
        const ch = st.querySelector(".ff-subtile-chev");
        if (ch) ch.innerHTML = "&#8250;";
      });
      const _oldPkParent = pokemonTile.parentNode;
      if (_oldPkParent && _oldPkParent.removeChild) _oldPkParent.removeChild(pokemonTile);
      if (_oldPkParent && _oldPkParent !== topList && _oldPkParent.classList && _oldPkParent.classList.contains("ff-subtile-list") && !_oldPkParent.children.length && _oldPkParent.parentNode) {
        _oldPkParent.parentNode.removeChild(_oldPkParent);
      }
      prevInner.insertBefore(pokemonTile, prevInner.firstChild);
      // v0.2.13: Remove any stray/duplicate pk30 tile outside prev-mcdonalds
      db.querySelectorAll('[data-subtile="pk30"], [data-folder-id="pk30"], [data-folder-id="pokemon"]').forEach(function (dup) {
        if (dup !== pokemonTile && !prevTile.contains(dup) && dup.parentNode) {
          dup.parentNode.removeChild(dup);
        }
      });
      // Update Previous 2026 Collabs label badge cleanly
      const pm = prevTile.querySelector(".ff-subtile-meta");
      if (pm && pm.textContent.toLowerCase().indexOf("pokémon") === -1) {
        pm.textContent = pm.textContent.trim() + " · Includes Pokémon 30th Anniversary";
      }
    }

    // Ensure every top-level tile & nested folder starts collapsed (▸)
    topList.querySelectorAll(".ff-subtile").forEach(function (st) {
      st.classList.add("is-collapsed");
      const ch = st.querySelector(":scope > .ff-subtile-head .ff-subtile-chev");
      if (ch) ch.innerHTML = "&#8250;";
    });
    topList.setAttribute("data-v43-organized", "1");
  }

  const db = document.getElementById("detailBody");
  if (db) {
    /* v0.2.13: removed competing #detailBody MutationObserver */
  }
  window._organizeMcdonaldsCollabsV43 = _organizeMcdonaldsCollabs;
})();

// Module: jch-omit-empty-cats-v44
(function () {
  "use strict";
  function _pruneEmptyFoldersV44(root) {
    const scope = root || document.getElementById("detailBody");
    if (!scope) return 0;
    let removed = 0;
    scope.querySelectorAll(".ff-cat-card").forEach(function (card) {
      const txt = (card.textContent || "").toLowerCase();
      const hasItems = card.querySelectorAll(".ff-owned-item, .ff-item-row, .poke-card, .m26-toy-card, .pkbox-card, .m26-card, .ff-owned-list > *, li").length > 0;
      const titleEl = card.querySelector(".ff-subtile-title");
      const titleTxt = (titleEl ? titleEl.textContent : "").toLowerCase();
      // Never strip Toys / Mini Box Keychains / Cards / Boxes folders unless explicitly empty/none announced
      const isProtected = titleTxt.indexOf("toy") !== -1 || titleTxt.indexOf("keychain") !== -1 || titleTxt.indexOf("card") !== -1 || titleTxt.indexOf("box") !== -1;
      if (txt.indexOf("none announced for this promo") !== -1 || (!hasItems && !isProtected)) {
        if (card.parentNode) card.parentNode.removeChild(card);
        removed++;
      }
    });
    return removed;
  }
  const db = document.getElementById("detailBody");
  if (db) {
    /* v0.2.13: removed competing #detailBody MutationObserver */
  }
  window._pruneEmptyFoldersV44 = _pruneEmptyFoldersV44;
})();

// Module: jch-separate-collabs-v44b
(function () {
  "use strict";
  const HOME_ALONE_DATA = window.HOME_ALONE_DATA;

  function _ensureHomeAloneSeparateTile() {
    const titleEl = document.getElementById("detailTitle");
    if (!titleEl || titleEl.textContent.toLowerCase().indexOf("mcdonald") === -1) return;
    const db = document.getElementById("detailBody");
    if (!db) return;
    const topList = db.querySelector(":scope > .ff-subtile-list");
    if (!topList || topList.querySelector('[data-collab-key="mcd-home-alone"]')) return;

    const prevTile = Array.prototype.slice.call(topList.children).find(function (el) {
      const t = (el.textContent || "").toLowerCase();
      return el.classList && el.classList.contains("ff-subtile") && t.indexOf("previous") !== -1;
    });

    const haTile = document.createElement("div");
    haTile.className = "ff-subtile is-collapsed";
    haTile.setAttribute("data-collab-key", "mcd-home-alone");
    const totalCount = HOME_ALONE_DATA.reduce(function (s, g) { return s + g.items.length; }, 0);
    const ownedKey = window.JCH_STORAGE_KEY_OWNED || "jch_collab_owned_v28";
    const ownedMap = (typeof loadJSON === "function")
      ? (loadJSON(ownedKey, {}) || {})
      : (function () { try { return JSON.parse(localStorage.getItem(ownedKey) || "{}") || {}; } catch (_) { return {}; } })();
    const _esc = function (s) {
      return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    };

    let catsHtml = "";
    HOME_ALONE_DATA.forEach(function (group) {
      if (!group || !Array.isArray(group.items) || !group.items.length) return;
      const slug = String(group.cat || "items").toLowerCase().replace(/[^a-z0-9]+/g, "-");
      const rows = group.items.map(function (it, idx) {
        const key = "mcd-home-alone::" + group.cat + "::" + idx;
        const st = ownedMap[key] === "owned" || ownedMap[key] === true ? "owned" : (ownedMap[key] === "skip" ? "skip" : "need");
        const badge = st === "owned" ? "&#10003; OWNED" : (st === "skip" ? "SKIP" : "NEED");
        const badgePlain = st === "owned" ? "OWNED" : (st === "skip" ? "SKIP" : "NEED");
        const cls = st === "owned" ? " is-owned" : (st === "skip" ? " is-skip" : "");
        const title = (typeof it === "object" && it) ? String(it.title || it.name || "") : String(it || "");
        const sub = (typeof it === "object" && it && it.sub) ? String(it.sub) : group.cat;
        const desc = (typeof it === "object" && it && it.desc) ? String(it.desc) : (title + " — Home Alone Adult Meal (McDonald's).");
        const imgRaw = (typeof it === "object" && it) ? String(it.img || it.image || "") : "";
        const imgUrl = imgRaw ? (window.resolveAssetUrl ? window.resolveAssetUrl(imgRaw) : imgRaw) : "";
        const _haImg = imgUrl
          ? '<img class="ff-item-thumb ff-zoomable is-white-studio" style="background:#ffffff;" loading="eager" decoding="async" onerror="window._jchImgErr(this)" src="' + _esc(imgUrl) + '" alt="' + _esc(title) + '" data-lb-title="' + _esc(title) + '" data-lb-badge="' + _esc(group.cat) + '" data-lb-sub="' + _esc("Home Alone · " + badgePlain + " · " + sub) + '" data-lb-desc="' + _esc(desc) + '" title="Tap to expand photo">'
          : "";
        return '<div class="ff-owned-item' + cls + '" data-owned-key="' + _esc(key) + '" data-owned-chain="mcd-home-alone">' +
          _haImg +
          '<span class="ff-item-text">' + _esc(title) + '</span>' +
          '<button type="button" class="ff-owned-badge" aria-label="Toggle item status">' + badge + '</button>' +
        '</div>';
      }).join("");
      catsHtml += '<div class="ff-cat-card ff-subtile is-collapsed" data-folder-id="ha-' + slug + '">' +
        '<button type="button" class="ff-cat-head-btn" data-toggle-cat="1">' +
          '<span class="ff-subtile-title" style="font-size:0.86rem;">' + _esc(group.cat) + ' (' + group.items.length + ')</span>' +
          '<span class="ff-subtile-chev">&#8250;</span>' +
        '</button>' +
        '<div class="ff-subtile-body"><div class="ff-owned-list">' + rows + '</div></div>' +
      '</div>';
    });

    haTile.innerHTML =
      '<button type="button" class="ff-subtile-head">' +
        '<img loading="eager" decoding="async" class="ff-subtile-banner" src="assets/images/collabs/collab-66.jpg" alt="Home Alone Adult Meal">' +
        '<div style="display:flex;flex-direction:column;gap:3px;min-width:0;flex:1;">' +
          '<span class="ff-subtile-title">Home Alone Adult Meal</span>' +
          '<span class="ff-subtile-meta">Active Holiday &bull; ' + totalCount + ' items (Boxes, Socks &amp; Menu)</span>' +
        '</div>' +
        '<span class="ff-subtile-chev">&#8250;</span>' +
      '</button>' +
      '<div class="ff-subtile-body"><div class="ff-subtile-list">' + catsHtml + '</div></div>';

    topList.insertBefore(haTile, prevTile || null);
  }

  const db = document.getElementById("detailBody");
  if (db) {
    /* v0.2.13: removed competing #detailBody MutationObserver */
  }
  window._ensureHomeAloneSeparateTile = _ensureHomeAloneSeparateTile;
  window._HOME_ALONE_DATA_V44B = HOME_ALONE_DATA;
})();

// Module: jch-drilldown-v45
// Replaced in v0.0.53 by Pattern A folderPath navigator


// Module: jch-inplace-toggle-v45b
(function () {
  "use strict";
  const OWNED_KEY = (typeof STORAGE_KEY_OWNED !== "undefined" && STORAGE_KEY_OWNED) ? STORAGE_KEY_OWNED : "jch_collab_owned_v28";

  function _readMap() {
    try { return JSON.parse(localStorage.getItem(OWNED_KEY) || "{}") || {}; } catch (_) { return {}; }
  }
  function _writeMap(m) {
    try { localStorage.setItem(OWNED_KEY, JSON.stringify(m)); } catch (_) {}
  }
  function _normState(raw) {
    if (raw === true || raw === "owned") return "owned";
    if (raw === "skip") return "skip";
    return "need";
  }
  function _nextState(cur) {
    if (cur === "need") return "owned";
    if (cur === "owned") return "skip";
    return "need";
  }
  function _applyVisual(itemEl, btnEl, st) {
    itemEl.classList.remove("is-owned", "is-skip", "is-need");
    btnEl.classList.remove("is-owned", "is-skip", "is-need");
    itemEl.classList.add("is-" + st);
    btnEl.classList.add("is-" + st);
    if (st === "owned") {
      btnEl.innerHTML = "&#10003; OWNED";
      btnEl.setAttribute("aria-pressed", "true");
    } else if (st === "skip") {
      btnEl.innerHTML = "SKIP";
      btnEl.setAttribute("aria-pressed", "mixed");
    } else {
      btnEl.innerHTML = "NEED";
      btnEl.setAttribute("aria-pressed", "false");
    }
  }
  function _updateParentStats(itemEl) {
    const db = document.getElementById("detailBody");
    let cur = itemEl && itemEl.closest ? itemEl.closest(".ff-cat-card, .ff-subtile") : null;
    while (cur && cur !== db) {
      const rws = cur.querySelectorAll(".ff-owned-item, .m26-card, .pkbox-card, .pktoy-card");
      if (rws.length) {
        let o = 0, sk = 0;
        rws.forEach(function (r) { if (r.classList.contains("is-owned")) o++; else if (r.classList.contains("is-skip")) sk++; });
        const m = Math.max(0, rws.length - o - sk);
        const pc = Math.round((o / rws.length) * 100);
        const cntEl = cur.querySelector(":scope > .ff-subtile-head .ff-subtile-counts, :scope > .ff-cat-head-btn .ff-subtile-counts");
        if (cntEl) cntEl.innerHTML = "Owned: " + o + "/" + rws.length + " &middot; Missing: " + m + " &middot; Skipped: " + sk + " (" + pc + "%)";
        const fl = cur.querySelector(":scope > .ff-subtile-head .ff-subtile-fill, :scope > .ff-cat-head-btn .ff-subtile-fill");
        if (fl) fl.style.width = pc + "%";
        const mf = cur.querySelector(":scope > .ff-subtile-head .ff-subtile-mini-prog > i, :scope > .ff-cat-head-btn .ff-subtile-mini-prog > i");
        if (mf) mf.style.width = pc + "%";
        const tEl = cur.querySelector(":scope > .ff-subtile-head .ff-subtile-title, :scope > .ff-cat-head-btn .ff-subtile-title");
        if (tEl) {
          const exDone = tEl.querySelector(".ff-subtile-complete");
          if (m === 0 && o > 0) {
            if (!exDone) {
              const sp = document.createElement("span");
              sp.className = "ff-subtile-complete";
              sp.textContent = "COLLECTION COMPLETE";
              tEl.appendChild(sp);
            }
          } else if (exDone && exDone.parentNode) {
            exDone.parentNode.removeChild(exDone);
          }
        }
      }
      cur = cur.parentElement ? cur.parentElement.closest(".ff-subtile") : null;
    }
    const card = itemEl && itemEl.closest ? itemEl.closest(".ff-cat-card, .ff-subtile") : null;
    if (!card) return;
    const rows = card.querySelectorAll(".ff-owned-item, .m26-card, .pkbox-card, .pktoy-card");
    const tot = rows.length;
    if (!tot) return;
    let owned = 0, skip = 0;
    rows.forEach(function (r) {
      if (r.classList.contains("is-owned")) owned++;
      else if (r.classList.contains("is-skip")) skip++;
    });
    const miss = Math.max(0, tot - owned - skip);
    const pct = Math.round((owned / tot) * 100);
    const counts = card.querySelector(".ff-subtile-counts");
    if (counts) {
      counts.innerHTML = "Owned: " + owned + "/" + tot + " &middot; Missing: " + miss + " &middot; Skipped: " + skip + " (" + pct + "%)";
    }
    const fill = card.querySelector(".ff-subtile-fill");
    if (fill) fill.style.width = pct + "%";
    const miniFill = card.querySelector(".ff-subtile-mini-prog > i");
    if (miniFill) miniFill.style.width = pct + "%";
    const title = card.querySelector(".ff-subtile-title");
    if (title) {
      const existingDone = title.querySelector(".ff-subtile-complete");
      if (miss === 0 && owned > 0) {
        if (!existingDone) {
          const sp = document.createElement("span");
          sp.className = "ff-subtile-complete";
          sp.textContent = "COLLECTION COMPLETE";
          title.appendChild(sp);
        }
      } else if (existingDone && existingDone.parentNode) {
        existingDone.parentNode.removeChild(existingDone);
      }
    }
  }

  function _toggleInPlace(btnEl) {
    const itemEl = btnEl && btnEl.closest ? btnEl.closest(".ff-owned-item") : null;
    if (!itemEl) return null;
    const key = itemEl.getAttribute("data-owned-key");
    if (!key) return null;
    const map = _readMap();
    const cur = _normState(map[key]);
    const nxt = _nextState(cur);
    map[key] = nxt;
    _writeMap(map);
    _applyVisual(itemEl, btnEl, nxt);
    _updateParentStats(itemEl);
    // Sync top-level showcase/m26 COLLECTION COMPLETE banners immediately in-place
    try {
      const db = document.getElementById("detailBody");
      if (db) {
        const allRows = db.querySelectorAll(".ff-owned-item");
        if (allRows.length) {
          let totO = 0, totS = 0;
          allRows.forEach(function (r) { if (r.classList.contains("is-owned")) totO++; else if (r.classList.contains("is-skip")) totS++; });
          const totM = Math.max(0, allRows.length - totO - totS);
          const meta = db.querySelector(".ff-showcase-meta");
          if (meta) {
            let pill = meta.querySelector(".ff-complete-pill");
            if (totM === 0 && totO > 0) {
              if (!pill) {
                pill = document.createElement("span");
                pill.className = "ff-complete-pill";
                pill.innerHTML = "&#9733; COLLECTION COMPLETE";
                const cc = meta.querySelector(".ff-coll-count");
                if (cc && cc.nextSibling) meta.insertBefore(pill, cc.nextSibling);
                else meta.appendChild(pill);
              }
            } else if (pill && pill.parentNode) {
              pill.parentNode.removeChild(pill);
            }
          }
        }
        const m26Head = db.querySelector(".m26-section .m26-head");
        if (m26Head) {
          const mRows = db.querySelectorAll(".m26-card, .pkbox-card, .pktoy-card");
          let mo = 0, ms = 0;
          mRows.forEach(function (r) { if (r.classList.contains("is-owned")) mo++; else if (r.classList.contains("is-skip")) ms++; });
          const mm = Math.max(0, mRows.length - mo - ms);
          let bnr = m26Head.querySelector(".m26-complete-banner");
          if (mRows.length && mm === 0 && mo > 0) {
            if (!bnr) {
              bnr = document.createElement("div");
              bnr.className = "m26-complete-banner";
              bnr.textContent = "COLLECTION COMPLETE";
              const top = m26Head.querySelector(".m26-head-top");
              if (top && top.nextSibling) m26Head.insertBefore(bnr, top.nextSibling);
              else m26Head.appendChild(bnr);
            }
          } else if (bnr && bnr.parentNode) {
            bnr.parentNode.removeChild(bnr);
          }
        }
      }
    } catch (_) {}
    if (window._jchCollabShelfV46 && typeof window._jchCollabShelfV46.refresh === "function") {
      try { window._jchCollabShelfV46.refresh(); } catch (_) {}
    }
    if (typeof window._jchInstantShelfSlotV53 === "function") window._jchInstantShelfSlotV53(itemEl);
    return nxt;
  }

  document.addEventListener("click", function (e) {
    const btn = e.target && e.target.closest ? e.target.closest("#detailBody .ff-owned-badge") : null;
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    if (typeof e.stopImmediatePropagation === "function") e.stopImmediatePropagation();
    _toggleInPlace(btn);
  }, true);

  window._jchUpdateParentStatsV54 = _updateParentStats;
  window._jchToggleBadgeInPlaceV45B = _toggleInPlace;
})();

// Module: jch-collab-shelf-v46
(function () {
  "use strict";
  const SHELF_ID = "jchCollabShelf";
  const OWNED_KEY = (typeof STORAGE_KEY_OWNED !== "undefined" && STORAGE_KEY_OWNED) ? STORAGE_KEY_OWNED : "jch_collab_owned_v28";

  function _getOwnedMap() {
    try { return JSON.parse(localStorage.getItem(OWNED_KEY) || "{}") || {}; } catch (_) { return {}; }
  }
  function _normStatus(raw) {
    if (raw === true || raw === "owned") return "owned";
    if (raw === "skip") return "skip";
    return "need";
  }

  function _collectShelfItems(collabTile) {
    const ownedMap = _getOwnedMap();
    const items = [];
    const seen = new Set();

    collabTile.querySelectorAll(".ff-owned-item, .m26-card, .pkbox-card").forEach(function (row) {
      const key = (typeof window._jchGetShelfKeyV53 === "function")
        ? window._jchGetShelfKeyV53(row)
        : (row.getAttribute("data-owned-key") ||
           (row.getAttribute("data-m26-num") ? "m26-card::" + row.getAttribute("data-m26-num") : "") ||
           (row.getAttribute("data-pktoy-id") ? "pktoy::" + row.getAttribute("data-pktoy-id") : "") ||
           (row.getAttribute("data-pkbox-id") ? "pkbox::" + row.getAttribute("data-pkbox-id") : ""));
      if (!key || seen.has(key)) return;
      // v0.0.59: Strictly exclude food/menu items & dipping sauces from ALL Display Shelves
      const _rowTxt = (row.textContent || "").toLowerCase();
      const _catTxt = (row.closest(".ff-cat-card")?.querySelector(".ff-subtile-title")?.textContent || "").toLowerCase();
      const _rowShelfCat = (row.getAttribute("data-shelf-cat") || "").toLowerCase();
      const _isFood = _rowShelfCat === "menu" || _catTxt.indexOf("menu") !== -1 || _catTxt.indexOf("food") !== -1 ||
        /\b(sauce|fries|nuggets|whopper|pie|mcflurry|tacos)\b/.test(_rowTxt);
      if (_isFood) return;
      seen.add(key);

      const img = row.querySelector("img");
      const textEl = row.querySelector(".ff-item-text, .m26-cname, .pkbox-name");
      const label = (textEl && textEl.textContent ? textEl.textContent.trim() : "") ||
        (img && img.getAttribute("alt") ? img.getAttribute("alt") : "Item");
      let st = _normStatus(ownedMap[key]);
      try {
        if (row.classList.contains("m26-card") && typeof window._jchGetM26State === "function") {
          const _mNum = row.getAttribute("data-m26-num") || row.getAttribute("data-card-num") || "";
          const _mMap = window._jchGetM26State() || {};
          if (_mNum && _mMap[_mNum]) st = _normStatus(_mMap[_mNum]);
        } else if (row.getAttribute("data-pkbox-id") && typeof window._jchGetPkBoxMap === "function") {
          const _bId = row.getAttribute("data-pkbox-id");
          const _bMap = window._jchGetPkBoxMap() || {};
          if (_bId && _bMap[_bId]) st = _normStatus(_bMap[_bId]);
        } else if (row.getAttribute("data-pktoy-id") && typeof window._jchGetPkToyMap === "function") {
          const _tId = row.getAttribute("data-pktoy-id");
          const _tMap = window._jchGetPkToyMap() || {};
          if (_tId && _tMap[_tId]) st = _normStatus(_tMap[_tId]);
        }
      } catch (_) {}
      if (row.classList.contains("is-owned")) st = "owned";
      else if (row.classList.contains("is-skip")) st = "skip";
      const isHolo = !!(row.classList.contains("holo-confetti") || (row.closest && row.closest(".holo-confetti")));
      const isWhite = !!(img && img.classList.contains("is-white-studio"));
      let shelfCat = row.getAttribute("data-shelf-cat") || "";
      if (!shelfCat) {
        if (row.classList.contains("m26-card")) shelfCat = "cards";
        else if (row.getAttribute("data-pkbox-id")) shelfCat = "boxes";
        else if (row.getAttribute("data-pktoy-id")) shelfCat = "toys";
        else {
          const ct = ((row.getAttribute("data-owned-key") || "") + " " + (row.closest(".ff-cat-card")?.textContent || "")).toLowerCase();
          if (ct.indexOf("card") !== -1 || ct.indexOf("uno") !== -1) shelfCat = "cards";
          else if (ct.indexOf("box") !== -1) shelfCat = "boxes";
          else if (ct.indexOf("merch") !== -1 || ct.indexOf("beanie") !== -1 || ct.indexOf("sock") !== -1) shelfCat = "merch";
          else if (ct.indexOf("menu") !== -1 || ct.indexOf("food") !== -1) shelfCat = "menu";
          else shelfCat = "toys";
        }
        row.setAttribute("data-shelf-cat", shelfCat);
      }
      items.push({
        key: key,
        cat: shelfCat,
        label: label,
        src: img ? (img.getAttribute("src") || "") : "",
        lbTitle: img ? (img.getAttribute("data-lb-title") || label) : label,
        lbBadge: img ? (img.getAttribute("data-lb-badge") || "Master Shelf") : "Master Shelf",
        lbDesc: img ? (img.getAttribute("data-lb-desc") || label) : label,
        status: st,
        isHolo: isHolo,
        isWhite: isWhite
      });
    });

    return items;
  }

  function _openShelfLightbox(it) {
    if (!it || !it.src) return;
    if (typeof window._jchOpenLightbox === "function") {
      window._jchOpenLightbox(
        it.src,
        it.lbTitle || it.label,
        it.lbBadge || "Master Shelf",
        String(it.status || "need").toUpperCase(),
        it.lbDesc || it.label
      );
      return;
    }
    const lb = document.getElementById("ffImgLightbox");
    const img = document.getElementById("ffLbImg");
    const title = document.getElementById("ffLbTitle");
    const badge = document.getElementById("ffLbBadge");
    const sub = document.getElementById("ffLbSub");
    const desc = document.getElementById("ffLbDesc");
    if (!lb || !img) return;
    img.src = it.src;
    if (title) title.textContent = it.lbTitle || it.label;
    if (badge) badge.textContent = it.lbBadge || "Master Shelf";
    if (sub) sub.textContent = String(it.status || "need").toUpperCase();
    if (desc) desc.textContent = it.lbDesc || it.label;
    lb.classList.add("is-open");
  }

  function _renderCollabShelf(collabTile) {
    if (!collabTile) return null;
    // Remove ALL existing shelves across #detailBody so ONLY ONE Master Shelf ever appears
    const scopeDb = document.getElementById("detailBody") || collabTile;
    scopeDb.querySelectorAll(".jch-collab-shelf, #" + SHELF_ID).forEach(function (el) {
      if (el.parentNode) el.parentNode.removeChild(el);
    });

    const items = _collectShelfItems(collabTile);
    if (!items.length) return null;

    let owned = 0, skip = 0;
    items.forEach(function (it) {
      if (it.status === "owned") owned++;
      else if (it.status === "skip") skip++;
    });
    const tot = items.length;
    const miss = Math.max(0, tot - owned - skip);

    const shelf = document.createElement("div");
    shelf.id = SHELF_ID;
    shelf.className = "jch-collab-shelf";
    shelf.setAttribute("data-shelf-count", String(tot));

    const head = document.createElement("div");
    head.className = "jch-shelf-head";
    const _isSubShelf = !!(collabTile.classList && (collabTile.classList.contains("ff-cat-card") || (collabTile.parentElement && collabTile.parentElement.closest && collabTile.parentElement.closest(".ff-subtile-body .ff-subtile"))));
    const _shelfHeading = _isSubShelf ? "Display Shelf" : "Master Display Shelf";
    head.innerHTML =
      '<span>' + _shelfHeading + '</span>' +
      '<span class="jch-shelf-stats">Owned ' + owned + '/' + tot + ' &middot; Need ' + miss + ' &middot; Skip ' + skip + '</span>';
    shelf.appendChild(head);

    const rowsWrap = document.createElement("div");
    rowsWrap.className = "jch-shelf-rows";

    // v0.0.57: Group by category order (cards -> spacer -> boxes -> spacer -> toys -> spacer -> merch -> menu), zero text headers
    const _catOrder = ["cards", "toys", "boxes", "merch"];
    const _groups = _catOrder.map(function (c) {
      return items.filter(function (it) { return (it.cat || "toys") === c; });
    }).filter(function (g) { return g.length > 0; });

    _groups.forEach(function (slice, gIdx) {
      if (gIdx > 0) {
        const sp = document.createElement("div");
        sp.className = "jch-shelf-spacer";
        sp.setAttribute("aria-hidden", "true");
        rowsWrap.appendChild(sp);
      }
      const tier = document.createElement("div");
      tier.className = "jch-shelf-tier";
      slice.forEach(function (it) {
        const slot = document.createElement("div");
        slot.className = "jch-shelf-slot is-" + it.status +
          (it.isHolo ? " holo-confetti" : "") +
          (it.isWhite ? " is-white-studio" : "");
        slot.setAttribute("data-shelf-key", it.key);
        slot.setAttribute("title", it.label + " (" + it.status.toUpperCase() + ")");
        if (it.src) {
          const im = document.createElement("img");
          im.loading = "eager";
          im.decoding = "async";
          im.width = 48;
          im.height = 48;
          im.src = (typeof window.resolveAssetUrl === "function") ? window.resolveAssetUrl(it.src) : it.src;
          im.alt = it.label;
          im.onerror = function () {
            if (typeof window._jchImgErr === "function") {
              window._jchImgErr(im);
              return;
            }
            const fbErr = document.createElement("div");
            fbErr.className = "jch-shelf-slot-fallback";
            fbErr.textContent = (it.label || "ITEM").slice(0, 18);
            if (im.parentNode) im.parentNode.replaceChild(fbErr, im);
          };
          slot.appendChild(im);
        } else {
          const fb = document.createElement("div");
          fb.className = "jch-shelf-slot-fallback";
          fb.textContent = it.label.slice(0, 18);
          slot.appendChild(fb);
        }
        const dot = document.createElement("span");
        dot.className = "jch-shelf-dot";
        slot.appendChild(dot);

        slot.addEventListener("click", function (ev) {
          ev.preventDefault();
          ev.stopPropagation();
          _openShelfLightbox(it);
        });
        tier.appendChild(slot);
      });
      rowsWrap.appendChild(tier);
    });

    shelf.appendChild(rowsWrap);
    const body = collabTile.querySelector(":scope > .ff-subtile-body") || collabTile;
    body.insertBefore(shelf, body.firstChild);
    return shelf;
  }

  function _refreshActiveShelf() {
    const actives = document.querySelectorAll("#detailBody .ff-subtile.is-folder-active");
    if (!actives.length) return;
    actives.forEach(function (tile) {
      if (tile.querySelectorAll(".ff-owned-item, .m26-card, .pkbox-card").length) _renderCollabShelf(tile);
    });
  }

  window._jchCollabShelfV46 = {
    render: _renderCollabShelf,
    refresh: _refreshActiveShelf,
    collect: _collectShelfItems
  };
})();


// 5. Pattern A Single-Source-of-Truth Folder Navigation (folderPath) & Instant Shelf
/* === v0.2.13 BETA: Pattern A Single-Source-of-Truth Folder Navigation (folderPath) & Instant Shelf === */
(function () {
  "use strict";

  // ------------------------------------------------------------------
  // 1. SINGLE-SOURCE-OF-TRUTH STATE (Pattern A: Breadcrumb Array)
  //    e.g. [] -> ['mcdonalds'] -> ['mcdonalds', 'pokemon'] -> ['mcdonalds', 'pokemon', 'cards']
  // ------------------------------------------------------------------
  let folderPath = [];

  function _slugify(str) {
    return String(str || "")
      .toLowerCase()
      .replace(/['’]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  function _getFolderId(tile) {
    if (!tile || !tile.getAttribute) return "";
    const explicit = tile.getAttribute("data-folder-id")
      || tile.getAttribute("data-subtile")
      || tile.getAttribute("data-collab-key");
    if (explicit) return _slugify(explicit);
    const head = tile.querySelector ? tile.querySelector(":scope > .ff-subtile-head, :scope > .ff-cat-head-btn") : null;
    if (head) {
      const toggleKey = head.getAttribute("data-toggle-subtile");
      if (toggleKey) return _slugify(toggleKey);
    }
    const titleEl = tile.querySelector
      ? tile.querySelector(":scope > .ff-subtile-head .ff-subtile-title, :scope > .ff-cat-head-btn .ff-subtile-title")
      : null;
    return _slugify(titleEl ? titleEl.textContent : "folder");
  }

  function _getFolderTitle(tile, fallbackId) {
    if (tile && tile.querySelector) {
      const titleEl = tile.querySelector(":scope > .ff-subtile-head .ff-subtile-title, :scope > .ff-cat-head-btn .ff-subtile-title");
      if (titleEl && titleEl.textContent) {
        return titleEl.textContent.trim().replace(/\s+COLLECTION COMPLETE.*$/i, "");
      }
    }
    const _fid = String(fallbackId || "").toLowerCase();
    if (_fid === "pk30" || _fid === "pokemon") return "Pokémon 30th Anniversary (2026)";
    return String(fallbackId || "Folder").replace(/-/g, " ").replace(/\b\w/g, function (c) { return c.toUpperCase(); });
  }

  function _playBackChime() {
    try {
      if (document.body && document.body.classList && document.body.classList.contains("theme-007")) {
        if (typeof playSfx === "function") { playSfx("back"); return; }
      }
      if (typeof playSfx === "function") playSfx("tick");
    } catch (_) {}
  }

  function _escapeHtml(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  // Locate the DOM tile for the current folderPath tip (walking ancestors when available)
  function _resolveActiveTile(db) {
    if (!db || !folderPath.length) return null;
    const allTiles = Array.prototype.slice.call(db.querySelectorAll(".ff-subtile"));
    let currentScope = db;
    let matched = null;
    for (let i = 0; i < folderPath.length; i++) {
      const targetId = folderPath[i];
      const candidates = i === 0
        ? allTiles
        : Array.prototype.slice.call(currentScope.querySelectorAll(".ff-subtile"));
      const found = candidates.find(function (t) {
        const fid = _getFolderId(t);
        if (fid === targetId) return true;
        if ((targetId === "pk30" || targetId === "pokemon") && (t.getAttribute("data-subtile") === "pk30" || t.getAttribute("data-folder-id") === "pk30" || t.getAttribute("data-folder-id") === "pokemon")) return true;
        return false;
      }) || allTiles.find(function (t) {
        return (targetId === "pk30" || targetId === "pokemon") && (t.getAttribute("data-subtile") === "pk30" || t.getAttribute("data-folder-id") === "pk30");
      }) || null;
      if (found) {
        matched = found;
        currentScope = found;
      }
    }
    return matched;
  }

  // ------------------------------------------------------------------
  // 2. NAVIGATION ACTIONS (Strict Pattern A)
  // ------------------------------------------------------------------
  function openFolder(folderId) {
    const id = _slugify(folderId);
    if (!id) return folderPath.slice();
    if (folderPath[folderPath.length - 1] !== id) {
      folderPath = folderPath.concat([id]);
    }
    renderFolderView(true);
    return folderPath.slice();
  }

  function backFolder() {
    if (!folderPath.length) return false;
    folderPath = folderPath.slice(0, -1); // strictly pops 1 level
    _playBackChime();
    renderFolderView(true);
    return true;
  }

  function homeFolder() {
    folderPath = []; // collapses straight to root chains inside Deadlines
    _playBackChime();
    renderFolderView(true);
    return true;
  }

  function resetFolders() {
    folderPath = [];
    const db = document.getElementById("detailBody");
    if (db) {
      const oldBar = db.querySelector(":scope > .jch-folder-sticky-bar");
      if (oldBar && oldBar.parentNode) oldBar.parentNode.removeChild(oldBar);
      db.querySelectorAll(".jch-collab-shelf").forEach(function (sh) {
        if (sh.parentNode) sh.parentNode.removeChild(sh);
      });
      db.classList.remove("jch-in-folder");
      db.querySelectorAll(".ff-subtile").forEach(function (t) {
        t.classList.remove("is-folder-active", "is-folder-ancestor", "is-folder-hidden", "is-open");
      });
    }
    const dm = document.getElementById("detailModal");
    if (dm) {
      dm.style.display = "";
      dm.style.pointerEvents = "";
      dm.removeAttribute("aria-hidden");
    }
    return true;
  }

  function setFolderPath(nextPath) {
    folderPath = Array.isArray(nextPath) ? nextPath.map(_slugify).filter(Boolean) : [];
    renderFolderView(true);
    return folderPath.slice();
  }

  // ------------------------------------------------------------------
  // 3. SINGLE RENDERER (Sticky Top Nav Bar + Active Folder Only)
  // ------------------------------------------------------------------
  function renderFolderView(scrollTopOnChange) {
    const db = document.getElementById("detailBody");
    if (!db) return;
    if (typeof window._organizeMcdonaldsCollabsV43 === "function") {
      try { window._organizeMcdonaldsCollabsV43(); } catch (_) {}
    }

    const allTiles = Array.prototype.slice.call(db.querySelectorAll(".ff-subtile"));
    allTiles.forEach(function (t) {
      t.classList.remove("is-folder-active", "is-folder-ancestor", "is-folder-hidden", "is-open");
      t.classList.add("is-collapsed");
    });

    const existingBar = db.querySelector(":scope > .jch-folder-sticky-bar");

    // Always clear all previously mounted shelves so ONLY ONE Master Shelf ever exists
    db.querySelectorAll(".jch-collab-shelf").forEach(function (sh) {
      if (sh.parentNode) sh.parentNode.removeChild(sh);
    });

    // ROOT LEVEL: folderPath = []
    if (!folderPath.length) {
      if (existingBar && existingBar.parentNode) existingBar.parentNode.removeChild(existingBar);
      db.classList.remove("jch-in-folder");
      if (scrollTopOnChange) db.scrollTop = 0;
      return;
    }

    // FOLDER LEVEL: folderPath.length > 0
    db.classList.add("jch-in-folder");
    const activeTile = _resolveActiveTile(db);
    const activeTitle = _getFolderTitle(activeTile, folderPath[folderPath.length - 1]);

    // Show ONLY the active folder node and its direct ancestor path; hide all siblings
    if (activeTile) {
      activeTile.classList.remove("is-collapsed");
      activeTile.classList.add("is-folder-active", "is-open");
      const ancestors = new Set([activeTile]);
      let p = activeTile.parentElement;
      while (p && p !== db) {
        if (p.classList && p.classList.contains("ff-subtile")) {
          p.classList.remove("is-collapsed");
          p.classList.add("is-folder-ancestor", "is-open");
          ancestors.add(p);
        }
        p = p.parentElement;
      }
      // Hide siblings at every level of the ancestor chain
      ancestors.forEach(function (node) {
        const parentList = node.parentElement;
        if (!parentList) return;
        Array.prototype.slice.call(parentList.children).forEach(function (sib) {
          if (sib !== node && sib.classList && sib.classList.contains("ff-subtile")) {
            sib.classList.add("is-folder-hidden");
          }
        });
      });
    }

    // v0.2.13 BETA BUG 1: In-body folder sticky bar & green × removed — canonical #closeModalBtn routes via stepBackOneLevel()
    if (existingBar && existingBar.parentNode) existingBar.parentNode.removeChild(existingBar);

    if (scrollTopOnChange) db.scrollTop = 0;

    // Mount/refresh Master Display Shelf (top-level collab) or Display Shelf (category) — NEVER on prev-* archive containers!
    const _activeFid = activeTile ? _getFolderId(activeTile) : "";
    if (activeTile && _activeFid.indexOf("prev-") !== 0 && window._jchCollabShelfV46 && typeof window._jchCollabShelfV46.render === "function") {
      if (activeTile.querySelectorAll(".ff-owned-item, .m26-card, .pkbox-card, .pktoy-card").length) {
        window._jchCollabShelfV46.render(activeTile);
      }
    }
  }

  // ------------------------------------------------------------------
  // 4. INSTANT TARGETED DISPLAY SHELF HIGHLIGHT (Zero Full Re-Render!)
  // ------------------------------------------------------------------
  function _getShelfKey(rowEl) {
    if (!rowEl || !rowEl.getAttribute) return "";
    const ok = rowEl.getAttribute("data-owned-key");
    if (ok) return ok;
    const m26 = rowEl.getAttribute("data-m26-num");
    if (m26) return "m26-card::" + m26;
    const pt = rowEl.getAttribute("data-pktoy-id");
    if (pt) return "pktoy::" + pt;
    const pb = rowEl.getAttribute("data-pkbox-id");
    if (pb) return "pkbox::" + pb;
    return "";
  }

  function _instantUpdateShelfSlot(rowEl) {
    if (!rowEl) return;
    const key = _getShelfKey(rowEl);
    if (window._jchCollabShelfV46 && typeof window._jchCollabShelfV46.refresh === "function") {
      try { window._jchCollabShelfV46.refresh(); } catch (_) {}
    }
    if (key) {
      document.querySelectorAll(".jch-shelf-slot[data-shelf-key]").forEach(function (slot) {
        if (slot.getAttribute("data-shelf-key") === key) {
          slot.classList.remove("jch-shelf-flash");
          void slot.offsetWidth;
          slot.classList.add("jch-shelf-flash");
          setTimeout(function () { slot.classList.remove("jch-shelf-flash"); }, 260);
        }
      });
    }
  }

  // ------------------------------------------------------------------
  // 5. SINGLE UNIFIED CLICK DELEGATION (e.stopPropagation everywhere)
  // ------------------------------------------------------------------
  document.addEventListener("click", function (e) {
    // Allow toy/card status toggles to update Display Shelf instantly WITHOUT changing folderPath
    const badge = e.target && e.target.closest
      ? e.target.closest(".ff-owned-badge, .m26-sbadge, .pkbox-badge, .pktoy-badge")
      : null;
    if (badge) {
      const row = badge.closest(".ff-owned-item, .m26-card, .pkbox-card, .pktoy-card");
      if (row) {
        // v0.2.13: m26/pkbox/pktoy handlers update .is-owned/.is-skip first, then call _jchInstantShelfSlotV53(card)
      }
      return;
    }

    // Ignore clicks on zoomable images, pokemon card previews, or sticky bar buttons (handled directly)
    if (e.target && e.target.closest && e.target.closest(".ff-zoomable, .poke-card, .jch-folder-sticky-bar")) {
      return;
    }

    // Reset folderPath cleanly when switching top-level hub tiles (Deadlines, Uplinks, Gmail) or chains
    const navTrigger = e.target && e.target.closest
      ? e.target.closest('[data-open-kind], [data-ff-chain], [data-tab="schedules"], #jchOpenSafeguardBtnV51')
      : null;
    if (navTrigger) {
      resetFolders();
      return;
    }

    // Open clicked folder node via Pattern A folderPath
    const head = e.target && e.target.closest
      ? e.target.closest("#detailBody .ff-subtile-head, #detailBody .ff-cat-head-btn")
      : null;
    if (!head) return;
    const tile = head.closest(".ff-subtile");
    if (!tile) return;

    e.preventDefault();
    e.stopPropagation();
    if (typeof e.stopImmediatePropagation === "function") e.stopImmediatePropagation();
    openFolder(_getFolderId(tile));
  }, true);

  // Single top-right modal ← Back listener: pops 1 folder level, else exits modal cleanly
  /* v0.2.13: removed duplicate capture-phase data-v53-folder-back listener */

  // Wrap openDetail & closeDetail so exiting to Hub ALWAYS resets folderPath = []



  // Lazy image helper + public exports


  window._jchApplyLazyImgsV52 = function (root) {
    (root || document).querySelectorAll("img").forEach(function (im) {
      if (!im.getAttribute("loading")) im.setAttribute("loading", "lazy");
      if (!im.getAttribute("decoding")) im.setAttribute("decoding", "async");
    });
  };
  window._jchGetShelfKeyV53 = _getShelfKey;
  window._jchInstantShelfSlotV53 = _instantUpdateShelfSlot;
  window._jchInstantShelfSlotV52 = _instantUpdateShelfSlot;
  window._jchResetAllModalStateV53 = resetFolders;
  window.resetFolders = resetFolders;
  window.openFolder = openFolder;
  window.backFolder = backFolder;
  window.homeFolder = homeFolder;
  window._jchFolderNav = {
    getPath: function () { return folderPath.slice(); },
    depth: function () { return folderPath.length; },
    open: openFolder,
    back: backFolder,
    home: homeFolder,
    reset: resetFolders,
    setPath: setFolderPath,
    render: renderFolderView
  };
})();
if (typeof window.jchHydrateCustomCollabs === 'function') { try { window.jchHydrateCustomCollabs(); } catch (_) {} }
