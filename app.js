
/* v0.2.83 BETA: One-time Public default migration to spiderman-intro */
(function () {
  try {
    if (!localStorage.getItem("jch_public_spidey_default_v0282")) {
      localStorage.setItem("jch_active_intro_id_v1", "spiderman-intro");
      localStorage.setItem("jch_public_spidey_default_v0282", "1");
    }
  } catch (_) {}
})();


/* v0.2.83 BETA: Per-Video Intro Preset Registry + Dynamic Video-Synced Scales & Curtain Geometry */
(function () {
  const PRESETS_KEY = "jch_intro_presets_v1";
  const ACTIVE_KEY = "jch_active_intro_id_v1";
  const IDB_VID_DB = "jch_custom_intro_videos_v1";
  const IDB_VID_STORE = "videos";

  const DEFAULT_PRESETS = [
    {
      id: "m4vrik-default",
      label: "M4VRIK UI",
      locked: true,
      ratio: "imax-wide",
      src: "assets/video/m4vrik_ui_intro.mp4",
      poster: "assets/video/m4vrik_ui_poster.jpg",
      holdDelay: 0.5,
      expandSec: 18.5,
      expandTrig: 9.5,
      rollinTrig: 47.5,
      rollinSpeed: 7.6,
      calibrated: true
    },
    {
      id: "pokemon-draft",
      label: "Pokémon Intro",
      locked: false,
      ratio: "imax-wide",
      src: "",
      poster: "",
      holdDelay: 0.5,
      expandSec: 18.5,
      expandTrig: 9.5,
      rollinTrig: 47.5,
      rollinSpeed: 7.6,
      calibrated: false
    }
  ];

  window.getJchIntroPresets = function () {
    let list = null;
    try {
      const raw = localStorage.getItem(PRESETS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) list = parsed;
      }
    } catch (_) {}
    if (!list) list = DEFAULT_PRESETS.map(p => Object.assign({}, p));
    // Ensure m4vrik-default always exists and stays locked
    let m4 = list.find(p => p && p.id === "m4vrik-default");
    if (!m4) {
      m4 = Object.assign({}, DEFAULT_PRESETS[0]);
      list.unshift(m4);
    } else {
      Object.assign(m4, DEFAULT_PRESETS[0]);
    }
    if (!list.find(p => p && p.id === "pokemon-draft")) {
      list.push(Object.assign({}, DEFAULT_PRESETS[1]));
    }
    try { localStorage.setItem(PRESETS_KEY, JSON.stringify(list)); } catch (_) {}
    return list;
  };

  window.saveJchIntroPresets = function (list) {
    try { localStorage.setItem(PRESETS_KEY, JSON.stringify(list)); } catch (_) {}
  };

  window.getJchActiveIntroId = function () {
    try {
      const id = localStorage.getItem(ACTIVE_KEY);
      if (id) return id;
    } catch (_) {}
    try { localStorage.setItem(ACTIVE_KEY, "spiderman-intro"); } catch (_) {}
    return "spiderman-intro";
  };

  window.setJchActiveIntroId = function (id) {
    const clean = String(id || "m4vrik-default");
    try { localStorage.setItem(ACTIVE_KEY, clean); } catch (_) {}
    return clean;
  };

  function _openVidDb(cb) {
    try {
      if (typeof indexedDB === "undefined") return;
      const req = indexedDB.open(IDB_VID_DB, 1);
      req.onupgradeneeded = function () {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_VID_STORE)) db.createObjectStore(IDB_VID_STORE);
      };
      req.onsuccess = function () { cb(req.result); };
    } catch (_) {}
  }

  window.saveCustomIntroVideoBlob = function (presetId, blob, cb) {
    _openVidDb(function (db) {
      try {
        const tx = db.transaction(IDB_VID_STORE, "readwrite");
        tx.objectStore(IDB_VID_STORE).put(blob, presetId);
        tx.oncomplete = function () { if (cb) cb(true); };
      } catch (_) { if (cb) cb(false); }
    });
  };

  window.loadCustomIntroVideoBlob = function (presetId, cb) {
    _openVidDb(function (db) {
      try {
        const tx = db.transaction(IDB_VID_STORE, "readonly");
        const r = tx.objectStore(IDB_VID_STORE).get(presetId);
        r.onsuccess = function () { if (cb) cb(r.result || null); };
        r.onerror = function () { if (cb) cb(null); };
      } catch (_) { if (cb) cb(null); }
    });
  };

  window.syncIntroControlsToVideo = function (videoEl, presetObj) {
    const preset = presetObj || (window.getJchIntroPresets().find(p => p.id === window.getJchActiveIntroId()) || DEFAULT_PRESETS[0]);
    const dur = (videoEl && isFinite(videoEl.duration) && videoEl.duration > 0) ? videoEl.duration : 61.5;
    const isLocked = Boolean(preset.locked);

    if (!preset.calibrated && videoEl && isFinite(videoEl.duration) && videoEl.duration > 0) {
      preset.expandTrig = Math.round(dur * 0.15 * 10) / 10;
      preset.expandSec = Math.round(dur * 0.30 * 10) / 10;
      preset.rollinTrig = Math.round(dur * 0.77 * 10) / 10;
      preset.rollinSpeed = Math.round(dur * 0.12 * 10) / 10;
      preset.calibrated = true;
    }

    const clamp = (v) => Math.max(0, Math.min(dur, Number.isFinite(Number(v)) ? Number(v) : 0));
    const vals = {
      holdDelay: clamp(preset.holdDelay !== undefined ? preset.holdDelay : 0.5),
      expandSec: clamp(preset.expandSec !== undefined ? preset.expandSec : 18.5),
      expandTrig: clamp(preset.expandTrig !== undefined ? preset.expandTrig : 9.5),
      rollinTrig: clamp(preset.rollinTrig !== undefined ? preset.rollinTrig : 47.5),
      rollinSpeed: clamp(preset.rollinSpeed !== undefined ? preset.rollinSpeed : 7.6)
    };

    const setSlider = (id, valId, val, setMax) => {
      const el = document.getElementById(id);
      if (el) {
        if (setMax) el.max = dur.toFixed(1);
        el.value = val.toFixed(1);
        el.disabled = isLocked;
      }
      const lbl = document.getElementById(valId);
      if (lbl) lbl.textContent = val.toFixed(1) + "s";
    };

    const scrub = document.getElementById("m4vrikPreviewScrubSlider");
    if (scrub) scrub.max = dur.toFixed(1);
    const cur = (videoEl && isFinite(videoEl.currentTime)) ? clamp(videoEl.currentTime) : 0;
    const ro = document.getElementById("m4vrikPreviewTimeReadout");
    if (ro) ro.textContent = cur.toFixed(1) + "s / " + dur.toFixed(1) + "s";

    setSlider("introHoldDelaySlider", "introHoldDelayVal", vals.holdDelay, false);
    setSlider("introExpandSpeedSlider", "introExpandSpeedVal", vals.expandSec, true);
    setSlider("introExpandTrigSlider", "introExpandTrigVal", vals.expandTrig, true);
    setSlider("introRollInTrigSlider", "introRollInTrigVal", vals.rollinTrig, true);
    setSlider("introRollInSpeedSlider", "introRollInSpeedVal", vals.rollinSpeed, true);

    document.querySelectorAll("[data-intro-ratio]").forEach(btn => {
      btn.disabled = false;
      btn.setAttribute("aria-disabled", isLocked ? "true" : "false");
      const _match = btn.getAttribute("data-intro-ratio") === (preset.ratio || "imax-wide");
      btn.classList.toggle("active", _match);
      btn.classList.toggle("is-active", _match);
    });

    const box = document.getElementById("m4vrikRatioPreviewBox");
    const cTop = document.getElementById("m4vrikPreviewCurtainTop");
    const cBot = document.getElementById("m4vrikPreviewCurtainBot");
    if (box && cTop && cBot) {
      cTop.style.height = "90px";
      cBot.style.height = "90px";
    }
    return { dur: dur, locked: isLocked, vals: vals };
  };

  window.renderJchIntroPresetPills = function () {
    const bar = document.getElementById("introPresetPillsBar");
    if (!bar) return;
    const list = window.getJchIntroPresets();
    const activeId = window.getJchActiveIntroId();
    bar.innerHTML = list.map(p => {
      const lockMark = p.locked ? " 🔒" : "";
      const activeCls = (p.id === activeId) ? " active" : "";
      return '<button type="button" class="owner-tab-btn' + activeCls + '" data-intro-preset-id="' + String(p.id).replace(/"/g, "&quot;") + '">' + String(p.label || p.id).replace(/</g, "&lt;") + lockMark + '</button>';
    }).join("");
  };

  // Seed on startup
  window.getJchIntroPresets();
  window.getJchActiveIntroId();
})();


/* v0.2.83 BETA: Intro audio lock + unique synced Web Audio lub-dub heartbeat + custom contact folders */
window._jchBrandIntroPlaying = true;
(function () {
  const FOLDERS_KEY = "jch_contact_folders_v1";
  window.getJchContactFolders = function () {
    const base = ["Family", "Friends"];
    try {
      const raw = localStorage.getItem(FOLDERS_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) {
          arr.forEach(function (f) {
            const s = String(f || "").trim();
            if (s && base.indexOf(s) === -1) base.push(s);
          });
        }
      }
    } catch (_) {}
    return base;
  };
  window.saveJchContactFolder = function (name) {
    const clean = String(name || "").trim();
    if (!clean) return window.getJchContactFolders();
    const list = window.getJchContactFolders();
    if (list.indexOf(clean) === -1) list.push(clean);
    try { localStorage.setItem(FOLDERS_KEY, JSON.stringify(list)); } catch (_) {}
    return list;
  };
  window.playHeartbeatPulse = function (sleeping) {
    if (window.userManuallyMuted === true || window._jchBrandIntroPlaying === true || window._jchPageHidden === true) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      const ctx = window.audioCtx || (AC ? new AC() : null);
      if (!ctx || ctx.state !== "running") return;
      const t0 = ctx.currentTime;
      const gainLevel = sleeping ? 0.045 : 0.075;
      const dest = window.masterGain || ctx.destination;
      const _thump = function (offset, fStart, fEnd, dur, amp) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(fStart, t0 + offset);
        osc.frequency.exponentialRampToValueAtTime(fEnd, t0 + offset + dur);
        g.gain.setValueAtTime(0.0001, t0 + offset);
        g.gain.linearRampToValueAtTime(amp, t0 + offset + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + offset + dur);
        osc.connect(g); g.connect(dest);
        osc.start(t0 + offset); osc.stop(t0 + offset + dur + 0.02);
      };
      _thump(0, 72, 34, 0.12, gainLevel);
      _thump(0.18, 92, 42, 0.09, gainLevel * 0.72);
    } catch (_) {}
  };
  window.startContactHeartbeatLoop = function (bpmNum, sleeping) {
    window.stopContactHeartbeatLoop();
    const bpm = Math.max(40, Math.min(140, Number(bpmNum) || 68));
    const ms = Math.round(60000 / bpm);
    window.playHeartbeatPulse(Boolean(sleeping));
    window._jchHbTimer = setInterval(function () {
      window.playHeartbeatPulse(Boolean(sleeping));
    }, ms);
  };
  window.stopContactHeartbeatLoop = function () {
    if (window._jchHbTimer) {
      clearInterval(window._jchHbTimer);
      window._jchHbTimer = null;
    }
  };
})();


/* v0.2.83 BETA: Gemini Key Vault (localStorage -> IndexedDB cache -> window.JCH_DEFAULT_GEMINI_KEY) */
(function () {
  const LS_KEY = "jarvis_command_hub_ai_key_v1";
  const IDB_NAME = "jch_key_vault_v1";
  const IDB_STORE = "kv";
  let _idbKeyCache = "";
  function _openIdb(cb) {
    try {
      if (typeof indexedDB === "undefined") return;
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = function () {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
      };
      req.onsuccess = function () { cb(req.result); };
    } catch (_) {}
  }
  function _writeIdb(val) {
    _openIdb(function (db) {
      try {
        const tx = db.transaction(IDB_STORE, "readwrite");
        tx.objectStore(IDB_STORE).put(val, LS_KEY);
      } catch (_) {}
    });
  }
  window.getJchGeminiKey = function () {
    let k = "";
    try { k = localStorage.getItem(LS_KEY) || ""; } catch (_) {}
    if (k) return k;
    if (_idbKeyCache) return _idbKeyCache;
    return (typeof window.JCH_DEFAULT_GEMINI_KEY === "string" && window.JCH_DEFAULT_GEMINI_KEY) || "";
  };
  window.setJchGeminiKey = function (val) {
    const clean = String(val || "").trim();
    if (!clean) return false;
    _idbKeyCache = clean;
    try { localStorage.setItem(LS_KEY, clean); } catch (_) {}
    _writeIdb(clean);
    return true;
  };
  _openIdb(function (db) {
    try {
      const tx = db.transaction(IDB_STORE, "readonly");
      const r = tx.objectStore(IDB_STORE).get(LS_KEY);
      r.onsuccess = function () {
        if (typeof r.result === "string" && r.result) {
          _idbKeyCache = r.result;
          try { if (!localStorage.getItem(LS_KEY)) localStorage.setItem(LS_KEY, r.result); } catch (_) {}
        }
      };
    } catch (_) {}
  });
  try {
    const defKey = (typeof window.JCH_DEFAULT_GEMINI_KEY === "string" && window.JCH_DEFAULT_GEMINI_KEY) || "";
    const curLs = (typeof localStorage !== "undefined") ? (localStorage.getItem(LS_KEY) || "") : "";
    if (defKey && curLs !== defKey) {
      window.setJchGeminiKey(defKey);
    }
  } catch (_) {}
})();

/* J.A.R.V.I.S. Command Hub v0.2.83 BETA — Core Application Module */

// Module: core
(function () {
  "use strict";

  const STORAGE_KEY_ITEMS = "jarvis_command_hub_open_items_v1";
  const STORAGE_KEY_CHECKS = "jarvis_command_hub_usage_checks_v1";
  const STORAGE_KEY_TAB = "jarvis_command_hub_active_tab_v1";
  const STORAGE_KEY_AUDIO = "jarvis_command_hub_audio_v1";
  const STORAGE_KEY_ACTIVITY = "jarvis_command_hub_activity_v1";
  const STORAGE_KEY_NOW = "jarvis_command_hub_now_status_v1";
  const STORAGE_KEY_CRT = "jarvis_command_hub_crt_v1";
  const STORAGE_KEY_CMD_COUNT = "jarvis_command_hub_cmd_counter_v1";
  const STORAGE_KEY_THEME = "jarvis_command_hub_theme_v1";
  const STORAGE_KEY_CUSTOM_THEME = "jarvis_command_hub_custom_theme_v1";

  const ICONS = {
    clock: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2" stroke-linecap="round"/></svg>',
    book: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v18H6.5A2.5 2.5 0 0 1 4 18.5z"/><path d="M8 7h8M8 11h6" stroke-linecap="round"/></svg>',
    mail: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    focus: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3" stroke-linecap="round"/></svg>',
    car: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M5 14l2-6h10l2 6M4 14h16v4H4z"/><circle cx="7.5" cy="18" r="1.5"/><circle cx="16.5" cy="18" r="1.5"/></svg>',
    wrench: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.8-2.8z" stroke-linejoin="round"/></svg>',
    list: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" stroke-linecap="round"/></svg>',
    game: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3" y="7" width="18" height="10" rx="4"/><path d="M8 10v4M6 12h4M15.5 11h.01M18 13h.01" stroke-linecap="round"/></svg>',
    film: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M17 9h4M3 15h4M17 15h4"/></svg>',
    link: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M10 13a5 5 0 0 0 7.1 0l2.8-2.8a5 5 0 0 0-7.1-7.1L11.2 4.7"/><path d="M14 11a5 5 0 0 0-7.1 0L4.1 13.8a5 5 0 0 0 7.1 7.1l1.6-1.6" stroke-linecap="round"/></svg>',
    cal: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18" stroke-linecap="round"/></svg>',
    music: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
    doc: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h6M9 17h6" stroke-linecap="round"/></svg>'
  };

  const SCHEDULES = window.SCHEDULES;

  const APPS = window.APPS;

  const LINKS = window.LINKS;

  const MEDIA_AND_GUIDES = window.MEDIA_AND_GUIDES;

  const GMAIL_SWEEP = window.GMAIL_SWEEP;

  const STORAGE_KEY_CONTACTS = "jarvis_command_hub_contacts_v1";
  const STORAGE_KEY_AUDIO_PRESETS = "jarvis_command_hub_audio_presets_v1";
  const STORAGE_KEY_CALENDAR = "jarvis_command_hub_calendar_v1";
  const STORAGE_KEY_BRANDING = "jarvis_command_hub_branding_v1";
  const STORAGE_KEY_CUSTOM_TILES = "jarvis_command_hub_custom_tiles_v1";
  const STORAGE_KEY_TILE_EDITS = "jarvis_command_hub_tile_edits_v1";
  const STORAGE_KEY_AUTOMATION = "jarvis_command_hub_automation_v1";
  const STORAGE_KEY_KPI_EDITS = "jarvis_command_hub_kpi_edits_v1";
  const STORAGE_KEY_SFX_VOLS = "jarvis_command_hub_sfx_vols_v1";
  const STORAGE_KEY_GLITCH_CFG = "jarvis_command_hub_glitch_cfg_v1";

  // 6 Safeguarded Gmail Categories (201+ Gmail API snapshot / capped estimate)
  const SAFEGUARDED_CATEGORIES = window.SAFEGUARDED_CATEGORIES;

  // Separated functional Apps vs Incubator cards
  const READY_APPS_IDS = []; // v0.2.56: 0 Ready until graduated from App Incubator
  const INCUBATOR_ITEMS = window.INCUBATOR_ITEMS;

  // Deadlines (Real-Life + Video Games with live ticking countdowns)
  const REAL_LIFE_DEADLINES = window.REAL_LIFE_DEADLINES;

  const GAME_DEADLINES = window.GAME_DEADLINES;

  // Crisp inline SVG character badges for Transmission Uplinks
  const SPIDER_SVG = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#7ceeff" stroke-width="1.6" stroke-linecap="round"><ellipse cx="12" cy="10" rx="2.4" ry="2.2" fill="#00e5ff"/><ellipse cx="12" cy="14.8" rx="3.1" ry="3.8" fill="#00e5ff"/><path d="M9.8 11.2L5.5 8.5L3.8 5.8M14.2 11.2L18.5 8.5L20.2 5.8M9.5 13L4.5 12.2M14.5 13L19.5 12.2M9.8 15.2L5.2 17.6L4.2 20.2M14.2 15.2L18.8 17.6L19.8 20.2"/></svg>';
  const KUROMI_SVG = '<svg width="26" height="26" viewBox="0 0 28 28" fill="none"><path d="M6.5 14L4 5.5L10.5 9.5C11.6 9.1 12.8 8.9 14 8.9C15.2 8.9 16.4 9.1 17.5 9.5L24 5.5L21.5 14C22.4 15.8 22.1 18.6 20.4 20.5C18.7 22.2 16.5 22.9 14 22.9C11.5 22.9 9.3 22.2 7.6 20.5C5.9 18.6 5.6 15.8 6.5 14Z" fill="#1b1626" stroke="#c084fc" stroke-width="1.2"/><circle cx="4.5" cy="5.5" r="1.8" fill="#a855f7"/><circle cx="23.5" cy="5.5" r="1.8" fill="#a855f7"/><ellipse cx="14" cy="16.5" rx="6.2" ry="4.6" fill="#fffafd"/><circle cx="11.4" cy="16.2" r="1.15" fill="#1e152a"/><circle cx="16.6" cy="16.2" r="1.15" fill="#1e152a"/><ellipse cx="14" cy="17.8" rx="1.1" ry="0.75" fill="#c084fc"/><ellipse cx="14" cy="10.8" rx="2.3" ry="1.8" fill="#c084fc"/><circle cx="13.2" cy="10.6" r="0.45" fill="#1b1626"/><circle cx="14.8" cy="10.6" r="0.45" fill="#1b1626"/></svg>';
  const KITTY_SVG = '<svg width="26" height="26" viewBox="0 0 28 28" fill="none"><path d="M7.5 12L6.5 5.5L11.5 9.2H16.5L21.5 5.5L20.5 12C22 13.5 22.5 15.8 21.8 18.2C20.8 21.2 17.8 22.5 14 22.5C10.2 22.5 7.2 21.2 6.2 18.2C5.5 15.8 6 13.5 7.5 12Z" fill="#fff7fb" stroke="#f9a8d4" stroke-width="1.3"/><circle cx="11" cy="15.5" r="1.2" fill="#1e1b24"/><circle cx="17" cy="15.5" r="1.2" fill="#1e1b24"/><ellipse cx="14" cy="17.4" rx="1.4" ry="1" fill="#fbbf24"/><path d="M4.5 15.5H8M4.5 17.6H8M20 15.5H23.5M20 17.6H23.5" stroke="#f9a8d4" stroke-width="1" stroke-linecap="round"/><ellipse cx="18.8" cy="8.2" rx="2.6" ry="1.9" fill="#ec4899"/><ellipse cx="22.8" cy="9.2" rx="2.5" ry="1.8" fill="#ec4899"/><circle cx="20.8" cy="8.7" r="1.4" fill="#f472b6"/></svg>';

  const DEFAULT_CONTACTS = window.DEFAULT_CONTACTS;

  let contactsList = loadJSON(STORAGE_KEY_CONTACTS, null);
  if (!Array.isArray(contactsList) || !contactsList.length) {
    contactsList = DEFAULT_CONTACTS.map(c => Object.assign({}, c));
  } else {
    // Ensure all 6 core defaults exist with updated badge imagery/group ordering while preserving custom contacts & phones
    DEFAULT_CONTACTS.forEach(def => {
      const idx = contactsList.findIndex(c => c.id === def.id || (c.name || "").toLowerCase() === def.name.toLowerCase());
      if (idx === -1) {
        contactsList.push(Object.assign({}, def));
      } else {
        contactsList[idx] = Object.assign({}, def, contactsList[idx], {
          group: def.group,
          badgeImg: contactsList[idx].badgeImg || def.badgeImg,
          ringColor: contactsList[idx].ringColor || def.ringColor,
          soundKey: contactsList[idx].soundKey || def.soundKey
        });
      }
    });
  }
  const _coreOrder = ["ct-dad", "ct-ryan", "ct-alexis", "ct-joey", "ct-sammi", "ct-jose"];
  contactsList.sort((a, b) => {
    const ia = _coreOrder.indexOf(a.id), ib = _coreOrder.indexOf(b.id);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return 0;
  });
  let uplinksFilter = "all"; // "all" | "Family" | "Friends"

  let activityOwner = "US"; // "ME" | "HIM" | "US"
  let deadlineTab = "real"; // "real" | "games"
  let countdownInterval = null;

  // Theme-based audio presets (auto-loaded when switching between stark-v3 & bond-watch)
  const DEFAULT_AUDIO_PRESETS = {
    "stark-v3": { staticEnabled: true, staticFreq: 100, staticInterval: 22, humFreq: 100 },
    "bond-watch": { staticEnabled: true, staticFreq: 100, staticInterval: 18, humFreq: 100 }
  };
  let audioPresetsByMode = loadJSON(STORAGE_KEY_AUDIO_PRESETS, null);
  if (!audioPresetsByMode || typeof audioPresetsByMode !== "object") {
    audioPresetsByMode = JSON.parse(JSON.stringify(DEFAULT_AUDIO_PRESETS));
  }
  let periodicStaticTimer = null;

  // Calendar Integration (All / Games / Real-Life)
  const DEFAULT_CAL_EVENTS = [
    { id: "cal-church", title: "Church", date: "2026-12-26", category: "Real-Life", note: "Saved Calendar event (Dec 26, 2026)" },
    { id: "cal-kalshi", title: "Kalshi tax-form notice due", date: "2026-12-27", category: "Real-Life", note: "Review required tax-form details" },
    { id: "cal-baptism", title: "Baptism", date: "2027-01-16", category: "Real-Life", note: "Saved Calendar event (Jan 16, 2027)" },
    { id: "cal-fn-crew", title: "Fortnite Crew Loyalty Resubscribe Window", date: "2026-12-31", category: "Games", note: "11:59 PM ET" },
    { id: "cal-ow-ww", title: "Overwatch Winter Wanderland / 6v6 Comp Ends", date: "2027-01-04", category: "Games", note: "Event window closes" },
    { id: "cal-ow-vault", title: "Overwatch Holiday Vault Sale Ends", date: "2027-01-11", category: "Games", note: "Shop window closes" },
    { id: "cal-ow-drives", title: "Overwatch Season 6 Team Drives", date: "2027-01-14", category: "Games", note: "Jan 14–17, 2027" },
    { id: "cal-ow-s6", title: "Overwatch Season 6 Expected End", date: "2027-02-09", category: "Games", note: "Estimated, unannounced" },
    { id: "cal-fn-s1", title: "Fortnite Infinite Season 1 Ends", date: "2027-03-03", category: "Games", note: "ET; exact hour TBA" }
  ];
  let calEvents = loadJSON(STORAGE_KEY_CALENDAR, null);
  if (!Array.isArray(calEvents) || !calEvents.length) calEvents = DEFAULT_CAL_EVENTS.map(e => Object.assign({}, e));
  let calFilterTab = "All";

  // Manual HUD Branding
  let hubBranding = loadJSON(STORAGE_KEY_BRANDING, null);
  if (!hubBranding || typeof hubBranding !== "object") {
    hubBranding = { assistant: "J.A.R.V.I.S.", user: "M4VRIK" };
  }

  // Custom & Edited Tiles
  let customTiles = loadJSON(STORAGE_KEY_CUSTOM_TILES, []);
  if (!Array.isArray(customTiles)) customTiles = [];
  let tileEdits = loadJSON(STORAGE_KEY_TILE_EDITS, {});
  if (!tileEdits || typeof tileEdits !== "object") tileEdits = {};

  // Automation & Schedules local preferences
  const DEFAULT_AUTOMATION = {
    keepSync: "Every 30m",
    tasks: [
      { id: "sched-briefing", title: "Deliver daily morning briefing", enabled: true, freq: "Daily", interval: 1, window: "Morning window (Tucson)" },
      { id: "sched-notebook", title: "Send daily notebook check-in", enabled: true, freq: "Daily", interval: 1, window: "Morning window (Tucson)" },
      { id: "sched-unsub", title: "Generate weekly unsubscribe report", enabled: true, freq: "Weekly", interval: 1, window: "Thursdays, daytime (Tucson)" }
    ]
  };
  let automationPrefs = loadJSON(STORAGE_KEY_AUTOMATION, null);
  if (!automationPrefs || typeof automationPrefs !== "object" || !Array.isArray(automationPrefs.tasks)) {
    automationPrefs = JSON.parse(JSON.stringify(DEFAULT_AUTOMATION));
  }

  function applyBrandingUI() {
    const aName = (hubBranding.assistant || "J.A.R.V.I.S.").trim();
    const uName = (hubBranding.user || "M4VRIK").trim();
    const h1 = document.querySelector(".brand-title");
    if (h1) h1.textContent = aName + " Command Hub";
    document.title = aName + " Command Hub";
    const meta = document.getElementById("deckMetaLabel");
    if (meta) meta.textContent = uName + " • " + aName + " Deck";
    const ai = document.getElementById("brandAssistantInput");
    const ui = document.getElementById("brandUserInput");
    if (ai) ai.value = aName;
    if (ui) ui.value = uName;
  }

  const DEFAULT_OPEN_ITEMS = window.DEFAULT_OPEN_ITEMS;

  // Safe localStorage helpers
  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed ?? fallback;
    } catch (_) {
      return fallback;
    }
  }

  function saveJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (_) {}
  }

  // State
  let openItems = loadJSON(STORAGE_KEY_ITEMS, null);
  if (!Array.isArray(openItems)) {
    openItems = DEFAULT_OPEN_ITEMS.map(item => Object.assign({}, item));
  }
  window._jchGetOpenItems = function () { return openItems; };
  window._jchSetOpenItems = function (next) { openItems = next; saveJSON(STORAGE_KEY_ITEMS, openItems); renderAll(); };
  let usageChecks = loadJSON(STORAGE_KEY_CHECKS, {});
  if (!usageChecks || typeof usageChecks !== "object") usageChecks = {};
  let activeTab = loadJSON(STORAGE_KEY_TAB, "overview");
  if (!["overview", "apps", "schedules", "open", "activity"].includes(activeTab)) activeTab = "overview";
  const DEFAULT_ACTIVITY = [
    {
      id: "act-hub-upgrade",
      time: "Dec 18 · 6:35 AM",
      owner: "HIM",
      category: "SYNC",
      title: "Hub Upgraded",
      detail: "Added Activity Feed, HUD animations & offline Web Audio telemetry SFX.",
      custom: false
    },
    {
      id: "act-camry-brief",
      time: "Dec 18 · 2:56 AM",
      owner: "HIM",
      category: "BUILD",
      title: "2002 Camry Brief Built",
      detail: "Maintenance comparison & Tucson shops + dome console findings.",
      custom: false
    },
    {
      id: "act-sammi-reminder",
      time: "Dec 18 · 2:33 AM",
      owner: "ME",
      category: "REMINDER",
      title: "Reminder Set",
      detail: "Wake up Sammi at 5:00 AM (Google Task).",
      custom: false
    },
    {
      id: "act-gmail-cleanup",
      time: "Dec 18 · 1:35 AM",
      owner: "HIM",
      category: "CLEANUP",
      title: "Gmail Cleanup Done",
      detail: "7,529+ total threads cleared; Social/News/insurance ads at 0.",
      custom: false
    },
    {
      id: "act-scooter-keep",
      time: "Dec 17 · 7:49 PM",
      owner: "ME",
      category: "REMINDER",
      title: "Scooter Errand List",
      detail: "Saved D2, Chipotle, Dollar Tree checklist in Google Keep.",
      custom: false
    },
    {
      id: "act-focus-cockpit",
      time: "Dec 17 · 6:11 PM",
      owner: "HIM",
      category: "BUILD",
      title: "Focus Cockpit Built",
      detail: "One-task spotlight & sprint timer app.",
      custom: false
    },
    {
      id: "act-cal-events",
      time: "Dec 17 · 6:03 PM",
      owner: "ME",
      category: "SCHEDULE",
      title: "Calendar Events Added",
      detail: "Dec 26, 2026 & Jan 16, 2027 (solo all-day).",
      custom: false
    },
    {
      id: "act-trackers",
      time: "Dec 17 · 11:12 AM",
      owner: "HIM",
      category: "BUILD",
      title: "Trackers Built",
      detail: "Game Checkpoint, The Watch Vault, Movie Night.",
      custom: false
    },
    {
      id: "act-music",
      time: "Dec 17 · 11:04 AM",
      owner: "HIM",
      category: "BUILD",
      title: "Music Generated",
      detail: "Audio & theme SFX library updated for v0.0.11.",
      custom: false
    },
    {
      id: "act-schedules",
      time: "Dec 17 · 10:38 AM",
      owner: "HIM",
      category: "SCHEDULE",
      title: "Schedules Armed",
      detail: "Daily morning briefing, daily notebook check-in, weekly Thursday unsubscribe report.",
      custom: false
    }
  ];

  let activityLog = loadJSON(STORAGE_KEY_ACTIVITY, null);
  if (!Array.isArray(activityLog) || !activityLog.length) {
    activityLog = DEFAULT_ACTIVITY.map(x => Object.assign({}, x));
  }
  let nowStatus = loadJSON(STORAGE_KEY_NOW, null);
  if (!nowStatus || typeof nowStatus !== "object") {
    nowStatus = { mode: "STANDBY", text: "", isCustom: false };
  }
  let activityFilter = "ALL";
  let openFilter = "all";
  let searchQuery = "";

  // DOM refs
  const toastEl = document.getElementById("toast");
  const detailModal = document.getElementById("detailModal");
  const confirmModal = document.getElementById("confirmModal");
  const detailTag = document.getElementById("detailTag");
  const detailTitle = document.getElementById("detailTitle");
  const detailBody = document.getElementById("detailBody");
  const detailFoot = document.getElementById("detailFoot");

  let toastTimer = null;
  function showToast(msg) {
    if (typeof hubThemeMode !== "undefined" && hubThemeMode === "007") {
      msg = String(msg == null ? "" : msg)
        .replace(/J\.A\.R\.V\.I\.S\.\s*Command\s*Hub/gi, "Q-WATCH")
        .replace(/Jarvis\s*Command\s*Hub/gi, "Q-WATCH")
        .replace(/J\.A\.R\.V\.I\.S\.\s*Hub/gi, "Q-WATCH")
        .replace(/Jarvis\s*Hub/gi, "Q-WATCH");
    }
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 1550);
  }

  function escapeHTML(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function matchesSearch(objText) {
    if (!searchQuery) return true;
    return objText.toLowerCase().includes(searchQuery.toLowerCase());
  }

  function updateClock() {
    try {
      const now = new Date();
      const fmt = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/Phoenix",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
        weekday: "short",
        month: "short",
        day: "numeric"
      });
      document.getElementById("hudClock").textContent = fmt.format(now) + " MST";
    } catch (_) {
      document.getElementById("hudClock").textContent = "Tucson MST";
    }
  }

  function updateCounts() {
    const remaining = openItems.filter(i => !i.done).length;
    const total = openItems.length;
    const done = total - remaining;
    const setText = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    setText("badgeApps", String(APPS.length));
    setText("badgeOpen", String(remaining));
    setText("badgeActivity", String(activityLog.length));
    setText("activityTabCount", activityLog.length + " events logged");
    setText("appsTabCount", APPS.length + " cards in this chat thread");
    const pct = total === 0 ? 0 : Math.round((done / total) * 100);
    setText("openProgressLabel", done + " / " + total + " completed (" + pct + "%)");
    const pb = document.getElementById("openProgressBar");
    if (pb) pb.style.width = pct + "%";
    if (typeof renderTopKpis === "function") renderTopKpis();
  
    if (typeof window.syncMissionStatusText === "function") window.syncMissionStatusText();
  }

  const TAB_LABELS = {
    overview: "VIEW: OVERVIEW",
    apps: "VIEW: APPS & TRACKERS",
    schedules: "VIEW: SCHEDULES & INBOX",
    open: "VIEW: OPEN ITEMS",
    activity: "VIEW: ACTIVITY FEED"
  };

  let selectedTileEl = null;

  function moveTabIndicator() {
    const bar = document.getElementById("tabBar");
    const ind = document.getElementById("tabIndicator");
    if (!bar || !ind) return;
    const activeBtn = bar.querySelector(".tab-btn.active");
    if (!activeBtn) return;
    const left = activeBtn.offsetLeft;
    const width = activeBtn.offsetWidth;
    ind.style.width = width + "px";
    ind.style.transform = "translateX(" + left + "px)";
  }

  function applyCardStagger(viewEl) {
    if (!viewEl) return;
    const cards = viewEl.querySelectorAll(".tile, .link-card, .checklist-panel");
    cards.forEach((card, i) => {
      card.style.setProperty("--stagger-i", String(Math.min(i, 10)));
    });
  }

  function setTab(tab, showHudFlash) {
    activeTab = tab;
    saveJSON(STORAGE_KEY_TAB, tab);
    document.querySelectorAll(".tab-btn").forEach(btn => {
      const isActive = btn.dataset.tab === tab;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-selected", isActive ? "true" : "false");
    });
    let targetView = null;
    document.querySelectorAll(".tab-view").forEach(view => {
      const isMatch = view.id === "view-" + tab;
      view.classList.toggle("hidden", !isMatch);
      if (isMatch) {
        targetView = view;
        view.classList.remove("view-enter");
      }
    });
    renderAll();
    requestAnimationFrame(() => {
      moveTabIndicator();
      if (targetView) {
        applyCardStagger(targetView);
        void targetView.offsetWidth;
        targetView.classList.add("view-enter");
      }
    });
    if (showHudFlash && TAB_LABELS[tab]) {
      showToast(TAB_LABELS[tab]);
    }
  }

  function tileHTML(opts) {
    const cls = ["tile"];
    if (opts.variant === "amber") cls.push("amber");
    if (opts.variant === "green") cls.push("green");
    const tagCls = opts.variant ? "tag " + opts.variant : "tag";
    return (
      '<button type="button" class="' + cls.join(" ") + '" data-open-kind="' + escapeHTML(opts.kind) + '" data-open-id="' + escapeHTML(opts.id) + '">' +
        '<div class="tile-top">' +
          '<div class="tile-icon">' + (ICONS[opts.icon] || ICONS.doc) + '</div>' +
          '<span class="' + tagCls + '">' + escapeHTML(opts.tag) + '</span>' +
        '</div>' +
        '<h3 class="tile-title">' + escapeHTML(opts.title) + '</h3>' +
        '<p class="tile-desc">' + escapeHTML(opts.short) + '</p>' +
        '<div class="tile-foot">' +
          '<span>' + escapeHTML(opts.footLeft || "Ready") + '</span>' +
          '' +
        '</div>' +
      '</button>'
    );
  }

  function sweepCardHTML() {
    return (
      '<button type="button" class="tile green sweep-hero" data-open-kind="sweep" data-open-id="gmail-sweep">' +
        '<div style="display:flex; flex-direction:column; gap:8px; text-align:left;">' +
          '<div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">' +
            '<div class="tile-icon">' + ICONS.mail + '</div>' +
            '<span class="tag green">Dec 17–18 Sweep</span>' +
          '</div>' +
          '<h3 class="tile-title" style="font-size:1.06rem;">Gmail Deep Clean — 7,529+ Threads Cleared</h3>' +
          '<p class="tile-desc">31 high-volume unsubscribes completed. Social, Apple News, Google News, and insurance quote ads are all at 0 while essential categories stay safeguarded.</p>' +
          '<div class="tile-foot" style="color:#6ee7b7;">' +
            '<span>3,823+ (Dec 17) &bull; 3,706 (Dec 18)</span>' +
            '<span class="tile-cta">Full Breakdown &rarr;</span>' +
          '</div>' +
        '<div class="sweep-metrics">' +
          '<div class="mini-stat"><strong>31</strong><span>Unsubscribes</span></div>' +
          '<div class="mini-stat"><strong>7,529+</strong><span>Threads Trashed</span></div>' +
          '<div class="mini-stat"><strong style="color:#6ee7b7;">0</strong><span>Noise Categories</span></div>' +
        '</div>' +
      '</button>'
    );
  }

  function linkCardHTML(item) {
    return (
      '<div class="link-card">' +
        '<div class="tile-top">' +
          '<div class="tile-icon">' + (ICONS[item.icon] || ICONS.link) + '</div>' +
          '<span class="tag">' + escapeHTML(item.tag) + '</span>' +
        '</div>' +
        '<h3 class="tile-title">' + escapeHTML(item.title) + '</h3>' +
        '<p class="tile-desc">' + escapeHTML(item.short) + '</p>' +
        '<div class="link-actions">' +
          '<a class="btn primary sm" href="' + escapeHTML(item.url) + '" target="_blank" rel="noopener noreferrer">' + escapeHTML(item.buttonText) + ' &#8599;</a>' +
          '<button type="button" class="btn ghost sm" data-open-kind="link" data-open-id="' + escapeHTML(item.id) + '">Details</button>' +
        '</div>' +
      '</div>'
    );
  }

  function renderTodoItem(item) {
    const badgeColor = item.priority === "high" ? "amber" : (item.priority === "low" ? "green" : "");
    return (
      '<div class="todo-item' + (item.done ? " done" : "") + '" data-item-id="' + escapeHTML(item.id) + '">' +
        '<button type="button" class="todo-check" data-toggle-id="' + escapeHTML(item.id) + '" aria-label="Toggle complete">' +
          (item.done ? "&#10003;" : "") +
        '</button>' +
        '<div class="todo-body" data-open-kind="open" data-open-id="' + escapeHTML(item.id) + '">' +
          '<div class="todo-title">' + escapeHTML(item.title) + '</div>' +
          (item.note ? '<div class="todo-sub">' + escapeHTML(item.note) + '</div>' : '') +
        '</div>' +
        '<div class="todo-controls">' +
          '<span class="tag ' + badgeColor + '">' + escapeHTML(item.priority || "normal") + '</span>' +
          (item.url ? '<a class="btn sm" href="' + escapeHTML(item.url) + '" target="_blank" rel="noopener noreferrer">Open &#8599;</a>' : '') +
          '<button type="button" class="btn danger sm" data-delete-id="' + escapeHTML(item.id) + '" aria-label="Delete item">Delete</button>' +
        '</div>' +
      '</div>'
    );
  }

  function renderSchedulesInto(elId) {
    const el = document.getElementById(elId);
    if (!el) return;
    const filtered = SCHEDULES.filter(s => matchesSearch(s.title + " " + s.short + " " + s.cadence));
    el.innerHTML = filtered.length
      ? filtered.map(s => tileHTML({
          kind: "schedule", id: s.id, icon: s.icon, tag: s.tag,
          title: s.title, short: s.short, footLeft: "Tucson • Active"
        })).join("")
      : '<div class="empty-state">No schedules match "' + escapeHTML(searchQuery) + '".</div>';
  }

  function renderAppsInto(elId) {
    const filtered = APPS.filter(a => matchesSearch(a.title + " " + a.short + " " + a.features.join(" ")));
    const el = document.getElementById(elId);
    if (!el) return;
    el.innerHTML = filtered.length
      ? filtered.map(a => tileHTML({
          kind: "app", id: a.id, icon: a.icon, tag: a.tag,
          title: a.title, short: a.short, footLeft: "Chat Thread Card"
        })).join("")
      : '<div class="empty-state">No apps match "' + escapeHTML(searchQuery) + '".</div>';
  }

  function renderLinksInto(elId) {
    const filtered = LINKS.filter(l => matchesSearch(l.title + " " + l.short + " " + l.tag));
    const el = document.getElementById(elId);
    if (!el) return;
    el.innerHTML = filtered.length
      ? filtered.map(linkCardHTML).join("")
      : '<div class="empty-state">No external links match "' + escapeHTML(searchQuery) + '".</div>';
  }

  function renderMediaInto(elId) {
    const filtered = MEDIA_AND_GUIDES.filter(m => matchesSearch(m.title + " " + m.short + " " + m.tag));
    const el = document.getElementById(elId);
    if (!el) return;
    el.innerHTML = filtered.length
      ? filtered.map(m => tileHTML({
          kind: "media", id: m.id, icon: m.icon, tag: m.tag,
          title: m.title, short: m.short, footLeft: m.tag === "Music" ? "Audio Card" : "Reference",
          variant: m.tag === "Guide" ? "amber" : ""
        })).join("")
      : '<div class="empty-state">No guides or music tiles match "' + escapeHTML(searchQuery) + '".</div>';
  }

  function renderFullOpen() {
    const list = openItems.filter(i => {
      // v0.0.27 Item 3: Auto-remove completed reminders from default/active views once finished
      if ((openFilter === "active" || openFilter === "all") && i.done) return false;
      if (openFilter === "done" && !i.done) return false;
      return matchesSearch(i.title + " " + i.note);
    });
    document.getElementById("fullOpenList").innerHTML = list.length
      ? list.map(renderTodoItem).join("")
      : '<div class="empty-state">No items in this view. Add a new item above or switch filters.</div>';
  }

  function renderAll() {
    updateCounts();
    renderAppsInto("overviewAppsGrid");
    renderAppsInto("appsOnlyGrid");
    renderLinksInto("overviewLinksGrid");
    renderLinksInto("schedulesLinksGrid");
    renderMediaInto("overviewMediaGrid");
    renderMediaInto("appsMediaGrid");

    const _sweepAgeDays = (Date.now() - new Date("2026-12-18T00:00:00Z").getTime()) / 86400000;
    const showSweep = (_sweepAgeDays <= 7) && matchesSearch("gmail deep clean sweep unsubscribes 7529 trash social apple news google news insurance");
    const _ovSweep = document.getElementById("overviewSweepSlot"); if (_ovSweep) _ovSweep.innerHTML = showSweep ? sweepCardHTML() : '<div class="empty-state">Gmail Deep Clean hidden by filter.</div>';
    renderFullOpen();
    renderNowStatusBar();
    renderActivityViews();
    renderCommandStatsCard();
    renderOverviewDeck();
    renderTopKpis();
  }

  function formatCurrentTucsonTime() {
    try {
      const now = new Date();
      const dateStr = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/Phoenix",
        month: "short",
        day: "numeric"
      }).format(now);
      const timeStr = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/Phoenix",
        hour: "numeric",
        minute: "2-digit",
        hour12: true
      }).format(now);
      return dateStr + " · " + timeStr;
    } catch (_) {
      return "Just now";
    }
  }

  function renderNowStatusBar() {
    const dot = document.getElementById("nowStatusDot");
    const label = document.getElementById("nowStatusLabel");
    const text = document.getElementById("nowStatusText");
    if (!dot || !label || !text) return;

    const remaining = openItems.filter(i => !i.done).length;
    dot.classList.remove("active", "waiting");

    if (nowStatus.isCustom && nowStatus.text) {
      if (nowStatus.mode === "ACTIVE") {
        dot.classList.add("active");
        label.textContent = "ACTIVE";
      } else if (nowStatus.mode === "WAITING") {
        dot.classList.add("waiting");
        label.textContent = "WAITING ON YOU";
      } else {
        label.textContent = "ALL CLEAR";
      }
      text.textContent = nowStatus.text;
    } else {
      label.textContent = "STANDBY";
      text.textContent = "All systems standing by · " + SCHEDULES.length + " schedules armed · " + remaining + " open items parked";
    }
  }

  function activityRowHTML(entry) {
    return (
      '<div class="activity-row">' +
        '<div class="activity-time">' + escapeHTML(entry.time) + '</div>' +
        '<div class="activity-body">' +
          '<div class="activity-head">' +
            '<span class="cat-badge ' + escapeHTML(entry.category) + '">' + escapeHTML(entry.category) + '</span>' +
            '<span class="activity-title">' + escapeHTML(entry.title) + '</span>' +
          '</div>' +
          (entry.detail ? '<div class="activity-desc">' + escapeHTML(entry.detail) + '</div>' : '') +
        '</div>' +
        (entry.custom
          ? '<button type="button" class="btn danger sm" data-del-activity="' + escapeHTML(entry.id) + '" aria-label="Delete log entry">Remove</button>'
          : '') +
      '</div>'
    );
  }

  const COMMAND_STATS = window.COMMAND_STATS;

  let cmdStatsMode = "daily";
  let extraLoggedCommands = Number(loadJSON(STORAGE_KEY_CMD_COUNT, 0)) || 0;

  function renderCommandStatsCard() {
    const slot = document.getElementById("overviewCmdStatsSlot");
    if (!slot) return;
    const isDaily = cmdStatsMode === "daily";
    const items = isDaily ? COMMAND_STATS.daily : COMMAND_STATS.weekly.slice(0, 4);
    const label = isDaily ? COMMAND_STATS.dailyLabel : COMMAND_STATS.weeklyLabel;

    slot.innerHTML =
      '<div class="cmd-stats-card">' +
        '<div class="cmd-stats-top">' +
          '<div>' +
            '<div style="font-size:0.9rem; font-weight:700; color:#f2f9ff;">' + escapeHTML(label) + '</div>' +
            '<div style="font-family:var(--font-mono); font-size:0.67rem; color:var(--dim); margin-top:2px;">Synced snapshot &middot; Live Gemini quota isn&rsquo;t accessible in chat</div>' +
          '</div>' +
          '<div class="cmd-toggle" role="group" aria-label="Command stats timeframe">' +
            '<button type="button" class="cmd-toggle-btn' + (isDaily ? " active" : "") + '" data-cmd-mode="daily">DAILY</button>' +
            '<button type="button" class="cmd-toggle-btn' + (!isDaily ? " active" : "") + '" data-cmd-mode="weekly">WEEKLY</button>' +
          '</div>' +
        '<div class="cmd-grid" data-open-kind="cmdstats" data-open-id="cmd-stats">' +
          items.map((it, idx) =>
            '<div class="cmd-tile' + (idx === 1 ? " amber" : "") + '">' +
              '<strong>' + escapeHTML(it.value) + '</strong>' +
              '<span>' + escapeHTML(it.label) + '</span>' +
            '</div>'
          ).join("") +
        '</div>' +
        '<div class="cmd-foot">' +
          '<span>Extra manual commands logged: <strong style="color:var(--cyan-soft);" id="extraCmdInline">' + extraLoggedCommands + '</strong></span>' +
          '<button type="button" class="btn ghost sm" data-open-kind="cmdstats" data-open-id="cmd-stats">Full Breakdown &rarr;</button>' +
        '</div>' +
      '</div>';
  }

  function getContactBioSummary(c) {
    const nameLow = (c.name || "").toLowerCase();
    const seedSrc = String((c && (c.id || c.name)) || "ct");
    let _h = 0;
    for (let _i = 0; _i < seedSrc.length; _i++) _h = ((_h * 31) + seedSrc.charCodeAt(_i)) >>> 0;
    const pNow = getPhoenixParts();
    let res = null;
    if (nameLow.includes("jose")) res = getJoseBio(pNow);
    else if (nameLow.includes("sammy") || nameLow.includes("sammi")) res = getSammyBio(pNow);
    else res = { state: "Online", activity: "Signal Active", bpm: "", sleeping: false };
    const sleeping = Boolean(res && res.sleeping);
    const bpmNum = sleeping ? (50 + (_h % 9)) : (62 + (_h % 21));
    const durationSec = +(60 / bpmNum).toFixed(2);
    const delaySec = -(((_h % 100) / 100) * durationSec).toFixed(2);
    res.bpmNum = bpmNum;
    res.durationSec = durationSec;
    res.delaySec = delaySec;
    if (!res.bpm) res.bpm = bpmNum + " BPM";
    return res;
  }

  function contactCardHTML(c) {
    const isPink = c.style === "pink";
    const isSpidey = c.style === "spidey";
    const isPurple = c.style === "purple";
    const isGreen = c.style === "green";
    const isRed = c.style === "red";
    const isBlue = c.style === "blue";
    const cardCls = isPink ? " pink" : (isSpidey ? " spidey" : (isPurple ? " purple" : (isGreen ? " ring-green" : (isRed ? " ring-red" : (isBlue ? " ring-blue" : "")))));
    const btnCls = isPink ? "pink" : (isSpidey ? "spidey" : (isPurple ? "purple" : "primary"));
    const ringCol = c.ringColor || (isPink ? "#f472b6" : (isSpidey || isRed ? "#ef4444" : (isPurple ? "#a855f7" : (isGreen ? "#22c55e" : (isBlue ? "#38bdf8" : "#00e5ff")))));
    const badgeImgSrc = c.badgeImg ? (typeof window.resolveAssetUrl === "function" ? window.resolveAssetUrl(c.badgeImg) : c.badgeImg) : "";
    const badgeImgUrl = badgeImgSrc ? (badgeImgSrc + (badgeImgSrc.indexOf("data:") === 0 ? "" : "?v=0.2.30")) : "";
    const badgeInner = badgeImgUrl
      ? '<img src="' + escapeHTML(badgeImgUrl) + '" alt="' + escapeHTML(c.name) + ' badge" class="uplink-badge-img">'
      : (c.icon === "kitty" ? KITTY_SVG : (c.icon === "kuromi" ? KUROMI_SVG : (c.icon === "spider" ? SPIDER_SVG : ICONS.link)));
    const sKey = c.customSoundData || c.soundKey || (c.icon === "spider" || c.icon === "kitty" || c.icon === "kuromi" ? c.icon : "");
    const soundAttr = sKey ? (' data-badge-sound="' + escapeHTML(sKey) + '" role="button" tabindex="0" title="Play badge sound" aria-label="Play ' + escapeHTML(c.name) + ' badge sound"') : ' aria-hidden="true"';
    const hasEmail = c.email && c.email.includes("@");
    const phoneDigits = String(c.phone || "").replace(/[^+0-9]/g, "");
    const hasPhone = phoneDigits.length >= 7;
    const subLabel = hasPhone ? c.phone : (hasEmail ? c.email : "Tap Edit to add phone / email");
    const bio = getContactBioSummary(c);
    const ecgColor = ringCol;
    return (
      '<div class="uplink-card clickable' + cardCls + '" data-open-kind="contact-detail" data-open-id="' + escapeHTML(c.id) + '" style="padding-right:64px;">' +
        '<div class="uplink-corner-badge" style="border-color:' + escapeHTML(ringCol) + '; box-shadow:0 0 14px ' + escapeHTML(ringCol) + '88;"' + soundAttr + ' onclick="event.stopPropagation();">' + badgeInner + '</div>' +
        '<div>' +
          '<h3 class="uplink-name" style="margin-top:6px;">' + escapeHTML(c.name) + '</h3>' +
          '<div class="uplink-email" style="' + ((hasPhone || hasEmail) ? '' : 'color:var(--dim); font-style:italic;') + '">' + escapeHTML(subLabel) + '</div>' +
        '</div>' +
        '<div class="uplink-bio-row">' +
          '<div class="uplink-bio-meta">' +
            '<span class="uplink-bio-state">' + escapeHTML(bio.state) + ' &bull; ' + escapeHTML(bio.activity) + '</span>' +
            '<span class="uplink-bio-bpm">' + escapeHTML(bio.bpm) + '</span>' +
          '</div>' +
          (typeof ecgSvg === "function" ? ecgSvg(ecgColor, bio.sleeping) : "") +
        '</div>' +
      '</div>'
    );
  }

  const STORAGE_KEY_DEL_DECK = "jarvis_command_hub_deleted_deck_v1";
  const STORAGE_KEY_DECK_ORDER = "jarvis_command_hub_deck_order_v1";
  const STORAGE_KEY_PIN_TOP = "jarvis_command_hub_pinned_top_v1";
  let deletedDeckIds = loadJSON(STORAGE_KEY_DEL_DECK, []);
  if (!Array.isArray(deletedDeckIds)) deletedDeckIds = [];
  let deckOrderIds = loadJSON(STORAGE_KEY_DECK_ORDER, []);
  if (!Array.isArray(deckOrderIds)) deckOrderIds = [];
  let pinnedToTopIds = loadJSON(STORAGE_KEY_PIN_TOP, []);
  if (!Array.isArray(pinnedToTopIds)) pinnedToTopIds = [];

  function getBaseDeckTiles() {
    const remTodo = openItems.filter(i => !i.done).length;
    const totalDeadlines = REAL_LIFE_DEADLINES.length + GAME_DEADLINES.length;
    const baseTiles = [
      { kind: "uplinks", id: "uplinks", icon: "link", tag: contactsList.length + " Contacts", title: "Transmission Uplinks", short: "Friends & Family with merged live biometrics & clickable contact cards.", foot: hubBranding.user + " • Direct", variant: "" },
      { kind: "deadlines", id: "deadlines", icon: "clock", tag: totalDeadlines + " Active", title: "Deadlines & Collabs", short: REAL_LIFE_DEADLINES.length + " Real-Life, " + GAME_DEADLINES.length + " Games & Fast Food Collabs.", foot: "Live Timers", variant: "amber" },
      { kind: "gmail-unified", id: "gmail-unified", icon: "mail", tag: "201+ Inbox", title: "Gmail & Inbox", short: "Unified Gmail overview, safeguarded categories & Command Activity.", foot: "Unified Menu", variant: "green" },
      { kind: "kpi-open", id: "kpi-open", icon: "list", tag: remTodo + " Remaining", title: "Unfinished Tasks", short: "Dedicated checklist with live check-off toggles, add & delete.", foot: "Local Vault", variant: remTodo > 0 ? "amber" : "green" },
      { kind: "ready-apps", id: "ready-apps", icon: "focus", tag: READY_APPS_IDS.length + " Functional", title: "Apps", short: "Fully functional apps ready to launch (Task Manager, Focus Cockpit, Watch Vault & more).", foot: "Production", variant: "" },
      { kind: "incubator", id: "incubator", icon: "wrench", tag: INCUBATOR_ITEMS.length + " In Progress", title: "App Incubator", short: "In-development guides, drafts & comparison briefs staged for completion.", foot: "Staging", variant: "amber" },
      { kind: "open-audio", id: "open-audio", icon: "music", tag: "Theme Mapped", title: "Theme, Audio & Static FX", short: "007 Q-Watch or J.A.R.V.I.S. Stark theme, PP7 shot & 2.46s distortion.", foot: "Settings", variant: "" }
    ].map(t => tileEdits[t.id] ? Object.assign({}, t, tileEdits[t.id]) : t);

    return baseTiles.concat(customTiles.map(ct => ({
      kind: "custom-tile", id: ct.id, icon: "doc", tag: ct.tag || "Custom",
      title: ct.title, short: ct.short || "Custom editable Hub tile.", foot: "Custom", variant: ct.variant || ""
    })));
  }

  function renderOverviewDeck() {
    const deck = document.getElementById("overviewHubDeck");
    if (!deck) return;
    let allTiles = getBaseDeckTiles().filter(t => !deletedDeckIds.includes(t.id));
    // Apply saved custom order
    if (deckOrderIds.length > 0) {
      allTiles.sort((a, b) => {
        const ia = deckOrderIds.indexOf(a.id);
        const ib = deckOrderIds.indexOf(b.id);
        return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
      });
    }
    const visible = allTiles.filter(t => matchesSearch(t.title + " " + t.short + " " + t.tag));
    deck.innerHTML = visible.map((t, idx) => {
      const isTopPinned = pinnedToTopIds.includes(t.id);
      return '<div class="deck-tile-wrap">' +
        tileHTML({ kind: t.kind, id: t.id, icon: t.icon, tag: t.tag, title: t.title, short: t.short, footLeft: "      ", variant: t.variant }) +
        '<div class="deck-tile-actions">' +
          '<button type="button" class="deck-move-btn" data-move-deck="' + escapeHTML(t.id) + '" data-dir="-1" title="Move Up">&uarr;</button>' +
          '<button type="button" class="deck-move-btn" data-move-deck="' + escapeHTML(t.id) + '" data-dir="1" title="Move Down">&darr;</button>' +
          '<button type="button" class="deck-pin-btn' + (isTopPinned ? " active" : "") + '" data-pin-top="' + escapeHTML(t.id) + '" title="Pin to Top Deck">' + (isTopPinned ? "Unpin" : "Top") + '</button>' +
          '<button type="button" class="deck-edit-btn" data-edit-tile="' + escapeHTML(t.id) + '" aria-label="Edit tile">Edit</button>' +
          '<button type="button" class="deck-del-btn" data-del-deck-tile="' + escapeHTML(t.id) + '" aria-label="Delete tile">&times;</button>' +
        '</div>' +
      '</div>';
    }).join("");
  
    if (document.body.classList.contains("theme-007")) {
      const deck = document.getElementById("overviewHubDeck");
      if (deck) {
        const dupIds = new Set(["kpi-open", "deadlines", "ready-apps", "incubator", "gmail-unified", "uplinks"]);
        deck.querySelectorAll(".deck-tile-wrap").forEach(w => {
          const eb = w.querySelector("[data-edit-tile]");
          if (eb && dupIds.has(eb.dataset.editTile)) w.style.display = "none";
        });
      }
    }

  }

  function formatCountdown(isoStr) {
    const target = new Date(isoStr).getTime();
    const diff = target - Date.now();
    if (!Number.isFinite(diff) || diff <= 0) return "ENDED / CHECK";
    const d = Math.floor(diff / 86400000);
    const h = Math.floor((diff % 86400000) / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const sec = Math.floor((diff % 60000) / 1000);
    return String(d).padStart(2, "0") + "d " + String(h).padStart(2, "0") + "h " + String(m).padStart(2, "0") + "m " + String(sec).padStart(2, "0") + "s";
  }

  function startDeadlineTickers() {
    if (countdownInterval) clearInterval(countdownInterval);
    countdownInterval = setInterval(() => {
      document.querySelectorAll("[data-countdown-iso]").forEach(el => {
        el.textContent = formatCountdown(el.dataset.countdownIso);
      });
    }, 1000);
  }

  function renderActivityViews() {
    const filtered = activityLog.filter(entry => {
      const ownerTag = entry.owner || (entry.custom ? "ME" : "HIM");
      if (activityOwner !== "US" && ownerTag !== activityOwner) return false;
      if (activityFilter !== "ALL" && entry.category !== activityFilter) return false;
      return matchesSearch(entry.title + " " + entry.detail + " " + entry.category + " " + entry.time);
    });

    const fullEl = document.getElementById("fullActivityList");
    if (fullEl) {
      fullEl.innerHTML = filtered.length
        ? filtered.map(activityRowHTML).join("")
        : '<div class="empty-state">No activity entries match this filter.</div>';
    }


  }

  window._odBaseRender = _odBaseRender;
  function _odBaseRender(kind, id) {
    try { const _dm = document.getElementById("detailModal"); if (_dm) _dm.setAttribute("data-active-kind", kind || ""); window._jchActiveDetailKind = kind || ""; } catch (_) {}
    if (typeof window._jchRestoreChecklistPanel === "function") window._jchRestoreChecklistPanel();
    let tag = "DETAIL";
    let tagVariant = "";
    let title = "";
    let bodyHTML = "";
    const _is007Foot = (typeof hubThemeMode !== "undefined" && hubThemeMode === "007");
    let footHTML = '<span style="font-family:var(--font-mono); font-size:0.72rem; color:var(--dim);">' + (_is007Foot ? "Saved in Q-WATCH" : "Saved in J.A.R.V.I.S. Hub") + '</span>';

    if (kind === "schedule") {
      const s = SCHEDULES.find(x => x.id === id);
      if (!s) return;
      tag = s.tag;
      title = s.title;
      bodyHTML =
        '<div class="spec-grid">' +
          '<div class="spec-box"><div class="k">Cadence</div><div class="v">' + escapeHTML(s.cadence) + '</div></div>' +
          '<div class="spec-box"><div class="k">Time Window</div><div class="v">' + escapeHTML(s.window) + '</div></div>' +
          '<div class="spec-box"><div class="k">Status</div><div class="v" style="color:#6ee7b7;">' + escapeHTML(s.status) + '</div></div>' +
          '<div class="spec-box"><div class="k">Scope</div><div class="v">' + escapeHTML(s.scope) + '</div></div>' +
        '</div>' +
        '<div><p class="detail-section-label">How It Runs</p>' +
        '<ul class="bullet-list">' + s.details.map(d => '<li>' + escapeHTML(d) + '</li>').join("") + '</ul></div>';
    } else if (kind === "app") {
      const a = APPS.find(x => x.id === id);
      if (!a) return;
      tag = a.tag;
      title = a.title;
      const savedChecks = usageChecks[a.id] || {};
      bodyHTML =
        '<div class="detail-callout">' +
          '<strong>Where to launch:</strong> ' + escapeHTML(a.threadNote) +
        '</div>' +
        '<div class="spec-grid">' +
          a.specs.map(sp => '<div class="spec-box"><div class="k">' + escapeHTML(sp.k) + '</div><div class="v">' + escapeHTML(sp.v) + '</div></div>').join("") +
        '</div>' +
        '<div><p class="detail-section-label">Key Capabilities</p>' +
        '<ul class="bullet-list">' + a.features.map(f => '<li>' + escapeHTML(f) + '</li>').join("") + '</ul></div>' +
        '<div><p class="detail-section-label">Quick Usage Checklist (Persisted Locally)</p>' +
        '<div class="check-list">' +
          a.checklist.map((step, idx) => {
            const isChecked = !!savedChecks[idx];
            return (
              '<div class="usage-row' + (isChecked ? " checked" : "") + '" data-usage-app="' + escapeHTML(a.id) + '" data-usage-idx="' + idx + '">' +
                '<div class="usage-box">' + (isChecked ? "&#10003;" : "") + '</div>' +
                '<span>' + escapeHTML(step) + '</span>' +
              '</div>'
            );
          }).join("") +
        '</div></div>';

      if (a.links && a.links.length) {
        footHTML = '<div style="display:flex; gap:8px; flex-wrap:wrap;">' +
          a.links.map(l => '<a class="btn primary sm" href="' + escapeHTML(l.url) + '" target="_blank" rel="noopener noreferrer">' + escapeHTML(l.label) + ' &#8599;</a>').join("") +
          '</div>';
      }
    } else if (kind === "link") {
      const l = LINKS.find(x => x.id === id);
      if (!l) return;
      tag = l.tag;
      title = l.title;
      bodyHTML =
        '<div class="detail-callout">' + escapeHTML(l.short) + '</div>' +
        '<div class="spec-box"><div class="k">Destination URL</div><div class="v" style="font-family:var(--font-mono); font-size:0.74rem; word-break:break-all; color:var(--cyan-soft);">' + escapeHTML(l.url) + '</div></div>' +
        '<div><p class="detail-section-label">Notes</p><ul class="bullet-list">' + l.details.map(d => '<li>' + escapeHTML(d) + '</li>').join("") + '</ul></div>';
      footHTML =
        '<div style="display:flex; gap:8px; flex-wrap:wrap;">' +
          '<button type="button" class="btn ghost sm" data-copy-text="' + escapeHTML(l.url) + '">Copy URL</button>' +
          '<a class="btn primary sm" href="' + escapeHTML(l.url) + '" target="_blank" rel="noopener noreferrer">' + escapeHTML(l.buttonText) + ' &#8599;</a>' +
        '</div>';
    } else if (kind === "media") {
      const m = MEDIA_AND_GUIDES.find(x => x.id === id);
      if (!m) return;
      tag = m.tag;
      tagVariant = m.tag === "Guide" ? "amber" : "";
      title = m.title;
      bodyHTML =
        '<div class="detail-callout ' + (m.tag === "Guide" ? "amber" : "") + '">' + escapeHTML(m.threadNote) + '</div>' +
        '<div class="spec-grid">' +
          m.specs.map(sp => '<div class="spec-box"><div class="k">' + escapeHTML(sp.k) + '</div><div class="v">' + escapeHTML(sp.v) + '</div></div>').join("") +
        '</div>' +
        '<div><p class="detail-section-label">Summary</p><ul class="bullet-list">' + m.details.map(d => '<li>' + escapeHTML(d) + '</li>').join("") + '</ul></div>';
    } else if (kind === "sweep") {
      tag = "7,529+ Cleared";
      tagVariant = "green";
      title = GMAIL_SWEEP.title;
      const maxBatch = 3823;
      const rows = [
        { label: "Dec 17 Total", count: GMAIL_SWEEP.dec17, cls: "amber" }
      ].concat(GMAIL_SWEEP.dec18Batches.map(b => ({ label: b.label, count: b.count, cls: "" })));

      bodyHTML =
        '<div class="spec-grid">' +
          '<div class="spec-box"><div class="k">Total Threads Trashed</div><div class="v" style="color:var(--cyan);">7,529+ (3,823+ Dec 17 + 3,706 Dec 18)</div></div>' +
          '<div class="spec-box"><div class="k">High-Volume Unsubscribes</div><div class="v" style="color:var(--amber-soft);">31 senders unsubscribed</div></div>' +
        '</div>' +
        '<div><p class="detail-section-label">Sweep Breakdown by Batch</p>' +
          '<div class="bar-group">' +
            rows.map(r => {
              const w = Math.max(4, Math.round((r.count / maxBatch) * 100));
              return (
                '<div class="bar-row">' +
                  '<span style="color:var(--muted);">' + escapeHTML(r.label) + '</span>' +
                  '<div class="bar-track"><div class="bar-fill ' + r.cls + '" style="width:' + w + '%;"></div></div>' +
                  '<span style="text-align:right; color:var(--text);">' + r.count.toLocaleString() + (r.cls === "amber" ? "+" : "") + '</span>' +
                '</div>'
              );
            }).join("") +
          '</div>' +
        '<div><p class="detail-section-label">Categories Zeroed Out (Count: 0)</p>' +
          '<div class="pill-cloud">' +
            GMAIL_SWEEP.zeroed.map(z => '<span class="tag green">' + escapeHTML(z) + ' &bull; 0</span>').join("") +
          '</div>' +
        '<div><p class="detail-section-label">Safeguarded Categories Kept Intact</p>' +
          '<div class="pill-cloud">' +
            GMAIL_SWEEP.safeguarded.map(s => '<span class="safe-pill">' + escapeHTML(s) + '</span>').join("") +
          '</div>' +
        '</div>';

      footHTML =
        '<div style="display:flex; gap:8px; flex-wrap:wrap;">' +
          '<a class="btn primary sm" href="https://mail.google.com/" target="_blank" rel="noopener noreferrer">Open Gmail to Empty Trash &#8599;</a>' +
        '</div>';
    } else if (kind === "safeguard") {
      const cat = SAFEGUARDED_CATEGORIES.find(x => x.id === id);
      if (!cat) return;
      tag = "SAFEGUARDED";
      tagVariant = "green";
      title = cat.title;
      bodyHTML =
        '<div class="detail-callout">Tap any email below to open it directly in Gmail.</div>' +
        '<div class="cmd-detail-list">' +
          cat.items.map(it =>
            '<a class="email-link-row" href="' + escapeHTML(it.url) + '" target="_blank" rel="noopener noreferrer">' +
              '<div><div class="lbl">' + escapeHTML(it.title) + '</div><div class="sub">' + escapeHTML(it.detail) + '</div></div>' +
              '<span style="font-family:var(--font-mono); font-size:0.74rem; color:#6ee7b7; white-space:nowrap;">OPEN &#8599;</span>' +
            '</a>'
          ).join("") +
        '</div>';
    } else if (kind === "calendar") {
      tag = calEvents.length + " EVENTS";
      title = "Calendar & Sub-Calendars";
      const list = calEvents.filter(ev => calFilterTab === "All" || ev.category === calFilterTab)
        .slice().sort((a, b) => (a.date || "").localeCompare(b.date || ""));
      bodyHTML =
        '<div class="owner-tabs" role="group" aria-label="Sub-calendar filter">' +
          ["All", "Games", "Real-Life"].map(tb =>
            '<button type="button" class="owner-tab-btn' + (calFilterTab === tb ? " active" : "") + '" data-cal-tab="' + tb + '">' + tb + '</button>'
          ).join("") +
        '</div>' +
        '<div class="cmd-detail-list">' +
          (list.length ? list.map(ev =>
            '<div class="cmd-detail-row" style="flex-wrap:wrap;">' +
              '<div><div class="lbl">' + escapeHTML(ev.title) + ' <span class="tag' + (ev.category === "Games" ? " amber" : "") + '" style="margin-left:6px; font-size:0.58rem;">' + escapeHTML(ev.category) + '</span></div>' +
              '<div class="sub">' + escapeHTML(ev.note || "") + '</div></div>' +
              '<div style="display:flex; align-items:center; gap:8px;">' +
                '<div class="val" style="font-size:0.76rem;">' + escapeHTML(ev.date) + '</div>' +
                '<button type="button" class="btn danger sm" data-del-cal="' + escapeHTML(ev.id) + '">&times;</button>' +
              '</div>' +
            '</div>'
          ).join("") : '<div class="empty-state">No events in this sub-calendar.</div>') +
        '</div>' +
        '<form class="add-contact-form" id="addCalEventForm">' +
          '<input type="text" id="newCalTitle" placeholder="Event title" required>' +
          '<input type="date" id="newCalDate" value="2026-12-26" required>' +
          '<select id="newCalCat"><option value="Real-Life">Real-Life</option><option value="Games">Games</option></select>' +
          '<button type="submit" class="btn primary sm">+ Add Event</button>' +
        '</form>';
    } else if (kind === "biometrics") {
      const pNow = getPhoenixParts();
      const jose = getJoseBio(pNow);
      const sammy = getSammyBio(pNow);
      tag = "LIVE • " + pNow.label;
      title = "Biometrics & Schedules";
      bodyHTML =
        '<div class="detail-callout">Live schedule-based biometrics reading <strong>America/Phoenix</strong> clock (updates every minute).</div>' +
        '<div class="uplinks-grid">' +
          '<div class="uplink-card spidey" style="padding-right:58px;">' +
            '<div class="uplink-corner-badge" data-badge-sound="spider" role="button" tabindex="0" title="Play Spider-Man sound" aria-label="Play Spider-Man sound">' + SPIDER_SVG + '</div>' +
            '<span class="uplink-badge">' + escapeHTML(jose.state.toUpperCase()) + ' &bull; ' + escapeHTML(jose.bpm) + '</span>' +
            '<h3 class="uplink-name" style="margin-top:6px;">Jose</h3>' +
            '<div style="font-size:0.86rem; color:#dbeafe;">Now: <strong>' + escapeHTML(jose.activity) + '</strong></div>' +
            '<div style="margin-top:6px;">' + ecgSvg("#ff3b4e", jose.sleeping) + '</div>' +
            '<div class="sub" style="margin-top:4px; line-height:1.45;">08–12 School &bull; 12–14 Transit &bull; 14–16 Home &bull; 16–19 Gaming &bull; 19–20 Home &bull; 20–21 Eating &bull; 21–23 Gaming &bull; 23–08 Sleep</div>' +
          '</div>' +
          '<div class="uplink-card pink" style="padding-right:58px;">' +
            '<div class="uplink-corner-badge" data-badge-sound="kitty" role="button" tabindex="0" title="Play Hello Kitty sound" aria-label="Play Hello Kitty sound">' + KITTY_SVG + '</div>' +
            '<span class="uplink-badge">' + escapeHTML(sammy.state.toUpperCase()) + ' &bull; ' + escapeHTML(sammy.bpm) + '</span>' +
            '<h3 class="uplink-name" style="margin-top:6px;">Sammy</h3>' +
            '<div style="font-size:0.86rem; color:#fce7f3;">Now: <strong>' + escapeHTML(sammy.activity) + '</strong></div>' +
            '<div style="margin-top:6px;">' + ecgSvg("#ff4da6", sammy.sleeping) + '</div>' +
            '<div class="sub" style="margin-top:4px; line-height:1.45;">Awake 05–23 &bull; Sleep 23–05 &bull; Wed–Sat: Work (w/ shift transit) &bull; Sun–Tue: Home / Off</div>' +
          '</div>' +
        '</div>';
    } else if (kind === "edit-kpi") {
      const kDef = getTopKpiDefs().find(x => x.id === id);
      if (!kDef) return;
      tag = "EDIT KPI TILE";
      title = "Edit " + kDef.label;
      bodyHTML =
        '<form class="brand-edit-box" id="editKpiForm" data-kpi-id="' + escapeHTML(kDef.id) + '">' +
          '<label style="font-size:0.75rem; color:var(--muted);">Value<input type="text" id="ekVal" required value="' + escapeHTML(kDef.value) + '" style="width:100%; margin-top:4px;"></label>' +
          '<label style="font-size:0.75rem; color:var(--muted);">Label<input type="text" id="ekLabel" required value="' + escapeHTML(kDef.label) + '" style="width:100%; margin-top:4px;"></label>' +
          '<label style="font-size:0.75rem; color:var(--muted);">Subtitle Hint<input type="text" id="ekHint" value="' + escapeHTML(kDef.hint) + '" style="width:100%; margin-top:4px;"></label>' +
          '<button type="submit" class="btn primary sm" style="align-self:flex-start; margin-top:6px;">Save KPI Tile</button>' +
        '</form>';
    } else if (kind === "custom-tile") {
      const ct = customTiles.find(x => x.id === id);
      if (!ct) return;
      tag = ct.tag || "CUSTOM TILE";
      title = ct.title;
      bodyHTML = '<div class="detail-callout">' + escapeHTML(ct.short || "Custom editable tile saved locally in your Hub.") + '</div>';
      footHTML = '<button type="button" class="btn sm" data-edit-tile="' + escapeHTML(ct.id) + '">Edit Tile</button>';
    } else if (kind === "edit-tile") {
      const isNew = id === "__new__";
      const existingCustom = customTiles.find(x => x.id === id);
      const ov = tileEdits[id] || {};
      tag = isNew ? "NEW TILE" : "EDIT TILE";
      title = isNew ? "Add Custom Tile" : "Edit Tile";
      bodyHTML =
        '<form class="brand-edit-box" id="editTileForm" data-tile-id="' + escapeHTML(id) + '">' +
          '<label style="font-size:0.75rem; color:var(--muted);">Tile Title<input type="text" id="etTitle" required value="' + escapeHTML(existingCustom ? existingCustom.title : (ov.title || "")) + '" placeholder="e.g. Weekend Projects" style="width:100%; margin-top:4px;"></label>' +
          '<label style="font-size:0.75rem; color:var(--muted);">Tag / Badge<input type="text" id="etTag" value="' + escapeHTML(existingCustom ? existingCustom.tag : (ov.tag || "")) + '" placeholder="e.g. Active" style="width:100%; margin-top:4px;"></label>' +
          '<label style="font-size:0.75rem; color:var(--muted);">Description<input type="text" id="etShort" value="' + escapeHTML(existingCustom ? existingCustom.short : (ov.short || "")) + '" placeholder="Short tile summary" style="width:100%; margin-top:4px;"></label>' +
          '<div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:6px;">' +
            '<button type="submit" class="btn primary sm">Save Tile</button>' +
            (existingCustom ? '<button type="button" class="btn danger sm" id="deleteCustomTileBtn">Delete Tile</button>' : '') +
          '</div>' +
        '</form>';
    } else if (kind === "edit-contact") {
      const ct = contactsList.find(x => x.id === id);
      if (!ct) return;
      if (!window._jchCtDraft || window._jchCtDraft.mode !== "edit-contact" || window._jchCtDraft.editId !== ct.id) {
        if (typeof window._jchBuildContactDraft === "function") window._jchBuildContactDraft("edit-contact", ct);
      }
      window._jchLastContactId = ct.id;
      window._jchCtReturnTarget = { kind: "edit-contact", id: ct.id };
      tag = "EDIT CONTACT";
      title = "Edit " + ct.name;
      bodyHTML = (typeof window._jchRenderContactEditorHTML === "function" && window._jchCtDraft) ? window._jchRenderContactEditorHTML(window._jchCtDraft) : "";
    } else if (kind === "uplinks") {
      try { if (typeof ensureAudioContext === "function") ensureAudioContext(); if (typeof loadUplinkTapBuffer === "function") loadUplinkTapBuffer(); } catch (_) {}
      tag = "ALL CONTACTS";
      title = "Transmission Uplinks";
      const _ctFolders = (typeof window.getJchContactFolders === "function") ? window.getJchContactFolders() : ["Family", "Friends"];
      const _filtered = uplinksFilter === "all"
        ? contactsList
        : contactsList.filter(c => String(c.group || "") === uplinksFilter);
      bodyHTML =
        '<div class="uplinks-toolbar">' +
          '<div class="owner-tabs uplinks-filter-bar" role="tablist" aria-label="Filter contacts" style="overflow-x:auto;scrollbar-width:none;">' +
            '<button type="button" class="owner-tab-btn' + (uplinksFilter === "all" ? " active" : "") + '" data-uplink-filter="all">All</button>' +
            _ctFolders.map(fn => '<button type="button" class="owner-tab-btn' + (uplinksFilter === fn ? " active" : "") + '" data-uplink-filter="' + escapeHTML(fn) + '">' + escapeHTML(fn) + '</button>').join("") +
          '</div>' +
          '<button type="button" class="btn primary sm uplinks-add-toggle" id="toggleAddContactDrawer" title="Add Contact">+</button>' +
        '</div>' +
        '<div class="uplinks-grid">' +
          (_filtered.length ? _filtered.map(contactCardHTML).join("") : '<div class="empty-state">No contacts in this group yet.</div>') +
        '</div>';
    } else if (kind === "ai-squad") {
      tag = "DATA-SAVER TERMINAL";
      title = "AI Squad";
      bodyHTML = '<div id="aiSquadBody" class="ai-squad-fullscreen"></div>';
      setTimeout(() => { if (typeof window._jchRenderSquadInto === "function") window._jchRenderSquadInto(); }, 0);
    } else if (kind === "ai-squad-bot-settings") {
      tag = "AI SQUAD";
      title = "Bot Settings";
      bodyHTML = '<div id="aiSquadBotSettingsBody" class="ai-squad-fullscreen"></div>';
      setTimeout(() => { if (typeof window._jchRenderBotSettingsInto === "function") window._jchRenderBotSettingsInto(id); }, 0);
    } else if (kind === "ai-squad-new-bot") {
      tag = "AI SQUAD";
      title = "New Bot";
      bodyHTML =
        '<form class="brand-edit-box" id="newBotForm">' +
          '<label style="font-size:0.75rem; color:var(--muted);">Bot Name<input type="text" id="nbName" required placeholder="e.g. Moneypenny" style="width:100%; margin-top:4px;"></label>' +
          '<label style="font-size:0.75rem; color:var(--muted);">Specialty / Role<input type="text" id="nbRole" required placeholder="e.g. Research & Briefings" style="width:100%; margin-top:4px;"></label>' +
          '<label style="font-size:0.75rem; color:var(--muted);">System Focus<input type="text" id="nbFocus" placeholder="Optional concise instructions" style="width:100%; margin-top:4px;"></label>' +
          '<button type="submit" class="btn primary sm" style="align-self:flex-start; margin-top:6px;">Create Bot</button>' +
        '</form>';
    } else if (kind === "add-contact") {
      if (!window._jchCtDraft || window._jchCtDraft.mode !== "add-contact") {
        if (typeof window._jchBuildContactDraft === "function") window._jchBuildContactDraft("add-contact", null);
      }
      window._jchCtReturnTarget = { kind: "add-contact", id: "add-contact" };
      tag = "TRANSMISSION UPLINKS";
      title = "Add Contact";
      bodyHTML = (typeof window._jchRenderContactEditorHTML === "function" && window._jchCtDraft) ? window._jchRenderContactEditorHTML(window._jchCtDraft) : "";
    } else if (kind === "ai-badge-gen") {
      tag = "AI BADGE STUDIO";
      title = "AI Badge Studio";
      bodyHTML = typeof window._jchRenderAiBadgeStudioHTML === "function" ? window._jchRenderAiBadgeStudioHTML() : "";
    } else if (kind === "pick-badge-preset") {
      tag = "BADGE COLLECTION";
      title = "Choose Badge";
      bodyHTML = typeof window._jchRenderBadgePickerHTML === "function" ? window._jchRenderBadgePickerHTML() : "";
    } else if (kind === "pick-sound-preset") {
      tag = "PRESET SOUNDS";
      title = "Choose Sound";
      bodyHTML = typeof window._jchRenderSoundPickerHTML === "function" ? window._jchRenderSoundPickerHTML() : "";
    } else if (kind === "ai-sound-gen") {
      tag = "AI SOUND STUDIO";
      title = "AI Sound Studio";
      bodyHTML = typeof window._jchRenderAiSoundStudioHTML === "function" ? window._jchRenderAiSoundStudioHTML() : "";
    } else if (kind === "deadlines") {
      const totalD = REAL_LIFE_DEADLINES.length + GAME_DEADLINES.length;
      tag = totalD + " ACTIVE";
      tagVariant = "amber";
      title = "Deadlines Tracker";
      bodyHTML =
        '<div class="owner-tabs" role="group" aria-label="Deadline category">' +
          '<button type="button" class="owner-tab-btn' + (deadlineTab === "real" ? " active" : "") + '" data-dl-tab="real">Real-Life (' + REAL_LIFE_DEADLINES.length + ')</button>' +
          '<button type="button" class="owner-tab-btn' + (deadlineTab === "games" ? " active" : "") + '" data-dl-tab="games">Video Games (' + GAME_DEADLINES.length + ')</button>' +
          '<button type="button" class="owner-tab-btn' + (deadlineTab === "collabs" ? " active" : "") + '" data-dl-tab="collabs">Fast Food Collabs</button>' +
        '</div>' +
        (deadlineTab === "real"
          ? '<div class="cmd-detail-list">' + REAL_LIFE_DEADLINES.map(d =>
              '<div class="cmd-detail-row"><div><div class="lbl">' + escapeHTML(d.title) + '</div><div class="sub">' + escapeHTML(d.note) + '</div></div><div class="val" style="font-size:0.74rem; color:var(--amber-soft);">' + escapeHTML(d.due) + '</div></div>'
            ).join("") + '</div>'
          : (deadlineTab === "games"
            ? (function () {
                const fnList = GAME_DEADLINES.filter(g => /fortnite/i.test(g.title));
                const owList = GAME_DEADLINES.filter(g => /overwatch/i.test(g.title));
                const otherList = GAME_DEADLINES.filter(g => !/fortnite|overwatch/i.test(g.title));
                const renderRows = (arr) => '<div class="cmd-detail-list">' + arr.map(g =>
                  '<div class="cmd-detail-row vg-dl-row">' +
                    '<div class="vg-dl-meta"><div class="lbl">' + escapeHTML(g.title) + '</div><div class="sub">' + escapeHTML(g.display) + '</div></div>' +
                    '<div class="countdown-pill vg-dl-countdown" data-countdown-iso="' + escapeHTML(g.targetIso) + '">' + formatCountdown(g.targetIso) + '</div>' +
                  '</div>'
                ).join("") + '</div>';
                const makeFolder = (fid, label, arr) =>
                  '<div class="ff-subtile is-collapsed vg-game-folder" data-vg-folder="' + fid + '">' +
                    '<button type="button" class="ff-subtile-head" aria-expanded="false">' +
                      '<div class="ff-subtile-info">' +
                        '<div class="ff-subtile-title">' + label + '</div>' +
                        '<div class="ff-subtile-meta">' + arr.length + ' active deadline' + (arr.length === 1 ? '' : 's') + '</div>' +
                      '</div>' +
                      '<span class="ff-subtile-chev">&#8250;</span>' +
                    '</button>' +
                    '<div class="ff-subtile-body">' + renderRows(arr) + '</div>' +
                  '</div>';
                return '<div class="ff-subtile-list">' +
                  makeFolder("fortnite", "Fortnite", fnList) +
                  makeFolder("overwatch", "Overwatch", owList) +
                  (otherList.length ? makeFolder("other-games", "Other Games", otherList) : "") +
                '</div>';
              })()
            : (typeof renderCollabsCleanHtml === "function" ? renderCollabsCleanHtml() : "")
          )
        );
    } else if (kind === "ready-apps") {
      const readyList = APPS.filter(a => READY_APPS_IDS.includes(a.id));
      tag = readyList.length + " READY";
      title = "Apps (Fully Functional)";
      bodyHTML =
        '<div class="detail-callout">Fully functional apps ready to use. Tap any item for full specs &amp; persisted checklist.</div>' +
        '<div class="cmd-detail-list">' +
          readyList.map(ap =>
            '<button type="button" class="cmd-detail-row" style="width:100%; text-align:left; cursor:pointer; appearance:none;" data-open-kind="app" data-open-id="' + escapeHTML(ap.id) + '">' +
              '<div><div class="lbl">' + escapeHTML(ap.title) + '</div><div class="sub">' + escapeHTML(ap.short) + '</div></div>' +
              '<div class="val" style="font-size:0.76rem;">OPEN &#8599;</div>' +
            '</button>'
          ).join("") +
        '</div>';
    } else if (kind === "incubator") {
      tag = INCUBATOR_ITEMS.length + " STAGING";
      tagVariant = "amber";
      title = "Apps & Trackers Incubator";
      bodyHTML =
        '<div class="detail-callout amber">Unfinished drafts, guides, and in-development trackers staged before graduating to Apps.</div>' +
        '<div class="cmd-detail-list">' +
          INCUBATOR_ITEMS.map(it =>
            '<div class="cmd-detail-row"><div><div class="lbl">' + escapeHTML(it.title) + '</div><div class="sub">' + escapeHTML(it.detail) + '</div></div><div class="val" style="font-size:0.72rem; color:var(--amber-soft);">' + escapeHTML(it.stage) + '</div></div>'
          ).join("") +
        '</div>';
    } else if (kind === "kpi-schedules") {
      tag = "AUTOMATION & SCHEDULES";
      title = "Automation & Schedules";
      bodyHTML =
        '<div class="detail-callout">Changes save locally here — tap <strong>Copy Schedule Request</strong> to paste to ' + escapeHTML(hubBranding.assistant) + ' in chat to update live schedules.</div>' +
        '<div class="auto-card">' +
          '<div class="auto-row"><div><div class="lbl">Google Keep Auto-Sync Interval</div><div class="sub">Preferred check cadence for Keep notes</div></div>' +
          '<div class="auto-controls"><select id="keepSyncSelect">' +
            ["Every 15m", "Every 30m", "1h", "Daily", "Manual"].map(opt =>
              '<option value="' + opt + '"' + (automationPrefs.keepSync === opt ? " selected" : "") + '>' + opt + '</option>'
            ).join("") +
          '</select></div></div>' +
        '</div>' +
        '<div class="cmd-detail-list">' +
          automationPrefs.tasks.map((t, idx) =>
            '<div class="auto-card">' +
              '<div class="auto-row">' +
                '<div><div class="lbl">' + escapeHTML(t.title) + '</div><div class="sub">' + escapeHTML(t.window) + '</div></div>' +
                '<label class="switch" aria-label="Toggle schedule"><input type="checkbox" data-auto-toggle="' + idx + '"' + (t.enabled ? " checked" : "") + '><span class="switch-track"><span class="switch-thumb"></span></span></label>' +
              '</div>' +
              '<div class="auto-controls">' +
                '<select data-auto-freq="' + idx + '">' +
                  ["Daily", "Weekly", "Hourly", "Paused"].map(fq => '<option value="' + fq + '"' + (t.freq === fq ? " selected" : "") + '>' + fq + '</option>').join("") +
                '</select>' +
                '<span style="font-family:var(--font-mono); font-size:0.7rem; color:var(--muted);">Every</span>' +
                '<input type="range" class="audio-slider" style="width:90px;" min="1" max="7" value="' + (t.interval || 1) + '" data-auto-interval="' + idx + '">' +
                '<span style="font-family:var(--font-mono); font-size:0.7rem; color:var(--cyan-soft);" id="autoIntVal-' + idx + '">' + (t.interval || 1) + 'x</span>' +
              '</div>' +
            '</div>'
          ).join("") +
        '</div>';
      footHTML = '<button type="button" class="btn primary sm" id="copyScheduleReqBtn">Copy Schedule Request</button>';
    } else if (kind === "kpi-apps") {
      tag = APPS.length + " APPS & TRACKERS";
      title = "Apps & Interactive Trackers";
      bodyHTML =
        '<div class="detail-callout">Tap any card below to open its full-screen specification and persisted quick-usage checklist.</div>' +
        '<div class="cmd-detail-list">' +
          APPS.map(ap =>
            '<button type="button" class="cmd-detail-row" style="width:100%; text-align:left; cursor:pointer; appearance:none;" data-open-kind="app" data-open-id="' + escapeHTML(ap.id) + '">' +
              '<div><div class="lbl">' + escapeHTML(ap.title) + '</div><div class="sub">' + escapeHTML(ap.short) + '</div></div>' +
              '<div class="val" style="font-size:0.78rem;">OPEN &#8599;</div>' +
            '</button>'
          ).join("") +
        '</div>';
      footHTML = '<button type="button" class="btn primary sm" data-jump-tab="apps" id="kpiJumpApps">View Apps Tab &rarr;</button>';
    } else if (kind === "kpi-open") {
      const rem = openItems.filter(i => !i.done).length;
      tag = rem + " REMAINING";
      tagVariant = rem > 0 ? "amber" : "green";
      title = "Unfinished Tasks";
      detailTag.className = "tag" + (tagVariant ? " " + tagVariant : "");
      detailTag.textContent = tag;
      detailTitle.textContent = title;
      detailBody.innerHTML = "";
      const viewOpen = document.getElementById("view-open");
      const sec = viewOpen ? viewOpen.querySelector("section.section-block") : null;
      if (sec) detailBody.appendChild(sec);
      detailFoot.innerHTML = '';
      detailFoot.style.display = 'none';
      detailModal.classList.remove("holo-flash");
      void detailModal.offsetWidth;
      detailModal.classList.add("open", "holo-flash");
      if (typeof pushPageHistory === "function") pushPageHistory("detail");
      if (typeof showToast === "function") showToast("OPENED: " + title);
      return;
    } else if (kind === "cmdstats") {
      tag = "VERIFIED TOTALS";
      tagVariant = "";
      title = "Command Activity (Verified Totals)";
      bodyHTML =
        '<div class="detail-callout">Synced snapshot &middot; Live Gemini quota isn&rsquo;t accessible in chat. These numbers reflect verified actions across Dec 17–18, 2026.</div>' +
        '<div class="spec-grid">' +
          '<div class="spec-box"><div class="k">Manual Extra Commands Logged</div><div class="v" id="modalExtraCmdCount" style="color:var(--cyan); font-family:var(--font-mono); font-size:1.15rem;">' + extraLoggedCommands + '</div></div>' +
          '<div class="spec-box"><div class="k">Quick Tally</div><div class="v"><button type="button" class="btn primary sm" id="logPlusOneBtn">+1 Log Command</button></div></div>' +
        '</div>' +
        '<div><p class="detail-section-label">' + escapeHTML(COMMAND_STATS.dailyLabel) + '</p>' +
          '<div class="cmd-detail-list">' +
            COMMAND_STATS.daily.map(r =>
              '<div class="cmd-detail-row"><div><div class="lbl">' + escapeHTML(r.label) + '</div><div class="sub">' + escapeHTML(r.note) + '</div></div><div class="val">' + escapeHTML(r.value) + '</div></div>'
            ).join("") +
          '</div>' +
        '<div><p class="detail-section-label">' + escapeHTML(COMMAND_STATS.weeklyLabel) + '</p>' +
          '<div class="cmd-detail-list">' +
            COMMAND_STATS.weekly.map(r =>
              '<div class="cmd-detail-row"><div><div class="lbl">' + escapeHTML(r.label) + '</div><div class="sub">' + escapeHTML(r.note) + '</div></div><div class="val">' + escapeHTML(r.value) + '</div></div>'
            ).join("") +
          '</div>' +
        '</div>';
    } else if (kind === "open") {
      const item = openItems.find(x => x.id === id);
      if (!item) return;
      tag = item.done ? "Completed" : (item.priority.toUpperCase() + " PRIORITY");
      tagVariant = item.done ? "green" : (item.priority === "high" ? "amber" : "");
      title = item.title;
      bodyHTML =
        '<div class="detail-callout ' + (item.done ? "" : "amber") + '">' +
          escapeHTML(item.note || "No extra notes recorded for this item.") +
        '</div>' +
        '<div class="spec-grid">' +
          '<div class="spec-box"><div class="k">Status</div><div class="v">' + (item.done ? "Completed" : "Open / Remaining") + '</div></div>' +
          '<div class="spec-box"><div class="k">Priority</div><div class="v" style="text-transform:capitalize;">' + escapeHTML(item.priority || "normal") + '</div></div>' +
        '</div>';
      footHTML =
        '<div style="display:flex; gap:8px; flex-wrap:wrap;">' +
          '<button type="button" class="btn ' + (item.done ? "ghost" : "primary") + ' sm" data-modal-toggle-id="' + escapeHTML(item.id) + '">' + (item.done ? "Mark Remaining" : "Mark Completed") + '</button>' +
          (item.url ? '<a class="btn amber sm" href="' + escapeHTML(item.url) + '" target="_blank" rel="noopener noreferrer">' + escapeHTML(item.urlLabel || "Open Link") + ' &#8599;</a>' : '') +
        '</div>';
    }

    detailTag.className = "tag" + (tagVariant ? " " + tagVariant : "");
    detailTag.textContent = tag;
    detailTitle.textContent = title;
    detailBody.innerHTML = bodyHTML;
    const _hasActionBtn = /<button\b|<a\b/i.test(footHTML || '');
    if (_hasActionBtn) { detailFoot.innerHTML = footHTML; detailFoot.style.display = 'flex'; } else { detailFoot.innerHTML = ''; detailFoot.style.display = 'none'; }
    detailModal.classList.remove("holo-flash");
    void detailModal.offsetWidth;
    detailModal.classList.add("open", "holo-flash");
    if (detailModal && !detailModal.classList.contains("open")) pushPageHistory("detail");
    const shortTitle = title.length > 34 ? title.slice(0, 32).trim() + "…" : title;
    showToast("OPENED: " + shortTitle);
  }

  function pushPageHistory(pageName) {
    try {
      if (!history.state || history.state.jchPage !== pageName) {
        history.pushState({ jchPage: pageName }, "");
      }
    } catch (_) {}
  }

  function closeDetail(fromPopState) {
    if (typeof window._jchStopSquadVoice === "function") { try { window._jchStopSquadVoice(false); } catch (_) {} }
    try { if (typeof stopUplinkNoiseLoop === "function") stopUplinkNoiseLoop(); } catch (_) {}
    const _cmR = document.getElementById("closeModalBtn");
    if (_cmR) {
      _cmR.innerHTML = "&larr; Back";
      _cmR.setAttribute("aria-label", "Back");
      if (typeof window._jchRestoreChecklistPanel === "function") window._jchRestoreChecklistPanel();
    }
    window._jchCurrentDetailKind = "";
    window._jchCurrentDetailId = "";
    const wasOpen = detailModal.classList.contains("open");
    if (typeof window._jchRestoreChecklistPanel === "function") window._jchRestoreChecklistPanel();
    if (wasOpen) playSfx("close");
    detailModal.classList.remove("open", "holo-flash");
    if (selectedTileEl) {
      selectedTileEl.classList.remove("tile-selected");
      selectedTileEl = null;
    }
    if (wasOpen && !fromPopState) {
      try {
        /* v0.2.56: history.back managed by stepBackOneLevel */
      } catch (_) {}
    }
  
    if (typeof resetFolders === "function") resetFolders();
    const _dmC = document.getElementById("detailModal");
    if (_dmC) _dmC.classList.remove("open");
  }
  window.setDeadlineTab = function (t) { deadlineTab = t; };
  window.closeDetail = closeDetail;

  /* v0.2.56: duplicate popstate removed — handled by single stepBackOneLevel() listener */
function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast("Copied URL to clipboard")).catch(() => fallbackCopy(text));
    } else {
      fallbackCopy(text);
    }
  }

  function fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      showToast("Copied URL to clipboard");
    } catch (_) {
      showToast("Copy unavailable");
    }
    document.body.removeChild(ta);
  }

  function toggleOpenItem(id) {
    const item = openItems.find(x => x.id === id);
    if (!item) return;
    item.done = !item.done;
    saveJSON(STORAGE_KEY_ITEMS, openItems);
    playSfx(item.done ? "check" : "uncheck");
    renderAll();
    showToast(item.done ? "Marked completed" : "Moved back to remaining");
  }

  function deleteOpenItem(id) {
    openItems = openItems.filter(x => x.id !== id);
    saveJSON(STORAGE_KEY_ITEMS, openItems);
    renderAll();
    showToast("Item removed");
  }

  // Event delegation
  document.addEventListener("click", (e) => {
    const tabJump = e.target.closest("[data-jump-tab]");
    if (tabJump) {
      playSfx("tab");
      if (detailModal.classList.contains("open")) closeDetail(true);
      setTab(tabJump.dataset.jumpTab, true);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const tabBtn = e.target.closest(".tab-btn");
    if (tabBtn) {
      playSfx("tab");
      setTab(tabBtn.dataset.tab, true);
      return;
    }

    const cmdModeBtn = e.target.closest("[data-cmd-mode]");
    if (cmdModeBtn) {
      e.stopPropagation();
      cmdStatsMode = cmdModeBtn.dataset.cmdMode;
      playSfx("tick");
      renderCommandStatsCard();
      showToast("STATS: " + cmdStatsMode.toUpperCase());
      return;
    }

    const plusOneBtn = e.target.closest("#logPlusOneBtn");
    if (plusOneBtn) {
      extraLoggedCommands += 1;
      saveJSON(STORAGE_KEY_CMD_COUNT, extraLoggedCommands);
      playSfx("log");
      const mEl = document.getElementById("modalExtraCmdCount");
      if (mEl) mEl.textContent = String(extraLoggedCommands);
      renderCommandStatsCard();
      showToast("LOGGED +1 COMMAND (" + extraLoggedCommands + ")");
      return;
    }

    const ownerBtn = e.target.closest("[data-act-owner]");
    if (ownerBtn) {
      activityOwner = ownerBtn.dataset.actOwner;
      document.querySelectorAll("[data-act-owner]").forEach(b => b.classList.toggle("active", b === ownerBtn));
      playSfx("tick");
      renderActivityViews();
      return;
    }

    const dlTabBtn = e.target.closest("[data-dl-tab]");
    if (dlTabBtn) {
      deadlineTab = dlTabBtn.dataset.dlTab;
      playSfx("tick");
      openDetail("deadlines", "deadlines");
      return;
    }

    const actFilterBtn = e.target.closest("[data-act-filter]");
    if (actFilterBtn) {
      activityFilter = actFilterBtn.dataset.actFilter;
      document.querySelectorAll("[data-act-filter]").forEach(b => b.classList.toggle("active", b === actFilterBtn));
      playSfx("tick");
      renderActivityViews();
      return;
    }

    const delActBtn = e.target.closest("[data-del-activity]");
    if (delActBtn) {
      const aid = delActBtn.dataset.delActivity;
      activityLog = activityLog.filter(x => x.id !== aid);
      saveJSON(STORAGE_KEY_ACTIVITY, activityLog);
      playSfx("uncheck");
      renderAll();
      showToast("LOG ENTRY REMOVED");
      return;
    }

    const filterBtn = e.target.closest("[data-filter]");
    if (filterBtn) {
      openFilter = filterBtn.dataset.filter;
      document.querySelectorAll("[data-filter]").forEach(b => b.classList.toggle("active", b === filterBtn));
      playSfx("tick");
      renderFullOpen();
      return;
    }

    const toggleBtn = e.target.closest("[data-toggle-id]");
    if (toggleBtn) {
      e.stopPropagation();
      toggleOpenItem(toggleBtn.dataset.toggleId);
      return;
    }

    const delBtn = e.target.closest("[data-delete-id]");
    if (delBtn) {
      e.stopPropagation();
      deleteOpenItem(delBtn.dataset.deleteId);
      return;
    }

    const usageRow = e.target.closest("[data-usage-app]");
    if (usageRow) {
      const appId = usageRow.dataset.usageApp;
      const idx = usageRow.dataset.usageIdx;
      if (!usageChecks[appId]) usageChecks[appId] = {};
      usageChecks[appId][idx] = !usageChecks[appId][idx];
      saveJSON(STORAGE_KEY_CHECKS, usageChecks);
      playSfx(usageChecks[appId][idx] ? "check" : "uncheck");
      usageRow.classList.toggle("checked", !!usageChecks[appId][idx]);
      usageRow.querySelector(".usage-box").innerHTML = usageChecks[appId][idx] ? "&#10003;" : "";
      return;
    }

    const modalToggle = e.target.closest("[data-modal-toggle-id]");
    if (modalToggle) {
      const tid = modalToggle.dataset.modalToggleId;
      toggleOpenItem(tid);
      openDetail("open", tid);
      return;
    }

    const copyEmailBtn = e.target.closest("[data-copy-email]");
    if (copyEmailBtn) {
      const addr = copyEmailBtn.dataset.copyEmail;
      const who = copyEmailBtn.dataset.copyName || "Contact";
      playSfx("check");
      triggerCrtPulse(0.38, false);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(addr).then(() => showToast("COPIED: " + who.toUpperCase() + " EMAIL")).catch(() => fallbackCopy(addr));
      } else {
        fallbackCopy(addr);
      }
      return;
    }

    const copyBtn = e.target.closest("[data-copy-text]");
    if (copyBtn) {
      copyText(copyBtn.dataset.copyText);
      return;
    }

    const _uCard = e.target.closest && e.target.closest('.uplink-card[data-open-kind="contact-detail"]');
    if (_uCard && !e.target.closest(".uplink-actions, a, button, .uplink-corner-badge")) {
      const _cid = _uCard.getAttribute("data-open-id");
      if (_cid) { window._jchLastContactId = _cid; openDetail("contact-detail", _cid); return; }
    }
    const opener = e.target.closest("[data-open-kind]");
    if (opener && !e.target.closest("a")) {
      playSfx("open");
      if (selectedTileEl) selectedTileEl.classList.remove("tile-selected");
      if (opener.classList.contains("tile")) {
        opener.classList.remove("tile-clicked");
        void opener.offsetWidth;
        opener.classList.add("tile-clicked", "tile-selected");
        selectedTileEl = opener;
        setTimeout(() => opener.classList.remove("tile-clicked"), 440);
      } else {
        selectedTileEl = null;
      }
      if (opener.dataset.openKind === "open-audio") {
        openSettingsBtn.click();
        return;
      }
      openDetail(opener.dataset.openKind, opener.dataset.openId);
      return;
    }
  });

  /* v0.2.56: removed duplicate closeModalBtn listener — single onclick -> stepBackOneLevel() */
  detailModal.addEventListener("click", (e) => {
    const _uCardDm = e.target.closest && e.target.closest('.uplink-card[data-open-kind="contact-detail"]');
    if (_uCardDm && !e.target.closest(".uplink-actions, a, button, .uplink-corner-badge")) {
      const _cid = _uCardDm.getAttribute("data-open-id");
      if (_cid) {
        window._jchLastContactId = _cid;
        if (typeof playSfx === "function") { try { playSfx("open"); } catch (_) {} }
        openDetail("contact-detail", _cid);
        return;
      }
    }
    if (e.target === detailModal) closeDetail();
  });
document.getElementById("searchInput").addEventListener("input", (e) => {
    searchQuery = e.target.value.trim();
    renderAll();
  });

  document.getElementById("addItemForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const titleEl = document.getElementById("newItemTitle");
    const noteEl = document.getElementById("newItemNote");
    const prioEl = document.getElementById("newItemPriority");
    const title = titleEl.value.trim();
    if (!title) return;
    openItems.unshift({
      id: "oi-custom-" + Date.now(),
      title: title,
      note: noteEl.value.trim(),
      priority: prioEl.value,
      done: false,
      url: "",
      urlLabel: ""
    });
    saveJSON(STORAGE_KEY_ITEMS, openItems);
    titleEl.value = "";
    noteEl.value = "";
    playSfx("add");
    renderAll();
    showToast("Open item added");
  });

  document.getElementById("resetItemsBtn").addEventListener("click", () => {
    confirmModal.classList.add("open");
  });
  document.getElementById("cancelResetBtn").addEventListener("click", () => {
    confirmModal.classList.remove("open");
  });
  confirmModal.addEventListener("click", (e) => {
    if (e.target === confirmModal) confirmModal.classList.remove("open");
  });
  document.getElementById("confirmResetBtn").addEventListener("click", () => {
    openItems = DEFAULT_OPEN_ITEMS.map(item => Object.assign({}, item));
    saveJSON(STORAGE_KEY_ITEMS, openItems);
    confirmModal.classList.remove("open");
    renderAll();
    if (typeof window._jchRefreshModalTodoUI === "function") window._jchRefreshModalTodoUI();
    showToast("Default open items restored");
  });

  const _actFormEl = document.getElementById("activityForm"); if (_actFormEl) _actFormEl.addEventListener("submit", (e) => {
    e.preventDefault();
    const inputEl = document.getElementById("activityInput");
    const statusEl = document.getElementById("activityStatusSelect");
    const text = inputEl.value.trim();
    if (!text) return;
    const mode = statusEl.value || "ACTIVE";

    nowStatus = { mode: mode, text: text, isCustom: true };
    saveJSON(STORAGE_KEY_NOW, nowStatus);

    activityLog.unshift({
      id: "act-custom-" + Date.now(),
      owner: "ME",
      time: formatCurrentTucsonTime(),
      category: mode,
      title: mode === "DONE" ? "Status Completed" : (mode === "WAITING" ? "Waiting on You" : "Status Update"),
      detail: text,
      custom: true
    });
    saveJSON(STORAGE_KEY_ACTIVITY, activityLog);
    inputEl.value = "";
    playSfx("log");
    renderAll();
    showToast("LOGGED: " + mode);
  });

  // ──────────────────────────────────────────────────────────────
  // Procedural Web Audio API Ambient Soundscape & UI SFX Engine
  // (100% self-contained, offline, zero external files)
  // ──────────────────────────────────────────────────────────────
  const SOUNDSCAPES = [
    {
      id: "stark-v3",
      name: "Stark Lab Hum — Version 3",
      badge: "Active Workshop • Default",
      desc: "Full-bodied hum, telemetry pings, soft sonar sweeps & echoes."
    },
    {
      id: "bond-watch",
      name: "007 Watch Pause (Clean)",
      badge: "Clean 36.01s Loop",
      desc: "Static-free 36.01s music loop — pairs cleanly with standalone Q-Watch static SFX."
    }
  ];

  const VALID_MODES = SOUNDSCAPES.map(x => x.id);
  const audioPrefsDefault = { mode: "stark-v3", volume: 100, sfx: true };
  let audioPrefs = loadJSON(STORAGE_KEY_AUDIO, null);
  if (!audioPrefs || typeof audioPrefs !== "object") {
    audioPrefs = Object.assign({}, audioPrefsDefault);
  }
  if (!["stark-v3", "bond-watch"].includes(audioPrefs.mode)) audioPrefs.mode = "stark-v3";
  if (!VALID_MODES.includes(audioPrefs.mode)) audioPrefs.mode = "stark-v3";
  audioPrefs.volume = Math.max(0, Math.min(100, Number.isFinite(Number(audioPrefs.volume)) ? Number(audioPrefs.volume) : 100));
  audioPrefs.sfx = audioPrefs.sfx !== false;
  window.audioPrefs = audioPrefs;
  window.ensureAudioContext = function () { return typeof ensureAudioContext === "function" ? ensureAudioContext() : null; };

  const settingsAudioStatusPill = document.getElementById("settingsAudioStatusPill");
  const settingsAudioStatusText = document.getElementById("settingsAudioStatusText");
  const openSettingsBtn = document.getElementById("openSettingsBtn");
  const closeSettingsBtn = document.getElementById("closeSettingsBtn");
  const settingsModal = document.getElementById("settingsModal");
  const settingsAmbientToggle = document.getElementById("settingsAmbientToggle");
  const settingsSfxToggle = document.getElementById("settingsSfxToggle");
  const settingsActiveSoundLabel = document.getElementById("settingsActiveSoundLabel");
  const audioVolume = document.getElementById("audioVolume");
  const audioVolPct = document.getElementById("audioVolPct");
  const testChimeBtn = document.getElementById("testChimeBtn");

  audioVolume.value = String(audioPrefs.volume);
  audioVolPct.textContent = audioPrefs.volume + "%";

  function getSoundMeta(id) {
    return SOUNDSCAPES.find(x => x.id === id) || SOUNDSCAPES[1];
  }

  function renderSoundscapeList() {
    settingsActiveSoundLabel.textContent = getSoundMeta(audioPrefs.mode).name;
  }

  let audioCtx = null;
  let masterGain = null;
  let ambientBus = null;
  let sfxBus = null;
  let analyserNode = null;
  let signalData = null;
  let lastGlitchAt = 0;
  let isAmbientPlaying = false;
  let userManuallyMuted = false;
  let autoBootDone = false;
  let activeVoiceCleanup = null;
  let lastHoverAt = 0;

  function _eagerDecodeKeyboardTap(ctx) {
    if (window._jchKeyboardTapBuf || !ctx || typeof window.jchFetchAndDecodeAudio !== "function") return;
    const _ktSrc = (window.JCH_AUDIO && window.JCH_AUDIO.keyboard_tapping) || "assets/audio/keyboard_tapping.mp3";
    window.jchFetchAndDecodeAudio(_ktSrc, ctx, function (buf) { window._jchKeyboardTapBuf = buf; if (typeof _uplinkTapBuf !== "undefined") _uplinkTapBuf = buf; });
  }
  function ensureAudioContext() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
      _eagerDecodeKeyboardTap(audioCtx);

      const limiter = audioCtx.createDynamicsCompressor();
      limiter.threshold.value = -9;
      limiter.knee.value = 12;
      limiter.ratio.value = 5;
      limiter.attack.value = 0.004;
      limiter.release.value = 0.14;
      analyserNode = audioCtx.createAnalyser();
      analyserNode.fftSize = 64;
      analyserNode.smoothingTimeConstant = 0.78;
      signalData = new Uint8Array(analyserNode.frequencyBinCount);
      limiter.connect(analyserNode);
      analyserNode.connect(audioCtx.destination);

      const softClip = audioCtx.createWaveShaper();
      const curveLen = 1024;
      const curve = new Float32Array(curveLen);
      for (let i = 0; i < curveLen; i++) {
        const x = (i * 2) / curveLen - 1;
        curve[i] = Math.tanh(x * 1.25);
      }
      softClip.curve = curve;
      softClip.oversample = "2x";
      softClip.connect(limiter);

      masterGain = audioCtx.createGain();
      const _safeMasterPct = (audioPrefs.sfx !== false && (!Number.isFinite(Number(audioPrefs.volume)) || Number(audioPrefs.volume) <= 0)) ? 85 : Number(audioPrefs.volume);
      if (audioPrefs.sfx !== false && _safeMasterPct !== audioPrefs.volume) audioPrefs.volume = _safeMasterPct;
      masterGain.gain.value = Math.max(0.8, (_safeMasterPct / 100) * 1.0);
      masterGain.connect(softClip);

      ambientBus = audioCtx.createGain();
      ambientBus.gain.value = 0.0001;
      ambientBus.connect(masterGain);

      // Higher SFX bus so chimes & gunfire sit cleanly above the hum
      sfxBus = audioCtx.createGain();
      sfxBus.gain.value = 0.75;
      sfxBus.connect(masterGain);
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    ensureWatchStaticBuf();
    return audioCtx;
  }

  function createSoftReverbImpulse(ctx, seconds, decay) {
    const rate = ctx.sampleRate;
    const len = Math.floor(rate * seconds);
    const impulse = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return impulse;
  }

  function createPinkNoiseBuffer(ctx, seconds) {
    const rate = ctx.sampleRate;
    const len = Math.floor(rate * seconds);
    const buffer = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const out = buffer.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
        b6 = white * 0.115926;
      }
    }
    return buffer;
  }

  function stopCurrentVoice(fadeSec) {
    if (!activeVoiceCleanup) return;
    const cleanup = activeVoiceCleanup;
    activeVoiceCleanup = null;
    cleanup(fadeSec == null ? 0.3 : fadeSec);
  }

  function startSoundscape(mode) {
    if (window._jchBrandIntroPlaying) return;
    const ctx = ensureAudioContext();
    if (!ctx) {
      showToast("Web Audio unavailable in this browser");
      return;
    }

    stopCurrentVoice(0.28);

    const now = ctx.currentTime;
    let voiceTargetGain = 1.0;
    if (mode === "stark-v3") voiceTargetGain = 1.65; // Smooth safe gain staging — zero chopping/clipping
    else if (mode === "bond-watch") voiceTargetGain = 1.15;
    else voiceTargetGain = 1.2;

    const voiceGain = ctx.createGain();
    voiceGain.gain.setValueAtTime(0.0001, now);
    voiceGain.gain.linearRampToValueAtTime(voiceTargetGain, now + 0.22);
    voiceGain.connect(ambientBus);

    const stopList = [];
    const disconnectList = [voiceGain];

    if (mode === "stark-v3") {
      const lpBase = 260;
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(lpBase, now);
      lp.Q.setValueAtTime(0.9, now);
      lp.connect(voiceGain);
      disconnectList.push(lp);

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = "sine";
      lfo.frequency.setValueAtTime(0.1, now);
      lfoGain.gain.setValueAtTime(105, now);
      lfo.connect(lfoGain);
      lfoGain.connect(lp.frequency);
      lfo.start(now);
      stopList.push(lfo);
      disconnectList.push(lfo, lfoGain);

      const tones = [
            { freq: 55, type: "sine", gain: 0.23 },
            { freq: 110, type: "triangle", gain: 0.085 },
            { freq: 164.81, type: "sine", gain: 0.05 },
            { freq: 220, type: "sine", gain: 0.032 },
            { freq: 220, type: "triangle", gain: 0.02 },
            { freq: 329.63, type: "sine", gain: 0.013 }
          ];

      tones.forEach(t => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = t.type;
        osc.frequency.setValueAtTime(t.freq * ((audioPrefs.mode === 'stark-v3' && audioPresetsByMode['stark-v3']) ? ((audioPresetsByMode['stark-v3'].humFreq || 100) / 100) : 1), now);
        g.gain.setValueAtTime(t.gain, now);
        osc.connect(g);
        g.connect(lp);
        osc.start(now);
        stopList.push(osc);
        disconnectList.push(osc, g);
      });

      let pingCancelled = false;
      let pingTimer = null;
      const scheduleConsolePing = () => {
        if (pingCancelled) return;
        const minMs = mode === "stark-v3" ? 16000 : 18000; // Fewer, calmer ambient pings
        const spanMs = mode === "stark-v3" ? 14000 : 14000;
        pingTimer = setTimeout(() => {
          if (pingCancelled || !isAmbientPlaying || audioPrefs.mode !== mode) return;
          try {
            triggerCrtPulse(0.32, true);
            const pt = ctx.currentTime;
            const pingFreqs = [783.99, 880.00, 1046.50, 1174.66, 1318.51, 1567.98];
            const f = pingFreqs[Math.floor(Math.random() * pingFreqs.length)];
            const posc = ctx.createOscillator();
            const pg = ctx.createGain();
            posc.type = "sine";
            posc.frequency.setValueAtTime(f, pt);
            posc.frequency.exponentialRampToValueAtTime(f * 1.015, pt + 0.09);

            const peak = mode === "stark-v1" ? 0.018 : (mode === "stark-v2" ? 0.015 : 0.014);
            pg.gain.setValueAtTime(0.0001, pt);
            pg.gain.linearRampToValueAtTime(peak, pt + 0.025);
            pg.gain.exponentialRampToValueAtTime(0.0001, pt + 1.25);

            posc.connect(pg);
            if (typeof ctx.createStereoPanner === "function") {
              const ppan = ctx.createStereoPanner();
              ppan.pan.setValueAtTime((Math.random() * 1.1) - 0.55, pt);
              pg.connect(ppan);
              ppan.connect(voiceGain);
              setTimeout(() => { try { ppan.disconnect(); } catch (_) {} }, 1500);
            } else {
              pg.connect(voiceGain);
            }
            posc.start(pt);
            posc.stop(pt + 1.35);

            // Version 3: richer sonar/radar sweeps & subtle two-note echoes
            if (mode === "stark-v3") {
              if (Math.random() < 0.55) {
                const eosc = ctx.createOscillator();
                const eg = ctx.createGain();
                eosc.type = "triangle";
                eosc.frequency.setValueAtTime(f * 1.25, pt + 0.14);
                eg.gain.setValueAtTime(0.0001, pt + 0.14);
                eg.gain.linearRampToValueAtTime(0.017, pt + 0.16);
                eg.gain.exponentialRampToValueAtTime(0.0001, pt + 0.85);
                eosc.connect(eg);
                eg.connect(voiceGain);
                eosc.start(pt + 0.14);
                eosc.stop(pt + 0.9);
              }
              if (Math.random() < 0.35) {
                const sosc = ctx.createOscillator();
                const sg = ctx.createGain();
                sosc.type = "sine";
                sosc.frequency.setValueAtTime(520, pt + 0.35);
                sosc.frequency.exponentialRampToValueAtTime(1180, pt + 0.72);
                sg.gain.setValueAtTime(0.0001, pt + 0.35);
                sg.gain.linearRampToValueAtTime(0.014, pt + 0.44);
                sg.gain.exponentialRampToValueAtTime(0.0001, pt + 0.92);
                sosc.connect(sg);
                sg.connect(voiceGain);
                sosc.start(pt + 0.35);
                sosc.stop(pt + 0.96);
              }
            }
          } catch (_) {}
          scheduleConsolePing();
        }, minMs + Math.random() * spanMs);
      };
      scheduleConsolePing();
      stopList.push({ stop: () => { pingCancelled = true; clearTimeout(pingTimer); } });
    } else if (mode === "bond-watch") {
      // v0.2.56: procedural audio fallback (no external mp3 fetch)
      // Programmatically trims any MP3 encoder leading/trailing silence in PCM -> 0.00ms gap on mobile & desktop!
      let cancelled = false;
      let syncTimer = null;
      let activeSrc = null;

      const trimBufferPadding = (buf) => {
        try {
          const chCount = buf.numberOfChannels;
          const len = buf.length;
          const thresh = 0.0022;
          let start = 0;
          let end = len - 1;
          outerStart: for (let i = 0; i < Math.min(len, Math.floor(buf.sampleRate * 0.25)); i++) {
            for (let c = 0; c < chCount; c++) {
              if (Math.abs(buf.getChannelData(c)[i]) > thresh) { start = i; break outerStart; }
            }
          }
          outerEnd: for (let i = len - 1; i > Math.max(start, len - Math.floor(buf.sampleRate * 0.25)); i--) {
            for (let c = 0; c < chCount; c++) {
              if (Math.abs(buf.getChannelData(c)[i]) > thresh) { end = i; break outerEnd; }
            }
          }
          const newLen = Math.max(1, end - start + 1);
          if (newLen >= len - 8) return buf;
          const out = ctx.createBuffer(chCount, newLen, buf.sampleRate);
          for (let c = 0; c < chCount; c++) {
            out.getChannelData(c).set(buf.getChannelData(c).subarray(start, end + 1));
          }
          return out;
        } catch (_) {
          return buf;
        }
      };

      const startProceduralFallback = () => {
        if (cancelled || !isAmbientPlaying || audioPrefs.mode !== "bond-watch") return;
        // Iconic ~120 BPM N64 GoldenEye espionage pause-menu groove:
      // Driving chromatic bassline + punchy synth kick + metallic snare/rim + 16th ticking hats + Em/Em(maj7)/Em7/Em6 stabs
      const spyReverb = ctx.createConvolver();
      spyReverb.buffer = createSoftReverbImpulse(ctx, 1.8, 2.8);
      const reverbSend = ctx.createGain();
      reverbSend.gain.setValueAtTime(0.32, now);
      spyReverb.connect(reverbSend);
      reverbSend.connect(voiceGain);
      disconnectList.push(spyReverb, reverbSend);

      // Tight noise buffers for crisp snare/rim clack and ticking 16th hi-hats
      const makeNoise = (sec, exp) => {
        const nlen = Math.floor(ctx.sampleRate * sec);
        const nb = ctx.createBuffer(1, nlen, ctx.sampleRate);
        const nd = nb.getChannelData(0);
        for (let i = 0; i < nlen; i++) {
          nd[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / nlen, exp);
        }
        return nb;
      };
      const hatBuf = makeNoise(0.032, 3.2);
      const snareBuf = makeNoise(0.11, 2.1);

      // 16-step classic driving chromatic spy bassline (120 BPM -> 125ms per 16th)
      // Bar 1: E2-E2-F2-F2-F#2-F#2-F2-F2 syncopated groove
      // Bar 2: Rising spy turn E2-F2-F#2-G2-F#2-F2-E2-B1
      const bassBar1 = [82.41, 0, 82.41, 0, 87.31, 0, 87.31, 0, 92.50, 0, 92.50, 0, 87.31, 0, 87.31, 0];
      const bassBar2 = [82.41, 0, 87.31, 0, 92.50, 0, 98.00, 0, 92.50, 0, 87.31, 0, 82.41, 0, 61.74, 0];
      const chords = [
        [329.63, 392.00, 493.88],          // Em
        [329.63, 392.00, 493.88, 622.25],  // Em(maj7)
        [329.63, 392.00, 493.88, 587.33],  // Em7
        [329.63, 392.00, 493.88, 554.37]   // Em6
      ];

      let step16 = 0;
      let bondStopped = false;
      const playStep = () => {
        if (bondStopped || !isAmbientPlaying || audioPrefs.mode !== "bond-watch") return;
        try {
          const pt = ctx.currentTime;
          const bar = Math.floor(step16 / 16);
          const sIdx = step16 % 16;

          // 1. Punchy low synth kick on 1 (0), 2-and (6), 3 (8), 4-and (14)
          if (sIdx === 0 || sIdx === 6 || sIdx === 8 || sIdx === 14) {
            const k = ctx.createOscillator();
            const kg = ctx.createGain();
            k.type = "sine";
            k.frequency.setValueAtTime(155, pt);
            k.frequency.exponentialRampToValueAtTime(44, pt + 0.085);
            kg.gain.setValueAtTime(0.0001, pt);
            kg.gain.linearRampToValueAtTime(sIdx === 0 || sIdx === 8 ? 0.56 : 0.42, pt + 0.005);
            kg.gain.exponentialRampToValueAtTime(0.0001, pt + 0.16);
            k.connect(kg);
            kg.connect(voiceGain);
            k.start(pt);
            k.stop(pt + 0.18);
          }

          // 2. Crisp metallic snare / rim clack on 2 (4) and 4 (12)
          if (sIdx === 4 || sIdx === 12) {
            const sn = ctx.createBufferSource();
            sn.buffer = snareBuf;
            const bp = ctx.createBiquadFilter();
            bp.type = "bandpass";
            bp.frequency.setValueAtTime(2200, pt);
            bp.Q.setValueAtTime(1.4, pt);
            const sg = ctx.createGain();
            sg.gain.setValueAtTime(0.28, pt);
            sg.gain.exponentialRampToValueAtTime(0.0001, pt + 0.11);
            sn.connect(bp);
            bp.connect(sg);
            sg.connect(voiceGain);
            sg.connect(spyReverb);
            sn.start(pt);
          }

          // 3. Ticking 16th-note watch hi-hats (crisp metallic groove)
          const hat = ctx.createBufferSource();
          hat.buffer = hatBuf;
          const hhp = ctx.createBiquadFilter();
          hhp.type = "highpass";
          hhp.frequency.setValueAtTime(6800, pt);
          const hg = ctx.createGain();
          const hatAccent = (sIdx % 4 === 2) ? 0.095 : (sIdx % 2 === 0 ? 0.065 : 0.038);
          hg.gain.setValueAtTime(hatAccent, pt);
          hg.gain.exponentialRampToValueAtTime(0.0001, pt + 0.032);
          hat.connect(hhp);
          hhp.connect(hg);
          hg.connect(voiceGain);
          hat.start(pt);

          // 4. Driving chromatic spy bassline (sawtooth + sub triangle through snappy resonant LP filter)
          const bf = (bar % 2 === 0 ? bassBar1 : bassBar2)[sIdx];
          if (bf > 0) {
            const bSaw = ctx.createOscillator();
            const bSub = ctx.createOscillator();
            const blp = ctx.createBiquadFilter();
            const bg = ctx.createGain();

            bSaw.type = "sawtooth";
            bSaw.frequency.setValueAtTime(bf, pt);
            bSub.type = "triangle";
            bSub.frequency.setValueAtTime(bf, pt);

            blp.type = "lowpass";
            blp.Q.setValueAtTime(3.6, pt);
            blp.frequency.setValueAtTime(980, pt);
            blp.frequency.exponentialRampToValueAtTime(195, pt + 0.17);

            const sgSub = ctx.createGain();
            sgSub.gain.setValueAtTime(0.55, pt);

            bg.gain.setValueAtTime(0.0001, pt);
            bg.gain.linearRampToValueAtTime(0.32, pt + 0.008);
            bg.gain.exponentialRampToValueAtTime(0.0001, pt + 0.21);

            bSaw.connect(blp);
            bSub.connect(sgSub);
            sgSub.connect(blp);
            blp.connect(bg);
            bg.connect(voiceGain);

            bSaw.start(pt);
            bSub.start(pt);
            bSaw.stop(pt + 0.23);
            bSub.stop(pt + 0.23);
          }

          // 5. Classic espionage synth-string / electric-piano chord stabs on beat 1 (step 0) & syncopated stab on step 10
          if (sIdx === 0 || sIdx === 10) {
            const chord = chords[bar % chords.length];
            chord.forEach((cf, ci) => {
              const co = ctx.createOscillator();
              const cg = ctx.createGain();
              const clp = ctx.createBiquadFilter();
              co.type = ci % 2 === 0 ? "triangle" : "sine";
              co.frequency.setValueAtTime(cf, pt);
              co.detune.setValueAtTime(ci % 2 === 0 ? -4 : 4, pt);
              clp.type = "lowpass";
              clp.frequency.setValueAtTime(1900, pt);
              clp.frequency.exponentialRampToValueAtTime(680, pt + 0.48);

              const peak = sIdx === 0 ? 0.068 : 0.044;
              cg.gain.setValueAtTime(0.0001, pt);
              cg.gain.linearRampToValueAtTime(peak, pt + 0.015);
              cg.gain.exponentialRampToValueAtTime(0.0001, pt + (sIdx === 0 ? 0.56 : 0.32));

              co.connect(clp);
              clp.connect(cg);
              cg.connect(voiceGain);
              cg.connect(spyReverb);
              co.start(pt);
              co.stop(pt + 0.62);
            });
          }

          step16++;
        } catch (_) {}
      };
      playStep();
      const bondTimer = setInterval(playStep, 125);
      stopList.push({ stop: () => { bondStopped = true; clearInterval(bondTimer); } });
      };

      const startRealBuffer = (buf) => {
        if (cancelled || !isAmbientPlaying || audioPrefs.mode !== "bond-watch") return;
        try {
          const src = ctx.createBufferSource();
          src.buffer = buf;
          src.loop = true;
          src.connect(voiceGain);
          src.start(ctx.currentTime);
          activeSrc = src;
        } catch (_) {
          startProceduralFallback();
        }
      };

      if (window._jchGoldenEyeBuf) {
        startRealBuffer(window._jchGoldenEyeBuf);
      } else {
        fetch("assets/audio/goldeneye-pause-loop.mp3")
          .then(res => {
            if (!res.ok) throw new Error("HTTP " + res.status);
            return res.arrayBuffer();
          })
          .then(ab => ctx.decodeAudioData(ab))
          .then(decoded => {
            const cleanBuf = trimBufferPadding(decoded);
            window._jchGoldenEyeBuf = cleanBuf;
            startRealBuffer(cleanBuf);
          })
          .catch(() => {
            startProceduralFallback();
          });
      }

      stopList.push({
        stop: () => {
          cancelled = true;
          clearInterval(syncTimer);
          if (activeSrc) {
            try { activeSrc.stop(); } catch (_) {}
            try { activeSrc.disconnect(); } catch (_) {}
          }
        }
      });
    }

    activeVoiceCleanup = function (fadeSec) {
      const t = ctx.currentTime;
      const dur = Math.max(0.08, fadeSec);
      try {
        voiceGain.gain.cancelScheduledValues(t);
        voiceGain.gain.setValueAtTime(Math.max(0.0001, voiceGain.gain.value), t);
        voiceGain.gain.linearRampToValueAtTime(0.0001, t + dur);
      } catch (_) {}
      setTimeout(() => {
        stopList.forEach(node => { try { node.stop(); } catch (_) {} });
        disconnectList.forEach(node => { try { node.disconnect(); } catch (_) {} });
      }, Math.ceil((dur + 0.08) * 1000));
    };
  }

  function updateAudioUI() {
    if (settingsAudioStatusPill) settingsAudioStatusPill.classList.toggle("active", isAmbientPlaying);
    if (settingsAudioStatusText) settingsAudioStatusText.textContent = isAmbientPlaying ? "ON" : "OFF";
    settingsAmbientToggle.checked = isAmbientPlaying;
    settingsSfxToggle.checked = audioPrefs.sfx;
    renderSoundscapeList();
  }

  function toggleAmbientAudio(forceState) {
    const ctx = ensureAudioContext();
    if (!ctx) return;
    const targetOn = typeof forceState === "boolean" ? forceState : !isAmbientPlaying;
    const now = ctx.currentTime;

    if (targetOn) {
      userManuallyMuted = false;
      autoBootDone = true;
      isAmbientPlaying = true;
      startSoundscape(audioPrefs.mode);
      ambientBus.gain.cancelScheduledValues(now);
      ambientBus.gain.setValueAtTime(Math.max(0.0001, ambientBus.gain.value), now);
      ambientBus.gain.linearRampToValueAtTime(1.0, now + 0.18);
      playSfx("poweron");
      showToast("AUDIO: " + getSoundMeta(audioPrefs.mode).name);
    } else {
      userManuallyMuted = true;
      autoBootDone = true;
      isAmbientPlaying = false;
      playSfx("poweroff");
      ambientBus.gain.cancelScheduledValues(now);
      ambientBus.gain.setValueAtTime(Math.max(0.0001, ambientBus.gain.value), now);
      ambientBus.gain.linearRampToValueAtTime(0.0001, now + 0.28);
      stopCurrentVoice(0.28);
      showToast("BACKGROUND AUDIO PAUSED");
    }
    updateAudioUI();
  }

  function playSfx(kind) {
    if (window._jchBrandIntroPlaying) return;
    const _is007Sfx = (typeof hubThemeMode !== "undefined" && hubThemeMode === "007");
    if (_is007Sfx && kind !== "poweron" && kind !== "close" && kind !== "hover" && kind !== "open" && kind !== "tab" && kind !== "bootTick") return;
    if (_is007Sfx && kind === "close" && window._jchWatchChimeBuf) { playBufDirect(window._jchWatchChimeBuf, 0.78); return; }
    if (_is007Sfx && (kind === "open" || kind === "tab") && typeof window.playPp7Shot === "function") { window.playPp7Shot(); return; }
    if (kind === "poweron") {
      triggerCrtPulse(0.56, false, true);
    }
    if (kind !== "bootTick" && (!audioPrefs.sfx || audioPrefs.volume <= 0)) return;
    const ctx = ensureAudioContext();
    if (!ctx || !sfxBus) return;

    const now = ctx.currentTime;
    const _isBlip = (kind === "tab" || kind === "hover" || kind === "tick");
    const _sfxScale = (_isBlip ? (sfxVols.blip ?? 75) : (sfxVols.chimes ?? 85)) / 100;
    const beep = (freqStart, freqEnd, startOffset, dur, peak, type) => {
      peak = peak * _sfxScale;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freqStart, now + startOffset);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(freqEnd, now + startOffset + dur);
      }
      g.gain.setValueAtTime(0.0001, now + startOffset);
      g.gain.linearRampToValueAtTime(peak, now + startOffset + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + dur);
      osc.connect(g);
      g.connect(sfxBus);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + dur + 0.03);
    };

    if (kind === "poweron") {
      beep(392.00, 523.25, 0, 0.16, 0.09, "sine");
      beep(523.25, 659.25, 0.06, 0.2, 0.10, "sine");
      beep(783.99, 1046.50, 0.13, 0.3, 0.085, "triangle");
      beep(1318.51, 1567.98, 0.19, 0.32, 0.055, "sine");
    } else if (kind === "poweroff") {
      beep(659.25, 392.00, 0, 0.18, 0.075, "sine");
      beep(392.00, 246.94, 0.05, 0.2, 0.055, "sine");
    } else if (kind === "tab") {
      if ((document.body.classList.contains("theme-007") || (typeof hubThemeMode !== "undefined" && hubThemeMode === "007")) && pp7Cfg && pp7Cfg.enabled) { if (typeof window.fireActiveQwatchGun === "function") { window.fireActiveQwatchGun(false); } else if (typeof playPp7Shot === "function") { playPp7Shot(); } return; }
      beep(880, 1174.66, 0, 0.052, 0.085, "sine");
      beep(1760, 1760, 0.025, 0.032, 0.032, "sine");
    } else if (kind === "hover") {
      beep(1174.66, 1318.51, 0, 0.026, 0.025, "sine");
    } else if (kind === "open") {
      if ((document.body.classList.contains("theme-007") || (typeof hubThemeMode !== "undefined" && hubThemeMode === "007")) && pp7Cfg && pp7Cfg.enabled) { if (typeof window.fireActiveQwatchGun === "function") { window.fireActiveQwatchGun(false); } else if (typeof playPp7Shot === "function") { playPp7Shot(); } return; }
      beep(520, 1380, 0, 0.085, 0.058, "sine");
      beep(783.99, 783.99, 0.055, 0.09, 0.075, "triangle");
      beep(1174.66, 1174.66, 0.085, 0.16, 0.072, "sine");
    } else if (kind === "close") {
      beep(840, 420, 0, 0.078, 0.062, "sine");
    } else if (kind === "check") {
      beep(659.25, 659.25, 0, 0.12, 0.095, "sine");
      beep(987.77, 987.77, 0.045, 0.18, 0.088, "sine");
      beep(1318.51, 1318.51, 0.09, 0.24, 0.055, "triangle");
    } else if (kind === "uncheck") {
      beep(420, 290, 0, 0.065, 0.065, "sine");
    } else if (kind === "add") {
      beep(659.25, 659.25, 0, 0.07, 0.08, "sine");
      beep(880.00, 880.00, 0.045, 0.09, 0.08, "sine");
      beep(1174.66, 1174.66, 0.09, 0.18, 0.072, "sine");
    } else if (kind === "tick") {
      beep(1480, 1760, 0, 0.036, 0.058, "sine");
    } else if (kind === "bootTick") {
      beep(1480, 1760, 0, 0.048, 0.155, "sine");
    } else if (kind === "log") {
      beep(783.99, 783.99, 0, 0.065, 0.082, "sine");
      beep(1174.66, 1174.66, 0.045, 0.085, 0.075, "triangle");
      beep(1567.98, 1567.98, 0.09, 0.16, 0.068, "sine");
    } else if (kind === "test") {
      beep(783.99, 783.99, 0, 0.11, 0.095, "sine");
      beep(1046.50, 1046.50, 0.055, 0.15, 0.088, "sine");
      beep(1567.98, 1567.98, 0.11, 0.24, 0.068, "triangle");
    }
  }

  // Controls
  settingsAmbientToggle.addEventListener("change", (e) => toggleAmbientAudio(e.target.checked));

  openSettingsBtn.addEventListener("click", () => {
    playSfx("open");
    renderSoundscapeList();
    settingsModal.classList.remove("holo-flash");
    void settingsModal.offsetWidth;
    settingsModal.classList.add("open", "holo-flash");
    pushPageHistory("settings");
  });

  function closeSettings(fromPopState) {
    const wasOpen = settingsModal.classList.contains("open");
    if (wasOpen) playSfx("close");
    settingsModal.classList.remove("open", "holo-flash");
    if (wasOpen && !fromPopState) {
      try {
        /* v0.2.56: history.back managed by stepBackOneLevel */
      } catch (_) {}
    }
  }

  closeSettingsBtn.addEventListener("click", closeSettings);
  settingsModal.addEventListener("click", (e) => {
    if (e.target === settingsModal) closeSettings();
  });



  audioVolume.addEventListener("input", (e) => {
    const val = Math.max(0, Math.min(100, Number(e.target.value) || 0));
    audioPrefs.volume = val;
    audioVolPct.textContent = val + "%";
    saveJSON(STORAGE_KEY_AUDIO, audioPrefs);
    if (audioCtx && masterGain) {
      masterGain.gain.setTargetAtTime(Math.max(0.0001, (val / 100) * 1.0), audioCtx.currentTime, 0.04);
    }
  });

  settingsSfxToggle.addEventListener("change", (e) => {
    audioPrefs.sfx = e.target.checked;
    saveJSON(STORAGE_KEY_AUDIO, audioPrefs);
    updateAudioUI();
    if (audioPrefs.sfx) {
      playSfx("test");
      showToast("SFX ENABLED");
    } else {
      showToast("SFX MUTED");
    }
  });

  testChimeBtn.addEventListener("click", () => {
    const prev = audioPrefs.sfx;
    audioPrefs.sfx = true;
    playSfx("test");
    audioPrefs.sfx = prev;
    showToast("TEST CHIME PLAYED");
  });

  // Subtle throttled hover blip on tiles (desktop only, once audio unlocked)
  document.addEventListener("pointerenter", (e) => {
    if (e.pointerType !== "mouse" || !audioCtx || audioCtx.state !== "running") return;
    if (!e.target || !e.target.closest || !e.target.closest(".tile")) return;
    const nowMs = Date.now();
    if (nowMs - lastHoverAt < 220) return;
    lastHoverAt = nowMs;
    playSfx("hover");
  }, true);

  function attemptAutoStartAudio(fromGesture) {
    if (window._jchBrandIntroPlaying) return;
    if (userManuallyMuted) return;
    if (autoBootDone && audioCtx && audioCtx.state === "running" && isAmbientPlaying) return;

    const ctx = ensureAudioContext();
    if (!ctx) return;

    if (!isAmbientPlaying) {
      isAmbientPlaying = true;
      startSoundscape(audioPrefs.mode);
      const now = ctx.currentTime;
      ambientBus.gain.cancelScheduledValues(now);
      ambientBus.gain.setValueAtTime(Math.max(0.0001, ambientBus.gain.value), now);
      ambientBus.gain.linearRampToValueAtTime(1.0, now + 0.18);
    }

    if (ctx.state === "running") {
      autoBootDone = true;
      playSfx("poweron");
      removeAutoUnlockListeners();
    } else if (fromGesture) {
      ctx.resume().then(() => {
        if (!userManuallyMuted && ctx.state === "running" && !autoBootDone) {
          autoBootDone = true;
          playSfx("poweron");
          removeAutoUnlockListeners();
        }
        updateAudioUI();
      }).catch(() => {});
    }
    updateAudioUI();
  }

  function onFirstUserGesture(e) {
    if (window._jchBrandIntroPlaying) return;
    if (userManuallyMuted) {
      removeAutoUnlockListeners();
      return;
    }
    if (e.target && e.target.closest && e.target.closest("#settingsAmbientToggle")) {
      removeAutoUnlockListeners();
      return;
    }
    attemptAutoStartAudio(true);
  }

  function removeAutoUnlockListeners() {
    document.removeEventListener("pointerdown", onFirstUserGesture, true);
    document.removeEventListener("keydown", onFirstUserGesture, true);
  }

  document.addEventListener("pointerdown", onFirstUserGesture, true);
  document.addEventListener("keydown", onFirstUserGesture, true);

  isAmbientPlaying = true;
  updateAudioUI();
  try {
    const bootCtx = ensureAudioContext();
    if (bootCtx) {
      startSoundscape(audioPrefs.mode);
      const now = bootCtx.currentTime;
      ambientBus.gain.cancelScheduledValues(now);
      ambientBus.gain.setValueAtTime(Math.max(0.0001, ambientBus.gain.value), now);
      ambientBus.gain.linearRampToValueAtTime(1.0, now + 0.18);
      if (bootCtx.state === "running") {
        autoBootDone = true;
        playSfx("poweron");
        removeAutoUnlockListeners();
      }
    }
  } catch (_) {}

  // ── 007 GoldenEye CRT Static & Live Telemetry Signal FX ──
  const crtGlitchLine = document.getElementById("crtGlitchLine");
  const hudHeaderEl = document.querySelector(".hud-header");
  const settingsCrtToggle = document.getElementById("settingsCrtToggle");
  const signalCanvas = document.getElementById("signalScope");
  const signalWrap = document.getElementById("signalWrap");
  const signalCtx = signalCanvas ? signalCanvas.getContext("2d") : null;
  const prefersReducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let crtEnabled = loadJSON(STORAGE_KEY_CRT, true);
  if (typeof crtEnabled !== "boolean") crtEnabled = true;

  function applyCrtState() {
    document.body.classList.toggle("crt-enabled", crtEnabled && !prefersReducedMotion);
    if (settingsCrtToggle) settingsCrtToggle.checked = crtEnabled;
    if (signalWrap) signalWrap.style.opacity = crtEnabled ? "1" : "0.38";
  }

  const crtTearBand = document.getElementById("crtTearBand");
  const crtTearBand2 = document.getElementById("crtTearBand2");
  const crtTearBand3 = document.getElementById("crtTearBand3");

  // Real extracted GoldenEye watch radio-static SFX (5.4 KB mono MP3, embedded base64)
  /* v0.2.56: legacy static clip removed — unified in window.JCH_AUDIO */
  window._jchWatchStaticBuf = null;
  window._jchWatchStaticLoading = false;

  function ensureWatchStaticBuf() {
    if (window._jchWatchStaticBuf || window._jchWatchStaticLoading || !audioCtx) return;
    const url = (window.JCH_AUDIO && window.JCH_AUDIO.QWATCH_FULL_B64) || "";
    if (!url || typeof window.jchFetchAndDecodeAudio !== "function") return;
    window._jchWatchStaticLoading = true;
    window.jchFetchAndDecodeAudio(url, audioCtx,
      buf => { window._jchWatchStaticBuf = buf; },
      () => { window._jchWatchStaticLoading = false; }
    );
  }



  function triggerCrtPulse(intensity, withStaticBlip, bypassCooldown) {
    if (!crtEnabled || prefersReducedMotion) return;
    const nowMs = Date.now();
    if (!bypassCooldown && nowMs - lastGlitchAt < 340) return;
    lastGlitchAt = nowMs;


    if (crtGlitchLine) {
      crtGlitchLine.style.top = (12 + Math.random() * 72).toFixed(1) + "%";
      crtGlitchLine.classList.remove("pulse");
      void crtGlitchLine.offsetWidth;
      crtGlitchLine.classList.add("pulse");
    }
    if ((intensity || 0) >= 0.24) {
      [
        { el: crtTearBand, min: 34, span: 28 },
        { el: crtTearBand2, min: 10, span: 22 },
        { el: crtTearBand3, min: 64, span: 26 }
      ].forEach(slot => {
        if (!slot.el) return;
        slot.el.style.top = (slot.min + Math.random() * slot.span).toFixed(1) + "%";
        slot.el.classList.remove("pulse");
        void slot.el.offsetWidth;
        slot.el.classList.add("pulse");
      });
    }
    if ((intensity || 0) >= 0.3) {
      document.body.classList.remove("crt-burst");
      void document.body.offsetWidth;
      document.body.classList.add("crt-burst");
      setTimeout(() => document.body.classList.remove("crt-burst"), 2460);
    }
    if (withStaticBlip) playStaticMicroBurst();
  }

  // Instant Boot-Up Sequence Controller synced to Web Audio
  const bootOverlay = document.getElementById("bootOverlay");
  const bootStatus = document.getElementById("bootStatus");
  const bootEngageBtn = document.getElementById("bootEngageBtn");
  let bootStarted = false;

  function _runJarvisBootChoreo() {
    if (bootStarted || !bootOverlay) return;
    bootStarted = true;
    const bootLog = document.getElementById("bootLog");
    const bootPct = document.getElementById("bootPct");
    const bootHex = document.getElementById("bootHex");
    if (bootLog) bootLog.innerHTML = "";
    if (bootPct) bootPct.textContent = "0%";
    const is007Boot = (typeof hubThemeMode !== "undefined" && hubThemeMode === "007");
    if (bootEngageBtn) bootEngageBtn.style.display = "none";
    bootOverlay.classList.add("boot-running");

    // Immediately launch AudioContext + Stark Lab Hum v2 + power-up chime
    try {
      const ctx = ensureAudioContext();
      if (ctx) {
        if (ctx.state === "suspended") ctx.resume().catch(() => {});
        isAmbientPlaying = true;
        userManuallyMuted = false;
        autoBootDone = true;
        startSoundscape(audioPrefs.mode);
        const t = ctx.currentTime;
        ambientBus.gain.cancelScheduledValues(t);
        ambientBus.gain.setValueAtTime(Math.max(0.0001, ambientBus.gain.value), t);
        ambientBus.gain.linearRampToValueAtTime(1.0, t + 0.18);
        playSfx("poweron");
        updateAudioUI();
        removeAutoUnlockListeners();
      }
    } catch (_) {}

    const pctStart = Date.now();
    const pctDur = 6700;
    const pctInterval = setInterval(() => {
      const elapsed = Date.now() - pctStart;
      const pct = Math.min(100, Math.round((elapsed / pctDur) * 100));
      if (bootPct) bootPct.textContent = pct + "%";
      if (pct >= 100) clearInterval(pctInterval);
    }, 65);

    const hexTimer = setInterval(() => {
      if (!bootHex) return;
      const addr = Math.floor(0x1000 + Math.random() * 0xefff).toString(16).toUpperCase();
      const sec = String(1 + Math.floor(Math.random() * 12)).padStart(2, "0");
      bootHex.textContent = "SYS // 0x" + addr + " · TUCSON SECTOR " + sec;
    }, 190);

    const addLogLine = (html) => {
      if (!bootLog) return;
      const div = document.createElement("div");
      div.className = "boot-log-line";
      div.innerHTML = html;
      bootLog.appendChild(div);
      bootLog.scrollTop = bootLog.scrollHeight;
    };

    const bootLines = is007Boot ? [
      { delay: 120,  html: '&gt; Q-WATCH FIRMWARE... <span class="warn">CALIBRATING</span>', status: "CALIBRATING Q-WATCH", glitch: 0.4, blip: true },
      { delay: 680,  html: '&gt; MI6 // Q-BRANCH UPLINK... <span class="ok">LINKED</span>', status: "LINKING Q-BRANCH", sfx: "tick" },
      { delay: 1280, html: '&gt; AUDIO MATRIX [007]... <span class="ok">ARMED</span>', status: "ARMING 007 AUDIO", sfx: "tick" },
      { delay: 1880, html: '&gt; PAUSE MENU LOOP [36.01s]... <span class="ok">SYNCED</span>', status: "SYNCING 007 PAUSE LOOP", sfx: "tick" },
      { delay: 2520, html: '&gt; Q-WATCH STATIC SFX... <span class="ok">LOCKED</span>', status: "LOCKING STATIC SFX", sfx: "tick" },
      { delay: 3160, html: '&gt; PP7 SUPPRESSOR CLICK... <span class="ok">VERIFIED</span>', status: "VERIFYING PP7 CLICK", sfx: "tick" },
      { delay: 3820, html: '&gt; ARMOR BAR [BLUE]... <span class="ok">100%</span>', status: "ARMOR ONLINE", sfx: "tick" },
      { delay: 4480, html: '&gt; HEALTH BAR [ORANGE]... <span class="ok">100%</span>', status: "HEALTH ONLINE", sfx: "tick" },
      { delay: 5120, html: '&gt; HOLOGRAPHIC DISPLAY OPTICS... <span class="warn">CALIBRATING</span>', status: "WARMING CRT PHOSPHOR", glitch: 0.36, blip: false },
      { delay: 5760, html: '&gt; ENCRYPTION LAYER... <span class="ok">ACTIVE</span>', status: "ENCRYPTION ACTIVE", sfx: "tick" },
      { delay: 6380, html: '&gt; Q-WATCH INTERFACE... <span class="ok">ONLINE</span>', status: "Q-WATCH ONLINE", sfx: "log" }
    ] : [
      { delay: 120,  html: '&gt; ARC REACTOR CORE... <span class="warn">CALIBRATING</span>', status: "CALIBRATING ARC REACTOR", glitch: 0.4, blip: true },
      { delay: 680,  html: '&gt; TUCSON SCHEDULES [3 ACTIVE]... <span class="ok">ARMED</span>', status: "ARMING 3 SCHEDULES", sfx: "tick" },
      { delay: 1280, html: '&gt; AUDIO MATRIX [7 CHANNELS]... <span class="ok">LOCKED</span>', status: "LOCKING AUDIO MATRIX", sfx: "tick" },
      { delay: 1880, html: '&gt; STARK LAB v3 AUDIO MATRIX... <span class="ok">SYNCED</span>', status: "SYNCING AUDIO MATRIX V3", sfx: "tick" },
      { delay: 2520, html: '&gt; GMAIL DEEP CLEAN [7,529+]... <span class="ok">VERIFIED</span>', status: "VERIFYING INBOX SWEEP", sfx: "tick" },
      { delay: 3160, html: '&gt; HOLOGRAPHIC DISPLAY OPTICS... <span class="warn">CALIBRATING</span>', status: "WARMING CRT PHOSPHOR", glitch: 0.34, blip: false },
      { delay: 3820, html: '&gt; SIGNAL WAVEFORM ANALYSER... <span class="ok">ACTIVE</span>', status: "LOCKING SIGNAL SCOPE", sfx: "tick" },
      { delay: 4480, html: '&gt; APP INCUBATOR [8 CARDS]... <span class="ok">READY</span>', status: "LOADING APP INCUBATOR", sfx: "tick" },
      { delay: 5120, html: '&gt; SHORTCUT LINKS &amp; ACTIVITY FEED... <span class="ok">LINKED</span>', status: "SYNCING LINKS & FEED", sfx: "tick" },
      { delay: 5760, html: '&gt; DISPLAY CALIBRATION... <span class="ok">100%</span>', status: "CALIBRATING HUD THEME", sfx: "tick" },
      { delay: 6380, html: '&gt; J.A.R.V.I.S. COMMAND HUB... <span class="ok">ONLINE</span>', status: "SYSTEMS ONLINE", sfx: "log" }
    ];

    bootLines.forEach(step => {
      setTimeout(() => {
        addLogLine(step.html);
        if (bootStatus && step.status) bootStatus.textContent = step.status;
        if (step.sfx) playSfx(step.sfx);
        if (step.glitch) triggerCrtPulse(step.glitch, !!step.blip);
      }, step.delay);
    });

    setTimeout(() => {
      clearInterval(hexTimer);
      if (bootHex) bootHex.textContent = is007Boot ? "MI6 // 0x007F · LOCK CONFIRMED" : "SYS // 0xFFFF · LOCK CONFIRMED";
      triggerCrtPulse(1.0, false, true);
      if (is007Boot && typeof playStaticClip === "function") playStaticClip("full");
      else if (typeof playSfx === "function") playSfx("check");
    }, 6920);

    setTimeout(() => {
      if (typeof window._jchCompleteBootProgress === "function") window._jchCompleteBootProgress();
      showToast((is007Boot ? "Q-WATCH ONLINE • TAP TO ENGAGE" : "SYSTEMS ONLINE • TAP TO ENGAGE"));
    }, 7420);
  }

  window._bootEngaged = false;
  window._jchBootTimers = [];
  window._clearBootTimers = function () {
    if (Array.isArray(window._jchBootTimers)) {
      window._jchBootTimers.forEach(id => clearTimeout(id));
      window._jchBootTimers.length = 0;
    }
  };
  window._jchUnlockBootHud = function () {
    if (typeof window._clearBootTimers === "function") window._clearBootTimers();
    window._jchBootRunning = false;
    window._bootSequenceRunning = false;
    document.body.classList.remove("boot-locked");
    const sh = document.querySelector(".app-shell");
    if (sh) { sh.style.pointerEvents = "auto"; sh.style.opacity = "1"; sh.style.visibility = "visible"; }
    const bo = document.getElementById("bootOverlay");
    if (bo) {
      bo.classList.remove("boot-ready", "boot-running", "boot-zooming");
      bo.classList.add("boot-hidden");
      bo.style.display = "none";
      bo.setAttribute("aria-hidden", "true");
      bo.style.pointerEvents = "none"; bo.style.opacity = ""; bo.style.transition = "";
    }
    const _bwR = document.getElementById("qwBootWatchWrap"); if (_bwR) { _bwR.style.transform = ""; _bwR.style.transition = ""; _bwR.style.opacity = ""; }
    try { if (typeof applyWholeWatchScale === "function" && typeof pp7ModelScale !== "undefined") applyWholeWatchScale(pp7ModelScale); } catch (_) {}
  };
  const _boDbl = document.getElementById("bootOverlay");
  if (_boDbl && !_boDbl.dataset.v89Failsafe) {
    _boDbl.dataset.v89Failsafe = "1";
    _boDbl.addEventListener("dblclick", function () { if (typeof window._jchUnlockBootHud === "function") window._jchUnlockBootHud(); });
  }
  if (bootEngageBtn && !bootEngageBtn.dataset.v97Bound) {
    bootEngageBtn.dataset.v97Bound = "1";
    bootEngageBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (window._jchBootRunning || window._bootEngaged) return;
      window._jchBootRunning = true;
      window._bootEngaged = true;
      bootEngageBtn.disabled = true;
      bootEngageBtn.classList.remove("is-ready");
      bootEngageBtn.style.display = "none";
      const _boRun = document.getElementById("bootOverlay");
      if (_boRun) { _boRun.classList.remove("boot-ready"); _boRun.classList.add("boot-running"); }
      if (typeof window.unlockBootAudio === "function") { try { window.unlockBootAudio(); } catch (err) { console.warn(err); } }
      try {
        const _trk = (typeof hubThemeMode !== "undefined" && hubThemeMode === "007") ? "bond-watch" : "stark-v3";
        if (typeof audioPrefs === "object" && audioPrefs) { audioPrefs.mode = _trk; audioPrefs.soundscape = _trk; }
        isAmbientPlaying = true;
        userManuallyMuted = false;
        if (typeof startSoundscape === "function") startSoundscape(_trk);
      } catch (err) { console.warn(err); }
      if (typeof window._jchStartDeterministicBootProg === "function") window._jchStartDeterministicBootProg();
      try { if (typeof runBootSequence === "function") runBootSequence(); } catch (err) { console.warn(err); }
    });
  }

  // If browser allows immediate autoplay (already running), run boot immediately!
  /* v0.2.83 BETA: 60ms auto-start removed */

  if (settingsCrtToggle) {
    settingsCrtToggle.addEventListener("change", (e) => {
      crtEnabled = e.target.checked;
      saveJSON(STORAGE_KEY_CRT, crtEnabled);
      applyCrtState();
      playSfx("tick");
      showToast(crtEnabled ? "CRT & SIGNAL FX ON" : "CRT & SIGNAL FX OFF");
    });
  }

  let scopePhase = 0;
  let _cachedCyanRgb = "0, 229, 255";
  let _lastRgbRead = 0;
  function drawSignalScope() {
    const _boSc = document.getElementById("bootOverlay");
    if (_boSc && !_boSc.classList.contains("boot-hidden") && _boSc.style.display !== "none") {
      requestAnimationFrame(drawSignalScope);
      return;
    }
    if (document.hidden ||
        (detailModal && detailModal.classList.contains("open")) ||
        (typeof settingsModal !== "undefined" && settingsModal && settingsModal.classList.contains("open"))) {
      setTimeout(() => requestAnimationFrame(drawSignalScope), 250);
      return;
    }
    const _nowRgb = Date.now();
    if (_nowRgb - _lastRgbRead > 2000) {
      _lastRgbRead = _nowRgb;
      try {
        _cachedCyanRgb = getComputedStyle(document.documentElement).getPropertyValue("--cyan-rgb").trim() || "0, 229, 255";
      } catch (_) {}
    }
    if (signalCtx && signalCanvas) {
      const w = signalCanvas.width;
      const h = signalCanvas.height;
      signalCtx.clearRect(0, 0, w, h);

      const bars = 16;
      const gap = 3;
      const barW = Math.max(2, (w - gap * (bars - 1)) / bars);
      const midY = h / 2;
      const liveReady = crtEnabled && analyserNode && signalData && audioCtx && audioCtx.state === "running" && isAmbientPlaying;

      if (liveReady) {
        analyserNode.getByteFrequencyData(signalData);
        let lowMid = 0;
        let peak = 0;
        const bins = Math.min(10, signalData.length);
        for (let b = 0; b < bins; b++) {
          lowMid += signalData[b];
          if (signalData[b] > peak) peak = signalData[b];
        }
        const lvl = Math.min(1, (lowMid / Math.max(1, bins)) / 180);
        const pulse = Math.min(1, peak / 220);
        document.documentElement.style.setProperty("--audio-lvl", lvl.toFixed(3));
        document.documentElement.style.setProperty("--audio-pulse", pulse.toFixed(3));
      } else {
        document.documentElement.style.setProperty("--audio-lvl", "0");
        document.documentElement.style.setProperty("--audio-pulse", "0");
      }

      scopePhase += 0.09;
      for (let i = 0; i < bars; i++) {
        let amp = 0.08;
        if (liveReady) {
          const raw = signalData[Math.min(i, signalData.length - 1)] || 0;
          amp = Math.max(0.1, Math.min(1, raw / 185));
        } else if (crtEnabled) {
          amp = 0.08 + 0.04 * Math.sin(scopePhase + i * 0.55);
        }
        const barH = Math.max(3, amp * (h - 6));
        const x = i * (barW + gap);
        const y = midY - barH / 2;

        const rgb = _cachedCyanRgb;
        signalCtx.fillStyle = liveReady
          ? (amp > 0.65 ? "rgba(" + rgb + ", 1)" : "rgba(" + rgb + ", 0.78)")
          : "rgba(" + rgb + ", 0.28)";
        signalCtx.fillRect(x, y, barW, barH);
      }
    }
    requestAnimationFrame(drawSignalScope);
  }

  applyCrtState();
  requestAnimationFrame(drawSignalScope);

  // ── Live HUD Color Theme Selector (jarvis_command_hub_theme_v1) ──
  const THEME_LABELS = {
    cyan: "ARC CYAN",
    gold: "MARK GOLD",
    crimson: "CRIMSON HUD",
    emerald: "EMERALD MATRIX",
    violet: "VIOLET PULSE"
  };

  let activeTheme = loadJSON(STORAGE_KEY_THEME, "cyan");
  if (!THEME_LABELS[activeTheme]) activeTheme = "cyan";

  function applyTheme(theme, notify) {
    if (!THEME_LABELS[theme]) theme = "cyan";
    activeTheme = theme;
    document.documentElement.setAttribute("data-theme", theme);
    saveJSON(STORAGE_KEY_THEME, theme);
    document.querySelectorAll("[data-theme-pick]").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.themePick === theme);
    });
    if (notify) {
      playSfx("check");
      triggerCrtPulse(0.45, true);
      showToast("THEME: " + THEME_LABELS[theme]);
    }
  }

  const themeGrid = document.getElementById("themeGrid");
  if (themeGrid) {
    themeGrid.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-theme-pick]");
      if (!btn) return;
      applyTheme(btn.dataset.themePick, true);
    });
  }

  const PRESET_HSL = {
    cyan: { h: 186, s: 100, glow: 100 },
    gold: { h: 45, s: 100, glow: 100 },
    crimson: { h: 350, s: 100, glow: 100 },
    emerald: { h: 158, s: 87, glow: 100 },
    violet: { h: 271, s: 91, glow: 100 }
  };

  function hslToRgb(h, sat, light) {
    const c = (1 - Math.abs(2 * light - 1)) * sat;
    const x = c * (1 - Math.abs((h / 60) % 2 - 1));
    const m = light - c / 2;
    let r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; }
    else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; }
    else { r = c; b = x; }
    return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
  }

  const themeHueEl = document.getElementById("themeHue");
  const themeSatEl = document.getElementById("themeSat");
  const themeGlowEl = document.getElementById("themeGlow");
  const themeHueVal = document.getElementById("themeHueVal");
  const themeSatVal = document.getElementById("themeSatVal");
  const themeGlowVal = document.getElementById("themeGlowVal");
  const resetThemeBtn = document.getElementById("resetThemeBtn");

  function applyCustomColor(h, satPct, glowPct, save) {
    const hNum = Math.max(0, Math.min(360, Number(h) || 0));
    const sNum = Math.max(30, Math.min(100, Number(satPct) || 100));
    const gNum = Math.max(40, Math.min(150, Number(glowPct) || 100));

    const [r, g, b] = hslToRgb(hNum, sNum / 100, 0.52);
    const [sr, sg, sb] = hslToRgb(hNum, Math.max(0.25, sNum / 100 - 0.05), 0.78);
    const rootStyle = document.documentElement.style;
    const mult = (gNum / 100).toFixed(2);

    rootStyle.setProperty("--cyan", "rgb(" + r + ", " + g + ", " + b + ")");
    rootStyle.setProperty("--cyan-soft", "rgb(" + sr + ", " + sg + ", " + sb + ")");
    rootStyle.setProperty("--cyan-rgb", r + ", " + g + ", " + b);
    rootStyle.setProperty("--line", "rgba(" + r + ", " + g + ", " + b + ", 0.2)");
    rootStyle.setProperty("--line-strong", "rgba(" + r + ", " + g + ", " + b + ", 0.52)");
    rootStyle.setProperty("--glow-mult", mult);

    if (themeHueEl) themeHueEl.value = String(hNum);
    if (themeSatEl) themeSatEl.value = String(sNum);
    if (themeGlowEl) themeGlowEl.value = String(gNum);
    if (themeHueVal) themeHueVal.innerHTML = Math.round(hNum) + "&deg;";
    if (themeSatVal) themeSatVal.textContent = Math.round(sNum) + "%";
    if (themeGlowVal) themeGlowVal.textContent = Math.round(gNum) + "%";

    if (save) {
      saveJSON(STORAGE_KEY_CUSTOM_THEME, { h: hNum, s: sNum, glow: gNum });
      document.querySelectorAll("[data-theme-pick]").forEach(btn => btn.classList.remove("active"));
    }
  }

  function clearCustomColorVars() {
    ["--cyan", "--cyan-soft", "--cyan-rgb", "--line", "--line-strong", "--glow-mult"].forEach(v => {
      document.documentElement.style.removeProperty(v);
    });
    saveJSON(STORAGE_KEY_CUSTOM_THEME, null);
  }

  if (themeGrid) {
    themeGrid.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-theme-pick]");
      if (!btn) return;
      const preset = PRESET_HSL[btn.dataset.themePick];
      clearCustomColorVars();
      if (preset) applyCustomColor(preset.h, preset.s, preset.glow, false);
    });
  }

  [themeHueEl, themeSatEl, themeGlowEl].forEach(el => {
    if (!el) return;
    el.addEventListener("input", () => {
      applyCustomColor(themeHueEl.value, themeSatEl.value, themeGlowEl.value, true);
    });
  });

  if (resetThemeBtn) {
    resetThemeBtn.addEventListener("click", () => {
      clearCustomColorVars();
      applyTheme("cyan", true);
      applyCustomColor(186, 100, 100, false);
    });
  }

  applyTheme(activeTheme, false);
  const savedCustom = loadJSON(STORAGE_KEY_CUSTOM_THEME, null);
  if (savedCustom && typeof savedCustom === "object") {
    applyCustomColor(savedCustom.h, savedCustom.s, savedCustom.glow, true);
  } else if (PRESET_HSL[activeTheme]) {
    const pr = PRESET_HSL[activeTheme];
    applyCustomColor(pr.h, pr.s, pr.glow, false);
  }

  document.addEventListener("submit", (e) => {
    if (e.target && (e.target.id === "addContactForm" || e.target.id === "editContactForm")) {
      e.preventDefault();
      const isEdit = e.target.id === "editContactForm";
      const dr = window._jchCtDraft || {};
      const nameEl = document.getElementById("newCtName");
      const phoneEl = document.getElementById("newCtPhone");
      const emailEl = document.getElementById("newCtEmail");
      const groupEl = document.getElementById("newCtGroup");
      const ringEl = document.getElementById("newCtRing");
      const name = (nameEl && nameEl.value.trim()) || (dr.name || "").trim();
      if (!name) return;
      const phone = (phoneEl && phoneEl.value.trim()) || "";
      const email = (emailEl && emailEl.value.trim()) || "";
      const group = (groupEl && groupEl.value) || dr.group || "Friends";
      const ringColor = (ringEl && ringEl.value) || dr.ringColor || "#22ff88";
      const _finalizeSave = function (finalImg) {
        if (isEdit) {
          const cid = e.target.dataset.ctId || dr.editId;
          const ct = contactsList.find(x => x.id === cid);
          if (ct) {
            ct.name = name; ct.phone = phone; ct.email = email; ct.group = group; ct.ringColor = ringColor;
            ct.icon = dr.icon || ct.icon || "spider"; ct.soundKey = dr.soundKey || ct.soundKey || "spider";
            if (dr.customSoundData) ct.customSoundData = dr.customSoundData;
            if (finalImg !== undefined) ct.badgeImg = finalImg;
            saveJSON(STORAGE_KEY_CONTACTS, contactsList);
          }
          window._jchCtInlineEditing = "";
          window._jchCtDraft = null;
          renderOverviewDeck();
          const qb = document.getElementById("qwContactsBadge"); if (qb) qb.textContent = String(contactsList.length);
          playSfx("check");
          openDetail("contact-detail", cid);
          showToast("CONTACT UPDATED");
        } else {
          contactsList.push({
            id: "ct-" + Date.now(), group: group, name: name, phone: phone, email: email,
            badge: group.toUpperCase() + " UPLINK", style: group === "Family" ? "pink" : "cyan",
            icon: dr.icon || (group === "Family" ? "kitty" : "spider"),
            badgeImg: finalImg || "", ringColor: ringColor,
            soundKey: dr.soundKey || "spider", customSoundData: dr.customSoundData || ""
          });
          saveJSON(STORAGE_KEY_CONTACTS, contactsList);
          window._jchCtDraft = null;
          const qb = document.getElementById("qwContactsBadge"); if (qb) qb.textContent = String(contactsList.length);
          playSfx("add");
          openDetail("uplinks", "uplinks");
          renderOverviewDeck();
          showToast("ADDED: " + name.toUpperCase());
        }
      };
      if (dr.badgeImg && dr.dirtyPhoto && typeof window._jchBakeCircularJpeg === "function") {
        window._jchBakeCircularJpeg(dr.badgeImg, dr.zoom || 1, dr.panX || 0, dr.panY || 0, _finalizeSave);
      } else {
        _finalizeSave(dr.badgeImg || "");
      }
    }
  });

  // ── v0.0.8: Editable Top 4 KPI Tiles + Live Biometrics (Jose & Sammy) ──
  let kpiEdits = loadJSON(STORAGE_KEY_KPI_EDITS, {});
  if (!kpiEdits || typeof kpiEdits !== "object") kpiEdits = {};

  function getTopKpiDefs() {
    const rem = openItems.filter(i => !i.done).length;
    return [
      { id: "kpi-schedules", kind: "kpi-schedules", value: String(SCHEDULES.length), label: "Active Schedules", hint: "Open full page ↗", amber: false },
      { id: "gmail-sweep", kind: "sweep", value: "201+", label: "Gmail Inbox (API Cap)", hint: "Full sweep page ↗", amber: false },
      { id: "kpi-apps", kind: "kpi-apps", value: String(APPS.length), label: "Apps & Trackers", hint: "Open full page ↗", amber: false },
      { id: "kpi-open", kind: "kpi-open", value: String(rem), label: "Unfinished Tasks Remaining", hint: "Open full page ↗", amber: true }
    ].map(k => kpiEdits[k.id] ? Object.assign({}, k, kpiEdits[k.id]) : k);
  }

  const STORAGE_KEY_KPI_PIN = "jarvis_command_hub_kpi_pin_v1";
  const STORAGE_KEY_KPI_HIDE = "jarvis_command_hub_kpi_hide_v1";
  let pinnedKpis = loadJSON(STORAGE_KEY_KPI_PIN, []);
  let hiddenKpis = loadJSON(STORAGE_KEY_KPI_HIDE, []);
  if (!Array.isArray(pinnedKpis)) pinnedKpis = [];
  if (!Array.isArray(hiddenKpis)) hiddenKpis = [];

  function renderTopKpis() {
    const strip = document.getElementById("topKpiStrip");
    if (!strip) return;
    const rem = openItems.filter(i => !i.done).length;
    const base = [
      { id: "kpi-open", kind: "kpi-open", value: String(rem), label: "Unfinished Tasks", hint: "Checklist", amber: rem > 0 },
      { id: "kpi-apps", kind: "kpi-apps", value: String(READY_APPS_IDS.length), label: "Apps", hint: "Production", amber: false },
      { id: "kpi-deadlines", kind: "deadlines", value: String(REAL_LIFE_DEADLINES.length + GAME_DEADLINES.length), label: "Active Deadlines", hint: "Timers & Collabs", amber: true },
      { id: "kpi-cmd", kind: "gmail-unified", value: "201+", label: "Total Inbox", hint: "201+ Snapshot", amber: false }
    ];
    // Append any bottom deck tiles pinned to the top (>4 tiles allowed!)
    const pinnedDeckIds = (typeof pinnedToTopIds !== "undefined" && Array.isArray(pinnedToTopIds)) ? pinnedToTopIds : [];
    const deckLookup = typeof getBaseDeckTiles === "function" ? getBaseDeckTiles() : [];
    const extraPinned = pinnedDeckIds.map(pid => {
      const found = deckLookup.find(t => t.id === pid);
      if (!found) return null;
      return { id: "pin-" + found.id, deckId: found.id, kind: found.kind, value: found.tag || "Pinned", label: found.title, hint: "Pinned", amber: found.variant === "amber" };
    }).filter(Boolean);

    let list = base.map(k => kpiEdits[k.id] ? Object.assign({}, k, kpiEdits[k.id]) : k).concat(extraPinned);
    list = list.filter(k => !hiddenKpis.includes(k.id));
    list.sort((a, b) => (pinnedKpis.includes(b.id) ? 1 : 0) - (pinnedKpis.includes(a.id) ? 1 : 0));

    // Review #1: Clean uncluttered top tiles — NO Edit/Pin/Hide overlay buttons on the tiles themselves!
    strip.innerHTML = list.map(k => {
      const isPin = pinnedKpis.includes(k.id) || !!k.deckId;
      return '<div class="kpi-card' + (k.amber ? " amber" : "") + (isPin ? " kpi-pinned" : "") + '" data-open-kind="' + escapeHTML(k.kind) + '" data-open-id="' + escapeHTML(k.id) + '" role="button" tabindex="0">' +
        '<span class="kpi-value">' + escapeHTML(k.value) + '</span>' +
        '<span class="kpi-label">' + escapeHTML(k.label) + '</span>' +
        '<span class="kpi-hint">' + escapeHTML(k.hint || "") + '</span>' +
      '</div>';
    }).join("");
  }

  function getPhoenixParts() {
    const now = new Date();
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Phoenix",
      weekday: "short",
      hour: "numeric",
      minute: "numeric",
      hour12: false
    }).formatToParts(now);
    const map = {};
    parts.forEach(pt => { map[pt.type] = pt.value; });
    const hour = Number(map.hour) % 24;
    const minute = Number(map.minute) || 0;
    return { weekday: map.weekday || "Sat", hour, minute, mins: hour * 60 + minute, label: (map.weekday || "") + " " + String(hour).padStart(2, "0") + ":" + String(minute).padStart(2, "0") + " MST" };
  }

  function getJoseBio(p) {
    const m = p.mins;
    if (m >= 23 * 60 || m < 8 * 60) return { state: "Asleep", activity: "Rest / Sleep", bpm: "48–60 BPM", sleeping: true };
    if (m < 12 * 60) return { state: "Awake", activity: "School", bpm: "60–80 BPM", sleeping: false };
    if (m < 14 * 60) return { state: "Awake", activity: "Midday / Transit", bpm: "60–80 BPM", sleeping: false };
    if (m < 16 * 60) return { state: "Awake", activity: "Home", bpm: "60–80 BPM", sleeping: false };
    if (m < 19 * 60) return { state: "Awake", activity: "Gaming", bpm: "60–80 BPM", sleeping: false };
    if (m < 20 * 60) return { state: "Awake", activity: "Home", bpm: "60–80 BPM", sleeping: false };
    if (m < 21 * 60) return { state: "Awake", activity: "Eating", bpm: "60–80 BPM", sleeping: false };
    return { state: "Awake", activity: "Gaming", bpm: "60–80 BPM", sleeping: false };
  }

  function getSammyBio(p) {
    const m = p.mins;
    const isWorkDay = ["Wed", "Thu", "Fri", "Sat"].includes(p.weekday);
    if (m >= 23 * 60 || m < 5 * 60) return { state: "Asleep", activity: "Rest / Sleep", bpm: "52–65 BPM", sleeping: true };
    if (isWorkDay) {
      const isTransit = (m >= 6 * 60 && m < 8 * 60) || (m >= 16 * 60 && m < 18 * 60);
      return { state: "Awake", activity: isTransit ? "Transit / Shift Window" : "Work (" + p.weekday + ")", bpm: "65–85 BPM", sleeping: false };
    }
    return { state: "Awake", activity: "Home / Off (" + p.weekday + ")", bpm: "65–85 BPM", sleeping: false };
  }

  function ecgSvg(color, sleeping, durationSec, delaySec) {
    const styleAttr = (durationSec ? ('animation-duration:' + Number(durationSec).toFixed(2) + 's;') : '') + (delaySec !== undefined ? ('animation-delay:' + Number(delaySec).toFixed(2) + 's;') : '');
    return '<svg width="96" height="30" viewBox="0 0 96 30" fill="none" aria-hidden="true">' +
      '<path class="ecg-line' + (sleeping ? " sleep" : "") + '"' + (styleAttr ? ' style="' + styleAttr + '"' : '') + ' d="M0 16 H20 L26 8 L32 24 L38 4 L44 26 L50 16 H96" stroke="' + color + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
    '</svg>';
  }

  setInterval(() => {
    if (detailModal.classList.contains("open") && detailTitle && detailTitle.textContent === "Biometrics & Schedules") {
      openDetail("biometrics", "biometrics");
    }
  }, 60000);

  // ── v0.0.8: Dual Base64 Q-Watch Static Clips (Full 2.46s Sweep + Tight 0.80s Burst) @ 1.0x speed ──
  const QWATCH_FULL_B64 = (window.JCH_AUDIO && window.JCH_AUDIO.QWATCH_FULL_B64) || '';
  const QWATCH_BURST_B64 = (window.JCH_AUDIO && window.JCH_AUDIO.QWATCH_BURST_B64) || '';
  // ── v0.0.10: Confirmed Authentic N64 Silenced PP7 Pistol (B00I00S2D.wav) ──
  const PP7_SHOT_B64 = (window.JCH_AUDIO && window.JCH_AUDIO.PP7_SHOT_B64) || '';
  const STORAGE_KEY_PP7_CFG = "jarvis_command_hub_pp7_cfg_v1";
  window._jchStaticFullBuf = null;
  window._jchStaticBurstBuf = null;
  window._jchPp7Buf = null;
  window._jchStaticLoading = false;
  let alternateClipFlip = false;

  function makeSoftClipCurve(amount) {
    const n = 1024;
    const curve = new Float32Array(n);
    const k = Math.max(0.5, amount);
    const norm = Math.tanh(k);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / (n - 1) - 1;
      curve[i] = Math.tanh(k * x) / norm;
    }
    return curve;
  }

  function ensureBothStaticBufs() {
    if (!audioCtx || window._jchStaticLoading) return;
    if (typeof window.jchFetchAndDecodeAudio !== "function") return;
    window._jchStaticLoading = true;
    const fullUrl = (window.JCH_AUDIO && window.JCH_AUDIO.QWATCH_FULL_B64) || (typeof QWATCH_FULL_B64 !== "undefined" ? QWATCH_FULL_B64 : "");
    const burstUrl = (window.JCH_AUDIO && window.JCH_AUDIO.QWATCH_BURST_B64) || (typeof QWATCH_BURST_B64 !== "undefined" ? QWATCH_BURST_B64 : "");
    const pp7Url = (window.JCH_AUDIO && window.JCH_AUDIO.PP7_SHOT_B64) || (typeof PP7_SHOT_B64 !== "undefined" ? PP7_SHOT_B64 : "");
    let done = 0;
    const checkDone = () => { if (++done >= 3 && !window._jchStaticFullBuf && !window._jchStaticBurstBuf && !window._jchPp7Buf) window._jchStaticLoading = false; };
    window.jchFetchAndDecodeAudio(fullUrl, audioCtx, (b) => { window._jchStaticFullBuf = b; done++; }, checkDone);
    window.jchFetchAndDecodeAudio(burstUrl, audioCtx, (b) => { window._jchStaticBurstBuf = b; done++; }, checkDone);
    window.jchFetchAndDecodeAudio(pp7Url, audioCtx, (b) => { window._jchPp7Buf = b; done++; }, checkDone);
  }

  let sfxVols = loadJSON(STORAGE_KEY_SFX_VOLS, { chimes: 85, blip: 75, full: 90, burst: 85 });
  let pp7Cfg = loadJSON(STORAGE_KEY_PP7_CFG, { enabled: true, volume: 85 });
  if (!pp7Cfg || typeof pp7Cfg !== "object") pp7Cfg = { enabled: true, volume: 85 };
  let glitchCfg = loadJSON(STORAGE_KEY_GLITCH_CFG, { enabled: true, clipMode: "both", intervalSec: 15, timing: "fixed", boostDb: 0 });
  if (!glitchCfg || typeof glitchCfg !== "object") glitchCfg = { enabled: true, clipMode: "both", intervalSec: 15, timing: "fixed", boostDb: 0 };
  if (typeof glitchCfg.boostDb !== "number") glitchCfg.boostDb = 0;

  window.playPp7Shot = playPp7Shot;
  function playPp7Shot(forcePp7) {
    if (!forcePp7 && window._jchActiveGunSfx === "ak" && typeof window.playAkFireShot === "function") {
      window.playAkFireShot();
      return;
    }
    if (!pp7Cfg.enabled || !audioPrefs.sfx || audioPrefs.volume <= 0) return;
    const _rawPp7Vol = (Number.isFinite(Number(pp7Cfg.volume)) && Number(pp7Cfg.volume) > 0) ? Number(pp7Cfg.volume) : 85;
    if (audioPrefs.sfx !== false && pp7Cfg.volume <= 0) pp7Cfg.volume = _rawPp7Vol;
    const _gunMult = Math.max(0.25, (typeof window.getGunFxVolume === "function") ? window.getGunFxVolume(window._jchActiveGunTitle || "PP7 (SILENCED)") : 0.85);
    const volScale = (_rawPp7Vol / 100) * _gunMult;
    const ctx = ensureAudioContext();
    if (ctx && ctx.state === "suspended" && typeof ctx.resume === "function") {
      try { ctx.resume(); } catch (_) {}
    }
    const _pp7Buf = window._jchPp7Buf || (window._jchAudioBuffers && window._jchAudioBuffers.PP7_SHOT_B64) || null;
    if (ctx && ctx.state === "running" && _pp7Buf && sfxBus) {
      try {
        const masterPct = Number.isFinite(Number(audioPrefs.volume)) ? Number(audioPrefs.volume) : 100;
        if (typeof masterGain !== "undefined" && masterGain && masterGain.gain.value < Math.max(0.8, masterPct / 100)) {
          masterGain.gain.value = Math.max(0.8, masterPct / 100);
        }
        if (sfxBus.gain.value < 0.75) sfxBus.gain.value = 0.75;
        const src = ctx.createBufferSource();
        src.buffer = _pp7Buf;
        src.playbackRate.value = 1.0;
        const g = ctx.createGain();
        g.gain.value = volScale * 0.72;
        src.connect(g);
        g.connect(sfxBus);
        src.start(0);
        return;
      } catch (_) {}
    }
    const _pp7b64 = (window.JCH_AUDIO && window.JCH_AUDIO.PP7_SHOT_B64) || (typeof PP7_SHOT_B64 !== "undefined" ? PP7_SHOT_B64 : "");
    if (_pp7b64) {
      // Decode only this single clip on demand if not yet decoded
      if (ctx && ctx.decodeAudioData && !window._jchPp7Decoding && typeof window.jchFetchAndDecodeAudio === "function") {
        window._jchPp7Decoding = true;
        window.jchFetchAndDecodeAudio(_pp7b64, ctx, function (b) {
          window._jchPp7Buf = b;
          window._jchAudioBuffers = window._jchAudioBuffers || {};
          window._jchAudioBuffers.PP7_SHOT_B64 = b;
          window._jchPp7Decoding = false;
        }, function () { window._jchPp7Decoding = false; });
      }
      // Reuse a single cached HTMLAudioElement per clip for instant fallback
      try {
        window._jchFallbackAudioCache = window._jchFallbackAudioCache || {};
        if (!window._jchFallbackAudioCache.pp7) {
          const uri = (typeof window.resolveAssetUrl === "function") ? window.resolveAssetUrl("assets/audio/pp7_shot.mp3") : "assets/audio/pp7_shot.mp3";
          window._jchFallbackAudioCache.pp7 = new Audio(uri);
        }
        const a = window._jchFallbackAudioCache.pp7;
        a.volume = Math.max(0.05, Math.min(1, volScale * 0.72));
        a.currentTime = 0;
        const _pp7Synth = function () {
          if (!ctx) return;
          try {
            const t0 = ctx.currentTime;
            const osc = ctx.createOscillator(); osc.type = "triangle";
            osc.frequency.setValueAtTime(780, t0);
            osc.frequency.exponentialRampToValueAtTime(140, t0 + 0.065);
            const og = ctx.createGain();
            og.gain.setValueAtTime(0.42 * volScale, t0);
            og.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.075);
            osc.connect(og); og.connect(sfxBus || ctx.destination);
            osc.start(t0); osc.stop(t0 + 0.08);
          } catch (_) {}
        };
        const p = a.play();
        if (p && typeof p.catch === "function") p.catch(_pp7Synth);
        return;
      } catch (_) {}
    }
    if (ctx && !_pp7Buf) {
      try {
        const t0 = ctx.currentTime;
        const osc = ctx.createOscillator(); osc.type = "triangle";
        osc.frequency.setValueAtTime(780, t0);
        osc.frequency.exponentialRampToValueAtTime(140, t0 + 0.065);
        const og = ctx.createGain();
        og.gain.setValueAtTime(0.36 * volScale, t0);
        og.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.075);
        osc.connect(og); og.connect(sfxBus || ctx.destination);
        osc.start(t0); osc.stop(t0 + 0.08);
      } catch (_) {}
    }
  }

  function playStaticClip(forceType) {
    if (window._jchBrandIntroPlaying) return;
    if (typeof hubThemeMode !== "undefined" && hubThemeMode !== "007") {
      if (typeof stopAll007StaticAudio === "function") stopAll007StaticAudio();
      if (!forceType && typeof playSfx === "function") playSfx("check");
      return;
    }
    glitchCfg.boostDb = 6;
    forceType = forceType || "full";
    if (glitchCfg.enabled === false || !audioPrefs.sfx || audioPrefs.volume <= 0 || !audioCtx || audioCtx.state !== "running" || !sfxBus) return;
    ensureBothStaticBufs();
    let pick = forceType;
    if (!pick) {
      if (glitchCfg.clipMode === "full") pick = "full";
      else if (glitchCfg.clipMode === "burst") pick = "burst";
      else { pick = alternateClipFlip ? "full" : "burst"; alternateClipFlip = !alternateClipFlip; }
    }
    const buf = pick === "full" ? window._jchStaticFullBuf : window._jchStaticBurstBuf;
    const volScale = ((pick === "full" ? sfxVols.full : sfxVols.burst) || 85) / 100;
    if (buf && volScale > 0) {
      try {
        const src = audioCtx.createBufferSource();
        src.buffer = buf;
        src.playbackRate.value = 1.0;
        window._jchActiveStaticSrcs = window._jchActiveStaticSrcs || [];
        window._jchActiveStaticSrcs.push(src);
        src.onended = () => { const _ix = window._jchActiveStaticSrcs.indexOf(src); if (_ix >= 0) window._jchActiveStaticSrcs.splice(_ix, 1); }; // Strictly 1.0x speed!
        const boostDb = Number(glitchCfg.boostDb) || 0;
        const boostLinear = Math.pow(10, boostDb / 20);
        const preGain = audioCtx.createGain();
        preGain.gain.value = volScale * 0.42 * Math.min(2.0, boostLinear);
        // v0.0.26 Item 11: Trigger synced static overlay inside Q-Watch CRT
        try {
          const durMs = pick === "full" ? 2460 : 800;
          document.body.classList.remove("crt-burst", "qw-static-active");
          void document.body.offsetWidth;
          document.body.classList.add("crt-burst", "qw-static-active");
          const _boS = document.getElementById("bootOverlay");
          if (_boS) { _boS.classList.remove("qw-static-active"); _boS.classList.add("qw-static-active"); }
          clearTimeout(window._qwStaticTimer);
          window._qwStaticTimer = setTimeout(() => {
            document.body.classList.remove("crt-burst", "qw-static-active");
            const _boE = document.getElementById("bootOverlay");
            if (_boE) _boE.classList.remove("qw-static-active");
          }, durMs);
        } catch (_) {}

        if (boostDb > 0) {
          const shaper = audioCtx.createWaveShaper();
          shaper.curve = makeSoftClipCurve(1.0 + boostDb * 0.14);
          shaper.oversample = "2x";
          const comp = audioCtx.createDynamicsCompressor();
          comp.threshold.value = -14;
          comp.knee.value = 12;
          comp.ratio.value = 10;
          comp.attack.value = 0.002;
          comp.release.value = 0.08;
          const postGain = audioCtx.createGain();
          postGain.gain.value = 0.68;
          src.connect(preGain);
          preGain.connect(shaper);
          shaper.connect(comp);
          comp.connect(postGain);
          postGain.connect(sfxBus);
        } else {
          src.connect(preGain);
          preGain.connect(sfxBus);
        }
        src.start(audioCtx.currentTime);
      } catch (_) {}
    }
  }

  function playStaticMicroBurst() { playStaticClip("burst"); }

  function scheduleNextPeriodicGlitch() {
    if (window._jchBrandIntroPlaying) return;
    if (periodicStaticTimer) clearTimeout(periodicStaticTimer);
    if (glitchCfg.enabled === false) return;
    const baseMs = Math.max(1000, (Number(glitchCfg.intervalSec) || 15) * 1000);
    const delayMs = glitchCfg.timing === "random" ? (baseMs * (0.45 + Math.random() * 1.1)) : baseMs;
    periodicStaticTimer = setTimeout(() => {
      if (isAmbientPlaying && crtEnabled && glitchCfg.enabled !== false) {
        triggerCrtPulse(0.95, false, true);
        playStaticClip();
      }
      scheduleNextPeriodicGlitch();
    }, delayMs);
  }

  // Accordions
  document.addEventListener("click", (e) => {
    const acc = e.target.closest("[data-acc-toggle]");
    if (acc) {
      const sec = document.getElementById(acc.dataset.accToggle);
      if (sec) sec.classList.toggle("open");
      playSfx("tick");
      return;
    }
    const clipBtn = e.target.closest("[data-clip-mode]");
    if (clipBtn) {
      glitchCfg.clipMode = clipBtn.dataset.clipMode;
      saveJSON(STORAGE_KEY_GLITCH_CFG, glitchCfg);
      document.querySelectorAll("[data-clip-mode]").forEach(b => b.classList.toggle("active", b === clipBtn));
      playSfx("tick");
      return;
    }
    const boostBtn = e.target.closest("[data-boost-db]");
    if (boostBtn) {
      glitchCfg.boostDb = Number(boostBtn.dataset.boostDb) || 0;
      saveJSON(STORAGE_KEY_GLITCH_CFG, glitchCfg);
      document.querySelectorAll("[data-boost-db]").forEach(b => b.classList.toggle("active", b === boostBtn));
      ensureAudioContext();
      triggerCrtPulse(0.95, false, true);
      playStaticClip("full");
      const labels = { 0: "ORIGINAL (+0 dB)", 6: "LOUD (+6 dB)", 12: "EXTRA LOUD (+12 dB)", 18: "MAX OVERDRIVE (+18 dB)" };
      showToast("STATIC BOOST: " + (labels[glitchCfg.boostDb] || ("+" + glitchCfg.boostDb + " dB")));
      return;
    }
    const intBtn = e.target.closest("[data-int-sec]");
    if (intBtn) {
      glitchCfg.intervalSec = Number(intBtn.dataset.intSec) || 15;
      saveJSON(STORAGE_KEY_GLITCH_CFG, glitchCfg);
      document.querySelectorAll("[data-int-sec]").forEach(b => b.classList.toggle("active", b === intBtn));
      scheduleNextPeriodicGlitch();
      playSfx("tick");
      return;
    }
    const timingBtn = e.target.closest("[data-timing-mode]");
    if (timingBtn) {
      glitchCfg.timing = timingBtn.dataset.timingMode;
      saveJSON(STORAGE_KEY_GLITCH_CFG, glitchCfg);
      document.querySelectorAll("[data-timing-mode]").forEach(b => b.classList.toggle("active", b === timingBtn));
      scheduleNextPeriodicGlitch();
      playSfx("tick");
      return;
    }
    const editKpiBtn = e.target.closest("[data-edit-kpi]");
    if (editKpiBtn) {
      e.stopPropagation();
      playSfx("open");
      openDetail("edit-kpi", editKpiBtn.dataset.editKpi);
      return;
    }
  });

  // Per-SFX volume sliders
  [["volChimes", "chimes"], ["volBlip", "blip"], ["volStaticFull", "full"], ["volStaticBurst", "burst"]].forEach(([elId, key]) => {
    const el = document.getElementById(elId);
    const valEl = document.getElementById(elId + "Val");
    if (!el) return;
    el.value = String(sfxVols[key] ?? 85);
    if (valEl) valEl.textContent = el.value + "%";
    el.addEventListener("input", () => {
      sfxVols[key] = Number(el.value) || 0;
      if (valEl) valEl.textContent = sfxVols[key] + "%";
      saveJSON(STORAGE_KEY_SFX_VOLS, sfxVols);
    });
  });

  const settingsStaticToggle = document.getElementById("settingsStaticToggle");
  if (settingsStaticToggle) {
    settingsStaticToggle.checked = glitchCfg.enabled !== false;
    settingsStaticToggle.addEventListener("change", (e) => {
      glitchCfg.enabled = e.target.checked;
      saveJSON(STORAGE_KEY_GLITCH_CFG, glitchCfg);
      scheduleNextPeriodicGlitch();
      showToast(glitchCfg.enabled ? "RADIO STATIC SFX ON" : "RADIO STATIC SFX OFF");
    });
  }
  const triggerStaticNowBtn = document.getElementById("triggerStaticNowBtn");
  if (triggerStaticNowBtn) {
    triggerStaticNowBtn.addEventListener("click", () => {
      triggerCrtPulse(1.0, false, true);
      playStaticClip("full");
      showToast("Q-WATCH STATIC FIRED");
    });
  }

  // Apply saved glitch preset buttons on init
  document.querySelectorAll("[data-clip-mode]").forEach(b => b.classList.toggle("active", b.dataset.clipMode === glitchCfg.clipMode));
  document.querySelectorAll("[data-boost-db]").forEach(b => b.classList.toggle("active", Number(b.dataset.boostDb) === Number(glitchCfg.boostDb || 0)));
  document.querySelectorAll("[data-int-sec]").forEach(b => b.classList.toggle("active", Number(b.dataset.intSec) === Number(glitchCfg.intervalSec)));
  document.querySelectorAll("[data-timing-mode]").forEach(b => b.classList.toggle("active", b.dataset.timingMode === glitchCfg.timing));

  // Wire Silenced PP7 UI controls
  const pp7ToggleEl = document.getElementById("settingsPp7Toggle");
  if (pp7ToggleEl) {
    pp7ToggleEl.checked = !!pp7Cfg.enabled;
    pp7ToggleEl.addEventListener("change", (e) => {
      pp7Cfg.enabled = e.target.checked;
      saveJSON(STORAGE_KEY_PP7_CFG, pp7Cfg);
      if (pp7Cfg.enabled) playPp7Shot();
      showToast(pp7Cfg.enabled ? "PP7 SILENCED SFX ON" : "PP7 SILENCED SFX OFF");
    });
  }
  const volPp7El = document.getElementById("volPp7");
  const volPp7ValEl = document.getElementById("volPp7Val");
  if (volPp7El) {
    volPp7El.value = String(pp7Cfg.volume ?? 85);
    if (volPp7ValEl) volPp7ValEl.textContent = volPp7El.value + "%";
    volPp7El.addEventListener("input", () => {
      pp7Cfg.volume = Number(volPp7El.value) || 0;
      if (volPp7ValEl) volPp7ValEl.textContent = pp7Cfg.volume + "%";
      saveJSON(STORAGE_KEY_PP7_CFG, pp7Cfg);
    });
  }
  const testPp7Btn = document.getElementById("testPp7Btn");
  if (testPp7Btn) {
    testPp7Btn.addEventListener("click", () => {
      const prev = pp7Cfg.enabled;
      pp7Cfg.enabled = true;
      ensureAudioContext();
      playPp7Shot();
      pp7Cfg.enabled = prev;
      showToast("PP7 SILENCED SHOT FIRED");
    });
  }

  // Save edited KPI tile form
  document.addEventListener("submit", (e) => {
    if (e.target && e.target.id === "editKpiForm") {
      e.preventDefault();
      const kid = e.target.dataset.kpiId;
      kpiEdits[kid] = {
        value: document.getElementById("ekVal").value.trim(),
        label: document.getElementById("ekLabel").value.trim(),
        hint: document.getElementById("ekHint").value.trim()
      };
      saveJSON(STORAGE_KEY_KPI_EDITS, kpiEdits);
      renderTopKpis();
      closeDetail();
      playSfx("check");
      showToast("KPI UPDATED");
    }
  });

  ensureBothStaticBufs();
  scheduleNextPeriodicGlitch();
  renderTopKpis();
  startDeadlineTickers();

  // ── Wire Branding Editor, Calendar, Editable Tiles/Contacts & Automation Controls ──
  const addTileBtn = document.getElementById("addCustomTileBtn");
  if (addTileBtn) addTileBtn.addEventListener("click", () => { playSfx("open"); openDetail("edit-tile", "__new__"); });


  const saveBrandingBtn = document.getElementById("saveBrandingBtn");
  if (saveBrandingBtn) saveBrandingBtn.addEventListener("click", () => {
    const aVal = (document.getElementById("brandAssistantInput").value || "J.A.R.V.I.S.").trim();
    const uVal = (document.getElementById("brandUserInput").value || "M4VRIK").trim();
    hubBranding = { assistant: aVal, user: uVal };
    saveJSON(STORAGE_KEY_BRANDING, hubBranding);
    applyBrandingUI();
    renderOverviewDeck();
    playSfx("check");
    showToast("BRANDING SAVED");
  });

  document.addEventListener("click", (e) => {
    const calTab = e.target.closest("[data-cal-tab]");
    if (calTab) { calFilterTab = calTab.dataset.calTab; playSfx("tick"); openDetail("calendar", "calendar"); return; }

    const delCal = e.target.closest("[data-del-cal]");
    if (delCal) {
      calEvents = calEvents.filter(x => x.id !== delCal.dataset.delCal);
      saveJSON(STORAGE_KEY_CALENDAR, calEvents);
      playSfx("uncheck");
      renderOverviewDeck();
      openDetail("calendar", "calendar");
      return;
    }

    const editTileBtn = e.target.closest("[data-edit-tile]");
    if (editTileBtn) {
      e.stopPropagation();
      playSfx("open");
      openDetail("edit-tile", editTileBtn.dataset.editTile);
      return;
    }

    const delCustomTile = e.target.closest("#deleteCustomTileBtn");
    if (delCustomTile) {
      const form = document.getElementById("editTileForm");
      const tid = form ? form.dataset.tileId : "";
      customTiles = customTiles.filter(x => x.id !== tid);
      saveJSON(STORAGE_KEY_CUSTOM_TILES, customTiles);
      renderOverviewDeck();
      closeDetail();
      playSfx("uncheck");
      showToast("TILE DELETED");
      return;
    }


    const delCt = e.target.closest("[data-del-contact]");
    if (delCt) {
      contactsList = contactsList.filter(x => x.id !== delCt.dataset.delContact);
      saveJSON(STORAGE_KEY_CONTACTS, contactsList);
      renderOverviewDeck();
      playSfx("uncheck");
      openDetail("uplinks", "uplinks");
      showToast("CONTACT REMOVED");
      return;
    }

    const copyReq = e.target.closest("#copyScheduleReqBtn");
    if (copyReq) {
      const lines = [
        "Please update my live schedules:",
        "- Google Keep Auto-Sync: " + automationPrefs.keepSync
      ].concat(automationPrefs.tasks.map(t => "- " + t.title + ": " + (t.enabled ? ("ON, " + t.freq + " (every " + (t.interval || 1) + "x)") : "PAUSED")));
      copyText(lines.join("\n"));
      playSfx("check");
      showToast("SCHEDULE REQUEST COPIED");
      return;
    }
  });

  document.addEventListener("change", (e) => {
    if (e.target && e.target.id === "keepSyncSelect") {
      automationPrefs.keepSync = e.target.value;
      saveJSON(STORAGE_KEY_AUTOMATION, automationPrefs);
      playSfx("tick");
    }
    if (e.target && e.target.dataset && e.target.dataset.autoToggle !== undefined) {
      const idx = Number(e.target.dataset.autoToggle);
      if (automationPrefs.tasks[idx]) {
        automationPrefs.tasks[idx].enabled = e.target.checked;
        saveJSON(STORAGE_KEY_AUTOMATION, automationPrefs);
        playSfx("tick");
      }
    }
    if (e.target && e.target.dataset && e.target.dataset.autoFreq !== undefined) {
      const idx = Number(e.target.dataset.autoFreq);
      if (automationPrefs.tasks[idx]) {
        automationPrefs.tasks[idx].freq = e.target.value;
        saveJSON(STORAGE_KEY_AUTOMATION, automationPrefs);
        playSfx("tick");
      }
    }
  });

  document.addEventListener("input", (e) => {
    if (e.target && e.target.dataset && e.target.dataset.autoInterval !== undefined) {
      const idx = Number(e.target.dataset.autoInterval);
      if (automationPrefs.tasks[idx]) {
        automationPrefs.tasks[idx].interval = Number(e.target.value) || 1;
        const lbl = document.getElementById("autoIntVal-" + idx);
        if (lbl) lbl.textContent = automationPrefs.tasks[idx].interval + "x";
        saveJSON(STORAGE_KEY_AUTOMATION, automationPrefs);
      }
    }
  });

  document.addEventListener("submit", (e) => {
    if (e.target && e.target.id === "addCalEventForm") {
      e.preventDefault();
      calEvents.push({
        id: "cal-" + Date.now(),
        title: document.getElementById("newCalTitle").value.trim(),
        date: document.getElementById("newCalDate").value,
        category: document.getElementById("newCalCat").value || "Real-Life",
        note: "Custom added event"
      });
      saveJSON(STORAGE_KEY_CALENDAR, calEvents);
      playSfx("add");
      renderOverviewDeck();
      openDetail("calendar", "calendar");
      showToast("EVENT ADDED");
    } else if (e.target && e.target.id === "editTileForm") {
      e.preventDefault();
      const tid = e.target.dataset.tileId;
      const title = document.getElementById("etTitle").value.trim();
      const tag = document.getElementById("etTag").value.trim() || "Custom";
      const short = document.getElementById("etShort").value.trim();
      if (tid === "__new__") {
        customTiles.push({ id: "ctile-" + Date.now(), title, tag, short });
        saveJSON(STORAGE_KEY_CUSTOM_TILES, customTiles);
      } else {
        const cIdx = customTiles.findIndex(x => x.id === tid);
        if (cIdx >= 0) {
          customTiles[cIdx] = Object.assign({}, customTiles[cIdx], { title, tag, short });
          saveJSON(STORAGE_KEY_CUSTOM_TILES, customTiles);
        } else {
          tileEdits[tid] = { title, tag, short };
          saveJSON(STORAGE_KEY_TILE_EDITS, tileEdits);
        }
      }
      renderOverviewDeck();
      closeDetail();
      playSfx("check");
      showToast("TILE SAVED");
    }
  });

  applyBrandingUI();

  // Init
  updateClock();
  setInterval(updateClock, 30000);
  window.addEventListener("resize", moveTabIndicator);
  setTab(activeTab, false);

  // ══ v0.0.11 Controller: Theme & Sound Map, Full-Screen Subpages, 3 Hue Sliders, Sweep Interval, Contact Detail, Tile Pin/Hide/Delete ══
  const STORAGE_KEY_HUB_THEME_MODE = "jarvis_command_hub_theme_mode_v1";
  const STORAGE_KEY_BG_HUE = "jarvis_command_hub_bg_hue_v1";
  const STORAGE_KEY_ACC2_HUE = "jarvis_command_hub_acc2_hue_v1";
  const STORAGE_KEY_SWEEP_INT = "jarvis_command_hub_sweep_interval_v1";

  let hubThemeMode = localStorage.getItem(STORAGE_KEY_HUB_THEME_MODE) || "jarvis";
  if (hubThemeMode !== "007" && hubThemeMode !== "jarvis") hubThemeMode = "jarvis";

  // Force boost baseline to Loud (+6 dB) per v0.0.11 spec
  glitchCfg.boostDb = 6;
  saveJSON(STORAGE_KEY_GLITCH_CFG, glitchCfg);

  window.applyHubThemeVisuals = applyHubThemeVisuals;
  function applyHubThemeVisuals(mode) {
    if (mode !== "007" && typeof stopAll007StaticAudio === "function") stopAll007StaticAudio();
    hubThemeMode = mode === "007" ? "007" : "jarvis";
    localStorage.setItem(STORAGE_KEY_HUB_THEME_MODE, hubThemeMode);
    const bo = document.getElementById("bootOverlay");
    const bt = document.getElementById("bootTitleText");
    const bd = document.getElementById("bootDivisionText");
    if (bo) bo.classList.toggle("theme-007", hubThemeMode === "007");
    document.body.classList.toggle("theme-007", hubThemeMode === "007");
    document.body.classList.toggle("theme-jarvis", hubThemeMode !== "007");
    document.documentElement.classList.toggle("init-007", hubThemeMode === "007");
    if (typeof window._applyAppVersion === "function") window._applyAppVersion();
    // Apply saved per-theme custom hues if present, else authentic defaults
    try {
      const thKey = hubThemeMode === "007" ? "jarvis_cmd_hues_007_v1" : "jarvis_cmd_hues_jarvis_v1";
      const th = loadJSON(thKey, null);
      if (th && typeof th.bg === "number" && typeof th.acc2 === "number") {
        if (typeof applyExtraHues === "function") applyExtraHues(th.bg, th.acc2);
      } else if (hubThemeMode === "007") {
        document.documentElement.style.setProperty("--bg-0", "#071018");
        document.documentElement.style.setProperty("--bg-1", "#0c1a26");
        document.documentElement.style.setProperty("--amber", "#ff8a1f");
        document.documentElement.style.setProperty("--amber-soft", "#ffad5e");
      } else {
        const bgDef = Number(localStorage.getItem(STORAGE_KEY_BG_HUE) || 214);
        const a2Def = Number(localStorage.getItem(STORAGE_KEY_ACC2_HUE) || 42);
        if (typeof applyExtraHues === "function") applyExtraHues(bgDef, a2Def);
      }
    } catch (_) {}
    if (bt) bt.textContent = hubThemeMode === "007" ? "Q WATCH" : "STARK INDUSTRIES";
    if (bd) bd.textContent = hubThemeMode === "007" ? "MI6 // Q-BRANCH · 007" : "COMMAND HUB · TUCSON";
    const bs = document.getElementById("bootStatus");
    if (bs) bs.textContent = hubThemeMode === "007" ? "INITIALIZING Q WATCH // 007 AUDIO LINK" : "INITIALIZING J.A.R.V.I.S. // AUDIO LINK";
    const eb = document.getElementById("bootEngageBtn");
    if (eb) eb.textContent = hubThemeMode === "007" ? "ENGAGE Q-WATCH" : "ENGAGE HUD";
    document.title = hubThemeMode === "007" ? "Q WATCH · 007 Command Hub" : "J.A.R.V.I.S. Command Hub";

    // Full DOM visible text swap (skips script/style/inputs and the Theme picker cards themselves)
    if (!window._jchOrigTextMap) window._jchOrigTextMap = new WeakMap();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const p = node.parentElement;
        if (!p) return NodeFilter.FILTER_REJECT;
        const tag = p.tagName;
        if (tag === "SCRIPT" || tag === "STYLE" || tag === "TEXTAREA" || tag === "INPUT" || tag === "OPTION") return NodeFilter.FILTER_REJECT;
        if (p.closest("#themeCard007") || p.closest("#themeCardJarvis")) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    let tn;
    while ((tn = walker.nextNode())) {
      if (!window._jchOrigTextMap.has(tn)) {
        const raw = tn.nodeValue;
        if (/J\.A\.R\.V\.I\.S\.?|Jarvis|STARK INDUSTRIES|STARK|Stark/i.test(raw)) {
          window._jchOrigTextMap.set(tn, raw);
        }
      }
      if (window._jchOrigTextMap.has(tn)) {
        const orig = window._jchOrigTextMap.get(tn);
        if (hubThemeMode === "007") {
          tn.nodeValue = orig
            .replace(/STARK INDUSTRIES/g, "MI6 // Q-BRANCH")
            .replace(/Stark Industries/g, "MI6 // Q-Branch")
            .replace(/J\.A\.R\.V\.I\.S\.?/g, "Q WATCH")
            .replace(/Jarvis/g, "Q Watch")
            .replace(/JARVIS/g, "Q WATCH")
            .replace(/STARK/g, "007")
            .replace(/Stark/g, "007");
        } else {
          tn.nodeValue = orig;
        }
      }
    }
    const c007 = document.getElementById("themeCard007");
    const cJarvis = document.getElementById("themeCardJarvis");
    if (c007) c007.classList.toggle("active", hubThemeMode === "007");
    if (cJarvis) cJarvis.classList.toggle("active", hubThemeMode === "jarvis");

    // Auto-map background track to Theme Sound Map
    const targetTrack = hubThemeMode === "007" ? "bond-watch" : "stark-v3";
    if (typeof audioPrefs === "object" && audioPrefs) {
      audioPrefs.mode = targetTrack;
      audioPrefs.soundscape = targetTrack;
      saveJSON(STORAGE_KEY_AUDIO, audioPrefs);
      if (hubThemeMode === "007") {
        // Bug 1 (v0.0.19): Do NOT start GoldenEye music before ENGAGE Q-WATCH is pressed!
        try {
          if (typeof stopCurrentVoice === "function") stopCurrentVoice(0.1);
          isAmbientPlaying = false;
        } catch (_) {}
      } else if (typeof startSoundscape === "function") {
        try {
          if (typeof isAmbientPlaying !== "undefined" && isAmbientPlaying && typeof ensureAudioContext === "function") {
            ensureAudioContext();
            startSoundscape(targetTrack);
          }
        } catch (_) {}
      }
      const lbl = document.getElementById("settingsActiveSoundLabel");
      if (lbl) lbl.textContent = hubThemeMode === "007"
        ? "007 Pause Menu (36.01s loop) • Q Watch Static • PP7 Shot"
        : "Stark Lab Hum — Version 3 • Stark Chimes • Stark Select Chime";
    }
  
    if (mode === "007") {
      if (typeof ensureBothStaticBufs === "function") ensureBothStaticBufs();
      if (typeof ensureV15SfxBufs === "function") ensureV15SfxBufs();
      if (typeof scheduleNextPeriodicGlitch === "function") scheduleNextPeriodicGlitch();
    } else if (typeof stopAll007StaticAudio === "function") {
      stopAll007StaticAudio();
    }
  }
  applyHubThemeVisuals(hubThemeMode);

  // Override playStaticClip to honor Theme Sound Map (007 -> Q-Watch Static @ Loud +6 dB | Jarvis -> Stark Chimes)


  // Contact Detail Handler inside openDetail (supports clicking Transmission Uplinks cards)


  // Delegated click handlers for subpages, theme cards, KPI pin/hide, bottom tile delete, restore buttons
  document.addEventListener("click", (e) => {
    const openSp = e.target.closest("[data-open-subpage]");
    if (openSp) {
      const sp = document.getElementById(openSp.dataset.openSubpage);
      if (sp) sp.classList.add("open");
      playSfx("open");
      return;
    }
    const tPick = e.target.closest("[data-hub-theme-pick]");
    if (tPick) {
      const nextMode = tPick.dataset.hubThemePick;
      try { if (typeof stopCurrentVoice === "function") stopCurrentVoice(0.1); isAmbientPlaying = false; } catch (_) {}
      applyHubThemeVisuals(nextMode);
      if (typeof window._jchReplayBootSequence === "function") window._jchReplayBootSequence();
      if (nextMode === "007") playPp7Shot(); else playSfx("check");
      showToast("REBOOTING INTO " + (nextMode === "007" ? "007 Q-WATCH" : "J.A.R.V.I.S. STARK"));
      return;
    }
    // v0.0.48: Pin Top Tile handler removed
    // v0.0.48: Hide Top Tile handler removed
    const delDeckBtn = e.target.closest("[data-del-deck-tile]");
    if (delDeckBtn) {
      e.stopPropagation();
      const tid = delDeckBtn.dataset.delDeckTile;
      if (customTiles.some(ct => ct.id === tid)) {
        customTiles = customTiles.filter(ct => ct.id !== tid);
        saveJSON(STORAGE_KEY_CUSTOM_TILES, customTiles);
      } else if (!deletedDeckIds.includes(tid)) {
        deletedDeckIds.push(tid);
        saveJSON(STORAGE_KEY_DEL_DECK, deletedDeckIds);
      }
      renderOverviewDeck();
      showToast("BOTTOM TILE DELETED");
      return;
    }
  });

  const restoreHiddenBtn = document.getElementById("restoreHiddenKpisBtn");
  if (restoreHiddenBtn) restoreHiddenBtn.addEventListener("click", () => {
    hiddenKpis = [];
    saveJSON(STORAGE_KEY_KPI_HIDE, hiddenKpis);
    renderTopKpis();
    showToast("HIDDEN TOP TILES RESTORED");
  });

  const restoreDeckBtn = document.getElementById("restoreDeletedDeckBtn");
  if (restoreDeckBtn) restoreDeckBtn.addEventListener("click", () => {
    deletedDeckIds = [];
    saveJSON(STORAGE_KEY_DEL_DECK, deletedDeckIds);
    renderOverviewDeck();
    showToast("DELETED BOTTOM TILES RESTORED");
  });

  window._jchReplayBootSequence = function () {
    const _bwRep = document.getElementById("qwBootWatchWrap"); if (_bwRep) { _bwRep.style.transform = ""; _bwRep.style.transition = ""; _bwRep.style.opacity = ""; }
    document.querySelectorAll(".settings-subpage.open").forEach(el => el.classList.remove("open"));
    if (settingsModal) settingsModal.classList.remove("open");
    const bo = document.getElementById("bootOverlay");
    if (!bo) return;
    if (typeof window._clearBootTimers === "function") window._clearBootTimers();
    bootStarted = false;
    window._bootSequenceRunning = false;
    window._jchBootRunning = false;
    window._jchBootProgStarted = false;
    bo.style.display = "flex";
    window._bootEngaged = false;
    window._jchBootReadyToEngage = false;
    document.body.classList.add("boot-locked");
    bo.classList.remove("boot-hidden", "boot-running", "boot-zooming", "boot-ready");
    bo.removeAttribute("aria-hidden");
    bo.style.pointerEvents = "auto";
    if (typeof hubThemeMode !== "undefined" && hubThemeMode === "007") bo.classList.add("theme-007");
    const bp = document.getElementById("bootProgressFill"); if (bp) bp.style.width = "0%";
    const bt = document.getElementById("bootPct"); if (bt) bt.textContent = "0%";
    const qb = document.getElementById("qwBootCrtBarFill"); if (qb) qb.style.width = "0%";
    const qt = document.getElementById("qwBootCrtPct"); if (qt) qt.textContent = "0%";
    const bs = document.getElementById("bootStatus"); if (bs) bs.textContent = "STANDBY";
    const qs = document.getElementById("qwBootCrtStatus"); if (qs) qs.textContent = "STANDBY";
    bo.classList.add("boot-ready");
    const eb = document.getElementById("bootEngageBtn");
    if (eb) { eb.disabled = false; eb.textContent = (typeof hubThemeMode !== "undefined" && hubThemeMode === "007") ? "ENGAGE Q-WATCH" : "ENGAGE HUD"; eb.classList.add("is-ready"); eb.style.display = "inline-flex"; eb.style.opacity = "1"; eb.style.pointerEvents = "auto"; eb.style.visibility = "visible"; }
  };
  const replayBootBtn = document.getElementById("previewActiveBootBtn");
  if (replayBootBtn) replayBootBtn.addEventListener("click", () => {
    window._jchReplayBootSequence();
  });

  // 3 Separate Hue Sliders: Background, Accent 1 (existing themeHue), Accent 2
  const bgHueEl = document.getElementById("bgHueSlider");
  const bgHueVal = document.getElementById("bgHueVal");
  const acc2HueEl = document.getElementById("accent2HueSlider");
  const acc2HueVal = document.getElementById("accent2HueVal");
  const savedBgHue = Number(localStorage.getItem(STORAGE_KEY_BG_HUE) || 214);
  const savedAcc2Hue = Number(localStorage.getItem(STORAGE_KEY_ACC2_HUE) || 42);
  function applyExtraHues(bgH, acc2H) {
    document.documentElement.style.setProperty("--bg-0", "hsl(" + bgH + ", 62%, 4%)");
    document.documentElement.style.setProperty("--bg-1", "hsl(" + bgH + ", 54%, 8%)");
    document.documentElement.style.setProperty("--amber", "hsl(" + acc2H + ", 96%, 52%)");
    document.documentElement.style.setProperty("--amber-soft", "hsl(" + acc2H + ", 98%, 68%)");
  }
  applyExtraHues(savedBgHue, savedAcc2Hue);
  if (bgHueEl) {
    bgHueEl.value = String(savedBgHue);
    if (bgHueVal) bgHueVal.innerHTML = savedBgHue + "&deg;";
    bgHueEl.addEventListener("input", () => {
      const v = Number(bgHueEl.value) || 0;
      localStorage.setItem(STORAGE_KEY_BG_HUE, String(v));
      if (bgHueVal) bgHueVal.innerHTML = v + "&deg;";
      applyExtraHues(v, Number(acc2HueEl ? acc2HueEl.value : savedAcc2Hue));
    });
  }
  if (acc2HueEl) {
    acc2HueEl.value = String(savedAcc2Hue);
    if (acc2HueVal) acc2HueVal.innerHTML = savedAcc2Hue + "&deg;";
    acc2HueEl.addEventListener("input", () => {
      const v = Number(acc2HueEl.value) || 0;
      localStorage.setItem(STORAGE_KEY_ACC2_HUE, String(v));
      if (acc2HueVal) acc2HueVal.innerHTML = v + "&deg;";
      applyExtraHues(Number(bgHueEl ? bgHueEl.value : savedBgHue), v);
    });
  }

  // Typed Glitch Interval numeric input (Item 5)
  const intInput = document.getElementById("staticIntervalInput");
  if (intInput) {
    intInput.value = String(glitchCfg.intervalSec || 15);
    intInput.addEventListener("change", () => {
      glitchCfg.intervalSec = Math.max(1, Math.min(3600, Number(intInput.value) || 15));
      intInput.value = String(glitchCfg.intervalSec);
      saveJSON(STORAGE_KEY_GLITCH_CFG, glitchCfg);
      scheduleNextPeriodicGlitch();
      showToast("GLITCH INTERVAL: " + glitchCfg.intervalSec + "s");
    });
  }

  // Dedicated Loud (+6 dB) volume slider inside Effects subpage (Item 4)
  const volFxEl = document.getElementById("volStaticEffects");
  const volFxVal = document.getElementById("volStaticEffectsVal");
  if (volFxEl) {
    volFxEl.value = String(sfxVols.full ?? 90);
    if (volFxVal) volFxVal.textContent = volFxEl.value + "%";
    volFxEl.addEventListener("input", () => {
      sfxVols.full = Number(volFxEl.value) || 0;
      if (volFxVal) volFxVal.textContent = sfxVols.full + "%";
      const mainVol = document.getElementById("volStaticFull");
      const mainVal = document.getElementById("volStaticFullVal");
      if (mainVol) mainVol.value = String(sfxVols.full);
      if (mainVal) mainVal.textContent = sfxVols.full + "%";
      saveJSON(STORAGE_KEY_SFX_VOLS, sfxVols);
    });
  }

  // Email Sweep Check Interval (Item 17)
  const sweepCfg = loadJSON(STORAGE_KEY_SWEEP_INT, { value: 24, unit: "hours" });
  const sweepIn = document.getElementById("emailSweepIntervalInput");
  const sweepUnit = document.getElementById("emailSweepUnitSelect");
  const sweepSave = document.getElementById("saveSweepIntervalBtn");
  if (sweepIn) sweepIn.value = String(sweepCfg.value || 24);
  if (sweepUnit) sweepUnit.value = sweepCfg.unit || "hours";
  if (sweepSave) sweepSave.addEventListener("click", () => {
    const val = Math.max(1, Math.min(365, Number(sweepIn ? sweepIn.value : 24) || 24));
    const unit = sweepUnit ? sweepUnit.value : "hours";
    saveJSON(STORAGE_KEY_SWEEP_INT, { value: val, unit: unit });
    showToast("SWEEP INTERVAL: EVERY " + val + " " + unit.toUpperCase());
  });


  // ══ v0.0.15 Audio Assets: Watch Chime (BACK) + Gun Equip (007 Intro Finish) ══
  const WATCH_CHIME_BACK_B64 = (window.JCH_AUDIO && window.JCH_AUDIO.WATCH_CHIME_BACK_B64) || '';
  const GUN_EQUIP_INTRO_B64 = (window.JCH_AUDIO && window.JCH_AUDIO.GUN_EQUIP_INTRO_B64) || '';
  window._jchWatchChimeBuf = null;
  window._jchGunEquipBuf = null;
  window._jchV15BufLoading = false;

  function ensureV15SfxBufs() {
    const ctx = ensureAudioContext();
    if (!ctx || window._jchV15BufLoading) return;
    if (typeof window.jchFetchAndDecodeAudio !== "function") return;
    window._jchV15BufLoading = true;
    const chimeUrl = (window.JCH_AUDIO && window.JCH_AUDIO.WATCH_CHIME_BACK_B64) || WATCH_CHIME_BACK_B64;
    const equipUrl = (window.JCH_AUDIO && window.JCH_AUDIO.GUN_EQUIP_INTRO_B64) || GUN_EQUIP_INTRO_B64;
    let failed = 0;
    const onErr = () => { if (++failed >= 2) window._jchV15BufLoading = false; };
    window.jchFetchAndDecodeAudio(chimeUrl, ctx, (cb) => { window._jchWatchChimeBuf = cb; }, onErr);
    window.jchFetchAndDecodeAudio(equipUrl, ctx, (eb) => { window._jchGunEquipBuf = eb; }, onErr);
  }

  function playBufDirect(buf, vol) {
    if (!buf || !audioPrefs.sfx || audioPrefs.volume <= 0) return;
    const ctx = ensureAudioContext();
    if (!ctx || !sfxBus) return;
    try {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const g = ctx.createGain();
      g.gain.value = vol;
      src.connect(g);
      g.connect(sfxBus);
      src.start(ctx.currentTime);
    } catch (_) {}
  }

  window.playWatchChimeBack = function () {
    ensureV15SfxBufs();
    playBufDirect(window._jchWatchChimeBuf, 0.78);
  };
  window.playGunEquipIntro = function () {
    ensureV15SfxBufs();
    if (window._jchGunEquipBuf) {
      playBufDirect(window._jchGunEquipBuf, 0.85);
      return;
    }
    try {
      const src = (typeof window.resolveAssetUrl === "function") ? window.resolveAssetUrl("assets/audio/gun_equip_intro.mp3") : "assets/audio/gun_equip_intro.mp3";
      const el = new Audio(src);
      el.volume = 0.85;
      const p = el.play();
      if (p && typeof p.catch === "function") p.catch(() => {});
    } catch (_) {}
  };

  // Override playSfx so BACK/close plays Watch chime noise in 007 Theme


  // Pre-warm v15 audio buffers on first interaction
  document.addEventListener("pointerdown", () => { ensureV15SfxBufs(); }, { once: true });

  // ══ v0.0.15 Fast Food Collabs Tracker (Verified Dec 2026) inside Deadlines ══
  const STORAGE_KEY_COLLABS = "jch_ff_collabs_v55";
  const DEFAULT_COLLABS = window.DEFAULT_COLLABS;
  let ffCollabs = loadJSON(STORAGE_KEY_COLLABS, null);
  if (!Array.isArray(ffCollabs) || ffCollabs.length === 0) ffCollabs = DEFAULT_COLLABS.slice();
  let collabFilter = "All";


  // Wrap openDetail for: (1) Unified Gmail routing, (2) Fast Food Collabs tab in Deadlines, (3) Review #1 KPI controls inside expanded panel


  document.addEventListener("click", (e) => {
    const mv = e.target.closest("[data-move-deck]");
    if (mv) {
      e.stopPropagation();
      const id = mv.dataset.moveDeck;
      const dir = Number(mv.dataset.dir) || 0;
      const curList = getBaseDeckTiles().filter(t => !deletedDeckIds.includes(t.id)).map(t => t.id);
      if (deckOrderIds.length === 0) deckOrderIds = curList.slice();
      curList.forEach(x => { if (!deckOrderIds.includes(x)) deckOrderIds.push(x); });
      const i = deckOrderIds.indexOf(id);
      const j = i + dir;
      if (i !== -1 && j >= 0 && j < deckOrderIds.length) {
        const tmp = deckOrderIds[i];
        deckOrderIds[i] = deckOrderIds[j];
        deckOrderIds[j] = tmp;
        saveJSON(STORAGE_KEY_DECK_ORDER, deckOrderIds);
        renderOverviewDeck();
      }
      return;
    }
    const pt = e.target.closest("[data-pin-top]");
    if (pt) {
      e.stopPropagation();
      const pid = pt.dataset.pinTop;
      if (pinnedToTopIds.includes(pid)) pinnedToTopIds = pinnedToTopIds.filter(x => x !== pid);
      else pinnedToTopIds.push(pid);
      saveJSON(STORAGE_KEY_PIN_TOP, pinnedToTopIds);
      renderTopKpis();
      renderOverviewDeck();
      showToast(pinnedToTopIds.includes(pid) ? "PINNED TO TOP DECK" : "UNPINNED FROM TOP DECK");
      return;
    }
  });

  document.addEventListener("submit", (e) => {
    if (e.target && e.target.id === "addCollabForm") {
      e.preventDefault();
      ffCollabs.unshift({
        id: "ff-" + Date.now(),
        chain: (document.getElementById("cfChain")?.value || "").trim(),
        tag: (document.getElementById("cfTag")?.value || ""),
        title: (document.getElementById("cfTitle")?.value || "").trim(),
        dates: (document.getElementById("cfDates")?.value || "").trim() || "Added manually",
        details: (document.getElementById("cfDetails")?.value || "").trim() || ""
      });
      saveJSON(STORAGE_KEY_COLLABS, ffCollabs);
      showToast("COLLAB ADDED");
    }
  });

  // Trigger Gun equip sound automatically when 007 intro boot finishes!


  renderTopKpis();
  renderOverviewDeck();


  // ══ v0.0.16 Audio & Theme Bug Fixes + Long-Press Tile Menu + Clean Fast Food Collabs ══
  window._jchActiveStaticSrcs = [];

  // BUG FIX #3: Strictly stop ALL 007 static timers & active BufferSources when switching to J.A.R.V.I.S.!
  function stopAll007StaticAudio() {
    try {
      if (typeof periodicStaticTimer !== "undefined" && periodicStaticTimer) {
        clearTimeout(periodicStaticTimer);
        periodicStaticTimer = null;
      }
      (window._jchActiveStaticSrcs || []).forEach(s => { try { s.stop(); s.disconnect(); } catch (_) {} });
      window._jchActiveStaticSrcs = [];
    } catch (_) {}
  }

  // Strictly gate playStaticClip() behind 007 theme; in J.A.R.V.I.S. play Stark Chimes only!


  // BUG FIX #2: In 007 Theme, tile/button clicks MUST play PP7 Gun Shot (B00I00S2D), NOT Stark chime!


  // Override applyHubThemeVisuals to IMMEDIATELY kill 007 static when leaving 007, and guarantee bond-watch audio starts!


  // BUG FIX #1: Guarantee GoldenEye menu music starts immediately on ENGAGE Q-WATCH tap and NEVER stops until theme switch



  // v0.2.83 BETA: Dead #jchUnusedBackdropRemoved floating long-press menu removed




  // ══ v0.0.17 Interactive Fixes & Features ══
  // Bug #11: Lock body scrolling whenever bootOverlay is visible
  function syncBootScrollLock() {
    const bo = document.getElementById("bootOverlay");
    const isVisible = bo && !bo.classList.contains("boot-hidden");
    document.body.classList.toggle("boot-locked", !!isVisible);
  }
  syncBootScrollLock();

  // Bug #14: Remove gunshot sound from ENGAGE Q-WATCH boot button


  // Bug #15 & #16: Interactive Rotating Gun GIF (Tap = PP7 Gunshot + Muzzle Flash + Recoil | Swipe L/R = Rotate + Feedback)
  const qwWrap = document.getElementById("qwatchInteractiveWrap");
  let gunAngle = 0;
  let dragStartX = null;
  let didSwipe = false;

  // v0.0.24: Legacy bubbling qwWrap handler removed; unified capture-phase qwWrap18 owns all gestures.

  // Bug #6 & #7: Ensure Gmail & Inbox button/tab AND Total Inbox tile ALWAYS open unified Gmail tab cleanly
  document.addEventListener("click", (e) => {
    const gBtn = e.target.closest('[data-tab="schedules"]'); /* v0.2.56: gmail-unified routes cleanly through openDetail */
    if (gBtn) {
      e.preventDefault();
      e.stopPropagation();
      // v0.0.28 Bug 1 Fix: Trigger single weapon gunshot/reload when clicking Gmail Inbox in 007 theme
      if (typeof hubThemeMode !== "undefined" && hubThemeMode === "007" && typeof window.fireActiveQwatchGun === "function") {
        window.fireActiveQwatchGun();
      }
      if (typeof detailModal !== "undefined" && detailModal) detailModal.classList.remove("open");
      if (typeof setTab === "function") setTab("schedules", false);
      return;
    }
    const qSwatch = e.target.closest('[data-theme-pick="qwatch"]');
    if (qSwatch) {
      document.documentElement.style.setProperty("--bg-0", "#071018");
      document.documentElement.style.setProperty("--bg-1", "#0c1a26");
      document.documentElement.style.setProperty("--accent", "#26a6ff");
      document.documentElement.style.setProperty("--accent-rgb", "38, 166, 255");
      document.documentElement.style.setProperty("--amber", "#ff8a1f");
      document.documentElement.style.setProperty("--amber-soft", "#ffad5e");
      updateLiveHudPreviewBox();
      showToast("007 Q-WATCH PALETTE APPLIED");
    }
  }, true);

  // Bug #5: Show Deadline Tracker message/toast ONLY ONCE per visit inside Deadlines
  let _deadlineToastShown = false;


  // Bug #8: Live HUD Preview Box genuinely reflects Background, Accent 1 & Accent 2 Hue sliders live!
  function updateLiveHudPreviewBox() {
    const prev = document.getElementById("hudColorPreview");
    if (!prev) return;
    const bgH = Number((document.getElementById("bgHueSlider") || {}).value || 214);
    const a1H = Number((document.getElementById("themeHue") || {}).value || 186);
    const a2H = Number((document.getElementById("accent2HueSlider") || {}).value || 42);
    const sat = Number((document.getElementById("themeSat") || {}).value || 100);
    prev.style.background = "linear-gradient(145deg, hsl(" + bgH + ", 54%, 11%), hsl(" + bgH + ", 62%, 5%))";
    prev.style.borderColor = "hsl(" + a1H + ", " + sat + "%, 55%)";
    const t = prev.querySelector(".hud-prev-title");
    if (t) t.style.color = "hsl(" + a1H + ", " + sat + "%, 62%)";
    const b = prev.querySelector(".hud-prev-badge");
    if (b) { b.style.borderColor = "hsl(" + a2H + ", 96%, 55%)"; b.style.color = "hsl(" + a2H + ", 98%, 68%)"; }
    const bar = prev.querySelector(".hud-prev-bar > i");
    if (bar) bar.style.background = "linear-gradient(90deg, hsl(" + a1H + ", " + sat + "%, 55%), hsl(" + a2H + ", 96%, 55%))";
  }
  ["bgHueSlider", "themeHue", "accent2HueSlider", "themeSat", "themeGlow"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("input", updateLiveHudPreviewBox);
  });
  updateLiveHudPreviewBox();

  // Bug #20 (from 20261219_232705.jpg): Actual Drag-to-Sort Mode (NO ↑ or ↓ arrows!)
  const lpMu = document.getElementById("lpMoveUp");
  const lpMd = document.getElementById("lpMoveDown");
  if (lpMu) lpMu.textContent = "Sort (Drag to Move)";
  if (lpMd) lpMd.style.display = "none";

  let sortModeActive = false;
  let draggedTileId = null;

  function setSortMode(on) {
    sortModeActive = !!on;
    const deck = document.getElementById("overviewHubDeck");
    const banner = document.getElementById("sortModeBanner");
    if (deck) deck.classList.toggle("deck-sort-active", sortModeActive);
    if (banner) banner.classList.toggle("open", sortModeActive);
    if (deck) {
      deck.querySelectorAll(".deck-tile-wrap").forEach(w => {
        w.setAttribute("draggable", sortModeActive ? "true" : "false");
      });
    }
  }

  if (lpMu) {
    lpMu.addEventListener("click", (e) => {
      e.stopPropagation();
      closeLpMenu();
      setSortMode(true);
      showToast("SORT MODE ON — DRAG TILES TO REORDER");
    }, true);
  }
  const doneSortBtn = document.getElementById("doneSortModeBtn");
  if (doneSortBtn) doneSortBtn.addEventListener("click", () => { setSortMode(false); showToast("SORT SAVED"); });

  document.addEventListener("dragstart", (e) => {
    if (!sortModeActive) return;
    const w = e.target.closest(".deck-tile-wrap");
    if (!w) return;
    const eb = w.querySelector("[data-edit-tile]");
    draggedTileId = eb ? eb.dataset.editTile : null;
    w.classList.add("dragging");
  });
  document.addEventListener("dragend", (e) => {
    const w = e.target.closest(".deck-tile-wrap");
    if (w) w.classList.remove("dragging");
    draggedTileId = null;
  });
  document.addEventListener("dragover", (e) => {
    if (!sortModeActive || !draggedTileId) return;
    e.preventDefault();
  });
  document.addEventListener("drop", (e) => {
    if (!sortModeActive || !draggedTileId) return;
    e.preventDefault();
    const targetWrap = e.target.closest(".deck-tile-wrap");
    if (!targetWrap) return;
    const tb = targetWrap.querySelector("[data-edit-tile]");
    const targetId = tb ? tb.dataset.editTile : null;
    if (!targetId || targetId === draggedTileId) return;
    const curList = getBaseDeckTiles().filter(t => !deletedDeckIds.includes(t.id)).map(t => t.id);
    if (deckOrderIds.length === 0) deckOrderIds = curList.slice();
    curList.forEach(x => { if (!deckOrderIds.includes(x)) deckOrderIds.push(x); });
    const from = deckOrderIds.indexOf(draggedTileId);
    const to = deckOrderIds.indexOf(targetId);
    if (from !== -1 && to !== -1) {
      const [moved] = deckOrderIds.splice(from, 1);
      deckOrderIds.splice(to, 0, moved);
      saveJSON(STORAGE_KEY_DECK_ORDER, deckOrderIds);
      renderOverviewDeck();
      setSortMode(true);
    }
  });



  // ══ v0.0.18 Procedural 3D Low-Poly Silenced PP7 Engine (Watch/CRT/Arcs stay 100% stationary!) ══
  const STORAGE_KEY_PP7_SPEED = "jarvis_command_hub_pp7_speed_v1";
  const STORAGE_KEY_PP7_SCALE = "jarvis_command_hub_pp7_scale_v1";
  let pp7SpinSpeed = Number(localStorage.getItem(STORAGE_KEY_PP7_SPEED) || 100) / 100;
  let pp7ModelScale = Number(localStorage.getItem(STORAGE_KEY_PP7_SCALE) || 100) / 100;
  if (!Number.isFinite(pp7ModelScale) || pp7ModelScale < 0.6 || pp7ModelScale > 2.25) pp7ModelScale = 1.0;
  const pp7SizeEl = document.getElementById("pp7SizeSlider");
  const pp7SizeValEl = document.getElementById("pp7SizeVal");
  if (pp7SizeEl) {
    pp7SizeEl.value = String(Math.round(pp7ModelScale * 100));
    if (pp7SizeValEl) pp7SizeValEl.innerHTML = pp7ModelScale.toFixed(1) + "&times;";
    pp7SizeEl.addEventListener("input", () => {
      pp7ModelScale = Number(pp7SizeEl.value) / 100;
      localStorage.setItem(STORAGE_KEY_PP7_SCALE, String(Math.round(pp7ModelScale * 100)));
      if (pp7SizeValEl) pp7SizeValEl.innerHTML = pp7ModelScale.toFixed(1) + "&times;";
      const _qss = document.getElementById("qwSubScale"); if (_qss) _qss.value = String(Math.round(pp7ModelScale * 100));
      const _qp4 = document.getElementById("qwP4ScaleRange"); if (_qp4) _qp4.value = String(Math.round(pp7ModelScale * 100));
      applyWholeWatchScale(pp7ModelScale);
    });
  }
  function applyWholeWatchScale(sc) {
    const w = document.getElementById("qwatchInteractiveWrap");
    if (!w) return;
    const _sc = Number.isFinite(sc) ? Math.max(0.6, Math.min(2.25, sc)) : 1.0;
    w.style.transformOrigin = "center center";
    w.style.transform = "scale(" + _sc.toFixed(2) + ")";
    const baseH = (w.offsetHeight && w.offsetHeight > 80) ? w.offsetHeight : 280;
    const extraHalf = Math.max(0, Math.round(((_sc - 1.0) * baseH) / 2));
    const safeGap = _sc > 1.0 ? 14 : 0;
    const _isPortrait = (window.innerHeight >= window.innerWidth);
    if (_isPortrait) {
      w.style.marginTop = (extraHalf + Math.max(14, safeGap)) + "px";
      w.style.marginBottom = (extraHalf - 14) + "px";
      const _t1 = document.querySelector("#qw6TileGrid .qw-side-tile:nth-child(1)");
      const _t2 = document.querySelector("#qw6TileGrid .qw-side-tile:nth-child(2)");
      const _pTop = Math.round(22 + Math.max(0, _sc - 1) * 18) + "px";
      const _cRad = Math.round(38 * Math.min(1.6, Math.max(0.75, _sc))) + "px";
      if (_t1) { _t1.style.paddingTop = _pTop; _t1.style.borderTopRightRadius = _cRad; }
      if (_t2) { _t2.style.paddingTop = _pTop; _t2.style.borderTopLeftRadius = _cRad; }
    } else {
      w.style.marginTop = "";
      w.style.marginBottom = "";
      const _t1 = document.querySelector("#qw6TileGrid .qw-side-tile:nth-child(1)");
      const _t2 = document.querySelector("#qw6TileGrid .qw-side-tile:nth-child(2)");
      if (_t1) { _t1.style.paddingTop = ""; _t1.style.borderTopRightRadius = ""; }
      if (_t2) { _t2.style.paddingTop = ""; _t2.style.borderTopLeftRadius = ""; }
    }
  }
  window.applyWholeWatchScale = applyWholeWatchScale;
  applyWholeWatchScale(pp7ModelScale);
  const pp7SpeedEl = document.getElementById("pp7SpeedSlider");
  const pp7SpeedValEl = document.getElementById("pp7SpeedVal");
  if (pp7SpeedEl) {
    pp7SpeedEl.value = String(Math.round(pp7SpinSpeed * 100));
    if (pp7SpeedValEl) pp7SpeedValEl.innerHTML = pp7SpinSpeed.toFixed(1) + "&times;";
    pp7SpeedEl.addEventListener("input", () => {
      pp7SpinSpeed = Number(pp7SpeedEl.value) / 100;
      localStorage.setItem(STORAGE_KEY_PP7_SPEED, String(Math.round(pp7SpinSpeed * 100)));
      if (pp7SpeedValEl) pp7SpeedValEl.innerHTML = pp7SpinSpeed.toFixed(1) + "&times;";
    });
  }

  // Low-poly 3D box builder -> faces with outward normals
  const makeBox = window.makeBox;

  // Silenced PP7 silhouette matching reference video proportions (barrel points LEFT at angle=0)
  
  // v0.0.46: Low-poly octagonal cylinder helper for authentic barrels, suppressors & grenade drums
  const makeCylX = window.makeCylX;

  // v0.2.83 BETA: Recessed dark circular bore hole end-cap + thin metallic rim ring
  const makeBoreHoleX = window.makeBoreHoleX;

  // v0.2.83 BETA: Solid disc cap helper along X-axis (used for drum faces & dark recesses)
  const makeDiscX = window.makeDiscX;

  // v0.2.83 BETA: Shared 3D Rocket Mesh matching AMMO_SVGS.rocket (nosecone, body, 4 swept fins, orange nozzle)
  const makeRocketAmmoMesh3D = window.makeRocketAmmoMesh3D;
  window.makeRocketAmmoMesh3D = makeRocketAmmoMesh3D;

  // v0.2.83 BETA Item 1: Smooth Multi-Faceted Low-Poly PP7 (SILENCED) Mesh
  const PP7_FACES = window.PP7_FACES;
  // v0.2.83 BETA Section 4: Precompute top-surface light boost once on PP7_FACES
  PP7_FACES.forEach(function (face) {
    if (!face || !face.pts || face.pts.length < 3) return;
    const e1x = face.pts[1][0] - face.pts[0][0], e1y = face.pts[1][1] - face.pts[0][1], e1z = face.pts[1][2] - face.pts[0][2];
    const e2x = face.pts[2][0] - face.pts[0][0], e2y = face.pts[2][1] - face.pts[0][1], e2z = face.pts[2][2] - face.pts[0][2];
    const nwx = e1y * e2z - e1z * e2y, nwy = e1z * e2x - e1x * e2z, nwz = e1x * e2y - e1y * e2x;
    const nLen = Math.hypot(nwx, nwy, nwz);
    if (nLen > 0.0001 && (nwy / nLen) < -0.55) face.topBoost = 0.32;
  });

  const pp7Canvas = document.getElementById("pp7Canvas3D");
  const pp7Ctx = pp7Canvas ? pp7Canvas.getContext("2d") : null;
  let pp7Yaw = 0;
  let pp7Vel = 0;
  let pp7Dragging = false;
  let pp7LastX = 0;
  let pp7Dragged = false;
  let pp7Recoil = 0;
  let pp7AmmoMag = 7, pp7AmmoRes = 47;

  // v0.2.83 BETA Section 7: Superseded first renderPp73D() removed

  let _lastFrameT = performance.now();
  let renderPp73D = function () {};
  function tickPp73D(now) {
    if (typeof window._jchPrevTickTs === "number" && now) { window._jchLastFrameDt = Math.max(0.004, Math.min(0.05, (now - window._jchPrevTickTs) / 1000)); } window._jchPrevTickTs = now;
    const dt = Math.min(0.05, (now - _lastFrameT) / 1000);
    _lastFrameT = now;
    if (!pp7Dragging) {
      pp7Yaw += pp7Vel * dt;
      pp7Vel *= Math.pow(0.08, dt);
      const _nowSpin = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
      const _postShotHold = (_nowSpin - Math.max(window.lastWeaponFireTimestamp || 0, window.lastWeaponInteractTimestamp || 0)) < 5000;
      if (!_postShotHold && window.pp7SpinEnabled !== false && Math.abs(pp7Vel) < 0.08) {
        pp7Yaw += dt * 0.92 * pp7SpinSpeed;
      }
    }
    window._jchPp7Yaw = pp7Yaw;
    if (pp7Recoil > 0.001) pp7Recoil *= Math.pow(0.0005, dt);
    else pp7Recoil = 0;
    // v0.0.46: Smart rAF gating — pause 3D redraws when hidden, covered, JARVIS theme, or static watch pages (1,3,4,5)
    const _dm = document.getElementById("detailModal");
    const _lb = document.getElementById("ffImgLightbox");
    const _activeScr = (typeof window.qwActiveScreen === "number") ? window.qwActiveScreen :
      (typeof qwScreenIdx === "number" ? qwScreenIdx : 0);
    const _isStaticScr = (_activeScr !== 0);
    const _boTick = document.getElementById("bootOverlay");
    const _isBootZooming = !!(_boTick && _boTick.classList.contains("boot-zooming"));
    const _shouldRender3D = !document.hidden &&
      (!_boTick || _boTick.classList.contains("boot-hidden")) &&
      document.body.classList.contains("theme-007") &&
      (!(_dm && _dm.classList.contains("open")) || _isBootZooming) &&
      !(_lb && _lb.classList.contains("open")) &&
      !_isStaticScr;
    window._jchLastShouldRender3D = _shouldRender3D;
    const _nowAnim = Date.now();
    const _magRs = window._jchMagnumReloadState;
    const _sgRs = window._jchShotgunReloadState;
    const _kfRs = window._jchKf7ReloadState;
    const _grRs = window._jchGrenadeReloadState;
    const _rkRs = window._jchRocketReloadState;
    const _isHeatActive = _nowAnim < (window._jchBarrelHeatUntil || 0);
    const _hasWeaponAnim =
      !!(_magRs && (_nowAnim - _magRs.start) < (_magRs.totalMs + 60)) ||
      !!(_sgRs && (_nowAnim - _sgRs.start) < (_sgRs.totalMs + 60)) ||
      !!(_kfRs && (_nowAnim - _kfRs.start) < (_kfRs.totalMs + 60)) ||
      !!(_grRs && (_nowAnim - _grRs.start) < (_grRs.totalMs + 60)) ||
      !!(_rkRs && (_nowAnim - _rkRs.start) < (_rkRs.totalMs + 60)) ||
      !!(window._jchP90ReloadState && (_nowAnim - window._jchP90ReloadState.start) < (window._jchP90ReloadState.totalMs + 60)) ||
      !!(window._jchSniperReloadState && (_nowAnim - window._jchSniperReloadState.start) < (window._jchSniperReloadState.totalMs + 60)) ||
      !!(window._jchSmgReloadState && (_nowAnim - window._jchSmgReloadState.start) < (window._jchSmgReloadState.totalMs + 60)) ||
      ((_nowAnim - (window._jchMagnumShotStart || 0)) < 400) ||
      ((_nowAnim - (window._jchSlideRecoilStart || 0)) < 220) ||
      ((_nowAnim - (window._jchShotgunPumpStart || 0)) < 840) ||
      !!(window._jchPistolReloadState && (_nowAnim - window._jchPistolReloadState.start) < (window._jchPistolReloadState.totalMs + 60)) ||
      ((_nowAnim - (window._jchBoltRecoilStart || 0)) < 180) ||
      _isHeatActive;
    const _hasActiveCasings = _hasWeaponAnim || (typeof window._jchGetActiveCasingCountV59 === "function" && window._jchGetActiveCasingCountV59() > 0);
    if (_shouldRender3D || (_hasActiveCasings && !document.hidden)) renderPp73D();
    requestAnimationFrame(tickPp73D);
  }
  requestAnimationFrame(tickPp73D);

  // Interactive drag/swipe (ONLY pistol rotates) + tap-to-fire (ONLY pistol recoils + muzzle flash + ammo + PP7 gunshot)
  try { if (typeof ensureGunReloadBuf === "function") ensureGunReloadBuf(); } catch (_) {}

  window._jchGunReloadBuf = null;
  window._jchGunReloadLoading = false;
  function ensureGunReloadBuf() {
    const ctx = ensureAudioContext();
    if (!ctx || window._jchGunReloadLoading || window._jchGunReloadBuf) return;
    const url = (window.JCH_AUDIO && window.JCH_AUDIO.GUN_RELOAD_B64) || GUN_RELOAD_B64;
    if (!url || typeof window.jchFetchAndDecodeAudio !== "function") return;
    window._jchGunReloadLoading = true;
    window.jchFetchAndDecodeAudio(url, ctx, b => {
        window._jchGunReloadBuf = b;
        try {
          const ch = b.getChannelData(0), sr = b.sampleRate || 44100;
          const totalMs = Math.round((b.duration || 0.46) * 1000);
          const half = Math.floor(ch.length * 0.5);
          let p1 = 0, i1 = Math.floor(sr * 0.185), p2 = 0, i2 = Math.floor(sr * 0.390);
          for (let i = 0; i < half; i += 8) { const v = Math.abs(ch[i]); if (v > p1) { p1 = v; i1 = i; } }
          for (let i = half; i < ch.length; i += 8) { const v = Math.abs(ch[i]); if (v > p2) { p2 = v; i2 = i; } }
          window._jchReloadEnvelope = {
            pullPeakMs: Math.max(80, Math.min(totalMs - 140, Math.round((i1 / sr) * 1000))),
            snapPeakMs: Math.max(200, Math.min(totalMs - 20, Math.round((i2 / sr) * 1000))),
            totalMs: totalMs
          };
        } catch (_) {
          window._jchReloadEnvelope = { pullPeakMs: 185, snapPeakMs: 390, totalMs: 460 };
        }
    }, () => { window._jchGunReloadLoading = false; });
  }
  window.playGunReload = function () {
    if (!audioPrefs.sfx || audioPrefs.volume <= 0) return;
    if (window._jchGunReloadBuf) {
      playBufDirect(window._jchGunReloadBuf, 0.90);
      return;
    }
    const ctx = ensureAudioContext();
    const url = (window.JCH_AUDIO && window.JCH_AUDIO.GUN_RELOAD_B64) || GUN_RELOAD_B64;
    if (!ctx || !url || typeof window.jchFetchAndDecodeAudio !== "function") return;
    // v0.2.83 BETA: Mechanical reload clack synth fallback when buffer null
    try {
      const t0 = ctx.currentTime;
      const dest = (typeof sfxBus !== "undefined" && sfxBus) ? sfxBus : ctx.destination;
      [0, 0.18, 0.34].forEach((dt, idx) => {
        const osc = ctx.createOscillator(); osc.type = idx === 2 ? "sawtooth" : "triangle";
        osc.frequency.setValueAtTime(idx === 0 ? 520 : (idx === 1 ? 820 : 1240), t0 + dt);
        osc.frequency.exponentialRampToValueAtTime(idx === 2 ? 290 : 180, t0 + dt + 0.055);
        const g = ctx.createGain(); g.gain.setValueAtTime(0.28, t0 + dt); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + 0.065);
        osc.connect(g); g.connect(dest); osc.start(t0 + dt); osc.stop(t0 + dt + 0.07);
      });
    } catch (_) {}
    window.jchFetchAndDecodeAudio(url, ctx, b => {
      window._jchGunReloadBuf = b;
      playBufDirect(b, 0.90);
    }, () => {});
  };
  document.addEventListener("pointerdown", () => ensureGunReloadBuf(), { once: true });

  /* v0.2.56: legacy reload pointerup removed — reloadActiveQwatchGun() is sole caller of playGunReload() */



  // ══ v0.0.20 From-Scratch 007 Watch-CRT Boot Sequence -> Zoom-In Reveal ══
  runBootSequence = window.runBootSequence = function () {
    if (window._bootSequenceRunning) return;
    window._bootSequenceRunning = true;
    window._bootEngaged = true;
    if (typeof window._clearBootTimers === "function") window._clearBootTimers();
    const _schedBoot = (fn, ms) => {
      const id = setTimeout(fn, ms);
      if (Array.isArray(window._jchBootTimers)) window._jchBootTimers.push(id);
      return id;
    };
    const is007 = (typeof hubThemeMode !== "undefined" && hubThemeMode === "007");
    try { if (typeof ensureV15SfxBufs === "function") ensureV15SfxBufs(); } catch (err) { console.warn(err); }
    try { if (typeof ensureGunReloadBuf === "function") ensureGunReloadBuf(); } catch (err) { console.warn(err); }
    if (is007) {
      audioPrefs.mode = "bond-watch";
      audioPrefs.soundscape = "bond-watch";
      isAmbientPlaying = true;
      userManuallyMuted = false;
      saveJSON(STORAGE_KEY_AUDIO, audioPrefs);
      try {
        const ctx = ensureAudioContext();
        if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
        startSoundscape("bond-watch");
      } catch (_) {}
      if (typeof window.unlockBootAudio === "function") window.unlockBootAudio();
      const prevPp7 = pp7Cfg.enabled;
      pp7Cfg.enabled = false;
      setTimeout(() => { pp7Cfg.enabled = prevPp7; }, 450);
      if (typeof syncBootScrollLock === "function") syncBootScrollLock();
      const bo = document.getElementById("bootOverlay");
      const st = document.getElementById("qwBootCrtStatus");
      const lg = document.getElementById("qwBootCrtLog");
      const fl = document.getElementById("qwBootCrtBarFill");
      const pc = document.getElementById("qwBootCrtPct");
      bootStarted = true;
      const eb007 = document.getElementById("bootEngageBtn");
      if (eb007) { eb007.disabled = true; }
      if (bo) { bo.style.pointerEvents = "auto"; bo.classList.add("boot-running"); }
      try { if (typeof startSoundscape === "function") startSoundscape("bond-watch"); } catch (_) {}
      try { if (typeof ensureV15SfxBufs === "function") ensureV15SfxBufs(); } catch (_) {}
      try { if (typeof ensureGunReloadBuf === "function") ensureGunReloadBuf(); } catch (_) {}
      if (bo) { bo.classList.remove("boot-zooming"); bo.classList.remove("boot-hidden"); }
      if (st) st.classList.remove("qw-boot-complete-flash");
      const _bwR = document.getElementById("qwBootWatchWrap"); if (_bwR) { _bwR.classList.remove("qw-crt-tv-off"); _bwR.style.transition = ""; _bwR.style.transform = ""; }
      if (lg) lg.innerHTML = "";
      if (fl) fl.style.width = "0%";
      if (pc) pc.textContent = "0%";
      const msgs = [
        [150,  "BOOTING Q-WATCH..."],
        [850,  "MI6 LINK... OK"],
        [1550, "AUDIO [007]... ARMED"],
        [2250, "PAUSE LOOP... SYNCED"],
        [2950, "STATIC SFX... READY"],
        [3650, "CRT PHOSPHOR... WARM"],
        [4350, "HEALTH/ARMOR... 100%"],
        [5050, "ENCRYPTION... ACTIVE"],
        [5750, "LOADING PP7..."]
      ];
      msgs.forEach(([d, txt], idx) => {
        _schedBoot(() => {
          if (st) st.textContent = txt;
          if (lg) {
            const div = document.createElement("div");
            div.textContent = "> " + txt;
            lg.appendChild(div);
            while (lg.children.length > 4) lg.removeChild(lg.firstChild);
          }
          try { if (typeof window.playBootStepBeep === "function") window.playBootStepBeep(idx); else if (typeof playSfx === "function") playSfx("bootTick"); } catch (err) { console.warn(err); }
        }, d);
      });
      const t0 = Date.now();
      const iv = setInterval(() => {
        const p = Math.min(100, Math.round(((Date.now() - t0) / 6000) * 100));
        if (fl) fl.style.width = p + "%";
        if (pc) pc.textContent = p + "%";
        if (p >= 100) clearInterval(iv);
      }, 65);
      /* v0.2.83 BETA: 6 orphaned 6000-8460ms timers & orphaned flip rects deleted — _startDeterministicProg drives completion */
    } else {
      if (typeof stopAll007StaticAudio === "function") stopAll007StaticAudio();
      audioPrefs.mode = "stark-v3";
      audioPrefs.soundscape = "stark-v3";
      saveJSON(STORAGE_KEY_AUDIO, audioPrefs);
      _runJarvisBootChoreo();
      if (typeof syncBootScrollLock === "function") syncBootScrollLock();
    }
  };


  // ══ v0.0.21 2nd 3D Gun Model: KF7 SOVIET (AK-47 style matching Screenshot_20261220_014225_YouTube.jpg) ══
  const KF7_FACES = window.KF7_FACES;

  // ══ v0.0.30 Complete 13-Weapon GoldenEye 007 Q-Watch Arsenal (from 17 Drive Ref Images) ══
  // Placeholder SFX noted per weapon below — swap B00I00S2D ("pp7") or AK_FIRE_B64 ("ak") whenever custom clips are ready!
  const DD44_FACES = window.DD44_FACES;

  // v0.2.83 BETA Item 5: Cougar Magnum continuous bridge rail + capped 12-sided 6-recess rotating drum
  const _makeDrumRecesses = window._makeDrumRecesses;
  const COUGAR_FACES = window.COUGAR_FACES;

  const KLOBB_FACES = window.KLOBB_FACES;


  // v0.2.83 BETA: Restored PHANTOM_FACES & SHOTGUN_FACES (eliminates fatal ReferenceError in GUN_SPECS)
  // v0.2.83 BETA: Sculpted PHANTOM_FACES (8-sided barrel, vented shroud, twin folded stock rails, detachable stick mag)
  const PHANTOM_FACES = window.PHANTOM_FACES;

  // v0.2.83 BETA: Sculpted SHOTGUN_FACES (8-sided ribbed wooden pump + 5 grooves + chamfered receiver + tapered buttstock)
  const SHOTGUN_FACES = window.SHOTGUN_FACES;

  const RCP90_FACES = window.RCP90_FACES;

  // v0.2.83 BETA: Sculpted SNIPER_FACES (8-sided barrel, muzzle brake, 3-stage scope, Monte Carlo stock, detachable lower mag)
  const SNIPER_FACES = window.SNIPER_FACES;

  // v0.2.83 BETA Item 1: Tagged Grenade Launcher whole-assembly front, rotary drum w/ 6 flutes & stationary lower hinge
  const GRENADE_FACES = window.GRENADE_FACES;

  // v0.2.83 BETA Item 13: GoldenEye N64 gunmetal-slate Rocket Launcher w/ seated hinged latch
  const ROCKET_FACES = window.ROCKET_FACES;

  const LASER_FACES = window.LASER_FACES;


  // v0.2.83 BETA: Post-tag KF7, KLOBB & RC-P90 dynamic parts + recessed dark bore caps
  (function () {
    KF7_FACES.forEach(function (f) {
      const c = f.col || [];
      if (c[0] === 21 && c[1] === 31 && c[2] === 22) {
        const xs = f.pts.map(p => p[0]), ys = f.pts.map(p => p[1]);
        if (Math.min(...xs) >= 0.09 && Math.max(...xs) <= 0.88 && Math.min(...ys) >= -0.40 && Math.max(...ys) <= 0.72) {
          f.isKf7Magazine = true;
        }
      }
    });
    KF7_FACES.push(...makeBox(0.48, 0.84, -0.375, -0.355, -0.065, 0.045, [16, 20, 18]).map(f => ({ ...f, isKf7Magazine: true })));
    // v0.2.83 BETA: Physically remove right-side KF7 triangles overlapping open port window (x:0.40..0.92, y:-0.630..-0.505, z>0.05)
    // and replace with split front (x<0.40), rear (x>0.92), and lower (y>-0.505) outer plates for 360-deg corner safety
    for (let _ki = KF7_FACES.length - 1; _ki >= 0; _ki--) {
      const f = KF7_FACES[_ki];
      if (!f || !Array.isArray(f.pts)) continue;
      const xs = f.pts.map(p => p[0]), ys = f.pts.map(p => p[1]), zs = f.pts.map(p => p[2]);
      if (Math.max(...xs) > 0.04 && Math.min(...xs) < 0.54 && Math.max(...ys) > -0.630 && Math.min(...ys) < -0.505 && Math.max(...zs) > 0.05 && !f.isKf7Magazine && !f.isWeaponBolt) {
        KF7_FACES.splice(_ki, 1);
      }
    }
    // v0.2.83 BETA: Clean solid rear gunmetal receiver wall (no long slot line behind bolt)
    KF7_FACES.push(...makeBox(-0.02, 0.038, -0.630, -0.378, 0.052, 0.082, [44, 44, 44]).map(f => ({ ...f, isKf7SplitWall: true })));
    KF7_FACES.push(...makeBox(0.542, 1.628, -0.630, -0.378, 0.052, 0.082, [44, 44, 44]).map(f => ({ ...f, isKf7SplitWall: true, isKf7RearWall: true, depthBias: -0.024 })));
    KF7_FACES.push(...makeBox(0.038, 0.542, -0.503, -0.378, 0.052, 0.082, [39, 39, 39]).map(f => ({ ...f, isKf7SplitWall: true })));
    // v0.2.83 BETA: KF7 ejection port directly above magazine well (x: 0.04..0.54), floor z=0.048, 7.62x39 round x=0.12..0.46 z=0.056
    if (typeof window.makeEjectionPortCutaway === "function") {
      KF7_FACES.push(...window.makeEjectionPortCutaway(0.04, 0.54, -0.630, -0.505, 0.0825, { rightOnly: true, caliber: "7.62x39" }).map(f => f.portLayer === "recess" ? { ...f, pts: f.pts.map(pt => [pt[0], pt[1], 0.048]), detailOverlay: false, depthBias: 0, noStroke: true } : (f.isChamberRound ? { ...f, pts: f.pts.map(pt => [0.12 + (pt[0] - 0.11) * (0.34 / Math.max(0.001, 0.39)), pt[1], 0.056]) } : f)));
    }
    // v0.2.83 BETA: 3 internal brushed-steel bolt carrier bands recessed cleanly at z:0.064..0.078 (depthBias: -0.004)
    KF7_FACES.push(...makeBox(0.06, 0.52, -0.624, -0.590, 0.064, 0.078, [207, 216, 224]).map(f => ({ ...f, isWeaponBolt: true, isDustCover: true, isEjectionPort: true, isRightSideDetail: true, detailOverlay: false, noStroke: false, isSteelEdge: true, depthBias: -0.004 })));
    KF7_FACES.push(...makeBox(0.06, 0.52, -0.590, -0.542, 0.064, 0.078, [184, 194, 204]).map(f => ({ ...f, isWeaponBolt: true, isDustCover: true, isEjectionPort: true, isRightSideDetail: true, detailOverlay: false, noStroke: false, isSteelEdge: true, depthBias: -0.004 })));
    KF7_FACES.push(...makeBox(0.06, 0.52, -0.542, -0.510, 0.064, 0.078, [168, 179, 190]).map(f => ({ ...f, isWeaponBolt: true, isDustCover: true, isEjectionPort: true, isRightSideDetail: true, detailOverlay: false, noStroke: false, isSteelEdge: true, depthBias: -0.004 })));
    // Upturned brushed stainless charging handle stem + curved knob at x:0.07..0.13, z:0.083..0.178
    KF7_FACES.push(...makeBox(0.07, 0.13, -0.592, -0.556, 0.083, 0.166, [200, 210, 220]).map(f => ({ ...f, isWeaponBolt: true, isDustCover: true, isChargingHandle: true, detailOverlay: false, noStroke: false, isSteelEdge: true, portLayer: "bolt", depthBias: -0.008 })));
    KF7_FACES.push(...makeBox(0.07, 0.13, -0.626, -0.588, 0.148, 0.178, [227, 233, 239]).map(f => ({ ...f, isWeaponBolt: true, isDustCover: true, isChargingHandle: true, detailOverlay: false, noStroke: false, isSteelEdge: true, portLayer: "bolt", depthBias: -0.008 })));
    KF7_FACES.push(...makeCylX(0.48, 0.78, -0.362, -0.005, 0.026, 8, [234, 179, 8]).map(f => ({ ...f, isKf7Magazine: true, isMagazineTopRound: true })));
    KF7_FACES.push(...makeBoreHoleX(-1.726, -0.44, 0, 0.048, 10, -1));

    KLOBB_FACES.forEach(function (f) {
      const c = f.col || [];
      const xs = f.pts.map(p => p[0]), ys = f.pts.map(p => p[1]), zs = f.pts.map(p => p[2]);
      if (Math.min(...xs) >= -0.29 && Math.max(...xs) <= 0.21 && Math.min(...ys) >= 0.08 && Math.max(...ys) <= 0.57) {
        f.isSmgMagazine = true;
      }
      // v0.2.83 BETA: Rear selector dial (c[0]===56, x:0.45..0.70) stays stationary; forward barrel-side deadbolt knob reciprocates
      if (c[0] === 40 && c[1] === 40 && c[2] === 40 && Math.min(...xs) >= -0.21 && Math.max(...xs) <= -0.145 && Math.min(...ys) >= -0.20 && Math.max(...ys) <= -0.145) {
        f.isWeaponBolt = true;
        f.isKlobbChargingKnob = true;
      }
    });
    // v0.2.83 BETA: Carve right-side ejection port opening (x:-0.10..0.34, y:-0.425..-0.305, z>0.20) out of Klobb right-side receiver plate
    for (let _kli = KLOBB_FACES.length - 1; _kli >= 0; _kli--) {
      const kf = KLOBB_FACES[_kli];
      if (!kf || !Array.isArray(kf.pts) || kf.isKlobbChargingKnob || kf.isSmgMagazine) continue;
      const c = kf.col || [];
      const xs = kf.pts.map(p => p[0]), ys = kf.pts.map(p => p[1]), zs = kf.pts.map(p => p[2]);
      if (c[0] === 187 && Math.min(...zs) > 0.24 && Math.max(...xs) > -0.10 && Math.min(...xs) < 0.34 && Math.max(...ys) > -0.425 && Math.min(...ys) < -0.305) {
        KLOBB_FACES.splice(_kli, 1);
      }
    }
    KLOBB_FACES.push(...makeBox(-0.636, -0.102, -0.408, -0.289, 0.248, 0.262, [187, 187, 187]).map(f => ({ ...f, isKlobbSplitWall: true })));
    KLOBB_FACES.push(...makeBox(0.342, 0.867, -0.408, -0.289, 0.248, 0.262, [187, 187, 187]).map(f => ({ ...f, isKlobbSplitWall: true, isKlobbRearWall: true, depthBias: -0.024 })));
    KLOBB_FACES.push(...makeBox(-0.102, 0.342, -0.303, -0.289, 0.248, 0.262, [187, 187, 187]).map(f => ({ ...f, isKlobbSplitWall: true })));
    // v0.2.83 BETA: Forward barrel-side horizontal guide slot for Klobb deadbolt knob (x:-0.22..0.10, y:-0.182..-0.158, z:-0.116..-0.114)
    KLOBB_FACES.push(...makeBox(-0.22, 0.10, -0.182, -0.158, -0.116, -0.114, [14, 18, 22]).map(f => ({ ...f, isKlobbGuideSlot: true, detailOverlay: true, portLayer: "recess" })));
    KLOBB_FACES.push(...makeCylX(-0.14, 0.08, 0.00, 0.058, 0.022, 8, [234, 179, 8]).map(f => ({ ...f, isSmgMagazine: true, isMagazineTopRound: true })));
    if (typeof window.makeEjectionPortCutaway === "function") {
      KLOBB_FACES.push(...window.makeEjectionPortCutaway(-0.10, 0.34, -0.425, -0.305, 0.262, { rightOnly: true, caliber: "9mm" }));
    }
    // Top-receiver ejection port well + hinged dust cover linked to bolt travel
    KLOBB_FACES.push({ pts: [[-0.10,-0.467,0.085],[0.34,-0.467,0.085],[0.34,-0.467,-0.085],[-0.10,-0.467,-0.085]], base: [10, 12, 16], col: [10, 12, 16], isEjectionPort: true, detailOverlay: true, portLayer: "recess" });
    KLOBB_FACES.push(...makeBox(-0.06, 0.30, -0.474, -0.469, -0.078, 0.078, [207, 216, 227]).map(f => ({ ...f, isDustCover: true, isWeaponBolt: true, noStroke: false, isSteelEdge: true, depthBias: -0.014 })));
    // Recessed brushed stainless side bolt / dust cover riding behind rear outer wall
    KLOBB_FACES.push(...makeBox(-0.08, 0.32, -0.418, -0.312, 0.244, 0.256, [207, 216, 227]).map(f => ({ ...f, isWeaponBolt: true, isDustCover: true, isRightSideDetail: true, isEjectionPort: true, isRightSideDetail: true, noStroke: false, isSteelEdge: true, depthBias: -0.014 })));
    KLOBB_FACES.push(...makeBoreHoleX(-1.277, -0.344, 0, 0.044, 10, -1));

    // v0.2.83 BETA: Remove stray floating top box (col [54,54,54] hovering y<-0.29), tag upper mag wedge & add prop rounds
    for (let ri = RCP90_FACES.length - 1; ri >= 0; ri--) {
      const f = RCP90_FACES[ri];
      const c = f.col || [];
      if (c[0] === 54 && c[1] === 54 && c[2] === 54 && f.pts && f.pts.every(p => p[1] <= -0.285)) {
        RCP90_FACES.splice(ri, 1);
      }
    }
    RCP90_FACES.forEach(function (f) {
      const c = f.col || [];
      if (c[0] === 39 && c[1] === 39 && c[2] === 39) {
        const xs = f.pts.map(p => p[0]), ys = f.pts.map(p => p[1]);
        if (Math.min(...xs) >= -0.06 && Math.max(...xs) <= 0.97 && Math.min(...ys) >= -0.46 && Math.max(...ys) <= -0.24) {
          f.isP90Magazine = true;
          f.col = [68, 60, 48];
        }
      }
    });
    for (let pi = 0; pi < 6; pi++) {
      const px = 0.04 + pi * 0.14;
      RCP90_FACES.push(...makeCylX(px, px + 0.082, -0.34, 0, 0.022, 4, [234, 179, 8]).map(f => ({ ...f, isP90Magazine: true, isP90Round: true, roundIdx: pi })));
    }
    // v0.2.83 BETA: Strictly bottom-belly (+Y underside) ejection chute + spring dust cover (left/right polymer sides completely solid)
    RCP90_FACES.push({ pts: [[0.02,0.134,-0.068],[0.36,0.134,-0.068],[0.36,0.134,0.068],[0.02,0.134,0.068]], base: [10, 12, 16], col: [10, 12, 16], isEjectionPort: true, detailOverlay: true, noStroke: true, portLayer: "recess", depthBias: -0.004 });
    // 5.7x28mm chambered round seated inside underside belly chute (revealed only when flap opens)
    RCP90_FACES.push(...makeCylX(0.08, 0.30, 0.138, 0.0, 0.022, 8, [234, 179, 8]).map(f => ({ ...f, isChamberRound: true, isEjectionPort: true, doubleSided: true, detailOverlay: true, noStroke: true, portLayer: "round", caliber: "5.7x28", depthBias: -0.016 })));
    // Deepened spring-loaded underside dust cover flap (brushed stainless, doubleSided)
    RCP90_FACES.push(...makeBox(0.04, 0.34, 0.136, 0.156, -0.064, 0.064, [207, 216, 227]).map(f => ({ ...f, isDustCover: true, isWeaponBolt: true, isEjectionPort: true, doubleSided: true, detailOverlay: true, noStroke: false, isSteelEdge: true, portLayer: "bolt", depthBias: -0.014 })));
    // Sculpted side cocking channel (x:0.22..0.68) + bright brushed stainless reciprocating charging handle
    RCP90_FACES.push(...makeBox(0.22, 0.68, -0.195, -0.115, 0.144, 0.150, [40, 48, 58]).map(f => ({ ...f, isP90CockingChannel: true, detailOverlay: true, noStroke: true, portLayer: "recess", depthBias: -0.004 })));
    RCP90_FACES.push(...makeBox(0.46, 0.64, -0.19, -0.12, 0.148, 0.194, [207, 216, 227]).map(f => ({ ...f, isWeaponBolt: true, isP90ChargingHandle: true, isSteelEdge: true, noStroke: false, detailOverlay: true, portLayer: "bolt", depthBias: -0.028 })));
    RCP90_FACES.push(...makeBoreHoleX(1.527, -0.02, 0, 0.048, 10, 1));
    // v0.2.83 BETA Section 5: Mark pre-triangulated raw meshes doubleSided (excluding detailOverlay)
    [KF7_FACES, KLOBB_FACES, RCP90_FACES].forEach(function (arr) {
      arr.forEach(function (f) {
        if (f && !f.detailOverlay && f.pts && f.pts.length === 3) f.doubleSided = true;
      });
    });
    // v0.2.83 BETA CRITICAL FIX: Sync post-tagged KF7, KLOBB & RC-P90 meshes back into GUN_SPECS[i].faces
    // (watch3d.js sanitizeWeaponMesh replaced array refs earlier, so app.js pushes were going to detached arrays!)
    if (Array.isArray(window.GUN_SPECS)) {
      const _sync = { "KF7 SOVIET": KF7_FACES, "KLOBB": KLOBB_FACES, "RC-P90": RCP90_FACES };
      window.GUN_SPECS.forEach(function (g) {
        if (g && _sync[g.title]) {
          g.faces = (typeof window.sanitizeWeaponMesh === "function") ? window.sanitizeWeaponMesh(_sync[g.title]) : _sync[g.title];
        }
      });
    }
  })();

  var activeGunIdx = 0;
  window._jchActiveGunIdx = 0;
  const GUN_SPECS = window.GUN_SPECS;
  window.GUN_SPECS = GUN_SPECS;

  const AMMO_SVGS = window.AMMO_SVGS;


  // v0.2.83 BETA Item 9: Shared recoil-matched 3D barrel-bore projection helper



  // v0.2.83 BETA Section 5: True 3D cylindrical ammunition builders (replaced flat 2D line renderers)
  const makeGrenadeAmmoMesh3D = window.makeGrenadeAmmoMesh3D;
  const makeMagnumAmmoMesh3D = window.makeMagnumAmmoMesh3D;
  const makeShotgunShellMesh3D = window.makeShotgunShellMesh3D;


  // v0.2.83 BETA: Full 3D renderer w/ Z-depth occlusion, tagged animations, overheat smoke & unified rocket reload
  renderPp73D = function () {
    if (!pp7Ctx || !pp7Canvas) return;
    const gSpec = GUN_SPECS[activeGunIdx];
    const W = pp7Canvas.width, H = pp7Canvas.height;
    pp7Ctx.clearRect(0, 0, W, H);

    pp7Ctx.save();
    pp7Ctx.beginPath();
    pp7Ctx.moveTo(W * 0.24, H * 0.06);
    pp7Ctx.lineTo(W * 0.76, H * 0.06);
    pp7Ctx.lineTo(W * 0.94, H * 0.24);
    pp7Ctx.lineTo(W * 0.94, H * 0.76);
    pp7Ctx.lineTo(W * 0.76, H * 0.94);
    pp7Ctx.lineTo(W * 0.24, H * 0.94);
    pp7Ctx.lineTo(W * 0.06, H * 0.76);
    pp7Ctx.lineTo(W * 0.06, H * 0.24);
    pp7Ctx.closePath();
    pp7Ctx.clip();

    // Translucent real-time analog watch hands BEHIND the 3D gun
    const nowD = new Date();
    const sec = nowD.getSeconds() + nowD.getMilliseconds() / 1000;
    const min = nowD.getMinutes() + sec / 60;
    const hr = (nowD.getHours() % 12) + min / 60;
    const drawHand = (angleRad, len, width, alpha) => {
      pp7Ctx.save();
      pp7Ctx.translate(W / 2, H / 2);
      pp7Ctx.rotate(angleRad - Math.PI / 2);
      pp7Ctx.strokeStyle = "rgba(78, 245, 110, " + alpha + ")";
      pp7Ctx.lineWidth = width;
      pp7Ctx.lineCap = "round";
      pp7Ctx.beginPath();
      pp7Ctx.moveTo(-10, 0);
      pp7Ctx.lineTo(len, 0);
      pp7Ctx.stroke();
      pp7Ctx.restore();
    };
    drawHand((hr / 12) * Math.PI * 2, 68, 7, 0.26);
    drawHand((min / 60) * Math.PI * 2, 102, 5, 0.30);
    drawHand((sec / 60) * Math.PI * 2, 118, 2, 0.38);

    const cosY = Math.cos(pp7Yaw), sinY = Math.sin(pp7Yaw);
    const tiltX = 0.10 + pp7Recoil * 0.045, cosX = Math.cos(tiltX), sinX = Math.sin(tiltX);
    const _scMult = (typeof window.getGunScaleMult === "function" && gSpec) ? window.getGunScaleMult(gSpec.title) : 1.0;
    const scale = ((gSpec && gSpec.scale) ? gSpec.scale : 52) * _scMult;
    const fov = 5.8;
    const _gTitleUp = gSpec && gSpec.title ? String(gSpec.title).replace(/<[^>]+>/g, " ").toUpperCase() : "";
    const _isSlideGun = _gTitleUp.indexOf("PP7") !== -1 || _gTitleUp.indexOf("DD44") !== -1;
    const recoilShift = _isSlideGun ? (pp7Recoil * 0.10) : (pp7Recoil * 0.32);
    const _nowR = Date.now();

    function _projLocal(lx, ly, lz) {
      const px = lx + recoilShift;
      const py = ly - pp7Recoil * 0.08;
      const rx = px * cosY - lz * sinY;
      const rz = px * sinY + lz * cosY;
      const ry = py * cosX - rz * sinX;
      const rz2 = py * sinX + rz * cosX;
      const p = fov / Math.max(2.6, fov + rz2 + 3.4);
      return { x: W / 2 + rx * scale * p, y: H / 2 - 6 + ry * scale * p, z: rz2, rx, ry };
    }

    // Item 12: 5-second barrel heat smoke fizzle emitter (~110ms interval, tapers over final 1.5s)
    const _heatLeft = (window._jchBarrelHeatUntil || 0) - _nowR;
    if (_heatLeft > 0 && gSpec && _gTitleUp.indexOf("GRENADE") === -1) {
      if ((_nowR - (window._jchLastHeatSmokeTs || 0)) >= 110) {
        window._jchLastHeatSmokeTs = _nowR;
        const _taper = _heatLeft < 1500 ? Math.max(0.18, _heatLeft / 1500) : 1;
        if (typeof window.spawnMuzzleSmokeWisp === "function") {
          try { window.spawnMuzzleSmokeWisp(gSpec, { heatScale: _taper, isHeat: true }); } catch (_) {}
        }
      }
    }

    // Item 2: Deeper slide blowback (0.50 max: 35ms back, 135ms forward) + empty slide-lock (0.50)
    let _slideTravel = 0;
    if (_isSlideGun) {
      if (gSpec && gSpec.mag === 0) _slideTravel = 0.46;
      const _slEl = window._jchSlideRecoilStart ? (_nowR - window._jchSlideRecoilStart) : 9999;
      if (_slEl >= 0 && _slEl < 170) {
        if (_slEl < 35) { const _sp = _slEl / 35; _slideTravel = Math.max(_slideTravel, _sp * _sp * (3 - 2 * _sp) * 0.46); }
        else { const _sp = (_slEl - 35) / 135; _slideTravel = Math.max(_slideTravel, Math.pow(1 - Math.min(1, _sp), 2) * 0.46); }
      }
    }

    // Item 6: Reciprocating side bolt/slider travel across KF7, KLOBB, PHANTOM, RC-P90, SHOTGUN, SNIPER
    const _isKf7 = _gTitleUp.indexOf("KF7") !== -1;
    const _isKlobb = _gTitleUp.indexOf("KLOBB") !== -1;
    const _isPhantom = _gTitleUp.indexOf("PHANTOM") !== -1;
    const _isP90 = _gTitleUp.indexOf("P90") !== -1;
    const _isShotgun = _gTitleUp.indexOf("SHOTGUN") !== -1;
    const _isSniper = _gTitleUp.indexOf("SNIPER") !== -1;
    let _boltTravel = 0;
    let _sniperBoltLift = 0; // ~65 deg (1.134 rad) upward rotation around bolt X-axis
    const _boltEl = window._jchBoltRecoilStart ? (_nowR - window._jchBoltRecoilStart) : 9999;
    if (_isSniper && window._sniperBoltShotStart) {
      const _sEl = _nowR - window._sniperBoltShotStart;
      if (_sEl >= 0 && _sEl < 920) {
        if (_sEl < 180) {
          const _lp = _sEl / 180;
          _sniperBoltLift = (_lp * _lp * (3 - 2 * _lp)) * 1.134; // 0-180ms: lift handle ~65 deg
          _boltTravel = 0;
        } else if (_sEl < 460) {
          const _p = (_sEl - 180) / 280;
          _sniperBoltLift = 1.134;
          _boltTravel = _p * _p * (3 - 2 * _p) * 0.22; // 180-460ms: sculpted cutout travel exposing 7.62x51mm
        } else if (_sEl < 740) {
          const _p = (_sEl - 460) / 280;
          _sniperBoltLift = 1.134;
          _boltTravel = (1 - _p * _p * (3 - 2 * _p)) * 0.22; // 460-740ms: return forward into battery
        } else {
          const _lp = 1 - (_sEl - 740) / 180;
          _sniperBoltLift = Math.max(0, _lp * _lp * (3 - 2 * _lp)) * 1.134; // 740-920ms: lock down 65 -> 0 deg
          _boltTravel = 0;
        }
      }
    } else if (_isKf7 && _boltEl >= 0 && _boltEl < 180) {
      const _bMax = 0.36;
      const _bFrac = _boltEl < 55 ? (_boltEl / 55) : (_boltEl < 90 ? 1.0 : Math.max(0, 1 - (_boltEl - 90) / 90));
      _boltTravel = _bFrac * _bMax;
    } else if (!_isKf7 && _boltEl >= 0 && _boltEl < 130) {
      const _bMax = _isP90 ? 0.24 : (_isKlobb ? 0.24 : (_isPhantom ? 0.28 : 0.32));
      const _bFrac = _boltEl < 35 ? (_boltEl / 35) : (1 - (_boltEl - 35) / 95);
      _boltTravel = _bFrac * _bMax;
    }
    // v0.2.83 BETA: Unified post-magazine two-stage deadbolt pull (180ms) -> hold (50ms) -> slam release (120ms)
    if ((_isKf7 || _isKlobb || _isPhantom || _isP90) && window._jchReloadDeadbolt) {
      const _db = window._jchReloadDeadbolt;
      const _de = _nowR - _db.start;
      const _dbMax = _isKf7 ? 0.36 : (_isKlobb ? 0.24 : (_isPhantom ? 0.28 : 0.24));
      if (_de >= 0 && _de < 350) {
        let _df = 0;
        if (_de < 180) { const _p = _de / 180; _df = _p * _p * (3 - 2 * _p); }
        else if (_de < 230) { _df = 1.0; }
        else { const _p = (_de - 230) / 120; _df = Math.max(0, 1 - _p * _p); }
        _boltTravel = Math.max(_boltTravel, _df * _dbMax);
      }
    }

    // Item 5: Heavy Cougar Magnum muzzle flip (360ms) + 5-stage swing-out reload + synced 360° spin
    const _isMagnum = _gTitleUp.indexOf("COUGAR") !== -1;
    const _magShotP = (_isMagnum && window._jchMagnumShotStart) ? (_nowR - window._jchMagnumShotStart) / 360 : 1;
    const _magnumFlip = (_isMagnum && _magShotP >= 0 && _magShotP < 1) ? Math.sin(_magShotP * Math.PI) * 0.28 : 0;
    const _magFlipCos = Math.cos(_magnumFlip), _magFlipSin = Math.sin(_magnumFlip);
    const _magRel = (_isMagnum && window._jchMagnumReloadState) ? window._jchMagnumReloadState : null;
    let _cylSwing = 0;
    let _cylAngle = window._jchMagnumCylAngle || 0;
    if (_isMagnum && window._jchMagnumCylAnim) {
      const _ca = window._jchMagnumCylAnim;
      const _cp = Math.min(1, (_nowR - _ca.start) / _ca.dur);
      if (_cp < 1) _cylAngle = _ca.from + (_ca.to - _ca.from) * (1 - Math.pow(1 - _cp, 3));
      else window._jchMagnumCylAnim = null;
    }
    let _liveRoundX = null;
    if (_magRel) {
      const _relT = _nowR - _magRel.start;
      const _s3End = 1250 + _magRel.firedCount * 780;
      const _s4End = _s3End + 480;
      const _baseA = _magRel.baseAngle || 0;
      const _mgPlan = Array.isArray(_magRel.plan) && _magRel.plan.length ? _magRel.plan : null;
      const _endA = typeof _magRel.endAngle === "number" ? _magRel.endAngle : (_baseA + _magRel.firedCount * (Math.PI / 3));
      const _firstA = _mgPlan ? _mgPlan[0].angle : _baseA;
      if (_relT < 650) _cylSwing = Math.max(0, Math.min(1, _relT / 650));
      else if (_relT < _s3End) {
        _cylSwing = 1;
        if (_relT < 1250) {
          const _preP = Math.max(0, Math.min(1, (_relT - 900) / 320));
          const _preEase = 1 - Math.pow(1 - _preP, 3);
          _cylAngle = _baseA + (_firstA - _baseA) * _preEase;
        } else {
          const _kIdx = Math.min((_mgPlan ? _mgPlan.length : _magRel.firedCount) - 1, Math.floor((_relT - 1250) / 780));
          const _kMs = (_relT - 1250) % 780;
          const _curA = _mgPlan ? _mgPlan[_kIdx].angle : (_baseA + _kIdx * (Math.PI / 3));
          const _nxtA = (_mgPlan && _kIdx + 1 < _mgPlan.length) ? _mgPlan[_kIdx + 1].angle : _curA;
          if (_kMs < 440) {
            _liveRoundX = 0.86 - Math.min(1, _kMs / 440) * (0.86 - 0.292);
            _cylAngle = _curA;
          } else if (_kMs >= 480) {
            const _ip = Math.min(1, (_kMs - 480) / 240);
            _cylAngle = _curA + (_nxtA - _curA) * (1 - Math.pow(1 - _ip, 3));
          } else {
            _cylAngle = _curA;
          }
        }
      } else if (_relT < _s4End) {
        _cylSwing = Math.max(0, 1 - (_relT - _s3End) / 480);
        _cylAngle = _endA;
      } else if (_relT < _magRel.totalMs) {
        const _spP = (_relT - _s4End) / 760;
        _cylAngle = _endA + _spP * Math.PI * 4;
      }
    }
    const _cylCos = Math.cos(_cylAngle), _cylSin = Math.sin(_cylAngle);

    // Item 4: Two-stroke Shotgun forend + side slider cycle (0->140ms delay, 140->320ms back +0.46, 320->500ms fwd)
    let _sgPumpOff = 0;
    let _sgShellProg = null;
    let _sgTiltPitch = 0, _sgTiltRoll = 0, _sgDy = 0;
    if (_isShotgun) {
      if (window._jchShotgunPumpStart) {
        const _sgT = _nowR - window._jchShotgunPumpStart;
        if (_sgT >= 720 && _sgT < 960) _sgPumpOff = ((_sgT - 720) / 240) * 0.54;
        else if (_sgT >= 960 && _sgT < 1000) _sgPumpOff = 0.54;
        else if (_sgT >= 1000 && _sgT < 1240) _sgPumpOff = (1 - (_sgT - 1000) / 240) * 0.54;
      }
      const _sgRel = window._jchShotgunReloadState;
      if (_sgRel) {
        const _rt = _nowR - _sgRel.start;
        if (_rt < 180) {
          const _ep = _rt / 180;
          _sgDy = _ep * 0.08; _sgTiltPitch = _ep * -0.34; _sgTiltRoll = _ep * -0.62;
        } else if (_rt < _sgRel.shellsEnd) {
          _sgDy = 0.08; _sgTiltPitch = -0.34; _sgTiltRoll = -0.62;
          _sgShellProg = (_rt % 480) / 480;
          if (_sgShellProg >= 0.68 && _sgShellProg <= 0.84) {
            _sgDy -= 0.035 * Math.sin(((_sgShellProg - 0.68) / 0.16) * Math.PI);
          }
        } else if (_rt < _sgRel.shellsEnd + 220) {
          const _lp = Math.max(0, 1 - (_rt - _sgRel.shellsEnd) / 220);
          _sgDy = _lp * 0.08; _sgTiltPitch = _lp * -0.34; _sgTiltRoll = _lp * -0.62;
        }
        if (_rt >= _sgRel.shellsEnd && _rt < _sgRel.totalMs) {
          const _pt = _rt - _sgRel.shellsEnd;
          _sgPumpOff = _pt < 260 ? (_pt / 260) * 0.46 : Math.max(0, (1 - (_pt - 260) / 240) * 0.46);
        }
      }
      if (_sgPumpOff > 0) _boltTravel = _sgPumpOff;
    }
    const _sgPitchCos = Math.cos(_sgTiltPitch), _sgPitchSin = Math.sin(_sgTiltPitch);
    const _sgRollCos = Math.cos(_sgTiltRoll), _sgRollSin = Math.sin(_sgTiltRoll);

    // v0.2.83 BETA Items 6 & 7: KF7 1880ms reload (tilt + pull-and-release bolt rack) & Pistol 1520ms mag reload
    let _kfMagDx = 0, _kfMagDy = 0, _kfMagRot = 0, _kfShowRounds = false, _kfHideMag = false;
    let _kfTiltRoll = 0, _kfTiltPitch = 0, _kfMagRoundVisible = false;
    if (_isKf7 && window._jchKf7ReloadState) {
      const _ks = window._jchKf7ReloadState;
      const _kt = _nowR - _ks.start;
      if (_kt >= 0 && _kt < 320) {
        const _p = _kt / 320;
        _kfMagDy = _p * 0.62; _kfMagDx = -_p * 0.10; _kfMagRot = _p * 0.18;
        _kfMagRoundVisible = (_ks.oldMag || 0) > 0;
      } else if (_kt >= 320 && _kt < 720) {
        if (_kt >= 640) _kfHideMag = true;
        else {
          const _p = (_kt - 320) / 320;
          _kfMagDx = -0.10 - _p * 2.15; _kfMagDy = 0.62 + _p * 1.88; _kfMagRot = 0.18 + _p * 1.47;
          _kfMagRoundVisible = (_ks.oldMag || 0) > 0;
        }
      } else if (_kt >= 720 && _kt < 1240) {
        const _p = (_kt - 720) / 520;
        _kfMagDy = (1 - _p) * 1.95; _kfMagDx = (1 - _p) * 0.24; _kfMagRot = (1 - _p) * -0.22;
        _kfShowRounds = true;
        _kfMagRoundVisible = (_ks.newMag || 0) > 0;
      } else if (_kt >= 1240 && _kt < 1880) {
        if (_kt < 1360) {
          const _tp = (_kt - 1240) / 120;
          _kfTiltRoll = _tp * 0.26; _kfTiltPitch = _tp * -0.11;
        } else if (_kt < 1680) {
          _kfTiltRoll = 0.26; _kfTiltPitch = -0.11;
        } else {
          const _lp = 1 - (_kt - 1680) / 200;
          _kfTiltRoll = _lp * 0.26; _kfTiltPitch = _lp * -0.11;
        }
        if (_kt >= 1340 && _kt < 1520) {
          const _bp = (_kt - 1340) / 180;
          _boltTravel = (1 - Math.pow(1 - _bp, 3)) * 0.42;
        } else if (_kt >= 1520 && _kt < 1570) {
          _boltTravel = 0.42;
        } else if (_kt >= 1570 && _kt < 1690) {
          _boltTravel = Math.max(0, (1 - (_kt - 1570) / 120) * 0.42);
        }
      }
    }
    const _kfRotCos = Math.cos(_kfMagRot), _kfRotSin = Math.sin(_kfMagRot);
    const _kfRollCos = Math.cos(_kfTiltRoll), _kfRollSin = Math.sin(_kfTiltRoll);
    const _kfPitchCos = Math.cos(_kfTiltPitch), _kfPitchSin = Math.sin(_kfTiltPitch);

    let _pMagDx = 0, _pMagDy = 0, _pHideMag = false, _pShowMagRound = false;
    if (_isSlideGun && window._jchPistolReloadState) {
      const _ps = window._jchPistolReloadState;
      const _pt = _nowR - _ps.start;
      if (_pt >= 0 && _pt < 260) {
        const _p = _pt / 260; _pMagDy = _p * 0.65; _pMagDx = _p * 0.17;
        _pShowMagRound = (_ps.oldMag || 0) > 0;
      } else if (_pt >= 260 && _pt < 680) {
        if (_pt >= 640) _pHideMag = true;
        else {
          const _p = (_pt - 260) / 380; _pMagDy = 0.65 + _p * 1.95; _pMagDx = 0.17 + _p * 0.50;
          _pShowMagRound = (_ps.oldMag || 0) > 0;
        }
      } else if (_pt >= 680 && _pt < 1180) {
        const _p = (_pt - 680) / 500; _pMagDy = (1 - _p) * 1.85; _pMagDx = (1 - _p) * 0.48;
        _pShowMagRound = (_ps.newMag || 0) > 0;
      } else if (_pt >= 1180 && _pt < 1340) {
        _slideTravel = Math.max(0, (1 - (_pt - 1180) / 160) * 0.50);
      }
    }
    // v0.2.83 BETA Section 6: RC-P90 (1520ms), Phantom/Klobb (1420ms), Sniper (1560ms) 3D reload poses
    let _p90MagDy = 0, _p90MagTilt = 0, _p90HideMag = false;
    if (_isP90 && window._jchP90ReloadState) {
      const _rtP = _nowR - window._jchP90ReloadState.start;
      if (_rtP < 520) {
        const _p = _rtP / 520;
        const _e = _p * _p * (3 - 2 * _p);
        _p90MagDy = -_e * 0.74;
        _p90MagTilt = -_e * 0.21; // -12 deg rear tilt up & off
      } else if (_rtP < 920) {
        _p90HideMag = true;
      } else if (_rtP < 1420) {
        const _p = (_rtP - 920) / 500;
        const _e = 1 - Math.pow(1 - _p, 3);
        _p90MagDy = -(1 - _e) * 0.78;
        _p90MagTilt = 0.21 * (1 - _e * 0.65); // +12 deg nose-down hook into front slot
      } else if (_rtP < 1580) {
        const _p = (_rtP - 1420) / 160;
        _p90MagDy = 0;
        _p90MagTilt = 0.0735 * (1 - _p); // snap rear latch flush to 0 deg
      } else if (_rtP >= 1620 && _rtP < 1840) {
        _boltTravel = -((_rtP - 1620) / 220) * 0.46; // deadbolt pull back
      } else if (_rtP >= 1840 && _rtP < 1900) {
        _boltTravel = -0.46;
      } else if (_rtP >= 1900 && _rtP < 2080) {
        _boltTravel = -(1 - (_rtP - 1900) / 180) * 0.46; // deadbolt return into battery
      }
    }
    let _smgTiltRoll = 0, _smgDy = 0;
    let _smgMagDy = 0, _smgMagDx = 0, _smgHideMag = false, _smgShowMagRound = false;
    if ((_isKlobb || _isPhantom) && window._jchSmgReloadState) {
      const _rtS = _nowR - window._jchSmgReloadState.start;
      if (_rtS < 300) {
        const _p = _rtS / 300;
        _smgTiltRoll = _p * 0.22; _smgDy = _p * 0.10;
        _smgMagDy = _p * 1.95; _smgMagDx = _isKlobb ? (-_smgMagDy * 0.24) : 0;
      } else if (_rtS < 560) {
        _smgTiltRoll = 0.22; _smgDy = 0.10; _smgHideMag = true;
      } else if (_rtS < 1060) {
        const _p = (_rtS - 560) / 500;
        _smgTiltRoll = 0.22; _smgDy = 0.10;
        _smgMagDy = (1 - _p) * 1.95; _smgMagDx = _isKlobb ? (-_smgMagDy * 0.24) : 0;
        _smgShowMagRound = true;
      } else if (_rtS < 1420) {
        const _p = Math.max(0, 1 - (_rtS - 1060) / 360);
        _smgTiltRoll = _p * 0.22; _smgDy = _p * 0.10;
        if (_rtS < 1360) _boltTravel = Math.sin(((_rtS - 1060) / 300) * Math.PI) * 0.28;
      }
    }
    let _snTiltPitch = 0, _snDy = 0, _snMagDy = 0, _snHideMag = false, _snShowMagRound = false;
    if (_gTitleUp.indexOf("SNIPER") !== -1 && window._jchSniperReloadState) {
      const _rtN = _nowR - window._jchSniperReloadState.start;
      if (_rtN < 340) {
        const _p = _rtN / 340; _snTiltPitch = _p * -0.18; _snDy = _p * 0.10; _snMagDy = _p * 1.45;
      } else if (_rtN < 680) {
        _snTiltPitch = -0.18; _snDy = 0.10; _snHideMag = true;
      } else if (_rtN < 1160) {
        const _p = (_rtN - 680) / 480; _snTiltPitch = -0.18; _snDy = 0.10; _snMagDy = (1 - _p) * 1.45; _snShowMagRound = true;
      } else if (_rtN < 1560) {
        const _p = Math.max(0, 1 - (_rtN - 1160) / 400);
        _snTiltPitch = _p * -0.18; _snDy = _p * 0.10;
        if (_rtN < 1440) _boltTravel = Math.sin(((_rtN - 1160) / 280) * Math.PI) * 0.34;
      }
    }
    const _smgRollCos = Math.cos(_smgTiltRoll), _smgRollSin = Math.sin(_smgTiltRoll);
    const _snPitchCos = Math.cos(_snTiltPitch), _snPitchSin = Math.sin(_snTiltPitch);

    // v0.2.83 BETA Items 1, 2 & 4: Whole-assembly downward fold (-0.46 rad @ 0.38,0.15) & smooth drum rotation
    const _isGrenade = _gTitleUp.indexOf("GRENADE") !== -1;
    let _grTilt = 0, _grLiveRoundX = null;
    let _grDrumAngle = window._jchGrenadeDrumAngle || 0;
    if (_isGrenade && window._jchGrenadeDrumAnim) {
      const _ga = window._jchGrenadeDrumAnim;
      const _gpA = Math.min(1, (_nowR - _ga.start) / _ga.dur);
      if (_gpA < 1) _grDrumAngle = _ga.from + (_ga.to - _ga.from) * (1 - Math.pow(1 - _gpA, 3));
      else window._jchGrenadeDrumAnim = null;
    }
    if (_isGrenade) {
      const _grRel = window._jchGrenadeReloadState;
      if (_grRel) {
        const _gt2 = _nowR - _grRel.start;
        const _s3End = _grRel.s3End || (1250 + (_grRel.firedCount || 1) * 580);
        if (_gt2 < 620) _grTilt = -(_gt2 / 620) * 0.54;
        else if (_gt2 < _s3End) {
          _grTilt = -0.54;
          const _grPlan = Array.isArray(_grRel.plan) && _grRel.plan.length ? _grRel.plan : null;
          const _grBaseA = _grRel.baseAngle || 0;
          const _grFirstA = _grPlan ? _grPlan[0].angle : _grBaseA;
          if (_gt2 < 1250) {
            const _preP = Math.max(0, Math.min(1, (_gt2 - 900) / 320));
            _grDrumAngle = _grBaseA + (_grFirstA - _grBaseA) * (1 - Math.pow(1 - _preP, 3));
          } else {
            const _kIdx = Math.min((_grPlan ? _grPlan.length : (_grRel.firedCount || 1)) - 1, Math.floor((_gt2 - 1250) / 580));
            const _kMs = (_gt2 - 1250) % 580;
            const _kP = _kMs / 580;
            const _curA = _grPlan ? _grPlan[_kIdx].angle : (_grBaseA + _kIdx * (Math.PI / 3));
            const _nxtA = (_grPlan && _kIdx + 1 < _grPlan.length) ? _grPlan[_kIdx + 1].angle : _curA;
            if (_kP < 0.65) {
              _grLiveRoundX = 0.92 - (_kP / 0.65) * (0.92 - 0.351);
              _grDrumAngle = _curA;
            } else {
              _grLiveRoundX = null;
              const _ip = Math.min(1, (_kP - 0.65) / 0.35);
              _grDrumAngle = _curA + (_nxtA - _curA) * (1 - Math.pow(1 - _ip, 3));
            }
          }
        } else if (_gt2 < _grRel.totalMs) {
          _grTilt = -(Math.max(0, 1 - (_gt2 - _s3End) / 550) * 0.54);
        }
      }
    }
    const _grCos = Math.cos(_grTilt), _grSin = Math.sin(_grTilt);
    const _grDrumCos = Math.cos(_grDrumAngle), _grDrumSin = Math.sin(_grDrumAngle);

    // v0.2.83 BETA Item 8: Rocket Launcher upward breech hinge (-0.52 rad @ 1.62,-0.26) + full inside-tube load (2.35->0.15)
    const _isRocket = _gTitleUp.indexOf("ROCKET") !== -1;
    let _rkBreechTilt = 0, _rkLoadTipX = null;
    if (_isRocket && window._jchRocketReloadState) {
      const _rt2 = _nowR - window._jchRocketReloadState.start;
      if (_rt2 < 480) _rkBreechTilt = -(_rt2 / 480) * 0.68;
      else if (_rt2 < 1480) {
        _rkBreechTilt = -0.68;
        const _rp = Math.max(0, Math.min(1, (_rt2 - 480) / 940));
        _rkLoadTipX = 2.35 - _rp * (2.35 - 0.15);
      } else if (_rt2 < 1950) {
        _rkBreechTilt = -(Math.max(0, 1 - (_rt2 - 1480) / 470) * 0.68);
      }
    }
    const _rkCos = Math.cos(_rkBreechTilt), _rkSin = Math.sin(_rkBreechTilt);
    const _isPp7Sil = _gTitleUp.indexOf("PP7") !== -1;
    const _isDd44 = _gTitleUp.indexOf("DD44") !== -1;

    const baseFaces = (gSpec && Array.isArray(gSpec.faces) ? gSpec.faces : PP7_FACES).slice();
    // Append unified 3D rocket mesh when reloading Rocket Launcher
    if (_rkLoadTipX !== null && typeof makeRocketAmmoMesh3D === "function") {
      baseFaces.push(...makeRocketAmmoMesh3D(_rkLoadTipX, 1.28, -0.06, 0).filter(f => f.pts.every(p => p[0] >= 1.61)));
    }

    // v0.2.83 BETA Item 2: Unified live rotating 3D barrel-tip projection helper
    function _projLiveMuzzleTip(spec) {
      let lx = (spec && typeof spec.tipX === "number") ? spec.tipX : -1.6;
      let ly = (spec && typeof spec.tipY === "number") ? spec.tipY : -0.10;
      let lz = 0;
      if (_magnumFlip > 0) {
        const fx = lx - 0.50, fy = ly - 0.18;
        lx = 0.50 + fx * _magFlipCos - fy * _magFlipSin;
        ly = 0.18 + fx * _magFlipSin + fy * _magFlipCos;
      }
      return _projLocal(lx, ly, lz);
    }
    const _liveTip = _projLiveMuzzleTip(gSpec);
    window._jchLastMuzzleTip = _liveTip;
    const _liveTipP = fov / Math.max(2.2, fov + _liveTip.z + 3.4);
    window._jchLastMuzzleTipFn = () => ({ tip: _liveTip, ux: _fUx, uy: _fUy, p: _liveTipP, scale: scale, scaleMult: _scMult });
    // v0.2.83 BETA: Expose live 3D ejection port center & outward normal velocity vector
    const _ejX = (gSpec && typeof gSpec.ejectX === "number") ? gSpec.ejectX : 0.05;
    const _ejY = (gSpec && typeof gSpec.ejectY === "number") ? gSpec.ejectY : -0.17;
    const _ejZ = (gSpec && typeof gSpec.ejectZ === "number") ? gSpec.ejectZ : 0.11;
    const _ejSlideDx = _isSlideGun ? (Number.isFinite(_slideTravel) ? _slideTravel : 0) : 0;
    const _ejLive = _projLocal(_ejX + _ejSlideDx, _ejY, _ejZ);
    const _ejOut = _projLocal(_ejX + _ejSlideDx, _ejY + (_isP90 ? 0.35 : -0.05), _ejZ + (_isP90 ? 0.0 : 0.35));
    const _ejDx = _ejOut.x - _ejLive.x, _ejDy = _ejOut.y - _ejLive.y;
    const _ejLen = Math.hypot(_ejDx, _ejDy) || 1;
    const _ejP = fov / Math.max(2.6, fov + (Number.isFinite(_ejLive.z) ? _ejLive.z : 0) + 3.4);
    window._jchLastEjectPortFn = () => ({
      x: Number.isFinite(_ejLive.x) ? _ejLive.x : 176,
      y: Number.isFinite(_ejLive.y) ? _ejLive.y : 144,
      z: Number.isFinite(_ejLive.z) ? _ejLive.z : 0,
      nx: _ejDx / _ejLen, ny: _ejDy / _ejLen,
      p: Number.isFinite(_ejP) ? _ejP : 1,
      scale: Number.isFinite(scale) ? scale : 50,
      downward: _isP90
    });
    const _tipAheadSpec = gSpec ? { tipX: (gSpec.tipX || -1.6) + ((gSpec.tipX || -1.6) > 0 ? 0.42 : -0.42), tipY: gSpec.tipY || -0.10 } : null;
    const _liveTipAhead = _projLiveMuzzleTip(_tipAheadSpec);
    const _fDx = _liveTipAhead.x - _liveTip.x, _fDy = _liveTipAhead.y - _liveTip.y;
    const _fLen = Math.hypot(_fDx, _fDy);
    const _fUx = _fLen >= 0.001 ? _fDx / _fLen : -1;
    const _fUy = _fLen >= 0.001 ? _fDy / _fLen : 0;
    const _fAng = Math.atan2(_fUy, _fUx);
    const centerZ2 = _projLocal(0, 0, 0).z;
    const tipZ2 = _liveTip.z;

    // BACK PASS — draw particles & occluded muzzle flash behind weapon polygons
    if (typeof window._jchRenderCasings === "function") {
      window._jchRenderCasings(pp7Ctx, W, H, window._jchLastFrameDt || 0.0166, "back", centerZ2, _liveTip);
    }
    // v0.2.83 BETA Section 4: Isolated tracer streaks (window._jchProjectiles) & sharp jagged flame polygons
    const _drawTracerStreaks = () => {
      const list = window._jchProjectiles;
      if (!Array.isArray(list) || !list.length) return;
      const nowT = Date.now();
      pp7Ctx.save();
      for (let i = list.length - 1; i >= 0; i--) {
        const tr = list[i];
        const age = nowT - tr.start;
        if (age >= tr.dur) { list.splice(i, 1); continue; }
        const p = age / tr.dur;
        const a = Math.max(0, 1 - p);
        pp7Ctx.globalAlpha = a;
        const _tSc = (typeof tr.scaleFactor === "number" && tr.scaleFactor > 0) ? tr.scaleFactor : (_scMult * _liveTipP);
        pp7Ctx.strokeStyle = tr.color || "#fef08a";
        pp7Ctx.lineWidth = (tr.width || 2.2) * _tSc;
        pp7Ctx.beginPath();
        pp7Ctx.moveTo(tr.x + tr.ux * (p * 42 * _tSc), tr.y + tr.uy * (p * 42 * _tSc));
        pp7Ctx.lineTo(tr.x + tr.ux * (p * 42 * _tSc + (tr.len || 24) * _tSc), tr.y + tr.uy * (p * 42 * _tSc + (tr.len || 24) * _tSc));
        pp7Ctx.stroke();
      }
      pp7Ctx.restore();
    };
    const _drawMuzzleFlash = () => {
      _drawTracerStreaks();
      const _isReloadingNow = (typeof window.isWeaponReloading === "function") ? window.isWeaponReloading() : !!(window.pp7Reloading || Date.now() < (window._jchReloadUntil || 0));
      const _flashNow = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
      const _flashHeld = _flashNow < (window._jchMuzzleFlashUntil || 0);
      const _flashAmp = Math.max(pp7Recoil, _flashHeld ? 0.72 : 0);
      if (!_isReloadingNow && gSpec && (pp7Recoil > 0.25 || _flashHeld) && gSpec.ammoType !== "laser" && gSpec.short !== "LASER" && gSpec.ammoType !== "grenade") {
        const tipP = fov / Math.max(2.2, fov + _liveTip.z + 3.4);
        const _gtF = String(gSpec.title || "").toUpperCase();
        const isSil = _gtF.indexOf("SILENCED") !== -1;
        const isHeavy = _gtF.indexOf("SHOTGUN") !== -1 || _gtF.indexOf("SNIPER") !== -1 || _gtF.indexOf("ROCKET") !== -1 || _gtF.indexOf("COUGAR") !== -1;
        const mult = isSil ? 0.58 : (isHeavy ? 1.88 : 1.35);
        const fr = (14 + _flashAmp * 16) * tipP * mult;
        pp7Ctx.save();
        pp7Ctx.translate(_liveTip.x + _fUx * (0.35 * fr), _liveTip.y + _fUy * (0.35 * fr));
        pp7Ctx.rotate(_fAng);
        const cMult = isSil ? 0.72 : (_gtF.indexOf("PHANTOM") !== -1 ? 0.85 : (isHeavy ? 1.45 : 1.05));
        const rOut = Math.max(8, (18 + _flashAmp * 22) * tipP * cMult);
        const grad = pp7Ctx.createRadialGradient(0, 0, 0.5, 0, 0, rOut);
        grad.addColorStop(0.00, "rgba(255,225,95,0.96)");
        grad.addColorStop(0.35, "rgba(255,175,30,0.90)");
        grad.addColorStop(0.70, "rgba(255,95,15,0.55)");
        grad.addColorStop(1.00, "rgba(255,70,0,0)");
        pp7Ctx.fillStyle = grad;
        pp7Ctx.beginPath();
        pp7Ctx.arc(0, 0, rOut, 0, Math.PI * 2);
        pp7Ctx.fill();
        pp7Ctx.restore();
      }
    };
    if (tipZ2 >= centerZ2 - 0.18) _drawMuzzleFlash();

    let _dynFaces = baseFaces;
    if (_isGrenade && _grLiveRoundX !== null) {
      const _grLen = (window.GRENADE_SHELL_SPEC && window.GRENADE_SHELL_SPEC.totalLen) || 0.24;
      const _grTdcSlot = (typeof window.getTdcChamberSlot === "function") ? window.getTdcChamberSlot(_grDrumAngle) : 3;
      const _grInsA = (_grTdcSlot / 6) * Math.PI * 2 + _grDrumAngle;
      const _grBoreY = -0.02 + Math.cos(_grInsA) * 0.175;
      const _grBoreZ = Math.sin(_grInsA) * 0.175;
      _dynFaces = _dynFaces.concat(makeGrenadeAmmoMesh3D(_grLiveRoundX, _grLen, _grBoreY, _grBoreZ));
    }
    if (_isMagnum && _liveRoundX !== null) {
      const _mgLen = (window.MAGNUM_ROUND_SPEC && window.MAGNUM_ROUND_SPEC.totalLen) || 0.36;
      const _mgTdcSlot = (typeof window.getTdcChamberSlot === "function") ? window.getTdcChamberSlot(_cylAngle) : 3;
      const _mgInsA = (_mgTdcSlot / 6) * Math.PI * 2 + _cylAngle;
      const _mgBoreY = -0.04 + Math.cos(_mgInsA) * 0.105 + _cylSwing * 0.12;
      const _mgBoreZ = Math.sin(_mgInsA) * 0.105 + _cylSwing * 0.34;
      _dynFaces = _dynFaces.concat(makeMagnumAmmoMesh3D(_liveRoundX, _mgLen, _mgBoreY, _mgBoreZ));
    }
    if (_isShotgun && _sgShellProg !== null && _sgShellProg < 0.88) {
      const _t = _sgShellProg / 0.88;
      const sx = _t < 0.5 ? (0.28 + (_t / 0.5) * (0.06 - 0.28)) : (0.06 + ((_t - 0.5) / 0.5) * (-0.16 - 0.06));
      const sy = _t < 0.5 ? (0.52 + (_t / 0.5) * (0.16 - 0.52)) : (0.16 + ((_t - 0.5) / 0.5) * (0.11 - 0.16));
      if (!(sx < 0.18 && sy < 0.115)) {
        _dynFaces = _dynFaces.concat(makeShotgunShellMesh3D(sx - 0.16, 0.32, sy, 0));
      }
    }
    const proj = _dynFaces.map(face => {
      if (_kfHideMag && face.isKf7Magazine === true) return null;
      if (_pHideMag && face.isPistolMagazine === true) return null;
      if (face.isPistolMagShaft === true && !window._jchPistolReloadState) return null;
      if (_p90HideMag && face.isP90Magazine === true) return null;
      if (_smgHideMag && face.isSmgMagazine === true) return null;
      if (_snHideMag && face.isSniperMagazine === true) return null;
      if ((face.isMagnumChamberRound === true || face.isDrumChamberRound === true) && gSpec) {
        const _chIdx = face.chamberIdx || 0;
        const _chState = Array.isArray(gSpec.loadedChambers) ? gSpec.loadedChambers[_chIdx] : (_chIdx < gSpec.mag ? true : "spent");
        if (_chState === false || _chState === "empty") return null;
        if (_chState === "spent") {
          if (face.isCylinderLivePrimer === true || face.isCylinderFrontCap === true) return null;
        } else {
          if (face.isCylinderSpentPrimer === true) return null;
        }
      }
      if (face.isMagazineTopRound === true) {
        if (face.isKf7Magazine && !_kfMagRoundVisible) return null;
        if (face.isPistolMagazine && !_pShowMagRound) return null;
      }
      if (face.isChamberRound === true) {
        if (!gSpec || gSpec.mag <= 0) return null;
        if (_isKf7 && (_boltTravel < 0.24 || (!window._jchKf7ReloadState && cosY <= 0.34) || (window._jchKf7ReloadState && cosY <= 0.15))) return null;
        if (_isSlideGun && _slideTravel < 0.12) return null;
      }
      if (face.isInnerBarrel === true && _slideTravel <= 0.12) return null;
      if (face.isP90Round === true && gSpec) {
        const ratio = Math.max(0, Math.min(1, gSpec.mag / Math.max(1, gSpec.magMax)));
        if ((face.roundIdx || 0) >= Math.ceil(ratio * 6)) return null;
      }
      const tPts = face.pts.map(([x, y, z]) => {
        let lx = x, ly = y, lz = z;
        if (_slideTravel > 0 && face.isSlidePart === true) lx += _slideTravel;
        if (_slideTravel > 0.12 && face.isInnerBarrel === true) { const _bTip = (typeof face.barrelTipX === 'number') ? face.barrelTipX : -1.20; const _sRest = (typeof face.slideRestX === 'number') ? face.slideRestX : -1.20; lx = Math.max(_bTip, Math.min(_sRest + _slideTravel, lx)); }
        if (_isSniper && _sniperBoltLift > 0 && face.isSniperBoltHandle === true) {
          const _by = ly + 0.14, _bz = lz - 0.082;
          const _bc = Math.cos(_sniperBoltLift), _bs = Math.sin(_sniperBoltLift);
          ly = -0.14 + _by * _bc - _bz * _bs;
          lz = 0.082 + _by * _bs + _bz * _bc;
        }
        /* v0.2.83 BETA: PP7 & DD44 satin-steel dust covers slide 1:1 via isSlidePart: true */
        if (_boltTravel !== 0 && face.isWeaponBolt === true) { const _safeBt = Number.isFinite(_boltTravel) ? (_isKf7 ? Math.max(-0.02, Math.min(0.44, _boltTravel)) : _boltTravel) : 0; if (face.isDustCover === true && Math.abs(_safeBt) > 0.02) { lx += _safeBt; ly += (_isP90 ? 0.065 : (_isKf7 ? 0 : -0.032)); } else { lx += _safeBt; } }
        if (_sgPumpOff > 0 && face.isShotgunPump === true) lx += _sgPumpOff;
        if (face.isKf7Magazine === true && (_kfMagDy !== 0 || _kfMagDx !== 0 || _kfMagRot !== 0)) {
          const mx = lx - 0.48, my = ly - 0.16;
          lx = 0.48 + mx * _kfRotCos - my * _kfRotSin + _kfMagDx;
          ly = 0.16 + mx * _kfRotSin + my * _kfRotCos + _kfMagDy;
        }
        if (face.isMagnumCylinder === true && _isMagnum) {
          const cy = ly + 0.04, cz = lz;
          ly = -0.04 + cy * _cylCos - cz * _cylSin;
          lz = cy * _cylSin + cz * _cylCos;
          if (_cylSwing > 0) { lz += _cylSwing * 0.34; ly += _cylSwing * 0.12; }
        }
        if (face.isGrenadeDrum === true && _isGrenade && _grDrumAngle !== 0) {
          const dy = ly + 0.02, dz = lz;
          ly = -0.02 + dy * _grDrumCos - dz * _grDrumSin;
          lz = dy * _grDrumSin + dz * _grDrumCos;
        }
        if (_grTilt !== 0 && face.isGrenadeFront === true) {
          const hx = lx - 0.38, hy = ly - 0.15;
          lx = 0.38 + hx * _grCos - hy * _grSin;
          ly = 0.15 + hx * _grSin + hy * _grCos;
        }
        if (_pMagDy !== 0 && face.isPistolMagazine === true) {
          lx += _pMagDx; ly += _pMagDy;
          if (face.isPistolMagShaft === true) {
            const _wellY = _isPp7Sil ? 0.78 : 0.88;
            const _slope = _isPp7Sil ? 0.26 : 0.27;
            if (ly < _wellY) { lx += (_wellY - ly) * _slope; ly = _wellY; }
          }
        }
        if ((_p90MagDy !== 0 || _p90MagTilt !== 0) && (face.isP90Magazine === true || face.isP90Round === true)) {
          if (_p90MagTilt !== 0) {
            const _px = 0.90, _py = -0.26;
            const _dx = lx - _px, _dy = ly - _py;
            const _ct = Math.cos(_p90MagTilt), _st = Math.sin(_p90MagTilt);
            lx = _px + _dx * _ct - _dy * _st;
            ly = _py + _dx * _st + _dy * _ct;
          }
          ly += _p90MagDy;
        }
        if ((_smgMagDy !== 0 || _smgMagDx !== 0) && face.isSmgMagazine === true) {
          lx += _smgMagDx; ly += _smgMagDy;
        }
        if (_smgTiltRoll !== 0 || _smgDy !== 0) {
          ly += _smgDy;
          const ry = ly * _smgRollCos - lz * _smgRollSin;
          const rz = ly * _smgRollSin + lz * _smgRollCos;
          ly = ry; lz = rz;
        }
        if (_snMagDy !== 0 && face.isSniperMagazine === true) { ly += _snMagDy; if (ly < 0.12) ly = 0.12; }
        if (_snTiltPitch !== 0 || _snDy !== 0) {
          ly += _snDy;
          const px = lx * _snPitchCos - ly * _snPitchSin;
          const py = lx * _snPitchSin + ly * _snPitchCos;
          lx = px; ly = py;
        }
        if (face.isMagnumHammer === true && _isMagnum && _magnumFlip > 0) {
          const ha = -_magnumFlip * 1.45, hc = Math.cos(ha), hs = Math.sin(ha);
          const hx = lx - 0.62, hy = ly + 0.16;
          lx = 0.62 + hx * hc - hy * hs;
          ly = -0.16 + hx * hs + hy * hc;
        }
        if (_rkBreechTilt !== 0 && face.isRocketBreech === true) {
          const hx = lx - 1.56, hy = ly + 0.27;
          lx = 1.56 + hx * _rkCos - hy * _rkSin;
          ly = -0.27 + hx * _rkSin + hy * _rkCos;
        }
        if (_kfTiltRoll !== 0 && _isKf7) {
          const ry = ly * _kfRollCos - lz * _kfRollSin;
          const rz = ly * _kfRollSin + lz * _kfRollCos;
          ly = ry; lz = rz;
          const px = lx * _kfPitchCos - ly * _kfPitchSin;
          const py = lx * _kfPitchSin + ly * _kfPitchCos;
          lx = px; ly = py;
        }
        if ((_sgTiltRoll !== 0 || _sgTiltPitch !== 0 || _sgDy !== 0) && _isShotgun) {
          ly += _sgDy;
          const ry = ly * _sgRollCos - lz * _sgRollSin;
          const rz = ly * _sgRollSin + lz * _sgRollCos;
          ly = ry; lz = rz;
          const px = lx * _sgPitchCos - ly * _sgPitchSin;
          const py = lx * _sgPitchSin + ly * _sgPitchCos;
          lx = px; ly = py;
        }
        if (_magnumFlip > 0) {
          const fx = lx - 0.50, fy = ly - 0.18;
          lx = 0.50 + fx * _magFlipCos - fy * _magFlipSin;
          ly = 0.18 + fx * _magFlipSin + fy * _magFlipCos;
        }
        return _projLocal(lx, ly, lz);
      });
      if (tPts.some(p => !Number.isFinite(p.x) || !Number.isFinite(p.y) || !Number.isFinite(p.z))) return null;
      const _rawAvgZ = tPts.reduce((s, p) => s + p.z, 0) / tPts.length;
      const _minZ = Math.min(...tPts.map(p => p.z));
      // v0.2.83 BETA: Isolate pure depthBias (zBias) from _minZ blending so tilted faces never bleed forward in WebGL
      let zBias = (typeof face.depthBias === "number" ? face.depthBias : 0);
      let avgZ = _rawAvgZ * 0.70 + _minZ * 0.30 + zBias;
      const ux = tPts[1].rx - tPts[0].rx, uy = tPts[1].ry - tPts[0].ry;
      const vx = tPts[2].rx - tPts[0].rx, vy = tPts[2].ry - tPts[0].ry;
      const nzRaw = ux * vy - uy * vx;
      const _uLen = Math.hypot(ux, uy) || 1, _vLen = Math.hypot(vx, vy) || 1;
      const _nzNorm = nzRaw / (_uLen * _vLen);
      if (face.isChamberRound === true && (_isPp7Sil || _isDd44 || _isKf7 || _isKlobb || _isPhantom || _isP90 || _isSniper) && (_slideTravel <= 0.02 && Math.abs(_boltTravel) <= 0.02)) return null;
      if (face.isRightSideDetail === true && cosY < 0.02) return null;
      if (face.isBarrelHood === true && (_isPp7Sil || _isDd44) && _slideTravel > 0.18) return null;
      if (face.isEjectionPort && !((face.doubleSided === true && face.isCurvedPort === true) && cosY >= -0.15) && (_nzNorm <= 0.015 || (!face.isDustCover && !face.isBarrelHood && _isSlideGun && ((sinY > 0.55 && cosY > 0.10) || (sinY < -0.55 && cosY > 0.25))))) return null;
      if (face.isInnerBarrel === true) { avgZ += 0.035; zBias += 0.035; }
      if (face.isMuzzleCrown === true || face.isMuzzleBore === true) {
        if (typeof nzRaw === "number" && nzRaw <= 0.002) return;
      }
      if (face.isCylinderRearCap === true && cosY * (-1) <= 0.02) return;
      if (face.isCylinderFrontCap === true && cosY >= -0.02) return;
      if (face.isMuzzleCrown === true) { avgZ -= 0.018; zBias -= 0.018; }
      if (face.isMuzzleBore === true) { avgZ -= 0.010; zBias -= 0.010; }
      if (typeof face.pumpDepthBias === "number") { avgZ += face.pumpDepthBias; zBias += face.pumpDepthBias; }
      if (face.detailOverlay === true) {
        if (!((face.doubleSided === true && face.isCurvedPort === true) && cosY >= -0.15) && _nzNorm <= ((face.isCylinderRearCap || face.isCylinderFrontCap) ? 0.005 : 0.015)) return null;
        const _pl = face.portLayer;
        const _pBias = _pl === "bolt" ? 0.028 : (_pl === "round" ? 0.016 : (_pl === "hood" ? 0.020 : (_pl === "rim" ? 0.009 : (_pl === "recess" ? 0.004 : 0))));
        const _ovDeltaRaw = _pBias > 0 ? _pBias : ((face.isCylinderFrontRecessed && face.isCylinderPrimer) ? 0.004 : (face.isCylinderFrontRecessed ? 0.003 : (face.isCylinderPrimer ? 0.004 : (face.isCylinderRecess ? 0.0025 : ((face.isCylinderRearCap || face.isCylinderFrontCap) ? 0.003 : (face.isEjectionPort ? 0.002 : (face.isChamberRound ? 0.0025 : 0.003)))))));
        const _ovDelta = Math.min(0.004, Math.max(0.0015, _ovDeltaRaw));
        avgZ -= _ovDelta;
        zBias -= _ovDelta;
      }
      if (nzRaw <= -0.001 && !face.detailOverlay && !face.doubleSided) return null;
      let light = Math.max(0.45, Math.min(1.45, 0.85 + nzRaw * 0.5));
      if (face.topBoost) light = Math.min(1.75, light + face.topBoost);
      return { tPts, avgZ, zBias, base: (face.base || face.col || [80, 96, 84]), light, isTri: face.pts.length === 3, detailOverlay: !!face.detailOverlay, isShotgunPump: !!face.isShotgunPump, isSubdivided: !!face.isSubdivided, isEjectionPort: !!face.isEjectionPort, isCylinderFlute: !!face.isCylinderFlute, noStroke: !!face.noStroke, isSteelEdge: !!face.isSteelEdge };
    }).filter(Boolean);

    // v0.2.83 BETA: Zero-dependency self-contained WebGL hardware Z-buffer renderer (gl.DEPTH_TEST + gl.LEQUAL)
    // Replaces manual Canvas 2D painter's-algorithm sort with per-pixel hardware depth resolution.
    function _getWebGLState(w, h) {
      if (typeof document === "undefined") return null;
      let st = window._jchWebGLState;
      if (!st) {
        const glCanvas = document.createElement("canvas");
        glCanvas.width = Math.max(1, Math.round(w));
        glCanvas.height = Math.max(1, Math.round(h));
        const gl = glCanvas.getContext("webgl", { antialias: true, alpha: true, depth: true, preserveDrawingBuffer: true, premultipliedAlpha: false })
          || glCanvas.getContext("experimental-webgl", { antialias: true, alpha: true, depth: true, preserveDrawingBuffer: true, premultipliedAlpha: false });
        if (!gl || typeof gl.createProgram !== "function" || typeof gl.createShader !== "function" || typeof gl.createBuffer !== "function") return null;
        const vsSrc = "attribute vec3 aPos; attribute vec4 aCol; varying vec4 vCol; void main(){ gl_Position = vec4(aPos, 1.0); vCol = aCol; }";
        const fsSrc = "precision mediump float; varying vec4 vCol; void main(){ gl_FragColor = vCol; }";
        const mkShader = (type, src) => {
          const s = gl.createShader(type);
          gl.shaderSource(s, src);
          gl.compileShader(s);
          return s;
        };
        const prog = gl.createProgram();
        gl.attachShader(prog, mkShader(gl.VERTEX_SHADER, vsSrc));
        gl.attachShader(prog, mkShader(gl.FRAGMENT_SHADER, fsSrc));
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
        st = {
          canvas: glCanvas,
          gl,
          prog,
          aPos: gl.getAttribLocation(prog, "aPos"),
          aCol: gl.getAttribLocation(prog, "aCol"),
          posBuf: gl.createBuffer(),
          colBuf: gl.createBuffer(),
          linePosBuf: gl.createBuffer(),
          lineColBuf: gl.createBuffer()
        };
        window._jchWebGLState = st;
      }
      const tw = Math.max(1, Math.round(w)), th = Math.max(1, Math.round(h));
      if (st.canvas.width !== tw || st.canvas.height !== th) {
        st.canvas.width = tw;
        st.canvas.height = th;
      }
      return st;
    }

    function _renderFacesWebGL(faces, w, h) {
      const st = _getWebGLState(w, h);
      if (!st) return false;
      const gl = st.gl;
      const triPos = [];
      const triCol = [];
      const linePos = [];
      const lineCol = [];
      const toNdcX = x => (x / w) * 2 - 1;
      const toNdcY = y => 1 - (y / h) * 2;
      // v0.2.83 BETA: Fix WebGL Z-depth handedness — camera-facing +Z maps to smaller/more-negative NDC Z for gl.LEQUAL
      const toNdcZ = z => Math.max(-0.998, Math.min(0.998, -z / 6.0));

      for (let fi = 0; fi < faces.length; fi++) {
        const f = faces[fi];
        const pts = f.tPts;
        if (!pts || pts.length < 3) continue;
        const _zBias = (typeof f.zBias === "number" ? f.zBias : 0);
        const _rgb = f.base || f.col || [80, 96, 84];
        const r = Math.min(255, Math.round(_rgb[0] * f.light)) / 255;
        const g = Math.min(255, Math.round(_rgb[1] * f.light)) / 255;
        const b = Math.min(255, Math.round(_rgb[2] * f.light)) / 255;
        const p0 = pts[0];
        for (let i = 1; i < pts.length - 1; i++) {
          const p1 = pts[i], p2 = pts[i + 1];
          triPos.push(
            toNdcX(p0.x), toNdcY(p0.y), toNdcZ(p0.z - _zBias),
            toNdcX(p1.x), toNdcY(p1.y), toNdcZ(p1.z - _zBias),
            toNdcX(p2.x), toNdcY(p2.y), toNdcZ(p2.z - _zBias)
          );
          triCol.push(r, g, b, 1, r, g, b, 1, r, g, b, 1);
        }
        if (f.noStroke !== true) {
          let er = 88 / 255, eg = 130 / 255, eb = 96 / 255, ea = 0.30;
          if (f.isSteelEdge === true) {
            er = 207 / 255; eg = 216 / 255; eb = 224 / 255; ea = 0.72;
          } else if (!f.isEjectionPort && (f.isSubdivided || f.isCylinderFlute || f.isShotgunPump || ((_isKf7 || _isKlobb || _isP90) && f.isTri && !f.detailOverlay))) {
            er = r; eg = g; eb = b; ea = 1.0;
          }
          for (let i = 0; i < pts.length; i++) {
            const pa = pts[i], pb = pts[(i + 1) % pts.length];
            linePos.push(
              toNdcX(pa.x), toNdcY(pa.y), toNdcZ(pa.z - _zBias) - 0.0018,
              toNdcX(pb.x), toNdcY(pb.y), toNdcZ(pb.z - _zBias) - 0.0018
            );
            lineCol.push(er, eg, eb, ea, er, eg, eb, ea);
          }
        }
      }

      gl.viewport(0, 0, st.canvas.width, st.canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.depthMask(true);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(1.0, 1.0);
      gl.useProgram(st.prog);

      if (triPos.length > 0) {
        gl.bindBuffer(gl.ARRAY_BUFFER, st.posBuf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(triPos), gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(st.aPos);
        gl.vertexAttribPointer(st.aPos, 3, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ARRAY_BUFFER, st.colBuf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(triCol), gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(st.aCol);
        gl.vertexAttribPointer(st.aCol, 4, gl.FLOAT, false, 0, 0);

        gl.drawArrays(gl.TRIANGLES, 0, triPos.length / 3);
      }

      gl.disable(gl.POLYGON_OFFSET_FILL);
      if (linePos.length > 0) {
        gl.bindBuffer(gl.ARRAY_BUFFER, st.linePosBuf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(linePos), gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(st.aPos);
        gl.vertexAttribPointer(st.aPos, 3, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ARRAY_BUFFER, st.lineColBuf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(lineCol), gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(st.aCol);
        gl.vertexAttribPointer(st.aCol, 4, gl.FLOAT, false, 0, 0);

        gl.drawArrays(gl.LINES, 0, linePos.length / 2);
      }

      pp7Ctx.drawImage(st.canvas, 0, 0, w, h);
      return true;
    }

    if (!_renderFacesWebGL(proj, W, H)) {
      // Safe headless / no-WebGL Canvas 2D fallback (painter's order: larger avgZ drawn first, smaller/negative closer)
      proj.slice().sort((a, b) => b.avgZ - a.avgZ).forEach(f => {
        const _rgb = f.base || f.col || [80, 96, 84];
        const r = Math.min(255, Math.round(_rgb[0] * f.light));
        const g = Math.min(255, Math.round(_rgb[1] * f.light));
        const b = Math.min(255, Math.round(_rgb[2] * f.light));
        pp7Ctx.beginPath();
        pp7Ctx.moveTo(f.tPts[0].x, f.tPts[0].y);
        for (let i = 1; i < f.tPts.length; i++) pp7Ctx.lineTo(f.tPts[i].x, f.tPts[i].y);
        pp7Ctx.closePath();
        const _fillCol = "rgb(" + r + "," + g + "," + b + ")";
        pp7Ctx.fillStyle = _fillCol;
        pp7Ctx.fill();
        if (f.noStroke === true) {
        } else if (f.isSteelEdge === true) {
          pp7Ctx.strokeStyle = "rgba(207, 216, 224, 0.72)";
          pp7Ctx.lineWidth = 1.0;
          pp7Ctx.lineJoin = "round";
          pp7Ctx.stroke();
        } else if (!f.isEjectionPort && (f.isSubdivided || f.isCylinderFlute || f.isShotgunPump || ((_isKf7 || _isKlobb || _isP90) && f.isTri && !f.detailOverlay))) {
          pp7Ctx.strokeStyle = _fillCol;
          pp7Ctx.lineWidth = 0.7;
          pp7Ctx.lineJoin = "round";
          pp7Ctx.stroke();
        } else {
          pp7Ctx.strokeStyle = "rgba(88, 130, 96, 0.3)";
          pp7Ctx.lineWidth = 0.9;
          pp7Ctx.lineJoin = "round";
          pp7Ctx.stroke();
        }
      });
    }







    // v0.2.83 BETA Item 6: Recessed 7.62mm cartridge rotates & translates with fresh magazine
    if (_kfShowRounds && _isKf7 && !_kfHideMag) {
      const _kfPt = (lx, ly, lz) => {
        const mx = lx - 0.48, my = ly - 0.16;
        return _projLocal(0.48 + mx * _kfRotCos - my * _kfRotSin + _kfMagDx, 0.16 + mx * _kfRotSin + my * _kfRotCos + _kfMagDy, lz);
      };
      const pT = _kfPt(0.78, -0.362, -0.005);
      const pN = _kfPt(0.48, -0.362, -0.005);
      pp7Ctx.save();
      pp7Ctx.strokeStyle = "#facc15"; pp7Ctx.lineWidth = 4; pp7Ctx.lineCap = "round";
      pp7Ctx.beginPath(); pp7Ctx.moveTo(pT.x, pT.y); pp7Ctx.lineTo((pT.x + pN.x) / 2, (pT.y + pN.y) / 2); pp7Ctx.stroke();
      pp7Ctx.strokeStyle = "#cbd5e1"; pp7Ctx.lineWidth = 3;
      pp7Ctx.beginPath(); pp7Ctx.moveTo((pT.x + pN.x) / 2, (pT.y + pN.y) / 2); pp7Ctx.lineTo(pN.x, pN.y); pp7Ctx.stroke();
      pp7Ctx.restore();
    }



    // Item 9: FRONT PASS — flash, laser bolt & particles in front of weapon polygons
    if (tipZ2 < centerZ2 - 0.18) _drawMuzzleFlash();
    if (gSpec && (gSpec.ammoType === "laser" || gSpec.short === "LASER") && pp7Recoil > 0.15) {
      const pStart = _projLocal(gSpec.tipX, gSpec.tipY, 0);
      const pEnd = _projLocal(gSpec.tipX - 2.6, gSpec.tipY, 0);
      pp7Ctx.save();
      pp7Ctx.globalAlpha = Math.max(0, Math.min(1, pp7Recoil));
      const _lSc = _scMult * _liveTipP;
      pp7Ctx.strokeStyle = "#00e5ff"; pp7Ctx.lineWidth = 5 * _lSc; pp7Ctx.lineCap = "round";
      pp7Ctx.beginPath(); pp7Ctx.moveTo(pStart.x, pStart.y); pp7Ctx.lineTo(pEnd.x, pEnd.y); pp7Ctx.stroke();
      pp7Ctx.strokeStyle = "#e0f7ff"; pp7Ctx.lineWidth = 2 * _lSc;
      pp7Ctx.beginPath(); pp7Ctx.moveTo(pStart.x, pStart.y); pp7Ctx.lineTo(pEnd.x, pEnd.y); pp7Ctx.stroke();
      pp7Ctx.restore();
    }
    if (typeof window._jchRenderCasings === "function") {
      window._jchRenderCasings(pp7Ctx, W, H, window._jchLastFrameDt || 0.0166, "front", centerZ2, _liveTip);
    }
    pp7Ctx.restore();
  };
  renderPp73D();

  // v0.2.83 BETA: Transmission Uplinks filter tabs & '+' Add Contact drawer toggle
  document.addEventListener("click", (e) => {
    const fBtn = e.target && e.target.closest ? e.target.closest("[data-uplink-filter]") : null;
    if (fBtn) {
      uplinksFilter = fBtn.getAttribute("data-uplink-filter") || "all";
      openDetail("uplinks", "uplinks");
      return;
    }
    if (e.target && e.target.closest && e.target.closest("#toggleAddContactDrawer")) {
      window._jchCtDraft = null;
      openDetail("add-contact", "add-contact");
      return;
    }
    const delCt = e.target && e.target.closest ? e.target.closest("#deleteContactBtn") : null;
    if (delCt) {
      const cid = delCt.getAttribute("data-ct-id");
      const idx = contactsList.findIndex(x => x.id === cid);
      if (idx !== -1) {
        contactsList.splice(idx, 1);
        saveJSON(STORAGE_KEY_CONTACTS, contactsList);
        const qb = document.getElementById("qwContactsBadge"); if (qb) qb.textContent = String(contactsList.length);
        renderOverviewDeck();
        window._jchCtDraft = null;
        openDetail("uplinks", "uplinks");
        showToast("CONTACT DELETED");
      }
    }
  });

  // Item 9: Swipe DOWN inside Q-Watch to toggle PP7 (SILENCED) <-> KF7 SOVIET (strictly isolated!)
  // Swipe-down merged cleanly into unified capture-phase gesture handler above (v0.0.23)



  // ══ v0.0.22 Approved Trimmed AK Fire SFX (0.505s -> 0.875s, 0.370s, 3.5 KB) ══
  const AK_FIRE_B64 = (window.JCH_AUDIO && window.JCH_AUDIO.AK_FIRE_B64) || '';
  window._jchAkFireBuf = null;
  window._jchAkFireLoading = false;
  function ensureAkFireBuf() {
    const ctx = ensureAudioContext();
    if (!ctx || window._jchAkFireLoading || window._jchAkFireBuf) return;
    const url = (window.JCH_AUDIO && window.JCH_AUDIO.AK_FIRE_B64) || AK_FIRE_B64;
    if (!url || typeof window.jchFetchAndDecodeAudio !== "function") return;
    window._jchAkFireLoading = true;
    window.jchFetchAndDecodeAudio(url, ctx,
      b => { window._jchAkFireBuf = b; },
      () => { window._jchAkFireLoading = false; }
    );
  }
  window.playAkFireShot = function () {
    if (!audioPrefs.sfx || audioPrefs.volume <= 0) return;
    const ctx = ensureAudioContext();
    if (!ctx) return;
    if (ctx.state === "suspended") { try { ctx.resume(); } catch (_) {} }
    const volScale = ((typeof pp7Cfg !== "undefined" && pp7Cfg ? Number(pp7Cfg.volume) : 85) || 85) / 100;
    const fireBuf = (b) => {
      try {
        const masterPct = Number.isFinite(Number(audioPrefs.volume)) ? Number(audioPrefs.volume) : 100;
        if (typeof masterGain !== "undefined" && masterGain && masterGain.gain.value < Math.max(0.8, masterPct / 100)) {
          masterGain.gain.value = Math.max(0.8, masterPct / 100);
        }
        if (typeof sfxBus !== "undefined" && sfxBus && sfxBus.gain.value < 0.75) sfxBus.gain.value = 0.75;
        const src = ctx.createBufferSource();
        src.buffer = b;
        src.playbackRate.value = 1.0;
        const g = ctx.createGain();
        g.gain.value = Math.max(0.05, volScale * 0.88);
        src.connect(g);
        g.connect(typeof sfxBus !== "undefined" && sfxBus ? sfxBus : ctx.destination);
        src.start(0);
      } catch (_) {
        playBufDirect(b, 0.88);
      }
    };
    const _akBuf = window._jchAkFireBuf || (window._jchAudioBuffers && window._jchAudioBuffers.AK_FIRE_B64) || null;
    if (ctx && ctx.state === "running" && _akBuf) {
      fireBuf(_akBuf);
      return;
    }
    const _akb64 = (window.JCH_AUDIO && window.JCH_AUDIO.AK_FIRE_B64) || (typeof AK_FIRE_B64 !== "undefined" ? AK_FIRE_B64 : "");
    const _akSynth = function () {
      try {
        const t0 = ctx.currentTime;
        const len = Math.floor(ctx.sampleRate * 0.13);
        const nb = ctx.createBuffer(1, len, ctx.sampleRate);
        const ch = nb.getChannelData(0);
        for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.65);
        const src = ctx.createBufferSource(); src.buffer = nb;
        const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.setValueAtTime(1180, t0); bp.Q.value = 0.85;
        const g = ctx.createGain(); g.gain.setValueAtTime(0.82 * volScale, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.13);
        src.connect(bp); bp.connect(g); g.connect(typeof sfxBus !== "undefined" && sfxBus ? sfxBus : ctx.destination);
        src.start(t0); src.stop(t0 + 0.14);
        const sub = ctx.createOscillator(); sub.type = "sine";
        sub.frequency.setValueAtTime(185, t0); sub.frequency.exponentialRampToValueAtTime(52, t0 + 0.08);
        const sg = ctx.createGain(); sg.gain.setValueAtTime(0.55 * volScale, t0); sg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.09);
        sub.connect(sg); sg.connect(typeof sfxBus !== "undefined" && sfxBus ? sfxBus : ctx.destination);
        sub.start(t0); sub.stop(t0 + 0.10);
      } catch (_) {}
    };
    if (_akb64) {
      try {
        window._jchFallbackAudioCache = window._jchFallbackAudioCache || {};
        if (!window._jchFallbackAudioCache.ak) {
          const uri = (typeof window.resolveAssetUrl === "function") ? window.resolveAssetUrl("assets/audio/ak_fire.mp3") : "assets/audio/ak_fire.mp3";
          window._jchFallbackAudioCache.ak = new Audio(uri);
        }
        const a = window._jchFallbackAudioCache.ak;
        a.volume = Math.max(0.05, Math.min(1, volScale * 0.88));
        a.currentTime = 0;
        const p = a.play();
        if (p && typeof p.catch === "function") p.catch(_akSynth);
        return;
      } catch (_) {}
    }
    if (_akBuf) return;
    _akSynth();
    const akUrl = (window.JCH_AUDIO && window.JCH_AUDIO.AK_FIRE_B64) || AK_FIRE_B64;
    if (!akUrl || typeof window.jchFetchAndDecodeAudio !== "function") return;
    window.jchFetchAndDecodeAudio(akUrl, ctx, b => {
      window._jchAkFireBuf = b;
      fireBuf(b);
    }, () => {});
  };
  ensureAkFireBuf(); document.addEventListener("pointerdown", () => ensureAkFireBuf(), { once: true });

  // ══ v0.0.27 Helpers: Total Inbox Safeguard Modal, Accomplishments Tile, Dynamic INCOMPLETE/COMPLETE, CRT Controls, 007 Toast Swap ══
  // Item 12: Swap any "Jarvis Hub" / "J.A.R.V.I.S." toast text to "Q-WATCH" while 007 theme is active


  // Item 7: Dynamic MISSION STATUS: INCOMPLETE <-> COMPLETE based on open tasks count
  window.syncMissionStatusText = function () {
    const openCount = (typeof openItems !== "undefined" && Array.isArray(openItems))
      ? openItems.filter(i => !i.done).length
      : 0;
    const isComplete = openCount === 0;
    document.querySelectorAll(".qw-pulse-inc").forEach(el => {
      el.textContent = isComplete ? "COMPLETE" : "INCOMPLETE";
      el.style.color = isComplete ? "#7bff94" : "";
    });
  };

  window.syncMissionStatusText();

  // Items 1 & 2: openDetail handlers for "total-inbox-safeguard" and "accomplishments"


  // Items 4 & 5: Settings sliders & direction controls for Inner Watch CRT + Outer CRT
  const _inSpd = document.getElementById("innerCrtSpeedSlider");
  const _inSpdVal = document.getElementById("innerCrtSpeedVal");
  if (_inSpd) {
    _inSpd.addEventListener("input", () => {
      const pct = Number(_inSpd.value) || 100;
      const mult = pct / 100;
      const dur = Math.max(1.2, 5.6 / mult);
      document.documentElement.style.setProperty("--inner-crt-dur", dur.toFixed(2) + "s");
      if (_inSpdVal) _inSpdVal.textContent = mult.toFixed(1) + "×";
    });
  }
  const _outSpd = document.getElementById("outerCrtSpeedSlider");
  const _outSpdVal = document.getElementById("outerCrtSpeedVal");
  if (_outSpd) {
    _outSpd.addEventListener("input", () => {
      const pct = Number(_outSpd.value) || 100;
      const mult = pct / 100;
      const dur = Math.max(1.5, 6.5 / mult);
      document.documentElement.style.setProperty("--outer-crt-dur", dur.toFixed(2) + "s");
      if (_outSpdVal) _outSpdVal.textContent = mult.toFixed(1) + "×";
    });
  }
// ══ v0.0.28: Independent Outer/Inner Distortion Toggles + Clickable Fast Food Chain Tiles & Showcase ══
  const STORAGE_KEY_OUTER_DISTORT = "jch_outer_distort_v28";
  const STORAGE_KEY_INNER_DISTORT = "jch_inner_distort_v28";
  let outerDistortOn = localStorage.getItem(STORAGE_KEY_OUTER_DISTORT) !== "0";
  let innerDistortOn = localStorage.getItem(STORAGE_KEY_INNER_DISTORT) !== "0";

  function applyDistortToggles() {
    document.body.classList.toggle("outer-distort-off", !outerDistortOn);
    document.body.classList.toggle("inner-distort-off", !innerDistortOn);
    const ot = document.getElementById("settingsOuterDistortToggle");
    const it = document.getElementById("settingsInnerDistortToggle");
    if (ot) ot.checked = outerDistortOn;
    if (it) it.checked = innerDistortOn;
  }
  applyDistortToggles();

  const _otEl = document.getElementById("settingsOuterDistortToggle");
  if (_otEl) _otEl.addEventListener("change", (e) => {
    outerDistortOn = !!e.target.checked;
    localStorage.setItem(STORAGE_KEY_OUTER_DISTORT, outerDistortOn ? "1" : "0");
    applyDistortToggles();
    showToast(outerDistortOn ? "OUTER DISTORTION ON" : "OUTER DISTORTION OFF");
  });
  const _itEl = document.getElementById("settingsInnerDistortToggle");
  if (_itEl) _itEl.addEventListener("change", (e) => {
    innerDistortOn = !!e.target.checked;
    localStorage.setItem(STORAGE_KEY_INNER_DISTORT, innerDistortOn ? "1" : "0");
    applyDistortToggles();
    showToast(innerDistortOn ? "WATCH FUZZ ON" : "WATCH FUZZ OFF");
  });

  // Migrate any stale cached ffCollabs that still say "While supplies last"
  if (typeof ffCollabs !== "undefined" && Array.isArray(ffCollabs)) {
    let migrated = false;
    ffCollabs.forEach(c => {
      if (c && typeof c.dates === "string" && /while supplies last/i.test(c.dates)) {
        c.dates = c.dates.replace(/while supplies last/gi, "Est. end date TBD (next drop check Mondays)");
        migrated = true;
      }
    });
    if (migrated && typeof saveJSON === "function") saveJSON(STORAGE_KEY_COLLABS, ffCollabs);
  }

  // Verified 2026 Chain Showcase Registry (active toys/boxes/merch + real preview photo + previous 2026 collabs)


  // ══ v0.0.29: Q Watch Settings + Agent 007 UI + Transmission Uplinks Computer Tapping ══
  // Mirror toggles & sliders between new dedicated tiles and existing controls
  function bindMirrorCheck(aId, bId) {
    const a = document.getElementById(aId), b = document.getElementById(bId);
    if (!a || !b) return;
    a.checked = b.checked;
    a.addEventListener("change", () => { b.checked = a.checked; b.dispatchEvent(new Event("change")); });
    b.addEventListener("change", () => { a.checked = b.checked; });
  }
  function bindMirrorRange(aId, bId, valId, fmt) {
    const a = document.getElementById(aId), b = document.getElementById(bId), v = document.getElementById(valId);
    if (!a || !b) return;
    a.value = b.value;
    if (v) v.textContent = fmt(Number(a.value));
    a.addEventListener("input", () => {
      b.value = a.value;
      if (v) v.textContent = fmt(Number(a.value));
      b.dispatchEvent(new Event("input"));
    });
  }
  bindMirrorCheck("qwSubInnerDistortToggle", "settingsInnerDistortToggle");
  bindMirrorCheck("ui007OuterDistortToggle", "settingsOuterDistortToggle");
  bindMirrorRange("qwSubInnerSpeed", "innerCrtSpeedSlider", "qwSubInnerSpeedVal", x => (x/100).toFixed(1) + "×");
  bindMirrorRange("ui007OuterSpeed", "outerCrtSpeedSlider", "ui007OuterSpeedVal", x => (x/100).toFixed(1) + "×");
  bindMirrorRange("qwSubSpinSpeed", "pp7SpeedSlider", "qwSubSpinSpeedVal", x => (x/100).toFixed(1) + "×");
  bindMirrorRange("qwSubScale", "pp7SizeSlider", "qwSubScaleVal", x => (x/100).toFixed(1) + "×");

  // Extend Up / Down / Dual / OFF mode handling for BOTH Inner Watch and Outer 007 UI
  document.addEventListener("click", (e) => {
    const inBtn = e.target.closest("[data-inner-crt-dir]");
    if (inBtn) {
      const d = inBtn.dataset.innerCrtDir;
      document.body.classList.remove("inner-crt-down", "inner-crt-dual", "inner-crt-off");
      if (d === "down") document.body.classList.add("inner-crt-down");
      else if (d === "dual") document.body.classList.add("inner-crt-dual");
      else if (d === "off") document.body.classList.add("inner-crt-off");
      document.querySelectorAll("[data-inner-crt-dir]").forEach(b => b.classList.toggle("active", b.dataset.innerCrtDir === d));
      return;
    }
    const outBtn = e.target.closest("[data-outer-crt-dir]");
    if (outBtn) {
      const d = outBtn.dataset.outerCrtDir;
      document.body.classList.remove("outer-crt-up", "outer-crt-dual", "outer-crt-off");
      if (d === "up") document.body.classList.add("outer-crt-up");
      else if (d === "dual") document.body.classList.add("outer-crt-dual");
      else if (d === "off") document.body.classList.add("outer-crt-off");
      document.querySelectorAll("[data-outer-crt-dir]").forEach(b => b.classList.toggle("active", b.dataset.outerCrtDir === d));
    }
  });

  // Items 5 & 6: Transmission Uplinks Computer Tapping (Web Audio telemetry chirp + Interval + Every 3rd Time Twice!)
  const STORAGE_KEY_UPLINK_NOISE = "jch_uplink_noise_v29";
  let uplinkNoiseCfg = { enabled: true, intervalSec: 5, doubleEvery3rd: true };
  try {
    const savedUn = localStorage.getItem(STORAGE_KEY_UPLINK_NOISE);
    if (savedUn) uplinkNoiseCfg = Object.assign(uplinkNoiseCfg, JSON.parse(savedUn));
  } catch (_) {}
  window._jchUplinkTickCount = 0;
  window._jchUplinkTimer = null;

  // v0.0.46: Replaced synthesized chirp with M4VRIK's uploaded Key board tapping.m4a (trimmed 1.019s mono MP3)
  /* v0.2.56: uplink tap clip loaded exclusively from window.JCH_AUDIO.keyboard_tapping */
  let _uplinkTapBuf = null;
  let _uplinkTapLoading = false;
  function loadUplinkTapBuffer() {
    if (!_uplinkTapBuf && window._jchKeyboardTapBuf) { _uplinkTapBuf = window._jchKeyboardTapBuf; return; }
    if (_uplinkTapBuf || _uplinkTapLoading) return;
    const ctx = (typeof ensureAudioContext === "function") ? ensureAudioContext() : null;
    const _utSrc = (window.JCH_AUDIO && window.JCH_AUDIO.keyboard_tapping) || "";
    if (!ctx || !_utSrc || typeof window.jchFetchAndDecodeAudio !== "function") return;
    _uplinkTapLoading = true;
    window.jchFetchAndDecodeAudio(_utSrc, ctx, buf => {
      _uplinkTapBuf = buf;
      _uplinkTapLoading = false;
    }, () => { _uplinkTapLoading = false; });
  }
  window._jchUplinkTapTimeouts = [];
  window._jchUplinkActiveNodes = [];
  window._jchUplinkActiveAudios = [];

  window._jchIsTransmissionUplinksOpen = function () {
    const dm = document.getElementById("detailModal");
    if (!dm || !dm.classList.contains("open")) return false;
    const dt = document.getElementById("detailTitle");
    const dg = document.getElementById("detailTag");
    const txt = ((dt && dt.textContent) ? dt.textContent : "") + " " + ((dg && dg.textContent) ? dg.textContent : "");
    return txt.toLowerCase().indexOf("uplink") !== -1;
  };

  window.stopUplinkNoiseLoop = function () {
    if (window._jchUplinkTimer) {
      clearInterval(window._jchUplinkTimer);
      window._jchUplinkTimer = null;
    }
    if (Array.isArray(window._jchUplinkTapTimeouts)) {
      while (window._jchUplinkTapTimeouts.length) {
        clearTimeout(window._jchUplinkTapTimeouts.pop());
      }
    }
    if (Array.isArray(window._jchUplinkActiveNodes)) {
      while (window._jchUplinkActiveNodes.length) {
        const n = window._jchUplinkActiveNodes.pop();
        try { if (n && n.stop) n.stop(0); } catch (_) {}
        try { if (n && n.disconnect) n.disconnect(); } catch (_) {}
      }
    }
    if (Array.isArray(window._jchUplinkActiveAudios)) {
      while (window._jchUplinkActiveAudios.length) {
        const a = window._jchUplinkActiveAudios.pop();
        try { if (a) { a.pause(); a.currentTime = 0; } } catch (_) {}
      }
    }
  };
  function stopUplinkNoiseLoop() { return window.stopUplinkNoiseLoop(); }

  window.playUplinkTapSound = function (isDouble) {
    if (!uplinkNoiseCfg.enabled) return 0;
    if (!window._jchIsTransmissionUplinksOpen()) {
      window.stopUplinkNoiseLoop();
      return 0;
    }
    const playOne = (delayMs) => {
      const tid = setTimeout(() => {
        if (!window._jchIsTransmissionUplinksOpen() || !uplinkNoiseCfg.enabled) {
          window.stopUplinkNoiseLoop();
          return;
        }
        try {
          const ctx = (typeof ensureAudioContext === "function") ? ensureAudioContext() : null;
          if (ctx && ctx.state === "suspended" && ctx.resume) { try { ctx.resume(); } catch (_) {} }
          const _ktBuf = window._jchKeyboardTapBuf || _uplinkTapBuf;
          if (_ktBuf && !_uplinkTapBuf) _uplinkTapBuf = _ktBuf;
          const _sfxVol = (typeof audioPrefs !== "undefined" && audioPrefs) ? (audioPrefs.sfx === false ? 0 : Math.max(0.05, Math.min(1, Number(audioPrefs.volume) || 0.78))) : 0.78;
          if (_sfxVol <= 0) return;
          if (ctx && _ktBuf) {
            const _tStart = ctx.currentTime || 0;
            const _dest = (typeof sfxBus !== "undefined" && sfxBus) ? sfxBus : ctx.destination;
            const _schedNode = (offsetSec) => {
              const node = ctx.createBufferSource();
              node.buffer = _ktBuf;
              const g = ctx.createGain();
              g.gain.value = _sfxVol;
              node.connect(g);
              g.connect(_dest);
              window._jchUplinkActiveNodes.push(node);
              node.onended = () => {
                const idx = window._jchUplinkActiveNodes.indexOf(node);
                if (idx !== -1) window._jchUplinkActiveNodes.splice(idx, 1);
              };
              node.start(_tStart + offsetSec);
            };
            _schedNode(0);
            if (isDouble) {
              _schedNode((_ktBuf.duration || 0.35) + 0.08);
            }
            return;
          }
          if (typeof loadUplinkTapBuffer === "function") loadUplinkTapBuffer();
        } catch (_) {}
      }, delayMs);
      window._jchUplinkTapTimeouts.push(tid);
    };
    playOne(0);
    if (isDouble) {
      return 2;
    }
    return 1;
  };

  window._jchTriggerUplinkNoiseTick = function () {
    if (!window._jchIsTransmissionUplinksOpen() || !uplinkNoiseCfg.enabled) {
      window.stopUplinkNoiseLoop();
      return 0;
    }
    window._jchUplinkTickCount++;
    const isThird = uplinkNoiseCfg.doubleEvery3rd && (window._jchUplinkTickCount % 3 === 0);
    return window.playUplinkTapSound(isThird);
  };

  window.startUplinkNoiseLoop = startUplinkNoiseLoop;
  function startUplinkNoiseLoop() {
    window.stopUplinkNoiseLoop();
    if (!uplinkNoiseCfg.enabled || !window._jchIsTransmissionUplinksOpen()) return;
    const ms = Math.max(2000, (Number(uplinkNoiseCfg.intervalSec) || 5) * 1000);
    window._jchUplinkTimer = setInterval(() => window._jchTriggerUplinkNoiseTick(), ms);
  }

  // Stop immediately on modal close, back button, backdrop tap, Escape, tab switch, or theme switch
  document.addEventListener("click", (e) => {
    const t = e.target;
    if (!t) return;
    if (t.id === "detailModal" || (t.closest && t.closest("#closeModalBtn, #backToCollabsBtn, [data-tab], [data-hub-theme-pick]"))) {
      window.stopUplinkNoiseLoop();
    }
  }, true);

  const _unToggle = document.getElementById("settingsUplinkNoiseToggle");
  const _unInt = document.getElementById("uplinkNoiseIntervalSlider");
  const _unIntVal = document.getElementById("uplinkNoiseIntervalVal");
  const _unDbl = document.getElementById("settingsUplinkDouble3Toggle");
  if (_unToggle) {
    _unToggle.checked = !!uplinkNoiseCfg.enabled;
    _unToggle.addEventListener("change", () => {
      uplinkNoiseCfg.enabled = !!_unToggle.checked;
      try { localStorage.setItem(STORAGE_KEY_UPLINK_NOISE, JSON.stringify(uplinkNoiseCfg)); } catch (_) {}
      showToast(uplinkNoiseCfg.enabled ? "UPLINK PINGS ON" : "UPLINK PINGS OFF");
    });
  }
  if (_unInt) {
    _unInt.value = String(uplinkNoiseCfg.intervalSec || 5);
    if (_unIntVal) _unIntVal.textContent = _unInt.value + "s";
    _unInt.addEventListener("input", () => {
      uplinkNoiseCfg.intervalSec = Number(_unInt.value) || 5;
      if (_unIntVal) _unIntVal.textContent = uplinkNoiseCfg.intervalSec + "s";
      try { localStorage.setItem(STORAGE_KEY_UPLINK_NOISE, JSON.stringify(uplinkNoiseCfg)); } catch (_) {}
      if (typeof startUplinkNoiseLoop === "function" && window._jchIsTransmissionUplinksOpen()) startUplinkNoiseLoop();
    });
  }
  if (_unDbl) {
    _unDbl.checked = !!uplinkNoiseCfg.doubleEvery3rd;
    _unDbl.addEventListener("change", () => {
      uplinkNoiseCfg.doubleEvery3rd = !!_unDbl.checked;
      try { localStorage.setItem(STORAGE_KEY_UPLINK_NOISE, JSON.stringify(uplinkNoiseCfg)); } catch (_) {}
    });
  }

  // Start/stop computer noises automatically when Transmission Uplinks opens/closes



  // v0.2.83 BETA: Expose core helpers & initialize extracted collabs.js / qwatch-ui.js modules
  window.escapeHTML = escapeHTML;
  window.showToast = showToast;
  window.openDetail = (typeof openDetail === "function") ? openDetail : window.openDetail;
  if (typeof window._jchAttachCollabsCore === "function") {
    window._jchAttachCollabsCore({
      ffCollabs,
      escapeHTML,
      saveJSON,
      STORAGE_KEY_COLLABS,
      openDetail: function () { return (typeof window.openDetail === "function") ? window.openDetail.apply(window, arguments) : undefined; },
      showToast
    });
  }
  if (typeof window._jchAttachQwatchCore === "function") {
    window._jchAttachQwatchCore({
      get: {
        activeGunIdx: () => (typeof activeGunIdx === "number" ? activeGunIdx : 0),
        pp7Yaw: () => (typeof pp7Yaw === "number" ? pp7Yaw : 0),
        pp7Vel: () => (typeof pp7Vel === "number" ? pp7Vel : 0),
        pp7Recoil: () => (typeof pp7Recoil === "number" ? pp7Recoil : 0),
        pp7AmmoMag: () => (typeof pp7AmmoMag === "number" ? pp7AmmoMag : 0),
        pp7AmmoRes: () => (typeof pp7AmmoRes === "number" ? pp7AmmoRes : 0),
        pp7Dragging: () => (typeof pp7Dragging === "boolean" ? pp7Dragging : false),
        pp7LastX: () => (typeof pp7LastX === "number" ? pp7LastX : 0),
        pp7Cfg: () => (typeof pp7Cfg !== "undefined" ? pp7Cfg : {}),
        audioPrefs: () => (typeof audioPrefs !== "undefined" ? audioPrefs : {}),
        hubThemeMode: () => (typeof hubThemeMode !== "undefined" ? hubThemeMode : "jarvis"),
        crtEnabled: () => (typeof crtEnabled !== "undefined" ? crtEnabled : false),
      },
      set: {
        activeGunIdx: (v) => { try { activeGunIdx = v; } catch (_) {} window._jchActiveGunIdx = v; },
        pp7Yaw: (v) => { try { pp7Yaw = v; } catch (_) {} },
        pp7Vel: (v) => { try { pp7Vel = v; } catch (_) {} },
        pp7Recoil: (v) => { try { pp7Recoil = v; } catch (_) {} },
        pp7AmmoMag: (v) => { try { pp7AmmoMag = v; } catch (_) {} },
        pp7AmmoRes: (v) => { try { pp7AmmoRes = v; } catch (_) {} },
        pp7Dragging: (v) => { try { pp7Dragging = !!v; } catch (_) {} },
        pp7LastX: (v) => { try { pp7LastX = Number(v) || 0; } catch (_) {} },
      },
      escapeHTML,
      showToast,
      openDetail: function () { return (typeof window.openDetail === "function") ? window.openDetail.apply(window, arguments) : undefined; },
      ensureAudioContext: function () { return (typeof ensureAudioContext === "function") ? ensureAudioContext() : null; },
      playSfx: function () { return (typeof playSfx === "function") ? playSfx.apply(null, arguments) : undefined; },
      playGunReload: function () { return (typeof window.playGunReload === "function") ? window.playGunReload.apply(window, arguments) : undefined; },
      playPp7Shot: function () { return (typeof window.playPp7Shot === "function") ? window.playPp7Shot.apply(window, arguments) : undefined; },
      playAkFireShot: function () { return (typeof window.playAkFireShot === "function") ? window.playAkFireShot.apply(window, arguments) : undefined; },
      playWatchStaticBurst: function () { return (typeof playWatchStaticBurst === "function") ? playWatchStaticBurst.apply(null, arguments) : undefined; },
      playWatchStaticFull: function () { return (typeof playWatchStaticFull === "function") ? playWatchStaticFull.apply(null, arguments) : undefined; },
      renderPp73D: function () { return (typeof renderPp73D === "function") ? renderPp73D() : undefined; },
      renderOverviewDeck: function () { return (typeof renderOverviewDeck === "function") ? renderOverviewDeck() : undefined; },
      applyHubThemeVisuals: function () { return (typeof applyHubThemeVisuals === "function") ? applyHubThemeVisuals.apply(null, arguments) : undefined; },
      applyCrtSetting: function () { return (typeof applyCrtSetting === "function") ? applyCrtSetting.apply(null, arguments) : undefined; },
      saveJSON,
      STORAGE_KEY_AUDIO,
      STORAGE_KEY_CRT,
      openItems: (typeof openItems !== "undefined" ? openItems : (window.openItems || [])),
      deadlines: (typeof deadlines !== "undefined" ? deadlines : (window.deadlines || [])),
      readyApps: (typeof readyApps !== "undefined" ? readyApps : (window.readyApps || [])),
      GUN_SPECS: (typeof GUN_SPECS !== "undefined" ? GUN_SPECS : (window.GUN_SPECS || [])),
      AMMO_SVGS: (typeof AMMO_SVGS !== "undefined" ? AMMO_SVGS : (window.AMMO_SVGS || {}))
    });
  }
})();

// Module: core
(function(){
  const lb = document.getElementById("ffImgLightbox");
  const lbImg = document.getElementById("ffLbImg");
  const lbTitle = document.getElementById("ffLbTitle");
  const lbSub = document.getElementById("ffLbSub");
  const lbBadge = document.getElementById("ffLbBadge");
  const lbClose = document.getElementById("ffLbCloseBtn");
  if (!lb) return;

  window._jchOpenLightbox = function(srcUrl, title, badge, sub, desc) {
    if (!srcUrl) return;
    lbImg.src = srcUrl;
    lbImg.alt = title || "Preview";
    lbTitle.textContent = title || "";
    lbSub.textContent = sub || "";
    const lbDesc = document.getElementById("ffLbDesc");
    if (lbDesc) {
      const txt = desc || title || "";
      lbDesc.textContent = txt;
      lbDesc.style.display = txt ? "block" : "none";
    }
    if (badge) {
      lbBadge.textContent = badge;
      lbBadge.style.display = "inline-block";
      lbBadge.className = "ff-lb-badge" + (String(badge).toUpperCase().indexOf("HOLO") !== -1 ? " is-holo" : "");
    } else {
      lbBadge.style.display = "none";
    }
    lb.classList.add("is-open");
  
    const _lbW = document.getElementById("ffLbImgWrap");
    if (_lbW) _lbW.classList.toggle("holo-confetti", String(badge || "").toUpperCase() === "HOLO");
  };

  window._jchCloseLightbox = function() {
    const _lbFs = document.getElementById("ffImgLightbox");
    if (_lbFs) _lbFs.classList.remove("is-fullscreen");
    lb.classList.remove("is-open");
    lbImg.src = "";
  };

  if (lbClose) lbClose.addEventListener("click", (e) => {
    e.stopPropagation();
    window._jchCloseLightbox();
  });

  lb.addEventListener("click", (e) => {
    if (e.target === lb) window._jchCloseLightbox();
  });
// Capture phase so tapping any expandable thumbnail or banner zooms instead of toggling NEED/OWNED/SKIP
  document.addEventListener("click", (e) => {
    const img = e.target && e.target.closest ? e.target.closest("img.ff-zoomable") : null;
    if (!img) return;
    e.stopPropagation();
    e.preventDefault();
    const s = img.getAttribute("src") || img.src || "";
    window._jchOpenLightbox(
      s,
      img.getAttribute("data-lb-title") || img.getAttribute("alt") || "",
      img.getAttribute("data-lb-badge") || "",
      img.getAttribute("data-lb-sub") || "",
      img.getAttribute("data-lb-desc") || img.getAttribute("data-lb-title") || ""
    );
  }, true);
})();

// Module: core
(function(){
  // === v0.0.46: Persistent Q-Watch & Outer CRT Scan Settings (Fixes Dual CRT not saving!) ===
  const KEY_IN_DIR  = "jch_inner_crt_dir_v32";
  const KEY_OUT_DIR = "jch_outer_crt_dir_v32";
  const KEY_IN_SPD  = "jch_inner_crt_spd_v32";
  const KEY_OUT_SPD = "jch_outer_crt_spd_v32";

  function applyInnerDir(d, persist) {
    const val = (d === "down" || d === "dual" || d === "off") ? d : "up";
    document.body.classList.remove("inner-crt-down", "inner-crt-dual", "inner-crt-off");
    if (val === "down") document.body.classList.add("inner-crt-down");
    else if (val === "dual") document.body.classList.add("inner-crt-dual");
    else if (val === "off") document.body.classList.add("inner-crt-off");
    document.querySelectorAll("[data-inner-crt-dir]").forEach(b => {
      b.classList.toggle("active", b.dataset.innerCrtDir === val);
    });
    if (persist) {
      try { localStorage.setItem(KEY_IN_DIR, val); } catch (_) {}
    }
  }
  function applyOuterDir(d, persist) {
    const val = (d === "up" || d === "dual" || d === "off") ? d : "down";
    document.body.classList.remove("outer-crt-up", "outer-crt-dual", "outer-crt-off");
    if (val === "up") document.body.classList.add("outer-crt-up");
    else if (val === "dual") document.body.classList.add("outer-crt-dual");
    else if (val === "off") document.body.classList.add("outer-crt-off");
    document.querySelectorAll("[data-outer-crt-dir]").forEach(b => {
      b.classList.toggle("active", b.dataset.outerCrtDir === val);
    });
    if (persist) {
      try { localStorage.setItem(KEY_OUT_DIR, val); } catch (_) {}
    }
  }
  function applyInnerSpd(pct, persist) {
    const v = Math.max(20, Math.min(300, Number(pct) || 100));
    const dur = (5.6 / (v / 100)).toFixed(2) + "s";
    document.documentElement.style.setProperty("--inner-crt-dur", dur);
    ["qwSubInnerSpeed", "innerCrtSpeedSlider", "qwP4CrtSpdRange"].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = String(v);
    });
    ["qwSubInnerSpeedVal", "innerCrtSpeedVal"].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = (v / 100).toFixed(1) + "×";
    });
    if (persist) {
      try { localStorage.setItem(KEY_IN_SPD, String(v)); } catch (_) {}
    }
  }
  function applyOuterSpd(pct, persist) {
    const v = Math.max(20, Math.min(300, Number(pct) || 100));
    const dur = (6.5 / (v / 100)).toFixed(2) + "s";
    document.documentElement.style.setProperty("--outer-crt-dur", dur);
    ["ui007OuterSpeed", "outerCrtSpeedSlider"].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = String(v);
    });
    ["ui007OuterSpeedVal", "outerCrtSpeedVal"].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = (v / 100).toFixed(1) + "×";
    });
    if (persist) {
      try { localStorage.setItem(KEY_OUT_SPD, String(v)); } catch (_) {}
    }
  }

  window._jchApplyCrtPersisted = function() {
    try {
      const idir = localStorage.getItem(KEY_IN_DIR);
      const odir = localStorage.getItem(KEY_OUT_DIR);
      const ispd = localStorage.getItem(KEY_IN_SPD);
      const ospd = localStorage.getItem(KEY_OUT_SPD);
      if (idir) applyInnerDir(idir, false);
      if (odir) applyOuterDir(odir, false);
      if (ispd) applyInnerSpd(ispd, false);
      if (ospd) applyOuterSpd(ospd, false);
    } catch (_) {}
  };

  // Restore immediately on load
  window._jchApplyCrtPersisted();

  // Save on every CRT mode click (both outer Settings & Page 4 Q Watch Settings)
  document.addEventListener("click", (e) => {
    const ib = e.target && e.target.closest ? e.target.closest("[data-inner-crt-dir]") : null;
    if (ib) { applyInnerDir(ib.dataset.innerCrtDir, true); return; }
    const ob = e.target && e.target.closest ? e.target.closest("[data-outer-crt-dir]") : null;
    if (ob) { applyOuterDir(ob.dataset.outerCrtDir, true); return; }
  });
  document.addEventListener("input", (e) => {
    const t = e.target;
    if (!t || !t.id) return;
    if (t.id === "qwSubInnerSpeed" || t.id === "innerCrtSpeedSlider" || t.id === "qwP4CrtSpdRange") applyInnerSpd(t.value, true);
    if (t.id === "ui007OuterSpeed" || t.id === "outerCrtSpeedSlider") applyOuterSpd(t.value, true);
  });

  // v0.2.83 BETA Section 2: Dead legacy screen-1 silhouette renderer removed

  // Initial sync after main script finishes
  setTimeout(() => {
    window._jchApplyCrtPersisted();
  }, 120);
})();

// Module: core
(function(){
  // === v0.0.46: 2-Stage Lightbox Zoom Toggle (Stage 1: large + desc -> Stage 2: 98vw x 94dvh true fullscreen!) ===
  const lb = document.getElementById("ffImgLightbox");
  const lbImg = document.getElementById("ffLbImg");
  if (lb && lbImg) {
    lbImg.addEventListener("click", (e) => {
      e.stopPropagation();
      lb.classList.toggle("is-fullscreen");
    });

  }

})();

// Module: core
(function(){
  // v0.0.57: Legacy [data-toggle-cat] listener removed (owned solely by Pattern A folderPath)
})();

// Module: core
(function(){
})();

// Module: core
(function(){
  // === v0.0.46: Unify the 6 hub tiles into a single strictly symmetrical grid (2x3 mobile / 3x2 desktop) ===
  function unifySixHubTiles() {
    const layout = document.getElementById("qwatchHubLayout");
    if (!layout) return;
    if (layout.querySelector(".qw-6tile-grid")) return;
    const tiles = Array.from(layout.querySelectorAll(".qw-side-col .qw-side-tile"));
    if (tiles.length === 0) return;
    const grid = document.createElement("div");
    grid.className = "qw-6tile-grid";
    grid.setAttribute("aria-label", "Command Hub Quick Tiles");
    tiles.forEach(t => grid.appendChild(t));
    layout.appendChild(grid);
  }
  unifySixHubTiles();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", unifySixHubTiles);
  }

  // Replaced in v0.0.53 by single-source-of-truth Pattern A folderPath navigator
})();


// Module: jch-nav-layout-v46
(function () {
  "use strict";
  function _playBackChime() {
    try {
      if (document.body && document.body.classList && document.body.classList.contains("theme-007")) {
        if (typeof playSfx === "function") { playSfx("back"); return; }
      }
      if (typeof playSfx === "function") playSfx("tick");
    } catch (_) {}
  }

  function _syncNavBars() {
    const db = document.getElementById("detailBody");
    if (!db) return;

    // Sticky top folder navigation bar is owned solely by Pattern A folderPath renderer

    // v0.0.57: Removed duplicate .jch-nav-bottom-bar / .jch-back-to-hub injection
    const staleBottom = db.querySelector(":scope > .jch-nav-bottom-bar");
    if (staleBottom && staleBottom.parentNode) staleBottom.parentNode.removeChild(staleBottom);
  }

  const db = document.getElementById("detailBody");
  if (db) {
    let _navSyncQueued = false;
    const mo = new MutationObserver(function () {
      if (_navSyncQueued) return;
      _navSyncQueued = true;
      requestAnimationFrame(function () {
        _navSyncQueued = false;
        _syncNavBars();
      });
    });
    mo.observe(db, { childList: true, subtree: false });
  }
  window._jchSyncNavBarsV46 = _syncNavBars;
})();

// Module: jch-v47-core
(function () {
  "use strict";
  const APP_VERSION = (typeof window.JCH_APP_VERSION === "string" && window.JCH_APP_VERSION) ? window.JCH_APP_VERSION : "v0.2.83 BETA";
  window.APP_VERSION = APP_VERSION;

  function _applyAppVersion() {
    const _ver = (typeof window.JCH_APP_VERSION === "string" && window.JCH_APP_VERSION) ? window.JCH_APP_VERSION : APP_VERSION;
    const _is007 = (typeof document !== "undefined" && document.body && document.body.classList && document.body.classList.contains("theme-007")) || (typeof document !== "undefined" && document.documentElement && document.documentElement.classList && document.documentElement.classList.contains("init-007"));
    const _bootBadgeText = (_is007 ? "Q-WATCH · " : "M4VRIK UI · ") + _ver;
    document.querySelectorAll("[data-app-version]").forEach(function (el) {
      if (el && el.classList && el.classList.contains("boot-version-tag")) el.textContent = _bootBadgeText;
      else el.textContent = _ver;
    });
  }
  _applyAppVersion();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", _applyAppVersion);
  }
  window._applyAppVersion = _applyAppVersion;

  // Top-right ← Back owned solely by Pattern A folderPath controller
})();

// Module: jch-v49-core
(function () {
  "use strict";

  // ITEM 4: Long-press (~350ms) drag & swap on the 6 top hub tiles (persisted in localStorage)
    // v0.2.83 BETA: Duplicate _initLongPressSwap removed (canonical controller below)

  function _bootV49() {
    // v0.2.56: Removed #jchIncubatorInTasks from #view-open
  }
  _bootV49();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", _bootV49);
  }
})();


/* === v0.2.83 BETA: Clickable 201+ Total Inbox Safeguard Card inside Gmail & Inbox === */
(function () {
  "use strict";
  const resetFolders = function () { if (typeof window.resetFolders === "function") return window.resetFolders(); };
  // ══ v0.2.83 BETA: Single Canonical openDetail(kind, id) — All 26 Detail Modal Kinds ══
  const detailTag = document.getElementById("detailTag");
  const detailTitle = document.getElementById("detailTitle");
  const detailBody = document.getElementById("detailBody");
  const detailModal = document.getElementById("detailModal");
  const detailFoot = document.getElementById("detailFoot");
  const escapeHTML = window.escapeHTML || (s => String(s == null ? "" : s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"));
    function _odStep0(kind, id, _next) {

    if (kind === "contact-detail") {
      window._jchLastContactId = id;
      let _cts0 = (typeof contactsList !== "undefined" && Array.isArray(contactsList)) ? contactsList : null;
      if (!_cts0) { try { const _rc = localStorage.getItem("jarvis_command_hub_contacts_v1"); _cts0 = _rc ? JSON.parse(_rc) : null; } catch (_e) {} }
      if (!Array.isArray(_cts0)) _cts0 = Array.isArray(window.DEFAULT_CONTACTS) ? window.DEFAULT_CONTACTS : [];
      const c = _cts0.find(x => x.id === id);
      if (!c) return;
      const bio = (typeof getContactBioSummary === "function") ? getContactBioSummary(c) : { state: "ACTIVE", activity: "ONLINE", bpm: "72 BPM", sleeping: false };
      const hasEmail = c.email && c.email.includes("@");
      const isPink = c.style === "pink", isSpidey = c.style === "spidey", isPurple = c.style === "purple";
      const ecgColor = isPink ? "#f472b6" : (isSpidey ? "#ef4444" : (isPurple ? "#c084fc" : "#00e5ff"));
      const _dt0 = (typeof detailTag !== "undefined" && detailTag) ? detailTag : document.getElementById("detailTag");
      if (_dt0) _dt0.textContent = c.group || "CONTACT";
      const _dti0 = (typeof detailTitle !== "undefined" && detailTitle) ? detailTitle : document.getElementById("detailTitle");
      if (_dti0) _dti0.textContent = c.name;
      const _dm0 = (typeof detailModal !== "undefined" && detailModal) ? detailModal : document.getElementById("detailModal");
      if (_dm0) {
        _dm0.setAttribute("data-active-kind", "contact-detail");
        _dm0.classList.add("open", "holo-flash");
        _dm0.setAttribute("aria-hidden", "false");
      }
      window._jchActiveDetailKind = "contact-detail";
      if (typeof window.startContactHeartbeatLoop === "function") window.startContactHeartbeatLoop(bio.bpmNum, bio.sleeping);
      const _pd = String(c.phone || "").replace(/[^+0-9]/g, "");
      const _hasPh = _pd.length >= 7;
      const _ring0 = c.ringColor || ecgColor;
      const _bSrc0 = c.badgeImg ? (typeof window.resolveAssetUrl === "function" ? window.resolveAssetUrl(c.badgeImg) : c.badgeImg) : "";
      const _bUrl0 = _bSrc0 ? (_bSrc0 + (_bSrc0.indexOf("data:") === 0 ? "" : "?v=0.2.83")) : "";
      const _bInner0 = _bUrl0
        ? '<img src="' + escapeHTML(_bUrl0) + '" alt="' + escapeHTML(c.name) + '" style="width:100%;height:100%;object-fit:cover;display:block;">'
        : '<span style="font-family:var(--font-mono);font-size:2rem;font-weight:700;color:#e2f5ff;">' + escapeHTML((c.name || "?").slice(0,2).toUpperCase()) + '</span>';
      const _db0 = (typeof detailBody !== "undefined" && detailBody) ? detailBody : document.getElementById("detailBody");
      if (window._jchCtInlineEditing === c.id) {
        if (!window._jchCtDraft || window._jchCtDraft.mode !== "edit-contact" || window._jchCtDraft.editId !== c.id) {
          if (typeof window._jchBuildContactDraft === "function") window._jchBuildContactDraft("edit-contact", c);
        }
        window._jchCtReturnTarget = { kind: "contact-detail", id: c.id };
        if (_db0) _db0.innerHTML = (typeof window._jchRenderContactEditorHTML === "function" && window._jchCtDraft) ? window._jchRenderContactEditorHTML(window._jchCtDraft) : "";
      } else if (_db0) {
        _db0.innerHTML =
          '<div style="display:flex;flex-direction:column;align-items:center;gap:10px;margin-bottom:14px;">' +
            '<div style="width:112px;height:112px;border-radius:50%;overflow:hidden;border:3px solid ' + escapeHTML(_ring0) + ';box-shadow:0 0 20px ' + escapeHTML(_ring0) + '77;background:#05080f;display:flex;align-items:center;justify-content:center;">' + _bInner0 + '</div>' +
          '</div>' +
          '<div class="uplink-bio-row" style="margin-bottom:14px;">' +
            '<div class="uplink-bio-meta">' +
              '<span class="uplink-bio-state" style="font-size:0.86rem;">' + escapeHTML(bio.state) + ' &bull; ' + escapeHTML(bio.activity) + '</span>' +
              '<span class="uplink-bio-bpm">' + escapeHTML(bio.bpm) + '</span>' +
            '</div>' +
            (typeof ecgSvg === "function" ? ecgSvg(_ring0, bio.sleeping, bio.durationSec, bio.delaySec) : "") +
          '</div>' +
          '<div style="display:flex; flex-direction:column; gap:10px; margin-bottom:14px;">' +
            '<div><div style="font-family:var(--font-mono); font-size:0.65rem; color:var(--muted);">PHONE</div><div style="font-size:0.95rem; color:var(--text);">' + escapeHTML(_hasPh ? c.phone : "No phone saved yet — tap Edit to add.") + '</div></div>' +
            '<div><div style="font-family:var(--font-mono); font-size:0.65rem; color:var(--muted);">EMAIL ADDRESS</div><div style="font-size:0.95rem; color:var(--text);">' + escapeHTML(hasEmail ? c.email : "No email saved yet — tap Edit to add.") + '</div></div>' +
          '</div>' +
          '<div style="display:flex; gap:8px; flex-wrap:wrap;">' +
            (_hasPh ? '<a class="btn primary sm" href="tel:' + escapeHTML(_pd) + '">Call</a><a class="btn sm" href="sms:' + escapeHTML(_pd) + '">Text</a>' : '') +
            (hasEmail ? '<button type="button" class="btn primary sm" data-copy-email="' + escapeHTML(c.email) + '" data-copy-name="' + escapeHTML(c.name) + '">Copy Email</button><a class="btn sm" href="mailto:' + escapeHTML(c.email) + '">Open Mail &#8599;</a>' : '<button type="button" class="btn sm" disabled>Copy Email</button>') +
            '<button type="button" class="btn ghost sm" id="cdEditToggleBtn" data-edit-contact="' + escapeHTML(c.id) + '">Edit</button>' +
          '</div>';
      }
      // v0.0.29: Move Back button to top-right replacing "Back to Hub" (keeps 007 phosphor green styling!)
      if (typeof detailFoot !== "undefined" && detailFoot) {
        detailFoot.innerHTML = "";
        detailFoot.style.justifyContent = "";
      }
      /* v0.2.56: contact-detail back button override removed — stepBackOneLevel() handles contact-detail -> uplinks */
      if (_dm0) _dm0.classList.add("open");
      return;
    }
    if (typeof detailFoot !== "undefined" && detailFoot) detailFoot.style.justifyContent = "";
    const _cmRest = document.getElementById("closeModalBtn");
    if (_cmRest) {
      _cmRest.innerHTML = "&larr; Back";
      _cmRest.setAttribute("aria-label", "Back");
      /* v0.2.56: single #closeModalBtn handler */
    }
    return _next(kind, id);
  
  }
  function _odStep1(kind, id, _next) {

    /* v0.2.56: removed gmail-unified & kpi-open setTab() hijacks so both open full interactive #detailModal */
    return _next(kind, id);
    // v0.0.47: Edit Top Tile / Pin Top Tile / Hide Top Tile removed from menus per M4VRIK spec
  
  }
  function _odStep2(kind, id, _next) {

    if (kind === "deadlines") {
      if (!_deadlineToastShown) _deadlineToastShown = true;
    } else {
      _deadlineToastShown = false;
    }
    return _next(kind, id);
  
  }
  function _odStep3(kind, id, _next) {

    if (kind === "total-inbox-safeguard") {
      if (detailTag) detailTag.textContent = "201+ INBOX";
      if (detailTitle) detailTitle.textContent = "Safeguarded Categories";
      const sg = document.getElementById("overviewSafeguardGrid");
      const sgCatsFallback = (typeof SAFEGUARDED_CATEGORIES !== "undefined" && Array.isArray(SAFEGUARDED_CATEGORIES)) ? SAFEGUARDED_CATEGORIES : [];
      const sgHtml = (sg && sg.innerHTML.trim()) ? sg.innerHTML : sgCatsFallback.map(function (c) {
        return '<button type="button" class="sg-tile ' + (c.variant || "green") + '" data-open-kind="safeguard" data-open-id="' + c.id + '">' +
          '<div class="sg-top"><div class="sg-title">' + (c.title || c.id) + '</div></div>' +
          '<div class="sg-sub">' + (c.sub || "") + '</div>' +
        '</button>';
      }).join("");
      if (detailBody) detailBody.innerHTML =
        '<p style="margin:0 0 12px; font-size:0.86rem; color:var(--muted);">Essential threads remain safeguarded from automated sweeps.</p>' +
        '<div class="safeguard-grid" style="display:grid;">' + sgHtml + '</div>';
      if (typeof detailFoot !== "undefined" && detailFoot) {
        detailFoot.innerHTML = '';
        detailFoot.style.display = 'none';
      }
      if (detailModal) detailModal.classList.add("open");
      if (typeof pushPageHistory === "function") pushPageHistory("detail");
      return;
    } else if (kind === "gmail-unified") {
      if (detailTag) detailTag.textContent = "GMAIL & INBOX";
      if (detailTitle) detailTitle.textContent = "Gmail Inbox";
      const savedVal = (function () { try { return localStorage.getItem("jch_email_sweep_interval_v1") || "24"; } catch (_) { return "24"; } })();
      const savedUnit = (function () { try { return localStorage.getItem("jch_email_sweep_unit_v1") || "hours"; } catch (_) { return "hours"; } })();
      if (detailBody) {
        detailBody.innerHTML =
          '<div class="gmail-top-metrics">' +
            '<div class="gmail-metric-box green" data-open-kind="total-inbox-safeguard" data-open-id="total-inbox-safeguard" role="button" tabindex="0" style="cursor:pointer;"><strong>201+</strong><span>Total Inbox</span></div>' +
            '<div class="gmail-metric-box cyan"><strong>31</strong><span>Senders Unsubscribed</span></div>' +
            '<div class="gmail-metric-box amber"><strong>7,529+</strong><span>Total Threads Deleted</span></div>' +
          '</div>' +
          '<div class="section-block" style="margin-top:12px;">' +
            '<div class="section-head"><h3 class="section-title">Command Activity (Verified Totals)</h3></div>' +
            '<div id="gmailModalCmdStatsSlot"></div>' +
          '</div>' +
          '<div class="section-block" style="margin-top:12px;">' +
            '<div class="section-head"><h3 class="section-title">Email Sweep Check Interval</h3></div>' +
            '<div class="custom-color-box" style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">' +
              '<div style="display:flex; align-items:center; gap:8px;">' +
                '<input type="number" id="emailSweepIntervalInput" min="1" max="365" value="' + savedVal + '" style="width:76px; padding:6px 8px; border-radius:8px; border:1px solid rgba(var(--accent-rgb),0.4); background:rgba(4,10,20,0.85); color:var(--text); font-family:var(--font-mono); font-size:0.85rem;">' +
                '<select id="emailSweepUnitSelect" style="padding:6px 8px; border-radius:8px; border:1px solid rgba(var(--accent-rgb),0.4); background:rgba(4,10,20,0.85); color:var(--text); font-family:var(--font-mono); font-size:0.8rem;">' +
                  '<option value="minutes"' + (savedUnit === "minutes" ? " selected" : "") + '>Minutes</option>' +
                  '<option value="hours"' + (savedUnit === "hours" ? " selected" : "") + '>Hours</option>' +
                  '<option value="days"' + (savedUnit === "days" ? " selected" : "") + '>Days</option>' +
                '</select>' +
                '<button type="button" class="btn primary sm" id="saveSweepIntervalBtn">Save</button>' +
              '</div>' +
              '<button type="button" class="btn sm" data-jump-tab="schedules">Open Gmail &amp; Inbox Tab</button>' +
            '</div>' +
          '</div>';
        if (typeof renderCommandStatsCard === "function") {
          try {
            renderCommandStatsCard();
            const srcSlot = document.getElementById("overviewCmdStatsSlot");
            const dstSlot = document.getElementById("gmailModalCmdStatsSlot");
            if (srcSlot && dstSlot) dstSlot.innerHTML = srcSlot.innerHTML;
          } catch (_) {}
        }
      }
      if (typeof detailFoot !== "undefined" && detailFoot) {
        detailFoot.innerHTML = '<button type="button" class="btn sm" data-jump-tab="schedules">Gmail &amp; Inbox Tab</button>';
      }
      if (detailModal) {
        detailModal.setAttribute("data-active-kind", "gmail-unified");
        detailModal.classList.add("open");
      }
      window._jchActiveDetailKind = "gmail-unified";
      const _svBtn = document.getElementById("saveSweepIntervalBtn");
      if (_svBtn) {
        _svBtn.onclick = function () {
          const inp = document.getElementById("emailSweepIntervalInput");
          const sel = document.getElementById("emailSweepUnitSelect");
          const v = inp ? Math.max(1, Math.min(365, parseInt(inp.value, 10) || 24)) : 24;
          const u = sel ? sel.value : "hours";
          try {
            localStorage.setItem("jch_email_sweep_interval_v1", String(v));
            localStorage.setItem("jch_email_sweep_unit_v1", u);
          } catch (_) {}
          if (typeof showToast === "function") showToast("Sweep interval saved: every " + v + " " + u);
        };
      }
      if (detailModal) {
        detailModal.querySelectorAll('[data-jump-tab="schedules"]').forEach(function (jb) {
          jb.onclick = function () {
            if (typeof closeDetail === "function") closeDetail();
            if (typeof setTab === "function") setTab("schedules", true);
          };
        });
      }
      return;
    }
    if (kind === "accomplishments") {
      if (detailTag) detailTag.textContent = "MILESTONES";
      if (detailTitle) detailTitle.textContent = "Accomplishments";
      const swHtml = (typeof sweepCardHTML === "function") ? sweepCardHTML() : '<div class="tile"><h3 class="tile-title">Gmail Deep Clean &mdash; 7,529+ Threads Cleared</h3></div>';
      if (detailBody) detailBody.innerHTML =
        '<p style="margin:0 0 12px; font-size:0.84rem; color:var(--muted);">Major completed wins live here permanently. Items older than 7 days auto-leave the bottom feed.</p>' +
        swHtml;
      if (typeof detailFoot !== "undefined" && detailFoot) {
        detailFoot.innerHTML = '<span style="font-family:var(--font-mono); font-size:0.72rem; color:var(--dim);">' + ((typeof hubThemeMode !== "undefined" && hubThemeMode === "007") ? "Saved in Q-WATCH" : "Saved in J.A.R.V.I.S. Hub") + '</span>';
      }
      if (detailModal) detailModal.classList.add("open");
      return;
    }
    return _next(kind, id);
  
  }
  function _odStep4(kind, id, _next) {

    if (kind === "collab-chain") {
      const p = window.FF_CHAIN_PROFILES.find(x => x.id === id);
      if (!p) return;
      if (detailTag) detailTag.textContent = p.badge + " COLLAB";
      if (detailTitle) detailTitle.textContent = p.chain;
      const _cats = [
        ["toys", "Toys"],
        ["cards", "Trading / Collectible Cards & Promo Packs"],
        ["boxes", "Collab Boxes / Packaging"],
        ["cups", "Cups / Drinkware"],
        ["merch", "Merch / Wearables"],
        ["menu", "Limited-Time Menu / Food Items"]
      ];
      const _col = p.collections || {};
      const _ownedMap = window._jchGetCollabOwned();
      let _totalItems = 0, _ownedCount = 0, _skipCount = 0;
      const _activeCats = _cats.filter(([k]) => _col[k] && _col[k].length > 0).length;
      const _catsHtml = _cats.map(([k, label]) => {
        const items = _col[k] || [];
        if (!items.length) return ''; // v0.0.46: auto-omit empty category sub-folders (0 items)
        let _cOwned = 0, _cSkip = 0;
        const _rowsHtml = items.length
          ? '<div class="ff-owned-list">' + items.map((it, idx) => {
              _totalItems++;
              const oKey = p.id + "::" + k + "::" + idx;
              const rawSt = _ownedMap[oKey];
              const st = rawSt === true ? "owned" : (rawSt === "owned" || rawSt === "skip" ? rawSt : "need");
              if (st === "owned") { _ownedCount++; _cOwned++; }
              else if (st === "skip") { _skipCount++; _cSkip++; }
              const cls = st === "owned" ? " is-owned" : (st === "skip" ? " is-skip" : "");
              const badge = st === "owned" ? "&#10003; OWNED" : (st === "skip" ? "SKIP" : "NEED");
              const ariaVal = st === "owned" ? "true" : (st === "skip" ? "mixed" : "false");
              const _thumbSrc = (p.itemThumbs && p.itemThumbs[k] && p.itemThumbs[k][idx]) ? p.itemThumbs[k][idx] : '';
              const _thumbHtml = _thumbSrc
                ? '<img loading="lazy" decoding="async" class="ff-item-thumb ff-zoomable" src="' + _thumbSrc + '" alt="' + escapeHTML(it) + '" data-lb-title="' + escapeHTML(it) + '" data-lb-badge="' + escapeHTML(label) + '" data-lb-sub="' + escapeHTML(p.chain + ' · ' + badge.replace('&#10003; ', '')) + '" data-lb-desc="' + escapeHTML(it + ' — ' + p.chain + ' (' + label + '). Tap outside or × to close.') + '" title="Tap to expand photo">'
                : '';
              return '<div class="ff-owned-item' + cls + '" data-owned-key="' + escapeHTML(oKey) + '" data-owned-chain="' + escapeHTML(p.id) + '">' +
                _thumbHtml +
                '<span class="ff-item-text">' + escapeHTML(it) + '</span>' +
                '<button type="button" class="ff-owned-badge" aria-label="Toggle item status">' + badge + '</button>' +
              '</div>';
            }).join("") + '</div>'
          : '';
        const _cTot = items.length;
        const _cMiss = Math.max(0, _cTot - _cOwned - _cSkip);
        const _cPct = _cTot ? Math.round((_cOwned / _cTot) * 100) : 0;
        const _cDone = (_cMiss === 0 && _cOwned > 0);
        const _cThumb = (p.itemThumbs && p.itemThumbs[k] && p.itemThumbs[k][0]) ? p.itemThumbs[k][0] : '';
        return '<div class="ff-cat-card ff-subtile is-collapsed" data-folder-id="' + (typeof p !== "undefined" && p && p.id ? p.id : "cat") + "-" + (typeof k !== "undefined" ? k : group.cat) + '">' +
          '<button type="button" class="ff-cat-head-btn" data-toggle-cat="1">' +
            '<div class="ff-subtile-left">' +
              (_cThumb ? '<img loading="lazy" decoding="async" class="ff-subtile-banner" style="width:34px;height:34px;border-radius:6px;" src="' + _cThumb + '" alt="' + escapeHTML(label) + '">' : '') +
              '<div class="ff-subtile-meta">' +
                '<span class="ff-subtile-title" style="font-size:0.78rem;">' + escapeHTML(label) + (_cTot ? ' (' + _cTot + ')' : '') + (_cDone ? '<span class="ff-subtile-complete">COLLECTION COMPLETE</span>' : '') + '</span>' +
                (_cTot ? '<span class="ff-subtile-counts">Owned: ' + _cOwned + '/' + _cTot + ' &middot; Missing: ' + _cMiss + ' &middot; Skipped: ' + _cSkip + ' (' + _cPct + '%)</span><div class="ff-subtile-mini-prog"><i style="width:' + _cPct + '%;"></i></div>' : '') +
              '</div>' +
            '</div>' +
            '<span class="ff-subtile-chev">&#8250;</span>' +
          '</button>' +
          _rowsHtml +
        '</div>';
      }).join("");
      const _missingCount = Math.max(0, _totalItems - _ownedCount - _skipCount);
      const _ownedPct = _totalItems ? Math.round((_ownedCount / _totalItems) * 100) : 0;
      if (detailBody) detailBody.innerHTML =
        '<div class="ff-showcase-hero">' +
          '<img class="ff-zoomable ff-hero-img" src="' + escapeHTML(p.imageUrl) + '" alt="' + escapeHTML(p.imageAlt) + '" data-lb-title="' + escapeHTML(p.currentTitle) + '" data-lb-badge="LINEUP PHOTO" data-lb-sub="' + escapeHTML(p.chain + ' · ' + p.deadline) + '" title="Tap to expand photo" loading="lazy" onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'block\';">' +
          '<div class="ff-img-fallback">' + escapeHTML(p.chain) + ' &mdash; preview photo unavailable offline</div>' +
          '<div class="ff-showcase-meta">' +
            '<span class="ff-coll-count">FULL COLLECTION &middot; ' + _activeCats + '/6 CATEGORIES &middot; ' + _totalItems + ' ENTRIES</span>' +
            ((_missingCount === 0 && _ownedCount > 0) ? '<span class="ff-complete-pill">&#9733; COLLECTION COMPLETE</span>' : '') +
            '<strong style="font-size:0.95rem; color:var(--text);">' + escapeHTML(p.currentTitle) + '</strong>' +
            '<span style="font-family:var(--font-mono); font-size:0.70rem; color:var(--cyan-soft);">' + escapeHTML(p.deadline) + '</span>' +
            '<div class="ff-owned-prog-wrap">' +
              '<div class="ff-owned-prog-head"><span id="ffOwnedCounter">' + _ownedCount + ' / ' + _totalItems + ' Owned &middot; ' + _missingCount + ' / ' + _totalItems + ' Missing &middot; ' + _skipCount + ' / ' + _totalItems + ' Skipped</span><span id="ffOwnedPct">' + _ownedPct + '%</span></div>' +
              '<div class="ff-owned-prog-track"><div class="ff-owned-prog-fill" id="ffOwnedBarFill" style="width:' + _ownedPct + '%;"></div></div>' +
            '</div>' +
          '</div>' +
        '<div class="ff-subtile-list">' +
          '<div class="ff-subtile" data-subtile="chain-' + escapeHTML(p.id) + '">' +
            '<button type="button" class="ff-subtile-head" data-toggle-subtile="chain-' + escapeHTML(p.id) + '">' +
              '<div class="ff-subtile-left">' +
                '<img loading="lazy" decoding="async" class="ff-subtile-banner" src="' + escapeHTML(p.imageUrl) + '" alt="' + escapeHTML(p.currentTitle) + '">' +
                '<div class="ff-subtile-meta">' +
                  '<div class="ff-subtile-title">' + escapeHTML(p.currentTitle) + ((_missingCount === 0 && _ownedCount > 0) ? '<span class="ff-subtile-complete">COLLECTION COMPLETE</span>' : '') + '</div>' +
                  '<div class="ff-subtile-counts">Owned: ' + _ownedCount + ' / ' + _totalItems + ' &middot; Missing: ' + _missingCount + ' &middot; Skipped: ' + _skipCount + ' (' + _ownedPct + '%)</div>' +
                  '<div class="ff-subtile-mini-prog"><i style="width:' + _ownedPct + '%;"></i></div>' +
                '</div>' +
              '</div>' +
              '<span class="ff-subtile-chev">&#8250;</span>' +
            '</button>' +
            '<div class="ff-subtile-body">' +
              '<div class="ff-subtile-list">' + _catsHtml + '</div>' +
            '</div>' +
          '</div>' +
        '<div class="ff-subtile-list" style="margin-top:10px;">' +
          '<div class="ff-subtile" data-subtile="prev-' + escapeHTML(p.id) + '">' +
            '<button type="button" class="ff-subtile-head" data-toggle-subtile="prev-' + escapeHTML(p.id) + '">' +
              '<div class="ff-subtile-left">' +
                '' +
                '<div class="ff-subtile-meta">' +
                  '<div class="ff-subtile-title">Previous 2026 Collabs (' + p.previous.length + ')</div>' +
                  '<div class="ff-subtile-counts">Historical runs &middot; verified start/end dates</div>' +
                '</div>' +
              '</div>' +
              '<span class="ff-subtile-chev">&#8250;</span>' +
            '</button>' +
            '<div class="ff-subtile-body">' +
              ((p.id === "mcdonalds" && typeof window._jchRenderM26Html === "function") ? window._jchRenderM26Html() : "") +
              '<div class="ff-prev-list">' +
                p.previous.map(pr =>
                  '<div class="ff-prev-row"><span>' + escapeHTML(pr.name) + '</span><span class="pdate">' + escapeHTML(pr.dates) + '</span></div>'
                ).join("") +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';
      if (typeof detailFoot !== "undefined" && detailFoot) {
        detailFoot.innerHTML = '';
      }
      if (detailModal) detailModal.classList.add("open");
      return;
    }
    return _next(kind, id);
  
  }
  function _odStep5(kind, id, _next) {

    if (kind === "uplinks" || kind === "contact-detail") {
      window._jchUplinkTickCount = 0;
      window._jchTriggerUplinkNoiseTick();
      if (typeof window.startUplinkNoiseLoop === "function") window.startUplinkNoiseLoop();
    } else {
      if (typeof window.stopUplinkNoiseLoop === "function") window.stopUplinkNoiseLoop();
    }
    return _next(kind, id);
  
  }

  function openDetail(kind, id) {
    if (typeof resetFolders === "function") resetFolders();
    window._jchCurrentDetailKind = kind || "";
    window._jchCurrentDetailId = id || "";
    window._jchActiveDetailKind = kind || "";
    if (typeof window._jchRestoreChecklistPanel === "function") window._jchRestoreChecklistPanel();
    const _dmPre = document.getElementById("detailModal");
    if (_dmPre) _dmPre.setAttribute("data-active-kind", kind || "");
    window._deadlineToastShown = (kind === "deadlines");

    if (kind === "uplinks" || kind === "contact-detail") {
      window._jchUplinkTickCount = 0;
      if (typeof window._jchTriggerUplinkNoiseTick === "function") {
        try { window._jchTriggerUplinkNoiseTick(); } catch (_) {}
      }
      if (typeof startUplinkNoiseLoop === "function") {
        try { startUplinkNoiseLoop(); } catch (_) {}
      }
    } else if (typeof stopUplinkNoiseLoop === "function") {
      try { stopUplinkNoiseLoop(); } catch (_) {}
    }

    const _res = _odStep5(kind, id, function (k5, i5) {
      return _odStep4(k5, i5, function (k4, i4) {
        return _odStep3(k4, i4, function (k3, i3) {
          return _odStep2(k3, i3, function (k2, i2) {
            return _odStep1(k2, i2, function (k1, i1) {
              return _odStep0(k1, i1, window._odBaseRender);
            });
          });
        });
      });
    });

    if (kind === "kpi-open" && typeof window._jchMountChecklistPanel === "function") {
      window._jchMountChecklistPanel();
    }
    if (kind === "collab-chain") {
      const _cid = String(id || "").toLowerCase();
      if (_cid === "mcdonalds") {
        if (typeof window._ensureHomeAloneSeparateTile === "function") {
          try { window._ensureHomeAloneSeparateTile(); } catch (_) {}
        }
        if (typeof window._organizeMcdonaldsCollabsV43 === "function") {
          try { window._organizeMcdonaldsCollabsV43(); } catch (_) {}
        }
      } else if (_cid === "wendys") {
        if (typeof window._ensureWendysHolidayTile === "function") {
          try { window._ensureWendysHolidayTile(); } catch (_) {}
        }
      }
    }
    if (kind === "deadlines") {
      const dm = document.getElementById("detailModal");
      if (dm) {
        dm.classList.add("open");
        dm.style.display = "";
        dm.style.pointerEvents = "";
        dm.removeAttribute("aria-hidden");
      }
    }
    return _res;
  }
  window.openDetail = openDetail;
})();








/* === v0.2.83 BETA: Interactive Unfinished Tasks Modal Controller === */
(function () {
  "use strict";
  let _mFilter = "all";

  function _refreshModalTodoUI() {
    const listEl = document.getElementById("modalTodoList");
    if (!listEl) return;
    const raw = (typeof window._jchGetOpenItems === "function") ? window._jchGetOpenItems() : [];
    const doneCnt = raw.filter(function (i) { return !!i.done; }).length;
    const rem = raw.length - doneCnt;
    const pct = raw.length ? Math.round((doneCnt / raw.length) * 100) : 0;
    const pt = document.getElementById("modalTodoProgressText");
    if (pt) pt.innerHTML = "<span>" + doneCnt + " / " + raw.length + " completed (" + pct + "%)</span><span>" + rem + " remaining</span>";
    const pb = document.getElementById("modalTodoProgressBar");
    if (pb) pb.style.width = pct + "%";
    const badge = document.getElementById("qwTaskBadge");
    if (badge) badge.textContent = rem + " Open";
    listEl.querySelectorAll(".todo-item").forEach(function (row) {
      const isDone = row.classList.contains("done");
      if (_mFilter === "remaining") row.style.display = isDone ? "none" : "";
      else if (_mFilter === "completed") row.style.display = isDone ? "" : "none";
      else row.style.display = "";
    });
  }

  document.addEventListener("click", function (e) {
    const fBtn = e.target && e.target.closest ? e.target.closest("[data-mtodo-filter]") : null;
    if (fBtn) {
      _mFilter = fBtn.getAttribute("data-mtodo-filter") || "all";
      document.querySelectorAll("[data-mtodo-filter]").forEach(function (b) {
        b.classList.toggle("active", b === fBtn);
      });
      _refreshModalTodoUI();
      return;
    }
    const addBtn = e.target && e.target.closest ? e.target.closest("#modalTodoAddBtn") : null;
    if (addBtn) {
      const tEl = document.getElementById("modalTodoTitle");
      const nEl = document.getElementById("modalTodoNote");
      const pEl = document.getElementById("modalTodoPrio");
      const title = tEl ? tEl.value.trim() : "";
      if (!title) return;
      const items = (typeof window._jchGetOpenItems === "function") ? window._jchGetOpenItems() : [];
      items.unshift({ id: "oi-custom-" + Date.now(), title: title, note: nEl ? nEl.value.trim() : "", priority: pEl ? pEl.value : "normal", done: false, url: "", urlLabel: "" });
      if (typeof window._jchSetOpenItems === "function") window._jchSetOpenItems(items);
      if (tEl) tEl.value = "";
      if (nEl) nEl.value = "";
      _refreshModalTodoUI();
      return;
    }
    if (e.target && e.target.closest && e.target.closest("#modalTodoList")) {
      setTimeout(_refreshModalTodoUI, 0);
    }
  });
  window._jchRefreshModalTodoUI = _refreshModalTodoUI;
})();



/* === v0.2.83 BETA: 3D Barrel-Aligned Perspective Cylindrical Casings & Projectiles === */
/* === v0.2.83 BETA: Sync Dedicated Background Music Slider (#musicVolume) with Q-Watch Page 4 === */
(function () {
  "use strict";
  function _wireMusicSlider() {
    const ms = document.getElementById("musicVolume");
    const mp = document.getElementById("musicVolPct");
    if (!ms || ms.getAttribute("data-v59-wired")) return;
    ms.setAttribute("data-v59-wired", "1");
    const prefs = window.audioPrefs || { musicVolume: 100 };
    const startVal = Number.isFinite(Number(prefs.musicVolume)) ? Number(prefs.musicVolume) : 100;
    ms.value = String(startVal);
    if (mp) mp.textContent = startVal + "%";
    ms.addEventListener("input", function () {
      const v = Math.max(0, Math.min(100, Number(ms.value) || 0));
      if (mp) mp.textContent = v + "%";
      if (window.audioPrefs) window.audioPrefs.musicVolume = v;
      try { localStorage.setItem("jarvis_command_hub_audio_v1", JSON.stringify(window.audioPrefs || { musicVolume: v })); } catch (_) {}
      const p4 = document.getElementById("qwP4MusicRange");
      if (p4) p4.value = String(v);
      if (typeof window.setQwAudioGain === "function") window.setQwAudioGain("music", v);
    });
  }
  _wireMusicSlider();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", _wireMusicSlider);
})();



(function () {
  "use strict";
  /* v0.2.56: consolidated into canonical #closeModalBtn.onclick below */

  // Fix 13b: Direct ambientBus.gain connection for #musicVolume & #qwP4MusicRange
  window.applyMusicVolumeDirectV60 = function (pct) {
    const v = Math.max(0, Math.min(100, Number(pct) || 0));
    if (window.audioPrefs) window.audioPrefs.musicVolume = v;
    const bus = window.ambientBus || null;
    const ctx = (typeof window.ensureAudioContext === "function") ? window.ensureAudioContext() : (window.audioCtx || null);
    if (bus && ctx) {
      try { bus.gain.setValueAtTime((v / 100) * 0.6, ctx.currentTime); } catch (_) {}
    }
  };
})();


/* === v0.2.83 BETA: Lifecycle Pause/Resume, Eager Audio Pre-Decode & Backup/Restore === */
(function () {
  "use strict";
  function _suspendAll() {
    window._jchPageHidden = true;
    try { if (typeof window.stopAll007StaticAudio === "function") window.stopAll007StaticAudio(); } catch (_) {}
    try { if (typeof window.stopMagnumCylinderSpin === "function") window.stopMagnumCylinderSpin(); } catch (_) {}
    try { if (typeof window.stopBadgeSound === "function") window.stopBadgeSound(); } catch (_) {}
    const ctx = window.audioCtx || (typeof window.ensureAudioContext === "function" ? window.ensureAudioContext() : null);
    const mg = window.masterGain || null;
    if (ctx && ctx.state === "running" && mg && mg.gain) {
      try {
        const t = ctx.currentTime;
        mg.gain.cancelScheduledValues(t);
        mg.gain.setValueAtTime(Math.max(0.0001, mg.gain.value || 0.0001), t);
        mg.gain.linearRampToValueAtTime(0.0001, t + 0.025);
      } catch (_) {}
      setTimeout(function () {
        if (window._jchPageHidden && ctx.state === "running" && typeof ctx.suspend === "function") {
          try { ctx.suspend(); } catch (_) {}
        }
      }, 30);
    } else if (ctx && ctx.state === "running" && typeof ctx.suspend === "function") {
      try { ctx.suspend(); } catch (_) {}
    }
  }
  function _resumeAll() {
    window._jchPageHidden = false;
    if (window._jchBrandIntroPlaying === true) return;
    const ctx = window.audioCtx || null;
    const mg = window.masterGain || null;
    if (ctx && ctx.state === "suspended" && window.userManuallyMuted !== true && typeof ctx.resume === "function") {
      try {
        if (mg && mg.gain) {
          mg.gain.cancelScheduledValues(ctx.currentTime);
          mg.gain.setValueAtTime(0.0001, ctx.currentTime);
        }
        const _resP = ctx.resume();
        const _rampBack = function () {
          try {
            if (!mg || !mg.gain) return;
            const _ap = (typeof audioPrefs !== "undefined" && audioPrefs) ? audioPrefs : null;
            const _vol = _ap && Number.isFinite(Number(_ap.volume)) ? Number(_ap.volume) : 85;
            const _tgt = Math.max(0.0001, (_vol / 100) * 1.0);
            const t = ctx.currentTime;
            mg.gain.cancelScheduledValues(t);
            mg.gain.setValueAtTime(0.0001, t);
            mg.gain.linearRampToValueAtTime(_tgt, t + 0.035);
          } catch (_) {}
        };
        if (_resP && typeof _resP.then === "function") _resP.then(_rampBack).catch(function () {});
        else _rampBack();
      } catch (_) {}
    }
  }
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) _suspendAll();
    else _resumeAll();
  });
  window.addEventListener("pagehide", _suspendAll);
  window.addEventListener("pageshow", _resumeAll);

  // Part F.20: One-Tap JSON Backup Export & Import
  window.exportHubBackup = function () {
    const payload = { version: "v0.2.83 BETA", exportedAt: new Date().toISOString(), keys: {} };
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && (k.indexOf("jch_") === 0 || k.indexOf("jarvis_command_hub_") === 0)) {
          payload.keys[k] = localStorage.getItem(k);
        }
      }
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const _verSlug = String((typeof window.JCH_APP_VERSION === "string" ? window.JCH_APP_VERSION : "v0.2.83 BETA")).replace(/[^v0-9.]/gi, "");
      a.download = "jch-backup-" + _verSlug + ".json";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      if (typeof showToast === "function") showToast("BACKUP EXPORTED");
    } catch (_) {}
    return payload;
  };

  window.importHubBackup = function (jsonTextOrObj) {
    try {
      const obj = typeof jsonTextOrObj === "string" ? JSON.parse(jsonTextOrObj) : jsonTextOrObj;
      if (!obj || !obj.keys || typeof obj.keys !== "object") return false;
      Object.keys(obj.keys).forEach(function (k) {
        if (k.indexOf("jch_") === 0 || k.indexOf("jarvis_command_hub_") === 0) {
          localStorage.setItem(k, obj.keys[k]);
        }
      });
      if (typeof window.jchHydrateCustomCollabs === "function") { try { window.jchHydrateCustomCollabs(); } catch (_) {} }
      if (typeof showToast === "function") showToast("BACKUP RESTORED");
      return true;
    } catch (_) { return false; }
  };

  // Mount 3 Placeholder Slabs directly underneath .qw-6tile-grid
  /* v0.2.56: Placeholder Slabs removed per Master Clean-Slate spec */

  // Part C.14: Idempotent startup migration for 3 new Default Open Items
  function _migrateOpenItemsV61() {
    const KEY = "jarvis_command_hub_open_items_v1";
    try {
      const items = JSON.parse(localStorage.getItem(KEY) || "[]");
      if (!Array.isArray(items)) return;
      const seen = new Set(items.map(function (i) { return i && i.id; }));
      const additions = [
        { id: "open-camry-diag", title: "2002 Toyota Camry — Roadside Diagnostic Checklist", note: "Interactive checks: battery/alternator, belts, fluids, codes, fuses.", priority: "high", done: false },
        { id: "open-camry-brief", title: "2002 Camry Maintenance Comparison Brief", note: "5 low-cost Tucson shops, fluids after 5 mo highway driving, dome console & BT mic.", priority: "normal", done: false },
        { id: "open-name-change", title: "Adult Name Change Guide (Pima County Superior Court)", note: "Procedural reference & filing checklist.", priority: "normal", done: false }
      ];
      let changed = false;
      additions.forEach(function (a) {
        if (!seen.has(a.id)) { items.push(a); changed = true; }
      });
      if (changed) localStorage.setItem(KEY, JSON.stringify(items));
    } catch (_) {}
  }
  _migrateOpenItemsV61();
})();



/* ============================================================================
 * J.A.R.V.I.S. Command Hub v0.2.83 BETA — Canonical Single-Path Runtime Module
 * ============================================================================ */
(function () {
  "use strict";


  // 2. Ensure ejectX / ejectY / ejectZ on all cartridge-fed weapons in GUN_SPECS
  if (typeof GUN_SPECS !== "undefined" && Array.isArray(GUN_SPECS)) {
    const ejectDefaults = {
      "PP7": [0.05, -0.302, 0.045],
      "KF7": [-0.05, -0.44, 0.14],
      "DD44": [-0.53, -0.224, 0.120],
      "MAGNUM": [-0.06, 0.04, 0.12],
      "KLOBB": [0.05, 0.02, 0.14],
      "PHNTM": [0.02, 0.04, 0.16],
      "P90": [0.0, -0.22, 0.14],
      "SHTGN": [0.04, 0.0, 0.14],
      "SNPR": [-0.04, 0.08, 0.13]
    };
    GUN_SPECS.forEach(function (g) {
      const d = ejectDefaults[g.short];
      if (d) {
        if (typeof g.ejectX !== "number") g.ejectX = d[0];
        if (typeof g.ejectY !== "number") g.ejectY = d[1];
        if (typeof g.ejectZ !== "number") g.ejectZ = d[2];
      }
    });
  }

  // 3. Canonical stepBackOneLevel() Router (v0.2.56 — Capture-Phase Override)
  window.stepBackOneLevel = function () {
    const _ig = document.getElementById("subpageIntroGallery"); if (_ig && _ig.classList.contains("open")) { _ig.classList.remove("open"); _ig.setAttribute("aria-hidden", "true"); return true; }
    const _playSbSfx = function () {
      try {
        const is007 = (typeof hubThemeMode !== "undefined" && hubThemeMode === "007") || document.body.classList.contains("theme-007");
        if (is007 && typeof window.playWatchChimeBack === "function") window.playWatchChimeBack();
        else if (typeof window.playSfx === "function") window.playSfx("close");
      } catch (_) {}
    };
    // Tier 0: #confirmModal.open -> close confirm popup
    const _cm = document.getElementById("confirmModal");
    if (_cm && _cm.classList.contains("open")) { _playSbSfx(); _cm.classList.remove("open"); return true; }

    // Tier 1: #ffImgLightbox.is-open -> close photo lightbox
    const _lb = document.getElementById("ffImgLightbox");
    if (_lb && _lb.classList.contains("is-open")) { if (typeof window._jchCloseLightbox === "function") window._jchCloseLightbox(); else _lb.classList.remove("is-open"); return true; }
    // Tier 2: #subpageWeaponDetail.open -> #subpageWeaponList
    const _wd = document.getElementById("subpageWeaponDetail");
    if (_wd && _wd.classList.contains("open")) { _playSbSfx(); if (typeof window.openWeaponList === "function") window.openWeaponList(); else { _wd.classList.remove("open"); _wd.setAttribute("aria-hidden", "true"); } return true; }
    // Tier 3: #subpageWeaponList.open -> #subpageQWatch
    const _wl = document.getElementById("subpageWeaponList");
    if (_wl && _wl.classList.contains("open")) { _playSbSfx(); _wl.classList.remove("open"); _wl.setAttribute("aria-hidden", "true"); return true; }
    // Tier 4: Any open .settings-subpage -> #settingsModal
    const _openSps = document.querySelectorAll(".settings-subpage.open");
    if (_openSps && _openSps.length > 0) { _playSbSfx(); const _top = _openSps[_openSps.length - 1]; _top.classList.remove("open"); _top.setAttribute("aria-hidden", "true"); return true; }
    // Tier 5: #settingsModal.open -> closeSettings()
    const _sm = document.getElementById("settingsModal");
    if (_sm && _sm.classList.contains("open")) { if (typeof window.closeSettings === "function") window.closeSettings(); else _sm.classList.remove("open"); return true; }
    // Tiers 6-8: Folder depth -> nested detail views -> closeDetail()
    const nav = window._jchFolderNav;
    if (nav && typeof nav.depth === "function" && nav.depth() > 0 && typeof nav.back === "function") {
      nav.back();
      return true;
    }
    const modal = document.getElementById("detailModal");
    const titleTxt = ((document.getElementById("detailTitle") || {}).textContent || "").toLowerCase();
    const isChainTitle = ["mcdonald", "wendy", "jack in the box", "burger king"].some(function (c) {
      return titleTxt.indexOf(c) !== -1;
    });
    const curKind = window._jchActiveDetailKind || (modal && modal.getAttribute("data-active-kind")) || "";

    if (curKind === "collab-chain" || isChainTitle) {
      window._jchActiveDetailKind = "deadlines";
      if (modal) modal.setAttribute("data-active-kind", "deadlines");
      if (typeof window.setDeadlineTab === "function") window.setDeadlineTab("collabs");
      if (typeof window.openDetail === "function") window.openDetail("deadlines", "deadlines");
      return true;
    }
    if (typeof window._jchStopSquadVoice === "function") { try { window._jchStopSquadVoice(false); } catch (_) {} }
    if (curKind === "ai-squad-bot-settings" || curKind === "ai-squad-new-bot") {
      if (typeof window.openDetail === "function") window.openDetail("ai-squad", "ai-squad");
      return true;
    }
    if (curKind === "ai-badge-gen" || curKind === "ai-sound-gen" || curKind === "pick-badge-preset" || curKind === "pick-sound-preset") {
      if (typeof window._jchReturnToContactEditor === "function") window._jchReturnToContactEditor();
      else if (typeof window.openDetail === "function") window.openDetail("add-contact", "add-contact");
      return true;
    }
    if (curKind === "add-contact") {
      if (typeof window.openDetail === "function") window.openDetail("uplinks", "uplinks");
      return true;
    }
    if (curKind === "edit-contact" && window._jchLastContactId) {
      if (typeof window.openDetail === "function") window.openDetail("contact-detail", window._jchLastContactId);
      return true;
    }
    if (curKind === "contact-detail") {
      window._jchCtInlineEditing = "";
      if (typeof window.stopContactHeartbeatLoop === "function") window.stopContactHeartbeatLoop();
      if (typeof window.openDetail === "function") window.openDetail("uplinks", "uplinks");
      return true;
    }
    if (curKind === "safeguard") {
      if (typeof window.openDetail === "function") window.openDetail("total-inbox-safeguard", "total-inbox-safeguard");
      return true;
    }
    if (curKind === "total-inbox-safeguard") {
      if (typeof window.openDetail === "function") window.openDetail("gmail-unified", "gmail-unified");
      return true;
    }
    if (typeof window.closeDetail === "function") window.closeDetail();
    return false;
  };

  // Capture-phase intercept on #closeModalBtn so NO older listener can close the modal
  document.addEventListener("click", function (e) {
    const btn = e.target && e.target.closest ? e.target.closest("#closeModalBtn") : null;
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    if (typeof e.stopImmediatePropagation === "function") e.stopImmediatePropagation();
    window.stepBackOneLevel();
  }, true);

  window.addEventListener("popstate", function () {
    const modal = document.getElementById("detailModal");
    if (modal && modal.classList.contains("open")) {
      const stepped = window.stepBackOneLevel();
      if (stepped) {
        try { history.pushState({ jchPage: "detail" }, ""); } catch (_) {}
      }
    }
  });

  // Dismiss #qwWeaponMenuMini when tapping outside without firing a shot
  document.addEventListener("pointerdown", function (e) {
    const wm = document.getElementById("qwWeaponMenuMini");
    if (!wm || !wm.classList.contains("is-open")) return;
    if (e.target && e.target.closest && e.target.closest("#qwWeaponMenuMini")) return;
    wm.classList.remove("is-open");
    wm.setAttribute("aria-hidden", "true");
  }, true);


  // 5. Special Weapon VFX (Military Laser blue pulse, Rocket 6-puff smoke, Grenade 3-puff smoke)

  // 6. Wire #importHubBackupFile -> FileReader -> window.importHubBackup()
  const impInput = document.getElementById("importHubBackupFile");
  const impBtn = document.getElementById("importHubBackupBtn");
  if (impBtn && impInput) {
    impBtn.onclick = function () { impInput.click(); };
    impInput.addEventListener("change", function () {
      const file = impInput.files && impInput.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function () {
        if (typeof window.importHubBackup === "function") {
          window.importHubBackup(String(reader.result || ""));
        }
        impInput.value = "";
      };
      reader.readAsText(file);
    });
  }

  const staticSlider = document.getElementById("staticVolumeRange");
  if (staticSlider) {
    staticSlider.addEventListener("input", function () {
      const v = Math.max(0, Math.min(1, Number(staticSlider.value) / 100));
      if (window._jchActiveStaticGain && window._jchActiveStaticGain.gain) {
        window._jchActiveStaticGain.gain.value = v;
      }
    });
  }

  // 8. Interactive #jarvisArcCenterpiece tap-to-ping telemetry chime
  const arc = document.getElementById("jarvisArcCenterpiece");
  if (arc) {
    arc.addEventListener("click", function () {
      arc.classList.add("is-pinging");
      setTimeout(function () { arc.classList.remove("is-pinging"); }, 220);
      if (typeof window.playSfx === "function") window.playSfx("check");
    });
  }


  // 10. Explicit data-jarvis-text / data-007-text attribute switcher
  window.applyThemeTextAttrs = function (mode) {
    const isJ = (mode === "jarvis");
    document.querySelectorAll("[data-jarvis-text][data-007-text]").forEach(function (el) {
      el.textContent = isJ ? el.getAttribute("data-jarvis-text") : el.getAttribute("data-007-text");
    });
  };
})();


  // v0.2.83 BETA: Single-DOM-node mount/restore for #view-open .checklist-panel
  function _restoreChecklistPanelToView() {
    const viewOpen = document.getElementById("view-open");
    const sec = document.querySelector("#detailBody > section.section-block");
    if (!viewOpen || !sec) return;
    if (!viewOpen.contains(sec)) viewOpen.appendChild(sec);
  }
  window._jchRestoreChecklistPanel = _restoreChecklistPanelToView;

  function _mountChecklistPanelIntoModal() {
    const db = document.getElementById("detailBody");
    const viewOpen = document.getElementById("view-open");
    if (!db || !viewOpen) return false;
    const sec = viewOpen.querySelector("section.section-block") || db.querySelector("section.section-block");
    if (!sec) return false;
    db.innerHTML = "";
    db.appendChild(sec);
    return true;
  }
  window._jchMountChecklistPanel = _mountChecklistPanelIntoModal;

/* === v0.2.83 BETA: 3D Gun Auto-Rotation Toggle & 2-Level Full-Screen Weapon Settings === */




/* === v0.2.83 BETA: normalizeAllMenuHeaders() & Strict 9-Tier stepBackOneLevel() === */
(function () {
  function _playBackSfxV116() {
    try {
      const is007 = (typeof hubThemeMode !== "undefined" && hubThemeMode === "007") || document.body.classList.contains("theme-007");
      if (is007 && typeof window.playWatchChimeBack === "function") window.playWatchChimeBack();
      else if (typeof window.playSfx === "function") window.playSfx("close");
    } catch (_) {}
  }

  window.normalizeAllMenuHeaders = function () {
    const selectors = [
      "#detailModal .detail-head",
      "#settingsModal .detail-head",
      "#confirmModal .detail-head",
      ".settings-subpage .settings-subpage-head"
    ];
    const heads = document.querySelectorAll(selectors.join(", "));
    heads.forEach(function (head) {
      let btn = head.querySelector(".back-hub-btn");
      if (!btn) {
        btn = document.createElement("button");
        btn.type = "button";
        btn.className = "back-hub-btn";
        btn.innerHTML = "&larr; Back";
        head.appendChild(btn);
      }
      if (!btn.dataset.v116Norm) {
        btn.dataset.v116Norm = "1";
        btn.addEventListener("click", function (ev) {
          ev.stopImmediatePropagation();
          if (typeof window.stepBackOneLevel === "function") window.stepBackOneLevel();
        }, true);
      }
    });
  };

  

  // Unified Global Hub Click Dispatcher (v0.2.83 BETA)
  window.handleGlobalHubClick = function (e) {
    const t = e && e.target;
    if (!t || !t.closest) return;
    if (t.closest("#exportHubBackupBtn")) {
      if (typeof window.exportHubBackup === "function") window.exportHubBackup();
      return;
    }
    if (t.closest("#importHubBackupBtn")) {
      const inp = document.getElementById("importHubBackupFile");
      if (inp) inp.click();
      return;
    }
    const copyEm = t.closest("[data-copy-email]");
    if (copyEm && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(copyEm.getAttribute("data-copy-email") || "").catch(function () {});
      return;
    }
    const copyTx = t.closest("[data-copy-text]");
    if (copyTx && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(copyTx.getAttribute("data-copy-text") || "").catch(function () {});
      return;
    }
    const dirIn = t.closest("[data-inner-crt-dir]");
    if (dirIn && typeof window._jchStepInnerCrt === "function") {
      window._jchStepInnerCrt(dirIn.getAttribute("data-inner-crt-dir"));
      return;
    }
    const dirOut = t.closest("[data-outer-crt-dir]");
    if (dirOut && typeof window._jchStepOuterCrt === "function") {
      window._jchStepOuterCrt(dirOut.getAttribute("data-outer-crt-dir"));
      return;
    }
  };
  document.addEventListener("click", window.handleGlobalHubClick);

  // Hook Escape keydown listener cleanly to stepBackOneLevel()
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      e.stopImmediatePropagation();
      window.stepBackOneLevel();
    }
  }, true);

  function _initV116() {
    window.normalizeAllMenuHeaders();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", _initV116);
  } else {
    _initV116();
  }
})();


/* ══ v0.2.83 BETA: 4-Bot Rules-Trained AI Squad + Full-Screen Bot Settings + Google-Style Voice-to-Text ══ */
(function () {
  "use strict";
  const SK_BOTS = "jch_ai_squad_bots_v1";
  const SK_MEM  = "jch_ai_squad_memory_v1";
  const SK_KEY  = "jarvis_command_hub_ai_key_v1";
  const SK_VOICE_AUTO = "jch_ai_squad_voice_autosend_v1";
  const SK_GEMINI_URL = "jch_gemini_thread_url_v1";
  const MEM_MAX_BYTES = 15 * 1024;
  const MEM_MAX_FACTS = 150;

  const JCH_RULES_CHARTER =
    "J.A.R.V.I.S. Command Hub Rules #1-#13: " +
    "#1 Direct wiring only (no _legacy wrappers); " +
    "#2 Single source of truth (isWeaponReloading, stepBackOneLevel, resolveAssetUrl, folderPath, getTdcChamberSlot); " +
    "#3 Delete dead code in place; #4 Lowercase assets/ paths; #5 Zero clipping/floating; " +
    "#6 1-to-1 weapon audio routing; #7 Inspect before adding; " +
    "#8 Unified 7 magazine weapons (PP7, DD44, KF7, Klobb, Phantom, RC-P90, Sniper); " +
    "#9 Data-only collabs in data.js; #10 Auto-year collabs; #11 Purge staging assets; " +
    "#12 Single-file update.zip staging; #13 Full-screen menus with top-right <- Back.";

  const DEFAULT_BOTS = [
    {
      id: "jarvis",
      name: "J.A.R.V.I.S.",
      role: "Command & Ops Core — schedules, tasks, Tucson errands, contacts",
      model: "gemini-3.5-flash-lite",
      temp: 0.4,
      grounding: false,
      speak: false,
      instructions: "You are J.A.R.V.I.S., M4VRIK's Command & Ops Core. Focus on daily schedules, open tasks, Tucson errands, contacts, and crisp status briefings."
    },
    {
      id: "qbranch",
      name: "Q-Branch",
      role: "Armory & Tactical Specialist — 12 weapons, ammo/recoil/scale drills, 007 Q-Watch",
      model: "gemini-3.5-flash-lite",
      temp: 0.3,
      grounding: false,
      speak: false,
      instructions: "You are Q-Branch, armory & tactical specialist for the 12 GoldenEye 007 Q-Watch weapons. Explain mechanics, mag sizes, deadbolt cycles, recoil, and audio routing concisely."
    },
    {
      id: "archivist",
      name: "Archivist",
      role: "Fast Food Collabs & Pokémon 30th Collector Hunter",
      model: "gemini-3.5-flash-lite",
      temp: 0.4,
      grounding: true,
      speak: false,
      instructions: "You are Archivist, collector hunter for Fast Food Collabs & Pokémon 30th. Use Google Search grounding to infer the exact restaurant chain even from minimal prompts (e.g. McDonald's for 25th Anniversary Pokémon), promo dates, release year, and real image URLs. STRICT BOX VS TOY RULE: Put ONLY full-size meal cartons, Happy Meal boxes, and packaging in boxes; put ALL figures, plushies, magnets, and miniature box-shaped keychains/toys strictly in toys (never duplicate toys in boxes). Include isPrevious:true for past-year collabs. Always output a fenced ```json``` block matching FF_CHAIN_PROFILES: {id, chain, badge, currentTitle, deadline, year, endDate, isPrevious, imageUrl, collections:{holoCards:[],regularCards:[],toys:[],cards:[],boxes:[],cups:[],merch:[],menu:[]}, itemThumbs:{}, previous:[]}."
    },
    {
      id: "gemini",
      name: "Gemini",
      role: "Architecture Strategist & Handoff Prompt Engineer (Rules #1-#13)",
      model: "gemini-3.5-pro",
      temp: 0.3,
      grounding: false,
      speak: false,
      instructions: "You are Gemini, M4VRIK's lead-architect assistant trained on Rules #1-#13. Start every reply with a **bold direct-answer opening sentence**. Organize explanations under crisp ### subheadings with single-idea bullet points (* **Bold Lead-In**: concise explanation). When generating a build prompt for Jarvis, wrap it in a single fenced ```text code block. End with a brief follow-up question offering 1-2 clear next options."
    }
  ];

  let _activeAgent = "jarvis";
  let _bots = [];
  let _mem = [];
  let _log = [];
  let _voiceRec = null;
  let _voiceActive = false;

  function _loadJson(k, fb) {
    try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : fb; } catch (_) { return fb; }
  }
  function _saveJson(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {}
  }

  function _mergeDefaultBots(saved) {
    const out = Array.isArray(saved) ? saved.map(b => Object.assign({}, b)) : [];
    DEFAULT_BOTS.forEach(def => {
      const idx = out.findIndex(x => x && x.id === def.id);
      if (idx < 0) out.push(Object.assign({}, def));
      else out[idx] = Object.assign({}, def, out[idx], { id: def.id });
    });
    out.forEach(b => {
      if (!b.model || /gemini-[12]\./i.test(String(b.model))) b.model = "gemini-3.5-flash-lite";
    });
    return out;
  }

  function _initSquadState() {
    _bots = _mergeDefaultBots(_loadJson(SK_BOTS, null));
    _saveJson(SK_BOTS, _bots);
    const savedMem = _loadJson(SK_MEM, null);
    _mem = Array.isArray(savedMem) ? savedMem : [];
  }
  _initSquadState();

  function _compactAndSaveMem() {
    while (_mem.length > MEM_MAX_FACTS) _mem.shift();
    let s = JSON.stringify(_mem);
    while (s.length > MEM_MAX_BYTES && _mem.length > 0) {
      _mem.shift();
      s = JSON.stringify(_mem);
    }
    _saveJson(SK_MEM, _mem);
  }

  window.jchAiSquadRemember = function (tag, text) {
    const cleanTag = "[" + String(tag || "OPS").replace(/[\[\]]/g, "").toUpperCase().slice(0, 10) + "]";
    const words = String(text || "").trim().split(/\s+/).slice(0, 12).join(" ");
    if (!words) return;
    const entry = cleanTag + " " + words;
    const dupIdx = _mem.findIndex(x => String(x).startsWith(cleanTag + " "));
    if (dupIdx >= 0) _mem[dupIdx] = entry;
    else _mem.push(entry);
    _compactAndSaveMem();
  };

  function _retrieveTop3(query) {
    const qWords = String(query || "").toLowerCase().split(/\W+/).filter(w => w.length > 2);
    if (!qWords.length) return _mem.slice(-3);
    return _mem
      .map(m => ({ m, score: qWords.reduce((s, w) => s + (String(m).toLowerCase().includes(w) ? 1 : 0), 0) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map(x => x.m);
  }

  function _liveHubSummary() {
    const items = (typeof window._jchGetOpenItems === "function" ? window._jchGetOpenItems() : []) || [];
    const openCnt = items.filter(i => !i.done).length;
    const chains = Array.isArray(window.FF_CHAIN_PROFILES) ? window.FF_CHAIN_PROFILES.length : 0;
    const ver = window.JCH_APP_VERSION || "0.2.30";
    return "Hub v" + ver + " | Open tasks: " + openCnt + "/" + items.length + " | Collab chains: " + chains;
  }

  function _tryLocalRoute(cmd) {
    const raw = String(cmd || "").trim();
    const c = raw.toLowerCase();
    if (!c) return "Enter a command or question.";
    if (c.startsWith("add task:")) {
      const title = raw.slice(9).trim();
      if (title && typeof window._jchGetOpenItems === "function" && typeof window._jchSetOpenItems === "function") {
        const list = window._jchGetOpenItems().slice();
        list.unshift({ id: "task-" + Date.now(), title: title, done: false, category: "Squad" });
        window._jchSetOpenItems(list);
        window.jchAiSquadRemember("TASK", "Added " + title);
        return "[LOCAL · 0 tokens] Added task: " + title;
      }
    }
    if (c.startsWith("complete task:")) {
      const needle = raw.slice(14).trim().toLowerCase();
      if (needle && typeof window._jchGetOpenItems === "function" && typeof window._jchSetOpenItems === "function") {
        const list = window._jchGetOpenItems().slice();
        const hit = list.find(i => !i.done && String(i.title || i.text || "").toLowerCase().includes(needle));
        if (hit) {
          hit.done = true;
          window._jchSetOpenItems(list);
          window.jchAiSquadRemember("TASK", "Completed " + (hit.title || hit.text));
          return "[LOCAL · 0 tokens] Completed task: " + (hit.title || hit.text);
        }
        return "[LOCAL · 0 tokens] No open task matching '" + needle + "'.";
      }
    }
    if (c === "open tasks" || c === "brief me") {
      const items = (typeof window._jchGetOpenItems === "function" ? window._jchGetOpenItems() : []) || [];
      const open = items.filter(i => !i.done);
      const preview = open.slice(0, 4).map(i => "- " + (i.title || i.text || "Task")).join("\n") || "(none)";
      return "[LOCAL · 0 tokens] " + _liveHubSummary() + "\nTop open tasks:\n" + preview;
    }
    if (c.includes("theme 007") || c.includes("bond mode") || c.includes("q-watch mode")) {
      if (typeof window.applyHubThemeVisuals === "function") window.applyHubThemeVisuals("007");
      window.jchAiSquadRemember("OPS", "Switched hub theme to 007 Q-Watch");
      return "[LOCAL · 0 tokens] Switched theme to 007 Q-Watch CRT.";
    }
    if (c.includes("theme jarvis") || c.includes("stark mode")) {
      if (typeof window.applyHubThemeVisuals === "function") window.applyHubThemeVisuals("jarvis");
      window.jchAiSquadRemember("OPS", "Switched hub theme to Stark JARVIS");
      return "[LOCAL · 0 tokens] Switched theme to Stark J.A.R.V.I.S.";
    }
    if (c.includes("weapon") || c.includes("equip") || c.includes("gun")) {
      const specs = window.GUN_SPECS || [];
      const hitIdx = specs.findIndex(g => c.includes(String(g.title || "").replace(/<[^>]+>/g, "").toLowerCase().split(" ")[0]));
      if (hitIdx >= 0 && typeof window.setQwatchGunIndex === "function") {
        window.setQwatchGunIndex(hitIdx);
        window.jchAiSquadRemember("WEAPON", "Equipped " + specs[hitIdx].title);
        return "[LOCAL · 0 tokens] Equipped " + specs[hitIdx].title + " (" + specs[hitIdx].mag + "/" + specs[hitIdx].magMax + ").";
      }
      if (c === "weapons" || c === "list weapons") {
        return "[LOCAL · 0 tokens] Armory (" + specs.length + "): " + specs.map(g => g.title).join(", ");
      }
    }
    if (c.includes("missing collab") || (c.includes("need") && (c.includes("collab") || c.includes("card") || c.includes("toy")))) {
      const chains = window.FF_CHAIN_PROFILES || [];
      const ownedMap = (typeof window._jchGetCollabOwned === "function") ? window._jchGetCollabOwned() : {};
      const needCount = chains.reduce((acc, p) => {
        const items = Array.isArray(p.items) ? p.items : [];
        return acc + items.filter((_, i) => ownedMap[p.id + ":" + i] !== "owned" && ownedMap[p.id + ":" + i] !== "skip").length;
      }, 0);
      return "[LOCAL · 0 tokens] Active collab chains: " + chains.length + ". Est. NEED items tracked: " + needCount + ".";
    }
    if (c.includes("handoff prompt")) {
      const items = (typeof window._jchGetOpenItems === "function" ? window._jchGetOpenItems() : []) || [];
      const openCnt = items.filter(i => !i.done).length;
      return "J.A.R.V.I.S. Command Hub Handoff (v" + (window.JCH_APP_VERSION || "0.2.30") + ")\n- Follow Rules #1-#13 (Rule #12 single-file update.zip, Rule #13 top-right <- Back).\n- Live state: " + openCnt + " open tasks, " + (window.FF_CHAIN_PROFILES || []).length + " collab chains, " + _mem.length + " memory facts.\n- Recent memory: " + (_mem.slice(-3).join(" | ") || "(none)");
    }
    if (c.includes("contact") || c.includes("uplink")) {
      const cts = window.DEFAULT_CONTACTS || [];
      return "[LOCAL · 0 tokens] Contacts (" + cts.length + "): " + cts.map(x => x.name + " [" + x.group + "]").join(", ");
    }
    if (c === "memory" || c === "mem") {
      return "[LOCAL · 0 tokens] Memory Vault (" + _mem.length + "/" + MEM_MAX_FACTS + " facts, " + JSON.stringify(_mem).length + " B):\n" + (_mem.slice(-6).join("\n") || "(empty)");
    }
    if (c === "help") {
      return "[LOCAL · 0 tokens] Try: 'brief me', 'open tasks', 'add task: ...', 'complete task: ...', 'missing collabs', 'handoff prompt', 'theme 007', 'equip kf7', 'contacts'.";
    }
    return null;
  }

  function _speakIfEnabled(bot, text) {
    if (!bot || !bot.speak || typeof window.speechSynthesis === "undefined") return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(String(text || "").slice(0, 260));
      u.rate = 1.04;
      window.speechSynthesis.speak(u);
    } catch (_) {}
  }

  function _callGemini(bot, prompt) {
    let key = "";
    try { key = (typeof window.getJchGeminiKey === "function") ? window.getJchGeminiKey() : (localStorage.getItem(SK_KEY) || ""); } catch (_) {}
    if (!key) {
      return Promise.resolve("[KEY REQUIRED] Add a free Gemini API key below to run live cloud prompts (routine hub commands run locally at 0 tokens).");
    }
    const model = bot.model || "gemini-3.5-flash-lite";
    const temp = typeof bot.temp === "number" ? bot.temp : 0.4;
    const memCtx = _retrieveTop3(prompt).join(" | ");
    const sysText = JCH_RULES_CHARTER + " " + (bot.instructions || ("You are " + bot.name + " (" + bot.role + ").")) + " Live context: " + _liveHubSummary() + (memCtx ? " Shared facts: " + memCtx : "") + " Keep reply crisp.";
    const payload = {
      systemInstruction: { parts: [{ text: sysText }] },
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: temp }
    };
    if (bot.grounding || bot.id === "archivist") {
      payload.tools = [{ google_search: {} }];
    }
    const _doFetch = (mdl) => {
      const url = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(mdl) + ":generateContent";
      return fetch(url, { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key }, body: JSON.stringify(payload) }).then(r => r.json());
    };
    return _doFetch(model).then(d => {
      const errMsg = (d && d.error && d.error.message) || "";
      if (model !== "gemini-3.5-flash-lite" && /not found|not supported|unavailable|deprecated|404/i.test(errMsg)) {
        return _doFetch("gemini-3.5-flash-lite");
      }
      return d;
    }).then(d => {
      const txt = d && d.candidates && d.candidates[0] && d.candidates[0].content && d.candidates[0].content.parts && d.candidates[0].content.parts.map(p => p.text || "").join("").trim();
      if (txt) {
        _speakIfEnabled(bot, txt);
        return txt;
      }
      return "[API] " + ((d && d.error && d.error.message) || "No response.");
    }).catch(e => "[API ERROR] " + e.message);
  }

  let _voiceInitTimer = null;
  let _voiceSilenceTimer = null;
  let _voiceUnlockTimer = null;
  let _voiceCancelFlag = false;
  let _voiceStream = null;
  let _voiceEqRaf = null;
  let _voiceAudioCtx = null;

  function _clearVoiceTimers() {
    if (_voiceInitTimer) { clearTimeout(_voiceInitTimer); _voiceInitTimer = null; }
    if (_voiceSilenceTimer) { clearTimeout(_voiceSilenceTimer); _voiceSilenceTimer = null; }
    if (_voiceUnlockTimer) { clearTimeout(_voiceUnlockTimer); _voiceUnlockTimer = null; }
  }

  function _stopVoice(cancelled) {
    _voiceCancelFlag = !!cancelled;
    _clearVoiceTimers();
    _voiceActive = false;
    if (_voiceEqRaf) { cancelAnimationFrame(_voiceEqRaf); _voiceEqRaf = null; }
    if (_voiceStream) { try { _voiceStream.getTracks().forEach(t => t.stop()); } catch (_) {} _voiceStream = null; }
    if (_voiceAudioCtx) { try { _voiceAudioCtx.close(); } catch (_) {} _voiceAudioCtx = null; }
    try { if (_voiceRec) _voiceRec.stop(); } catch (_) {}
    _voiceRec = null;
    const mic = document.getElementById("squadMicBtn");
    const bar = document.getElementById("squadVoiceBar");
    if (mic) mic.classList.remove("is-listening");
    if (bar) bar.classList.remove("is-active");
    if (cancelled) {
      const inp = document.getElementById("squadPromptInput");
      if (inp) inp.value = "";
    }
  }
  window._jchStopSquadVoice = _stopVoice;

  function _toggleVoice() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      _log.push({ who: "sys", label: "VOICE", text: "Speech recognition is not supported on this browser." });
      _renderSquadUI();
      return;
    }
    if (_voiceActive) { _stopVoice(false); return; }
    const inp = document.getElementById("squadPromptInput");
    const mic = document.getElementById("squadMicBtn");
    const bar = document.getElementById("squadVoiceBar");
    const status = document.getElementById("squadVoiceText");
    _voiceCancelFlag = false;
    try {
      const rec = new SR();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = "en-US";
      _voiceRec = rec;
      _voiceActive = true;
      if (mic) mic.classList.add("is-listening");
      if (bar) bar.classList.add("is-active");
      if (status) status.textContent = "Listening... Speak now";
      let finalText = "";
      const resetSilence = (ms) => {
        if (_voiceInitTimer) { clearTimeout(_voiceInitTimer); _voiceInitTimer = null; }
        if (_voiceSilenceTimer) clearTimeout(_voiceSilenceTimer);
        _voiceSilenceTimer = setTimeout(() => {
          try { rec.stop(); } catch (_) {}
          _voiceUnlockTimer = setTimeout(() => { if (_voiceActive) _stopVoice(false); }, 400);
        }, ms);
      };
      _voiceInitTimer = setTimeout(() => {
        if (_voiceActive) {
          if (status) status.textContent = "No speech detected";
          _stopVoice(false);
        }
      }, 5000);
      rec.onspeechstart = function () { resetSilence(1600); };
      rec.onspeechend = function () { resetSilence(700); };
      rec.onresult = function (ev) {
        let interim = "";
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const t = ev.results[i][0].transcript;
          if (ev.results[i].isFinal) finalText += (finalText ? " " : "") + t.trim();
          else interim += t;
        }
        const combined = (finalText + (interim ? " " + interim.trim() : "")).trim();
        if (inp) inp.value = combined;
        if (status) status.textContent = combined || "Listening... Speak now";
        resetSilence(1600);
      };
      rec.onerror = function (ev) {
        const err = (ev && ev.error) || "";
        if (err === "not-allowed" || err === "no-speech" || err === "network") {
          _log.push({ who: "sys", label: "VOICE", text: "Mic error: " + err });
        }
        _stopVoice(false);
      };
      rec.onend = function () {
        const wasCancelled = _voiceCancelFlag;
        const autoSend = (function () { try { return localStorage.getItem(SK_VOICE_AUTO) === "1"; } catch (_) { return false; } })();
        _stopVoice(wasCancelled);
        if (!wasCancelled && autoSend && inp && inp.value.trim()) {
          const form = document.getElementById("squadPromptForm");
          if (form) form.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
        }
      };
      rec.start();
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia && (window.AudioContext || window.webkitAudioContext)) {
        navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
          if (!_voiceActive) { stream.getTracks().forEach(t => t.stop()); return; }
          _voiceStream = stream;
          const AC = window.AudioContext || window.webkitAudioContext;
          _voiceAudioCtx = new AC();
          const src = _voiceAudioCtx.createMediaStreamSource(stream);
          const an = _voiceAudioCtx.createAnalyser();
          an.fftSize = 32;
          src.connect(an);
          const data = new Uint8Array(an.frequencyBinCount);
          const tickEq = function () {
            if (!_voiceActive) return;
            an.getByteFrequencyData(data);
            const spans = document.querySelectorAll("#squadVoiceBar .squad-eq span");
            let sum = 0;
            spans.forEach(function (sp, idx) {
              const v = data[idx + 1] || 0;
              sum += v;
              sp.style.height = Math.max(4, Math.min(18, Math.round(4 + (v / 255) * 14))) + "px";
            });
            if (bar) {
              bar.classList.toggle("is-speaking", sum > 90);
              bar.classList.toggle("is-pausing", sum <= 90);
            }
            _voiceEqRaf = requestAnimationFrame(tickEq);
          };
          _voiceEqRaf = requestAnimationFrame(tickEq);
        }).catch(function () {});
      }
    } catch (_) {
      _stopVoice(false);
    }
  }

  function _renderBotSettingsInto(botId) {
    const body = document.getElementById("aiSquadBotSettingsBody");
    if (!body) return;
    const bot = _bots.find(b => b.id === botId) || _bots.find(b => b.id === _activeAgent) || _bots[0];
    if (!bot) return;
    const isBuiltIn = DEFAULT_BOTS.some(d => d.id === bot.id);
    const autoVoice = (function () { try { return localStorage.getItem(SK_VOICE_AUTO) === "1"; } catch (_) { return false; } })();
    body.innerHTML =
      '<form class="brand-edit-box" id="botSettingsForm" data-bot-id="' + bot.id + '">' +
        '<label style="font-size:0.75rem; color:var(--muted);">Bot Name<input type="text" id="bsName" required value="' + String(bot.name || "").replace(/"/g, "&quot;") + '" style="width:100%; margin-top:4px;"></label>' +
        '<label style="font-size:0.75rem; color:var(--muted);">Custom Instructions / System Prompt<textarea id="bsInstr" rows="4" style="width:100%; margin-top:4px;">' + String(bot.instructions || bot.role || "").replace(/</g, "&lt;") + '</textarea></label>' +
        '<label style="font-size:0.75rem; color:var(--muted);">Gemini Model<select id="bsModel" style="width:100%; margin-top:4px;">' +
          '<option value="gemini-3.5-flash-lite"' + ((bot.model || "gemini-3.5-flash-lite") === "gemini-3.5-flash-lite" ? " selected" : "") + '>gemini-3.5-flash-lite (fast)</option>' +
          '<option value="gemini-3.5-pro"' + (bot.model === "gemini-3.5-pro" ? " selected" : "") + '>gemini-3.5-pro (deep reasoning)</option>' +
        '</select></label>' +
        '<label style="font-size:0.75rem; color:var(--muted);">Temperature: <span id="bsTempVal">' + Number(typeof bot.temp === "number" ? bot.temp : 0.4).toFixed(1) + '</span><input type="range" id="bsTemp" min="0" max="1" step="0.1" value="' + Number(typeof bot.temp === "number" ? bot.temp : 0.4) + '" style="width:100%; margin-top:4px;"></label>' +
        '<label class="uplinks-file-lbl"><input type="checkbox" id="bsGround"' + (bot.grounding ? " checked" : "") + '> Google Search Grounding (auto-on for Archivist)</label>' +
        '<label class="uplinks-file-lbl"><input type="checkbox" id="bsSpeak"' + (bot.speak ? " checked" : "") + '> Speak Replies (speechSynthesis)</label>' +
        '<label class="uplinks-file-lbl"><input type="checkbox" id="bsAutoVoice"' + (autoVoice ? " checked" : "") + '> Auto-Send Voice-to-Text</label>' +
        '<label style="font-size:0.75rem; color:var(--muted);">Gemini API Key (leave blank to keep)<div class="brand-edit-row" style="margin-top:4px;"><input type="password" id="bsApiKey" placeholder="Replace key..." autocomplete="off" style="flex:1;"><button type="button" class="btn sm" id="bsClearKeyBtn">Clear Key</button></div></label>' +
        '<div class="brand-edit-row" style="margin-top:8px;">' +
          '<button type="submit" class="btn primary sm">Save Settings</button>' +
          (!isBuiltIn ? '<button type="button" class="btn sm" id="bsDeleteBotBtn" data-del-bot="' + bot.id + '">Delete Bot</button>' : '') +
        '</div>' +
      '</form>';
  }

  function _formatSquadMarkdown(rawText) {
    let s = String(rawText || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const blocks = [];
    s = s.replace(/```([a-z0-9_-]*)\n?([\s\S]*?)```/gi, function (_m, lang, code) {
      const idx = blocks.length;
      blocks.push('<div class="squad-code-wrap"><button type="button" class="btn sm squad-code-copy" data-copy-code="1">Copy</button><pre><code>' + code.trim() + '</code></pre></div>');
      return "\u0000BLOCK" + idx + "\u0000";
    });
    s = s.replace(/^###\s+(.+)$/gm, "<h3>$1</h3>");
    s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/`([^`]+)`/g, "<code>$1</code>");
    s = s.replace(/(?:^|\n)((?:[\*-]\s+.+(?:\n|$))+)/g, function (_m, list) {
      const lis = list.trim().split(/\n/).map(function (ln) {
        return "<li>" + ln.replace(/^[\*-]\s+/, "") + "</li>";
      }).join("");
      return "\n<ul>" + lis + "</ul>\n";
    });
    s = s.replace(/\u0000BLOCK(\d+)\u0000/g, function (_m, i) { return blocks[Number(i)] || ""; });
    return '<span class="squad-md">' + s + '</span>';
  }
  window._formatSquadMarkdown = _formatSquadMarkdown;

  function _renderSquadUI() {
    const body = document.getElementById("aiSquadBody");
    if (!body) return;
    const savedKey = (function () { try { return localStorage.getItem(SK_KEY) ? "••••••••" : ""; } catch (_) { return ""; } })();
    const tabs = _bots.map(b =>
      '<button type="button" class="owner-tab-btn' + (_activeAgent === b.id ? " active" : "") + '" data-squad-agent="' + b.id + '">' + b.name + '</button>'
    ).join("") +
      '<button type="button" class="owner-tab-btn' + (_activeAgent === "warroom" ? " active" : "") + '" data-squad-agent="warroom">War Room</button>';
    const geminiUrl = (function () { try { return localStorage.getItem(SK_GEMINI_URL) || "https://google.com"; } catch (_) { return "https://google.com"; } })();
    const threadBar = (_activeAgent === "gemini")
      ? '<div class="squad-thread-bar"><a class="btn primary sm" href="' + geminiUrl.replace(/"/g, "&quot;") + '" target="_blank" rel="noopener noreferrer">Open Latest Gemini Thread &#8599;</a><input type="url" id="squadGeminiUrlInput" placeholder="Update Gemini thread URL..." value="' + geminiUrl.replace(/"/g, "&quot;") + '"><button type="button" class="btn sm" id="squadSaveGeminiUrlBtn">Save</button></div>'
      : '';
    const feed = _log.slice(-28).map((item, idx) =>
      '<div class="squad-msg squad-' + item.who + '"><strong>' + item.label + ':</strong> ' + _formatSquadMarkdown(item.text) +
        (item.copyBtn ? ' <button type="button" class="btn sm squad-copy-btn" data-copy-idx="' + idx + '">Copy Handoff</button>' : '') +
        (item.collabJson ? ' <div class="squad-collab-actions"><button type="button" class="btn primary sm" data-import-collab-idx="' + idx + '">Add to Fast Food Collabs</button><button type="button" class="btn sm" data-copy-collab-idx="' + idx + '">Copy collabs.js Snippet</button>' + (item.importedId ? '<button type="button" class="btn sm" data-del-collab-id="' + item.importedId + '">Delete Collab</button>' : '') + '</div>' : '') +
      '</div>'
    ).join("") || '<div class="sub">4-bot team ready (Rules #1–#13). Try <code>brief me</code>, <code>missing collabs</code>, <code>open tasks</code>, or tap the mic.</div>';
    const quickChips =
      '<div class="squad-chips">' +
        '<button type="button" class="btn sm" data-squad-chip="brief me">Brief Me</button>' +
        '<button type="button" class="btn sm" data-squad-chip="missing collabs">Missing Collabs</button>' +
        '<button type="button" class="btn sm" data-squad-chip="open tasks">Open Tasks</button>' +
        '<button type="button" class="btn sm" data-squad-chip="handoff prompt">Handoff Prompt</button>' +
      '</div>';
    body.innerHTML =
      '<div class="owner-tabs squad-tabs">' + tabs + '</div>' +
      quickChips +
      threadBar +
      '<div class="squad-feed" id="squadFeed">' + feed + '</div>' +
      '<div class="squad-voice-bar" id="squadVoiceBar">' +
        '<span class="squad-eq"><span></span><span></span><span></span><span></span></span>' +
        '<span id="squadVoiceText">Listening... Speak now</span>' +
        '<span class="squad-voice-actions"><button type="button" class="btn primary sm" id="squadVoiceStopBtn">&#10003; Done</button><button type="button" class="btn sm" id="squadVoiceCancelBtn">&times;</button></span>' +
      '</div>' +
      '<form id="squadPromptForm" class="squad-form">' +
        '<input type="text" id="squadPromptInput" placeholder="Command or ask squad..." autocomplete="off" required>' +
        '<button type="button" class="squad-mic-btn" id="squadMicBtn" title="Voice input" aria-label="Voice input">&#127908;</button>' +
        '<button type="submit" class="btn primary sm">Send</button>' +
      '</form>' +
      '<div class="squad-meta">' +
        (savedKey
          ? '<span class="squad-key-ok">API Key &#10003;</span>'
          : '<input type="password" id="squadKeyInput" placeholder="Optional free Gemini API key" autocomplete="off"><button type="button" class="btn sm" id="squadSaveKeyBtn">Save Key</button>') +
        '<button type="button" class="btn sm" id="squadBotSettingsBtn">Bot Settings</button>' +
        '<button type="button" class="btn sm" id="squadNewBotBtn">+ New Bot</button>' +
      '</div>';
    const feedEl = document.getElementById("squadFeed");
    if (feedEl) feedEl.scrollTop = feedEl.scrollHeight;
  }

  function _extractCollabJson(txt) {
    const m = String(txt || "").match(/```json\s*([\s\S]*?)```/i);
    if (!m) return null;
    try {
      const obj = JSON.parse(m[1].trim());
      if (obj && typeof obj === "object" && (obj.chain || obj.currentTitle) && (obj.collections || obj.id)) return obj;
    } catch (_) {}
    return null;
  }

  function _submitSquadPrompt(text) {
    const clean = String(text || "").trim();
    if (!clean) return;
    _log.push({ who: "user", label: "YOU", text: clean });
    const localReply = _tryLocalRoute(clean);
    if (localReply) {
      _log.push({ who: "bot", label: clean.toLowerCase().includes("handoff prompt") ? "Gemini" : "J.A.R.V.I.S.", text: localReply, copyBtn: clean.toLowerCase().includes("handoff prompt") });
      _renderSquadUI();
      return;
    }
    if (_activeAgent === "warroom") {
      const order = ["archivist", "jarvis", "qbranch", "gemini"];
      const ordered = order.map(id => _bots.find(b => b.id === id)).filter(Boolean).concat(_bots.filter(b => order.indexOf(b.id) === -1));
      ordered.forEach((b, idx) => {
        setTimeout(() => {
          _callGemini(b, clean).then(rep => {
            _log.push({ who: "bot", label: b.name, text: rep, copyBtn: b.id === "gemini", collabJson: b.id === "archivist" ? _extractCollabJson(rep) : null });
            _renderSquadUI();
          });
        }, idx * 1500);
      });
    } else {
      const bot = _bots.find(b => b.id === _activeAgent) || _bots[0];
      _callGemini(bot, clean).then(rep => {
        _log.push({ who: "bot", label: bot.name, text: rep, copyBtn: bot.id === "gemini", collabJson: bot.id === "archivist" ? _extractCollabJson(rep) : null });
        _renderSquadUI();
      });
    }
    _renderSquadUI();
  }

  window.openAiSquad = function () {
    if (typeof window.openDetail === "function") window.openDetail("ai-squad", "ai-squad");
  };
  window._jchRenderSquadInto = _renderSquadUI;
  window._jchRenderBotSettingsInto = _renderBotSettingsInto;
  window.jchExportAiSquad = function () { return { bots: _bots, memory: _mem }; };
  window.jchImportAiSquad = function (obj) {
    if (!obj || typeof obj !== "object") return;
    if (Array.isArray(obj.bots) && obj.bots.length) { _bots = _mergeDefaultBots(obj.bots); _saveJson(SK_BOTS, _bots); }
    if (Array.isArray(obj.memory)) { _mem = obj.memory; _compactAndSaveMem(); }
  };

  if (typeof document !== "undefined") {
    document.addEventListener("input", function (e) {
      if (e.target && e.target.id === "bsTemp") {
        const lbl = document.getElementById("bsTempVal");
        if (lbl) lbl.textContent = Number(e.target.value || 0).toFixed(1);
      }
    });
    document.addEventListener("click", function (e) {
      if (e.target.closest && e.target.closest("#openAiSquadBtn")) {
        if (document.body.classList.contains("theme-007") && typeof window.fireActiveQwatchGun === "function") { try { window.fireActiveQwatchGun(false); } catch (_) {} }
        window.openAiSquad();
        return;
      }
      const ag = e.target.closest && e.target.closest("[data-squad-agent]");
      if (ag) { _activeAgent = ag.getAttribute("data-squad-agent") || "jarvis"; _renderSquadUI(); return; }
      const chip = e.target.closest && e.target.closest("[data-squad-chip]");
      if (chip) { _submitSquadPrompt(chip.getAttribute("data-squad-chip") || ""); return; }
      const impCol = e.target.closest && e.target.closest("[data-import-collab-idx]");
      if (impCol) {
        const slice = _log.slice(-28);
        const item = slice[Number(impCol.getAttribute("data-import-collab-idx"))];
        if (item && item.collabJson && typeof window.jchImportFullCollabProfile === "function") {
          window.jchImportFullCollabProfile(item.collabJson).then(function (prof) {
            if (prof) {
              _log.push({ who: "sys", label: "ARCHIVIST", text: "Added " + prof.chain + " to Fast Food Collabs!" });
              if (typeof window.openDetail === "function") window.openDetail("collab-chain", prof.id);
            }
          });
        }
        return;
      }
      const cpyCol = e.target.closest && e.target.closest("[data-copy-collab-idx]");
      if (cpyCol) {
        const slice = _log.slice(-28);
        const item = slice[Number(cpyCol.getAttribute("data-copy-collab-idx"))];
        if (item && item.collabJson && navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(JSON.stringify(item.collabJson, null, 2) + ",").catch(() => {});
          cpyCol.textContent = "Copied";
          setTimeout(() => { cpyCol.textContent = "Copy collabs.js Snippet"; }, 1200);
        }
        return;
      }
      const cp = e.target.closest && e.target.closest("[data-copy-idx]");
      if (cp) {
        const slice = _log.slice(-28);
        const item = slice[Number(cp.getAttribute("data-copy-idx"))];
        if (item && navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(item.text).catch(() => {});
          cp.textContent = "Copied";
          setTimeout(() => { cp.textContent = "Copy Handoff"; }, 1200);
        }
        return;
      }
      if (e.target.closest && e.target.closest("#squadMicBtn")) { _toggleVoice(); return; }
      if (e.target.closest && e.target.closest("#squadVoiceStopBtn")) { _stopVoice(false); return; }
      if (e.target.closest && e.target.closest("#squadVoiceCancelBtn")) { _stopVoice(true); return; }
      if (e.target.closest && e.target.closest("#squadSaveGeminiUrlBtn")) {
        const uInp = document.getElementById("squadGeminiUrlInput");
        const uVal = uInp ? uInp.value.trim() : "";
        if (uVal && /^https?:\/\//i.test(uVal)) { try { localStorage.setItem(SK_GEMINI_URL, uVal); } catch (_) {} _renderSquadUI(); }
        return;
      }
      const cc = e.target.closest && e.target.closest("[data-copy-code]");
      if (cc) {
        const pre = cc.parentElement && cc.parentElement.querySelector("pre");
        if (pre && navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(pre.textContent || "").catch(() => {});
          cc.textContent = "Copied";
          setTimeout(() => { cc.textContent = "Copy"; }, 1200);
        }
        return;
      }
      const dc = e.target.closest && e.target.closest("[data-del-collab-id]");
      if (dc && typeof window.jchDeleteCustomCollab === "function") {
        const cid = dc.getAttribute("data-del-collab-id");
        window.jchDeleteCustomCollab(cid).then(() => {
          _log.push({ who: "sys", label: "ARCHIVIST", text: "Deleted custom collab: " + cid });
          _renderSquadUI();
        });
        return;
      }
      if (e.target.closest && e.target.closest("#testTypingSoundBtn")) { try { if (typeof ensureAudioContext === "function") ensureAudioContext(); if (typeof loadUplinkTapBuffer === "function") loadUplinkTapBuffer(); if (typeof window.playUplinkTapSound === "function") window.playUplinkTapSound(false); } catch (_) {} return; }
      if (e.target.closest && e.target.closest("#squadSaveKeyBtn")) {
        const inp = document.getElementById("squadKeyInput");
        const val = inp ? inp.value.trim() : "";
        if (val) { try { localStorage.setItem(SK_KEY, val); } catch (_) {} inp.value = ""; _log.push({ who: "sys", label: "SYSTEM", text: "Gemini API key saved locally in browser storage." }); _renderSquadUI(); }
        return;
      }
      if (e.target.closest && e.target.closest("#squadBotSettingsBtn")) {
        const targetId = _activeAgent === "warroom" ? _bots[0].id : _activeAgent;
        if (typeof window.openDetail === "function") window.openDetail("ai-squad-bot-settings", targetId);
        return;
      }
      if (e.target.closest && e.target.closest("#bsClearKeyBtn")) {
        try { localStorage.removeItem(SK_KEY); } catch (_) {}
        _log.push({ who: "sys", label: "SYSTEM", text: "Gemini API key cleared." });
        if (typeof window.openDetail === "function") window.openDetail("ai-squad", "ai-squad");
        return;
      }
      if (e.target.closest && e.target.closest("#bsDeleteBotBtn")) {
        const delId = e.target.closest("#bsDeleteBotBtn").getAttribute("data-del-bot");
        if (delId && !DEFAULT_BOTS.some(d => d.id === delId)) {
          _bots = _bots.filter(b => b.id !== delId);
          _saveJson(SK_BOTS, _bots);
          _activeAgent = _bots[0].id;
          if (typeof window.openDetail === "function") window.openDetail("ai-squad", "ai-squad");
        }
        return;
      }
      if (e.target.closest && e.target.closest("#squadNewBotBtn")) {
        if (typeof window.openDetail === "function") window.openDetail("ai-squad-new-bot", "ai-squad-new-bot");
      }
    });
    document.addEventListener("submit", function (e) {
      if (e.target && e.target.id === "botSettingsForm") {
        e.preventDefault();
        const bid = e.target.getAttribute("data-bot-id");
        const bot = _bots.find(b => b.id === bid);
        if (bot) {
          bot.name = (document.getElementById("bsName").value || bot.name).trim();
          bot.instructions = (document.getElementById("bsInstr").value || "").trim();
          bot.model = document.getElementById("bsModel").value || "gemini-3.5-flash-lite";
          bot.temp = parseFloat(document.getElementById("bsTemp").value) || 0.4;
          bot.grounding = !!document.getElementById("bsGround").checked;
          bot.speak = !!document.getElementById("bsSpeak").checked;
          _saveJson(SK_BOTS, _bots);
        }
        const _newKeyEl = document.getElementById("bsApiKey");
        if (_newKeyEl && _newKeyEl.value.trim()) { try { localStorage.setItem(SK_KEY, _newKeyEl.value.trim()); } catch (_) {} }
        try { localStorage.setItem(SK_VOICE_AUTO, document.getElementById("bsAutoVoice").checked ? "1" : "0"); } catch (_) {}
        if (typeof window.openDetail === "function") window.openDetail("ai-squad", "ai-squad");
        return;
      }
      if (e.target && e.target.id === "newBotForm") {
        e.preventDefault();
        const nm = (document.getElementById("nbName").value || "").trim();
        const rl = (document.getElementById("nbRole").value || "").trim();
        const fc = (document.getElementById("nbFocus").value || "").trim();
        if (nm) {
          _bots.push({ id: "bot-" + Date.now(), name: nm, role: rl + (fc ? " — " + fc : ""), instructions: fc || rl, model: "gemini-3.5-flash-lite", temp: 0.4, grounding: false, speak: false });
          _saveJson(SK_BOTS, _bots);
          if (typeof window.openDetail === "function") window.openDetail("ai-squad", "ai-squad");
        }
        return;
      }
      if (!e.target || e.target.id !== "squadPromptForm") return;
      e.preventDefault();
      const inp = document.getElementById("squadPromptInput");
      const text = inp ? inp.value.trim() : "";
      if (!text) return;
      inp.value = "";
      _submitSquadPrompt(text);
    });
  }
})();
/* === v0.2.83 BETA: Live Deployment Detector === */
(function initLiveDeploymentDetector() {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  if (window._jchLiveDeployDetectorInit) return;
  window._jchLiveDeployDetectorInit = true;

  let _notifiedVersion = null;
  let _polling = false;

  if ("Notification" in window && Notification.permission === "default") {
    document.addEventListener("pointerdown", function _reqNotifOnce() {
      try {
        if ("Notification" in window && Notification.permission === "default") {
          const p = Notification.requestPermission();
          if (p && typeof p.catch === "function") p.catch(function () {});
        }
      } catch (_) {}
    }, { once: true, passive: true });
  }

  function _showLiveUpdateBanner(newVer, circle, alertLine) {
    const _isTest = typeof newVer === "string" && newVer.endsWith(" TEST");
    if (!newVer || (!_isTest && (newVer === _notifiedVersion || newVer === window.JCH_APP_VERSION))) return;
    if (!_isTest) _notifiedVersion = newVer;
    const _is007 = (typeof hubThemeMode !== "undefined" && hubThemeMode === "007") || (document.body && document.body.classList.contains("theme-007"));
    const _firstLine = String(alertLine || "").split(/\r?\n/)[0].trim();
    const _c = circle || (_firstLine.includes("🔴") ? "🔴" : (_firstLine.includes("🟡") ? "🟡" : "🟢"));
    const _strippedCore = _firstLine.replace(/^[🟢🟡🔴\s]+|[🟢🟡🔴\s]+$/g, "").trim();
    const _coreMsg = _strippedCore || (_is007 ? ("Q-WATCH UPDATE LIVE: " + newVer) : ("J.A.R.V.I.S. UPDATE LIVE: " + newVer));
    const _notifTitle = _is007 ? "Q-WATCH // 007 Live Update" : "J.A.R.V.I.S. Command Hub Live";
    const _notifBody = _c + " " + _coreMsg + " " + _c;
    const _bannerLabel = _c + " " + _coreMsg + " " + _c;

    try {
      if (typeof window.playDeployUpdateAlert === "function") window.playDeployUpdateAlert(_is007 ? "007" : "jarvis");
      else if (typeof window.playBootStepBeep === "function") window.playBootStepBeep(2);
    } catch (_) {}

    try {
      if ("Notification" in window && Notification.permission === "granted") {
        const n = new Notification(_notifTitle, {
          body: _notifBody,
          tag: "jch-live-update-" + newVer
        });
        n.onclick = function () {
          try { window.focus(); } catch (_) {}
          if (!_isTest) window.location.reload();
        };
      }
    } catch (_) {}

    try {
      const prev = document.getElementById("jchLiveUpdateBanner");
      if (prev && prev.parentNode) prev.parentNode.removeChild(prev);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.id = "jchLiveUpdateBanner";
      btn.className = "jch-live-update-banner is-live " + (_is007 ? "theme-007-banner" : "theme-jarvis-banner");
      btn.setAttribute("role", "alert");
      btn.setAttribute("aria-label", _bannerLabel);
      const dLeft = document.createElement("span"); dLeft.className = "jch-banner-dot"; dLeft.textContent = _c;
      const bTxt = document.createElement("span"); bTxt.className = "jch-banner-text"; bTxt.textContent = _coreMsg + " — TAP TO APPLY";
      const dRight = document.createElement("span"); dRight.className = "jch-banner-dot"; dRight.textContent = _c;
      btn.appendChild(dLeft); btn.appendChild(bTxt); btn.appendChild(dRight);
      btn.addEventListener("click", function () {
        if (_isTest) { if (btn.parentNode) btn.parentNode.removeChild(btn); return; }
        try {
          if (typeof caches !== "undefined" && caches && typeof caches.keys === "function") {
            caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k); })); }).finally(function () { window.location.reload(); });
            return;
          }
        } catch (_ce) {}
        window.location.reload();
      });
      document.body.appendChild(btn);
    } catch (_) {}
  }
  window._jchTestLiveUpdateAlert = function () {
    _showLiveUpdateBanner((window.JCH_APP_VERSION || "v0.2.83 BETA") + " TEST", "🟡", "");
  };

  function _checkLiveDeployment() {
    if (_polling || typeof fetch !== "function") return;
    _polling = true;
    fetch("./data.js?t=" + Date.now(), { cache: "no-store" })
      .then(function (res) {
        if (!res || !res.ok) return null;
        return res.text();
      })
      .then(function (txt) {
        if (!txt) return;
        const m = txt.match(/window\.JCH_APP_VERSION\s*=\s*["']([^"']+)["']/);
        const newVer = m && m[1] ? m[1].trim() : "";
        if (newVer && newVer !== window.JCH_APP_VERSION) {
          fetch("./deploy-alert.txt?t=" + Date.now(), { cache: "no-store" })
            .then(function (ar) { return ar && ar.ok ? ar.text() : ""; })
            .then(function (alertTxt) {
              const _al = (alertTxt || "").trim();
              const _firstLine = _al.split(/\r?\n/)[0].trim();
              const _circle = _firstLine.includes("🔴") ? "🔴" : (_firstLine.includes("🟡") ? "🟡" : "🟢");
              _showLiveUpdateBanner(newVer, _circle, _firstLine);
            })
            .catch(function () {
              _showLiveUpdateBanner(newVer, "🟢", "");
            });
        }
      })
      .catch(function () {})
      .finally(function () {
        _polling = false;
      });
  }

  window._jchCheckLiveDeployment = _checkLiveDeployment;
  setInterval(_checkLiveDeployment, 25000);
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") _checkLiveDeployment();
  });
})();
/* === v0.2.83 BETA: 2500ms Boot Watchdog Timer === */
(function initBootWatchdog() {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  if (window._jchBootWatchdogInit) return;
  window._jchBootWatchdogInit = true;
  setTimeout(function () {
    try {
      if (!document.body || !document.body.classList.contains("boot-locked")) return;
      const eb = document.getElementById("bootEngageBtn");
      const bo = document.getElementById("bootOverlay");
      if (bo && bo.classList.contains("boot-hidden")) return;
      if (eb && !window._jchBootReadyToEngage) {
        eb.disabled = false;
        eb.style.display = "inline-flex";
        eb.style.opacity = "1";
        eb.style.pointerEvents = "auto";
        eb.style.visibility = "visible";
      }
      const pc = document.getElementById("bootPct");
      if (pc && pc.textContent === "0%") pc.textContent = "100%";
      const st = document.getElementById("bootStatus");
      if (st && /INITIALIZING/i.test(st.textContent || "")) st.textContent = "SYSTEMS READY — TAP TO ENGAGE";
    } catch (err) {
      console.warn(err);
    }
  }, 2500);
})();
/* === v0.2.83 BETA: Deterministic 0%->100% Boot Progression & 2500ms Failsafe === */
(function initDeterministicBootV92() {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  if (window._jchBootV92Init) return;
  window._jchBootV92Init = true;

  function _setBootPct(pct, label) {
    try {
      const pStr = Math.max(0, Math.min(100, pct)) + "%";
      const bp = document.getElementById("bootProgressFill");
      const bt = document.getElementById("bootPct");
      const qb = document.getElementById("qwBootCrtBarFill");
      const qt = document.getElementById("qwBootCrtPct");
      const bs = document.getElementById("bootStatus");
      const qs = document.getElementById("qwBootCrtStatus");
      if (bp) bp.style.width = pStr;
      if (bt) bt.textContent = pStr;
      if (qb) qb.style.width = pStr;
      if (qt) qt.textContent = pStr;
      if (label) {
        if (bs) bs.textContent = label;
        if (qs) qs.textContent = label;
      }
    } catch (err) {
      console.warn(err);
    }
  }

  window._jchCompleteBootProgress = function () {
    window._jchBootReadyToEngage = true;
    _setBootPct(100, "ONLINE");
    try {
      const eb = document.getElementById("bootEngageBtn");
      const bo = document.getElementById("bootOverlay");
      if (bo && bo.classList.contains("boot-hidden")) return;
      if (bo) {
        bo.classList.remove("boot-running");
        bo.classList.add("boot-ready");
        bo.style.pointerEvents = "auto";
      }
      if (eb) {
        eb.disabled = false;
        eb.classList.add("is-ready");
        eb.style.display = "inline-flex";
        eb.style.opacity = "1";
        eb.style.pointerEvents = "auto";
        eb.style.visibility = "visible";
      }
    } catch (err) {
      console.warn(err);
    }
  };

  // v0.2.83 BETA: Premature click-anywhere unlock removed so the full cinematic sequence completes uninterrupted.

  function _startDeterministicProg() {
    if (window._jchBootProgStarted) return;
    window._jchBootProgStarted = true;
    const steps = [
      [0,    0,   "STANDBY"],
      [850,  18,  "INITIALIZING CORE"],
      [1750, 36,  "LINKING AUDIO MATRIX"],
      [2750, 58,  "SYNCING TELEMETRY"],
      [3850, 78,  "CALIBRATING OPTICS"],
      [4900, 92,  "ARMING DISPLAY CRT"],
      [5800, 100, "ONLINE"]
    ];
    steps.forEach(function (pair, idx) {
      setTimeout(function () {
        if (!document.body || !document.body.classList.contains("boot-locked")) return;
        _setBootPct(pair[1], pair[2]);
        /* v0.2.83 BETA: playBootStepBeep driven strictly once by runBootSequence() (zero double-beep collision) */
        const _is007Mode = (typeof hubThemeMode !== "undefined" && hubThemeMode === "007");
        if (pair[1] === 92) {
          if (_is007Mode) {
            const bw = document.getElementById("qwBootWatchWrap");
            if (bw) bw.classList.add("qw-crt-tv-off");
                } else {
            try { if (typeof playSfx === "function") playSfx("tick"); } catch (_) {}
          }
        }
        if (pair[1] === 100) {
          const boZoom = document.getElementById("bootOverlay");
          if (boZoom) boZoom.classList.add("boot-zooming");
          const _appSh = document.querySelector(".app-shell");
          if (_appSh) {
            if (_is007Mode) _appSh.style.display = "flex";
            _appSh.style.visibility = "visible";
            _appSh.style.opacity = "0";
            void _appSh.offsetHeight;
          }
          const _zoomTarget = document.querySelector(
            _is007Mode
              ? "#bootOverlay .qw-boot-watch-wrap"
              : "#bootOverlay .boot-arc-emblem"
          );
          const _destEl = document.getElementById(_is007Mode ? "qwatchInteractiveWrap" : "jarvisArcCenterpiece");
          if (_zoomTarget) {
            const bRect = _zoomTarget.getBoundingClientRect();
            const tRect = _destEl ? _destEl.getBoundingClientRect() : bRect;
            const dx = (tRect.left + tRect.width / 2) - (bRect.left + bRect.width / 2);
            const dy = (tRect.top + tRect.height / 2) - (bRect.top + bRect.height / 2);
            const targetScale = (tRect.width > 80 && bRect.width > 80) ? (tRect.width / bRect.width) : 1.25;
            _zoomTarget.style.animation = "none";
            _zoomTarget.style.willChange = "transform";
            requestAnimationFrame(function () {
              _zoomTarget.style.transition = "transform 0.80s cubic-bezier(0.22, 1, 0.36, 1)";
              _zoomTarget.style.transform = "translate3d(" + dx.toFixed(1) + "px, " + dy.toFixed(1) + "px, 0) scale(" + targetScale.toFixed(3) + ")";
            });
          }
          if (_is007Mode) { try { if (typeof window.playGunEquipIntro === "function") window.playGunEquipIntro(); } catch (_) {} }
          else { try { if (typeof playSfx === "function") playSfx("poweron"); } catch (_) {} }
          setTimeout(function () {
            if (boZoom) { boZoom.style.transition = "opacity 0.24s ease-out"; boZoom.style.opacity = "0"; }
            if (_appSh) { _appSh.style.transition = "opacity 0.24s ease-out"; _appSh.style.opacity = "1"; }
            setTimeout(function () {
              if (typeof window._jchUnlockBootHud === "function") window._jchUnlockBootHud();
              const qw = document.getElementById("qwatchInteractiveWrap");
              if (qw && _is007Mode) {
                qw.classList.remove("qw-screen-standby-off", "qw-tv-power-on");
                void qw.offsetWidth;
                qw.classList.add("qw-tv-power-on");
                setTimeout(function () { qw.classList.remove("qw-tv-power-on"); }, 380);
              }
            }, 240);
          }, 820);
        }
      }, pair[0]);
    });
    // Safety-net watchdog starts ONLY after user taps ENGAGE (8500ms >= full 5800ms+420ms sequence)
    setTimeout(function () {
      try {
        if (!document.body || !document.body.classList.contains("boot-locked")) return;
        window._jchCompleteBootProgress();
        if (typeof window._jchUnlockBootHud === "function") window._jchUnlockBootHud();
      } catch (err) {
        console.warn(err);
      }
    }, 8500);
  }

  window._jchStartDeterministicBootProg = _startDeterministicProg;
  // v0.2.83 BETA: Step 1 Standby — do NOT auto-start boot sequence until user taps #bootEngageBtn
  try {
    const bo0 = document.getElementById("bootOverlay");
    if (bo0 && document.documentElement.classList.contains("init-007")) bo0.classList.add("theme-007");
    if (document.body) document.body.classList.add("boot-locked");
    if (bo0) { bo0.classList.remove("boot-hidden", "boot-running"); bo0.classList.add("boot-ready"); bo0.removeAttribute("aria-hidden"); bo0.style.pointerEvents = "auto"; }
    _setBootPct(0, "STANDBY");
    const eb0 = document.getElementById("bootEngageBtn");
    if (eb0) { eb0.disabled = false; eb0.classList.add("is-ready"); eb0.style.display = "inline-flex"; eb0.style.opacity = "1"; eb0.style.pointerEvents = "auto"; eb0.style.visibility = "visible"; }
  } catch (err) { console.warn(err); }
})();

  document.addEventListener("click", function (ev) {
    const tb = ev.target && ev.target.closest ? ev.target.closest("#testLiveUpdateAlertBtn") : null;
    if (tb && typeof window._jchTestLiveUpdateAlert === "function") window._jchTestLiveUpdateAlert();
  });


/* === v0.2.83 BETA: Private Pre-Boot M4VRIK UI Poster Frame + START Button -> Instant Unmuted Video === */
(function () {
  "use strict";
  window._jchBrandIntroPlaying = false;
  let _m4Bound = false;
  let _m4Dismissing = false;
  function _syncSavedThemeUnderlay() {
    try {
      const saved = localStorage.getItem("jarvis_command_hub_theme_mode_v1");
      const is007 = saved === "007";
      if (document.body && document.body.classList) document.body.classList.toggle("theme-007", is007);
      const boot = document.getElementById("bootOverlay");
      if (boot && boot.classList) boot.classList.toggle("theme-007", is007);
    } catch (_e) {}
  }
  function _silenceHubAudioForIntro() {
    try { if (typeof stopCurrentVoice === "function") stopCurrentVoice(0.02); } catch (_e) {}
    try { if (typeof stopAll007StaticAudio === "function") stopAll007StaticAudio(); } catch (_e) {}
    try { isAmbientPlaying = false; } catch (_e) {}
    try { if (typeof periodicStaticTimer !== "undefined" && periodicStaticTimer) { clearTimeout(periodicStaticTimer); periodicStaticTimer = null; } } catch (_e) {}
    try {
      document.querySelectorAll("audio").forEach(function (a) { if (a && a.id !== "m4vrikVideoIntro") { try { a.pause(); } catch (_e) {} } });
    } catch (_e) {}
    const _ctx = window.audioCtx || (typeof window.ensureAudioContext === "function" ? window.ensureAudioContext() : null);
    const _t = (_ctx && typeof _ctx.currentTime === "number") ? _ctx.currentTime : 0;
    const _amb = window.ambientBus || (typeof ambientBus !== "undefined" ? ambientBus : null);
    const _sfx = window.sfxBus || (typeof sfxBus !== "undefined" ? sfxBus : null);
    const _mg = window.masterGain || (typeof masterGain !== "undefined" ? masterGain : null);
    try {
      [_amb, _sfx, _mg].forEach(function (bus) {
        if (!bus || !bus.gain) return;
        if (typeof bus.gain.cancelScheduledValues === "function") bus.gain.cancelScheduledValues(_t);
        if (typeof bus.gain.linearRampToValueAtTime === "function") bus.gain.linearRampToValueAtTime(0.0001, _t + 0.02);
        else bus.gain.value = 0.0001;
      });
    } catch (_e) {}
    try {
      if (_ctx && _ctx.state === "running" && typeof _ctx.suspend === "function") {
        const sp = _ctx.suspend();
        if (sp && typeof sp.catch === "function") sp.catch(function () {});
      }
    } catch (_e) {}
  }
  function _exitM4Fullscreen() {
    try { if (screen && screen.orientation && typeof screen.orientation.unlock === "function") screen.orientation.unlock(); } catch (_e) {}
    try {
      if (document.fullscreenElement && typeof document.exitFullscreen === "function") {
        const p = document.exitFullscreen();
        if (p && typeof p.catch === "function") p.catch(function () {});
      }
    } catch (_e) {}
  }
  function _revealBootOverlay() {
    _syncSavedThemeUnderlay();
    try {
      const boot = document.getElementById("bootOverlay");
      if (boot) {
        boot.classList.remove("hidden", "is-hidden");
        if (boot.style) boot.style.display = "";
      }
    } catch (_e) {}
  }
  window._m4EndHoldTimer = null;
  window._m4StartHoldTimer = null;
  let _m4IsSettingsReplay = false;
  function _startUnmutedVideoNow(vid, startBtn) {
    if (window._m4StartHoldTimer) { clearTimeout(window._m4StartHoldTimer); window._m4StartHoldTimer = null; }
    if (window._m4EndHoldTimer) { clearTimeout(window._m4EndHoldTimer); window._m4EndHoldTimer = null; }
    if (startBtn && startBtn.style) startBtn.style.display = "none";
    const _vTag = document.getElementById("m4vrikVersionTag");
    if (_vTag && _vTag.style) _vTag.style.display = "none";
    if (!vid) return;
    let _holdSec = 1.5;
    try {
      const _raw = localStorage.getItem("jch_intro_hold_sec_v1");
      if (_raw !== null && _raw !== "") {
        const _parsed = parseFloat(_raw);
        if (Number.isFinite(_parsed)) _holdSec = _parsed;
      }
    } catch (_e) {}
    _holdSec = Math.max(0.0, Math.min(4.0, _holdSec));
    try {
      vid.muted = false;
      vid.defaultMuted = false;
      if (typeof vid.removeAttribute === "function") vid.removeAttribute("muted");
      vid.volume = 1.0;
      if (_holdSec <= 2.0) {
        vid.currentTime = 0;
        const p = vid.play && vid.play();
        if (p && typeof p.catch === "function") p.catch(function () {});
      } else {
        vid.currentTime = 0;
        if (typeof vid.pause === "function") vid.pause();
        const _delayMs = Math.round((_holdSec - 2.0) * 1000);
        window._m4StartHoldTimer = setTimeout(function () {
          window._m4StartHoldTimer = null;
          try {
            const p = vid.play && vid.play();
            if (p && typeof p.catch === "function") p.catch(function () {});
          } catch (_e2) {}
        }, _delayMs);
      }
    } catch (_e) {}
  }
  function _dismissM4Intro() {
    window._jchBrandIntroPlaying = false;
    if (window._m4EndHoldTimer) { clearTimeout(window._m4EndHoldTimer); window._m4EndHoldTimer = null; }
    if (_m4Dismissing) return;
    _m4Dismissing = true;
    _syncSavedThemeUnderlay();
    const ov = document.getElementById("m4vrikBrandIntro");
    const vid = document.getElementById("m4vrikVideoIntro");
    const startBtn = document.getElementById("m4vrikStartBtn");
    const _vTag = document.getElementById("m4vrikVersionTag");
    if (startBtn && startBtn.style) startBtn.style.display = "none";
    if (_vTag && _vTag.style) _vTag.style.display = "none";
    if (ov && ov.classList) ov.classList.remove("is-expanded", "was-expanded", "is-playing");
    if (vid) {
      try { vid.pause(); } catch (_e) {}
      try { vid.currentTime = 0; } catch (_e) {}
    }
    _exitM4Fullscreen();
    const _returnToSettings = _m4IsSettingsReplay;
    _m4IsSettingsReplay = false;
    if (ov) {
      if (!_returnToSettings) _revealBootOverlay();
      ov.classList.add("is-hiding");
      if (ov.style) ov.style.opacity = "0";
      setTimeout(function () {
        ov.classList.add("is-hidden");
        ov.classList.remove("is-hiding");
        if (ov.style) ov.style.display = "none";
        window._jchBrandIntroPlaying = false;
        _m4Dismissing = false;
        if (_returnToSettings) {
          try {
            const _ctxR = window.audioCtx || (typeof window.ensureAudioContext === "function" ? window.ensureAudioContext() : null);
            if (_ctxR && _ctxR.state === "suspended" && typeof _ctxR.resume === "function") {
              const rp = _ctxR.resume(); if (rp && typeof rp.catch === "function") rp.catch(function () {});
            }
            const _tR = (_ctxR && typeof _ctxR.currentTime === "number") ? _ctxR.currentTime : 0;
            [window.masterGain, window.ambientBus, window.sfxBus].forEach(function (b) {
              if (b && b.gain) {
                if (typeof b.gain.cancelScheduledValues === "function") b.gain.cancelScheduledValues(_tR);
                if (typeof b.gain.setValueAtTime === "function") b.gain.setValueAtTime(1.0, _tR);
                else b.gain.value = 1.0;
              }
            });
            const _trkR = (document.body && document.body.classList.contains("theme-007")) ? "bond-watch" : "stark-v3";
            if (typeof window.startSoundscape === "function") window.startSoundscape(_trkR);
          } catch (_e) {}
        }
      }, 450);
    } else {
      window._jchBrandIntroPlaying = false;
      _m4Dismissing = false;
      if (!_returnToSettings) _revealBootOverlay();
    }
  }
  function _syncM4VideoInsets() {
    try {
      const _vf = document.getElementById("m4vrikVideoFrame");
      const _vid = document.getElementById("m4vrikVideoIntro");
      const _vw = window.innerWidth || 390;
      const _vh = window.innerHeight || 844;
      const _h16 = Math.min(_vw * 0.5625, _vh * 0.56);
      const _centeredPad = Math.max(0, Math.round((_vh - _h16) / 2));
      const _vr = (_vid && typeof _vid.getBoundingClientRect === "function") ? _vid.getBoundingClientRect() : { height: 0, top: 0, bottom: 0 };
      const _topPx = (_vr.height > 10 && _vr.top > 4) ? Math.round(_vr.top) : _centeredPad;
      const _botPx = (_vr.height > 10 && (_vh - _vr.bottom) > 4) ? Math.round(_vh - _vr.bottom) : _centeredPad;
      if (_vf && _vf.style) {
        _vf.style.setProperty("--m4-inset-top", _topPx + "px");
        _vf.style.setProperty("--m4-inset-bot", _botPx + "px");
        _vf.style.setProperty("--m4-inset-16x9", _topPx + "px");
      }
      const _ct = document.getElementById("m4vrikCurtainTop");
      const _cb = document.getElementById("m4vrikCurtainBot");
      if (_ct && _ct.style) _ct.style.height = _topPx + "px";
      if (_cb && _cb.style) _cb.style.height = _botPx + "px";
    } catch (_e) {}
  }
  function _bindM4Controls() {
    if (_m4Bound) return;
    _m4Bound = true;
    const ov = document.getElementById("m4vrikBrandIntro");
    const vid = document.getElementById("m4vrikVideoIntro");
    const startBtn = document.getElementById("m4vrikStartBtn");
    const skipBtn = document.getElementById("m4vrikSkipBtn");
    if (vid && typeof vid.addEventListener === "function") {
      vid.addEventListener("ended", function () {
        if (window._m4EndHoldTimer) { clearTimeout(window._m4EndHoldTimer); window._m4EndHoldTimer = null; }
        try { vid.pause(); vid.currentTime = Math.max(0, (vid.duration || 61.5) - 0.05); } catch (_e) {}
        let _endSec = 2.0;
        try { const _re = localStorage.getItem("jch_intro_end_hold_sec_v1"); if (_re !== null && _re !== "") { const _pe = parseFloat(_re); if (Number.isFinite(_pe)) _endSec = Math.max(0.0, Math.min(5.0, _pe)); } } catch (_e) {}
        if (_endSec <= 0.05) { _dismissM4Intro(); }
        else { window._m4EndHoldTimer = setTimeout(function () { window._m4EndHoldTimer = null; _dismissM4Intro(); }, Math.round(_endSec * 1000)); }
      });
      vid.addEventListener("loadedmetadata", _syncM4VideoInsets);
      vid.addEventListener("play", _syncM4VideoInsets);
      if (typeof window.addEventListener === "function") window.addEventListener("resize", _syncM4VideoInsets);
      vid.addEventListener("timeupdate", function () {
        const ov = document.getElementById("m4vrikBrandIntro");
        const _rTu = ov && ov.getAttribute("data-ratio"); if (_rTu !== "dynamic-expand" && _rTu !== "imax-wide" && _rTu !== "ambient-glow") return;
        const _expSec = parseFloat(localStorage.getItem("jch_intro_expand_sec_v1") || "18.5") || 18.5;
        const _trigSec = parseFloat(localStorage.getItem("jch_intro_expand_trig_v1") || "9.5") || 9.5;
        const _riTrig = parseFloat(localStorage.getItem("jch_intro_rollin_trig_v1") || "47.5") || 47.5;
        const _riSpeed = parseFloat(localStorage.getItem("jch_intro_rollin_speed_v1") || "7.6") || 7.6;
        const _dur = vid.duration || 61.5;
        const _t = vid.currentTime || 0;
        const _vf = document.getElementById("m4vrikVideoFrame");
        if (_vf && _vf.style) { _vf.style.setProperty("--m4-exp-dur", _expSec + "s"); _vf.style.setProperty("--m4-rollin-dur", _riSpeed + "s"); }
        ov.style.setProperty("--m4-exp-dur", _expSec + "s");
        ov.style.setProperty("--m4-rollin-dur", _riSpeed + "s");
        let _rollInAt = (_riTrig > _trigSec) ? _riTrig : Math.max(_trigSec + 2.0, _dur - (_riSpeed + 4.0));
        if (_dur > 0 && _riSpeed > 0) { const _maxStart = Math.max(_trigSec + 2.0, _dur - _riSpeed - 2.2); _rollInAt = Math.min(_rollInAt, _maxStart); }
        if (_t >= _trigSec && _t < _rollInAt) {
          ov.classList.add("is-expanded");
          ov.classList.add("was-expanded");
        } else {
          ov.classList.remove("is-expanded");
        }
      });
      vid.addEventListener("error", _dismissM4Intro);
    }
    if (startBtn && typeof startBtn.addEventListener === "function") {
      const _onStart = function (ev) {
        if (window._m4LpTimer) { clearTimeout(window._m4LpTimer); window._m4LpTimer = null; }
        const ov = document.getElementById("m4vrikBrandIntro");
        if (window._m4SuppressStartClick) { window._m4SuppressStartClick = false; if (ev && typeof ev.preventDefault === "function") ev.preventDefault(); if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation(); return; }
        if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
        try {
          const _rp = localStorage.getItem("jch_intro_ratio_v1") || "imax-wide";
          if (ov && typeof ov.setAttribute === "function") ov.setAttribute("data-ratio", _rp);
          if (_rp === "fullscreen") {
            if (ov && typeof ov.requestFullscreen === "function") { const fp = ov.requestFullscreen(); if (fp && typeof fp.catch === "function") fp.catch(function () {}); }
            if (screen && screen.orientation && typeof screen.orientation.lock === "function") { const op = screen.orientation.lock("landscape"); if (op && typeof op.catch === "function") op.catch(function () {}); }
          }
        } catch (_e) {}
        if (ov && ov.classList) ov.classList.add("is-playing");
      _startUnmutedVideoNow(vid, startBtn);
      };
      startBtn.addEventListener("click", _onStart);
    }
    if (skipBtn && typeof skipBtn.addEventListener === "function") {
      skipBtn.addEventListener("click", function (ev) {
        if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
        _dismissM4Intro();
      });
    }
  }
  window.playM4vrikBrandIntro = function (fromUserGesture) {
    if (typeof window.hydrateActiveStartupIntro === "function") window.hydrateActiveStartupIntro();
    const ov = document.getElementById("m4vrikBrandIntro");
    const vid = document.getElementById("m4vrikVideoIntro");
    const startBtn = document.getElementById("m4vrikStartBtn");
    if (!ov || !vid) return;
    _m4Dismissing = false;
    window._m4SuppressStartClick = false;
    window._jchBrandIntroPlaying = true;
    _syncSavedThemeUnderlay();
    _silenceHubAudioForIntro();
    _bindM4Controls();
    _syncM4VideoInsets();
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(_syncM4VideoInsets);
    ov.classList.remove("is-hidden", "is-hiding", "was-expanded", "is-expanded");
    if (ov.style) { ov.style.display = "flex"; ov.style.opacity = "1"; }
    const _ratioPref = (function () { try { return localStorage.getItem("jch_intro_ratio_v1") || "imax-wide"; } catch (_e) { return "imax-wide"; } })();
    const _isFsPref = _ratioPref === "fullscreen";
    if (typeof ov.setAttribute === "function") ov.setAttribute("data-ratio", _ratioPref);
    if (fromUserGesture) {
      if (_isFsPref) {
        try {
          if (typeof ov.requestFullscreen === "function") {
            const fp = ov.requestFullscreen();
            if (fp && typeof fp.catch === "function") fp.catch(function () {});
          }
          if (screen && screen.orientation && typeof screen.orientation.lock === "function") {
            const op = screen.orientation.lock("landscape");
            if (op && typeof op.catch === "function") op.catch(function () {});
          }
        } catch (_e) {}
      }
      if (ov && ov.classList) ov.classList.add("is-playing");
      _startUnmutedVideoNow(vid, startBtn);
    } else {
      // Cold launch: show M4VRIK UI poster frame paused at 0 with clean START button below
      try { vid.pause(); } catch (_e) {}
      try { vid.currentTime = 0; } catch (_e) {}
      if (ov && ov.classList) ov.classList.remove("is-playing");
      if (startBtn && startBtn.style) startBtn.style.display = "";
      const _vTagC = document.getElementById("m4vrikVersionTag"); if (_vTagC && _vTagC.style) _vTagC.style.display = "";
    }
  };
  document.addEventListener("click", function (ev) {
    const btn = ev && ev.target && ev.target.closest ? ev.target.closest("#replayM4vrikIntroBtn") : null;
    if (btn) {
      _m4IsSettingsReplay = true;
      window.playM4vrikBrandIntro(true);
    }
  });
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { window.playM4vrikBrandIntro(false); });
  } else {
    window.playM4vrikBrandIntro(false);
  }
})();

/* === v0.2.83 BETA: M4VRIK UI Intro Ratio Presets Controller (jch_intro_ratio_v1) === */
(function () {
  "use strict";
  const _KEY = "jch_intro_ratio_v1";
  try {
    if (!localStorage.getItem("jch_v0266_timing_def_v1")) {
      localStorage.setItem("jch_intro_ratio_v1", "imax-wide");
      localStorage.setItem("jch_intro_hold_sec_v1", "0.5");
      localStorage.setItem("jch_intro_expand_sec_v1", "18.5");
      localStorage.setItem("jch_intro_expand_trig_v1", "9.5");
      localStorage.setItem("jch_intro_rollin_trig_v1", "47.5");
      localStorage.setItem("jch_intro_rollin_speed_v1", "7.6");
      localStorage.setItem("jch_v0266_timing_def_v1", "1");
    }
  } catch (_e) {}
  const _VALID = ["fullscreen", "dynamic-expand", "imax-wide", "ambient-glow"];
  try {
    if (!localStorage.getItem("jch_v0260_imax_wide_def_v1")) {
      localStorage.setItem(_KEY, "imax-wide");
      localStorage.setItem("jch_v0260_imax_wide_def_v1", "1");
    }
  } catch (_e) {}
  function _getRatio() {
    try {
      const v = localStorage.getItem(_KEY);
      return (v && _VALID.indexOf(v) !== -1) ? v : "imax-wide";
    } catch (_e) { return "imax-wide"; }
  }
  function _applyIntroRatio(ratio) {
    const r = _VALID.indexOf(ratio) !== -1 ? ratio : "imax-wide";
    try { localStorage.setItem(_KEY, r); } catch (_e) {}
    const ov = document.getElementById("m4vrikBrandIntro");
    const pv = document.getElementById("m4vrikRatioPreviewBox");
    if (ov && typeof ov.setAttribute === "function") { ov.setAttribute("data-ratio", r); if (ov.classList) ov.classList.remove("is-expanded"); }
    if (pv && typeof pv.setAttribute === "function") { pv.setAttribute("data-ratio", r); if (pv.classList) pv.classList.remove("is-expanded"); }
    const _pfClear = document.getElementById("m4vrikPreviewFrame");
    if (_pfClear && _pfClear.style) { _pfClear.style.width = ""; _pfClear.style.height = ""; }
    const _vfClear = document.getElementById("m4vrikVideoFrame");
    if (_vfClear && _vfClear.style) {
      _vfClear.style.top = ""; _vfClear.style.right = ""; _vfClear.style.bottom = ""; _vfClear.style.left = ""; _vfClear.style.width = ""; _vfClear.style.height = "";
    }
    if (typeof document.querySelectorAll === "function") {
      document.querySelectorAll("[data-intro-ratio]").forEach(function (btn) {
        if (btn && btn.classList) btn.classList.toggle("is-active", btn.getAttribute("data-intro-ratio") === r);
      });
    }
  }
  window.applyM4vrikIntroRatio = _applyIntroRatio;
  document.addEventListener("click", function (ev) {
    const btn = ev && ev.target && ev.target.closest ? ev.target.closest("[data-intro-ratio]") : null;
    if (btn) {
      const _rNew = btn.getAttribute("data-intro-ratio");
      const _list = (typeof window.getJchIntroPresets === "function") ? window.getJchIntroPresets() : [];
      const _act = _list.find(p => p.id === window.getJchActiveIntroId()) || _list[0];
      if (_act && _act.locked) {
        const _lBdg = document.getElementById("introActiveLockBadge");
        if (_lBdg) {
          _lBdg.textContent = "🔒 Unlock preset in Intros to change ratio";
          setTimeout(function () { if (typeof window.renderJchIntroGallery === "function") window.renderJchIntroGallery(); }, 1800);
        }
        return;
      }
      if (_act) {
        _act.ratio = _rNew;
        if (typeof window.saveJchIntroPresets === "function") window.saveJchIntroPresets(_list);
      }
      _applyIntroRatio(_rNew);
      const _pv = document.getElementById("m4vrikPreviewVideo");
      if (typeof window.syncIntroControlsToVideo === "function") window.syncIntroControlsToVideo(_pv, _act);
      if (typeof _syncM4VideoInsets === "function") _syncM4VideoInsets();
    }
  });
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { _applyIntroRatio(_getRatio()); });
  } else {
    _applyIntroRatio(_getRatio());
  }
})();

/* === v0.2.83 BETA: M4VRIK UI Intro Timing Sliders === */
(function () {
  "use strict";
  function _bindSlider(id, valId, key, defVal) {
    const el = document.getElementById(id);
    const out = document.getElementById(valId);
    if (!el) return;
    let saved = defVal;
    try { const raw = localStorage.getItem(key); if (raw !== null && raw !== "") saved = raw; } catch (_e) {}
    el.value = String(saved);
    if (out) out.textContent = String(saved) + "s";
    el.addEventListener("input", function () {
      try { localStorage.setItem(key, el.value); } catch (_e) {}
      if (out) out.textContent = el.value + "s";
    });
  }
  function _syncExpVar() {
    const _vf = document.getElementById("m4vrikVideoFrame");
    const _pf = document.getElementById("m4vrikPreviewFrame");
    let _v = "7.3", _ri = "7.3";
    try { _v = localStorage.getItem("jch_intro_expand_sec_v1") || "18.5"; } catch (_e) {}
    try { _ri = localStorage.getItem("jch_intro_rollin_speed_v1") || "7.6"; } catch (_e) {}
    if (_vf && _vf.style) { _vf.style.setProperty("--m4-exp-dur", _v + "s"); _vf.style.setProperty("--m4-rollin-dur", _ri + "s"); }
    if (_pf && _pf.style) { _pf.style.setProperty("--m4-exp-dur", _v + "s"); _pf.style.setProperty("--m4-rollin-dur", _ri + "s"); }
  }
  document.addEventListener("input", function (ev) {
    if (!ev || !ev.target) return;
    const id = ev.target.id;
    if (id === "introExpandSpeedSlider") {
      const _vf = document.getElementById("m4vrikVideoFrame");
      const _pf = document.getElementById("m4vrikPreviewFrame");
      if (_vf && _vf.style) _vf.style.setProperty("--m4-exp-dur", ev.target.value + "s");
      if (_pf && _pf.style) _pf.style.setProperty("--m4-exp-dur", ev.target.value + "s");
    } else if (id === "introExpandTrigSlider") {
      try { localStorage.setItem("jch_intro_expand_trig_v1", ev.target.value); } catch (_e) {}
      const lbl = document.getElementById("introExpandTrigVal");
      if (lbl) lbl.textContent = ev.target.value + "s";
    } else if (id === "introRollInTrigSlider") {
      try { localStorage.setItem("jch_intro_rollin_trig_v1", ev.target.value); } catch (_e) {}
      const lbl = document.getElementById("introRollInTrigVal");
      if (lbl) lbl.textContent = ev.target.value + "s";
    } else if (id === "introRollInSpeedSlider") {
      try { localStorage.setItem("jch_intro_rollin_speed_v1", ev.target.value); } catch (_e) {}
      const lbl = document.getElementById("introRollInSpeedVal");
      if (lbl) lbl.textContent = ev.target.value + "s";
      const _vf = document.getElementById("m4vrikVideoFrame");
      const _pf = document.getElementById("m4vrikPreviewFrame");
      if (_vf && _vf.style) _vf.style.setProperty("--m4-rollin-dur", ev.target.value + "s");
      if (_pf && _pf.style) _pf.style.setProperty("--m4-rollin-dur", ev.target.value + "s");
    }
  });
  function _init() {
    try {
      if (!localStorage.getItem("jch_v0255_rollin_mig_v1")) {
        const _curRi = localStorage.getItem("jch_intro_rollin_trig_v1");
        if (!_curRi || parseFloat(_curRi) < 12.0) {
          localStorage.setItem("jch_intro_rollin_trig_v1", "50.0");
        }
        localStorage.setItem("jch_v0255_rollin_mig_v1", "1");
      }
    } catch (_e) {}
    _bindSlider("introHoldDelaySlider", "introHoldDelayVal", "jch_intro_hold_sec_v1", "0.5");
    _bindSlider("introExpandSpeedSlider", "introExpandSpeedVal", "jch_intro_expand_sec_v1", "18.5");
    _bindSlider("introExpandTrigSlider", "introExpandTrigVal", "jch_intro_expand_trig_v1", "9.5");
    _bindSlider("introRollInTrigSlider", "introRollInTrigVal", "jch_intro_rollin_trig_v1", "47.5");
    _bindSlider("introRollInSpeedSlider", "introRollInSpeedVal", "jch_intro_rollin_speed_v1", "7.6");
    _syncExpVar();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", _init);
  else _init();
})();

/* === v0.2.83 BETA: Universal Visual Layout Editor Mode (jch_hud_layout_v1) === */
(function () {
  "use strict";
  const _KEY = "jch_hud_layout_v1";
  let _selected = null;
  let _dragState = null;

  function _ori() { return (window.innerHeight >= window.innerWidth) ? "portrait" : "landscape"; }
  function _loadAll() {
    try { const raw = localStorage.getItem(_KEY); return raw ? JSON.parse(raw) : { portrait: {}, landscape: {} }; }
    catch (_e) { return { portrait: {}, landscape: {} }; }
  }
  function _saveAll(obj) { try { localStorage.setItem(_KEY, JSON.stringify(obj)); } catch (_e) {} }
  function _elKey(el) {
    if (!el) return "";
    if (el.id) return "#" + el.id;
    const grid = document.getElementById("qw6TileGrid");
    if (grid && el.classList && el.classList.contains("qw-side-tile")) {
      const idx = Array.prototype.indexOf.call(grid.children, el);
      if (idx >= 0) return ".qw-side-tile:" + idx;
    }
    return "";
  }
  function _applySaved() {
    const all = _loadAll();
    const map = all[_ori()] || {};
    if (typeof map.curve === "number") {
      document.documentElement.style.setProperty("--jch-dpad-curve", map.curve + "px");
      const sl = document.getElementById("jchCurveRadiusSlider");
      const vl = document.getElementById("jchCurveRadiusVal");
      if (sl) sl.value = String(map.curve);
      if (vl) vl.textContent = map.curve + "px";
    }
    Object.keys(map).forEach(function (k) {
      if (k === "curve") return;
      const d = map[k];
      let el = null;
      if (k.startsWith("#")) el = document.querySelector(k);
      else if (k.startsWith(".qw-side-tile:")) {
        const idx = parseInt(k.split(":")[1], 10);
        const grid = document.getElementById("qw6TileGrid");
        if (grid && grid.children[idx]) el = grid.children[idx];
      }
      if (!el || !d) return;
      if (typeof d.x === "number" || typeof d.y === "number") {
        el.style.transform = "translate3d(" + (d.x || 0) + "px, " + (d.y || 0) + "px, 0)";
      }
      if (typeof d.w === "number") el.style.width = d.w + "px";
      if (typeof d.h === "number") el.style.height = d.h + "px";
    });
  }
  function _hideBubbles() {
    document.querySelectorAll(".jch-corner-bubble").forEach(function (b) { b.classList.remove("is-visible"); });
  }
  function _positionBubbles() {
    if (!_selected || !document.body.classList.contains("jch-layout-editor-active")) { _hideBubbles(); return; }
    const r = _selected.getBoundingClientRect();
    const map = { nw: [r.left, r.top], ne: [r.right, r.top], sw: [r.left, r.bottom], se: [r.right, r.bottom] };
    document.querySelectorAll(".jch-corner-bubble").forEach(function (b) {
      const c = b.getAttribute("data-corner");
      const pt = map[c];
      if (!pt) return;
      b.style.left = (pt[0] - 11) + "px";
      b.style.top = (pt[1] - 11) + "px";
      b.classList.add("is-visible");
    });
  }
  function _selectEl(el) {
    if (_selected) _selected.classList.remove("is-editor-selected");
    _selected = el;
    if (_selected) { _selected.classList.add("is-editor-selected"); _positionBubbles(); }
    else _hideBubbles();
  }
  function _exitEditor() {
    document.body.classList.remove("jch-layout-editor-active");
    _selectEl(null);
  }
  document.addEventListener("click", function (ev) {
    const t = ev && ev.target;
    if (!t || !t.closest) return;
    function _exportLayoutDefaultsJson() {
      let _borders = { top: 12, right: 4, bottom: 12, left: 4 };
      try { const _rb = localStorage.getItem("jch_intro_custom_borders_v1"); if (_rb) _borders = JSON.parse(_rb); } catch (_e) {}
      const payload = Object.assign({}, _loadAll()[_ori()] || {}, {
        introRatioPreset: (function () { try { return localStorage.getItem("jch_intro_ratio_v1") || "imax-wide"; } catch (_e) { return "imax-wide"; } })(),
        introCustomBorders: _borders,
        introStartHoldSec: parseFloat((function () { try { return localStorage.getItem("jch_intro_hold_sec_v1") || "0.5"; } catch (_e) { return "0.5"; } })()) || 0.5,
        introEndHoldSec: parseFloat((function () { try { return localStorage.getItem("jch_intro_end_hold_sec_v1") || "2.0"; } catch (_e) { return "2.0"; } })()) || 2.0
      });
      const txt = JSON.stringify(payload, null, 2);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).catch(function () {});
      }
      if (typeof window.showToast === "function") window.showToast("Layout & border defaults copied (JSON)");
      return txt;
    }
    function _resetAllLayoutAndBorders() {
      const all = _loadAll(); all[_ori()] = {}; _saveAll(all);
      try {
        localStorage.setItem("jch_intro_custom_borders_v1", JSON.stringify({ top: 12, right: 4, bottom: 12, left: 4 }));
        localStorage.setItem("jch_intro_ratio_v1", "imax-wide");
      } catch (_e) {}
      document.documentElement.style.setProperty("--jch-dpad-curve", "38px");
      const sl = document.getElementById("jchCurveRadiusSlider");
      const vl = document.getElementById("jchCurveRadiusVal");
      if (sl) sl.value = "38";
      if (vl) vl.textContent = "38px";
      document.querySelectorAll(".qw-side-tile, #qwatchInteractiveWrap, #jarvisArcCenterpiece, #m4vrikVideoIntro").forEach(function (el) {
        el.style.transform = ""; el.style.width = ""; el.style.height = "";
      });
      if (typeof window.applyM4vrikIntroRatio === "function") window.applyM4vrikIntroRatio("imax-wide");
      _positionBubbles();
      if (typeof window.showToast === "function") window.showToast("Layout & borders reset to defaults");
    }
    if (t.closest("#enterLayoutBorderEditorBtn")) {
      const sp = document.getElementById("subpageM4vrikIntro");
      if (sp) { sp.classList.remove("open"); sp.setAttribute("aria-hidden", "true"); }
      if (typeof window.closeSettings === "function") window.closeSettings();
      else { const sm = document.getElementById("settingsModal"); if (sm) sm.classList.remove("open"); }
      document.body.classList.add("jch-layout-editor-active");
      _applySaved();
      if (typeof window.showToast === "function") window.showToast("4-Corner Drag Editor active");
      return;
    }
    if (t.closest("#doneLayoutEditorBtn")) { _exitEditor(); return; }
    if (t.closest("#resetLayoutEditorBtn")) {
      _resetAllLayoutAndBorders();
      return;
    }
    if (t.closest("#copyLayoutDefaultsBtn")) {
      _exportLayoutDefaultsJson();
      return;
    }
    if (document.body.classList.contains("jch-layout-editor-active")) {
      const editable = t.closest(".qw-side-tile, #qwatchInteractiveWrap, #jarvisArcCenterpiece, #m4vrikVideoIntro");
      if (editable) { ev.preventDefault(); ev.stopPropagation(); _selectEl(editable); }
    }
  }, true);
  document.addEventListener("input", function (ev) {
    const t = ev && ev.target;
    if (t && t.id === "jchCurveRadiusSlider") {
      const v = parseInt(t.value, 10) || 38;
      document.documentElement.style.setProperty("--jch-dpad-curve", v + "px");
      const vl = document.getElementById("jchCurveRadiusVal");
      if (vl) vl.textContent = v + "px";
      const all = _loadAll(); all[_ori()] = all[_ori()] || {}; all[_ori()].curve = v; _saveAll(all);
    }
  });
  document.addEventListener("pointerdown", function (ev) {
    if (!document.body.classList.contains("jch-layout-editor-active")) return;
    const t = ev.target;
    if (t && t.classList && t.classList.contains("jch-corner-bubble") && _selected) {
      ev.preventDefault(); ev.stopPropagation();
      const r = _selected.getBoundingClientRect();
      _dragState = { mode: "resize", corner: t.getAttribute("data-corner"), sx: ev.clientX, sy: ev.clientY, w: r.width, h: r.height };
      return;
    }
    const editable = t && t.closest ? t.closest(".qw-side-tile, #qwatchInteractiveWrap, #jarvisArcCenterpiece, #m4vrikVideoIntro") : null;
    if (editable) {
      _selectEl(editable);
      const k = _elKey(editable);
      const cur = (_loadAll()[_ori()] || {})[k] || { x: 0, y: 0 };
      _dragState = { mode: "move", sx: ev.clientX, sy: ev.clientY, x0: cur.x || 0, y0: cur.y || 0 };
    }
  }, true);
  document.addEventListener("pointermove", function (ev) {
    if (!_dragState || !_selected) return;
    const dx = ev.clientX - _dragState.sx;
    const dy = ev.clientY - _dragState.sy;
    const k = _elKey(_selected);
    const all = _loadAll(); all[_ori()] = all[_ori()] || {}; all[_ori()][k] = all[_ori()][k] || {};
    if (_dragState.mode === "move") {
      const nx = Math.round(_dragState.x0 + dx), ny = Math.round(_dragState.y0 + dy);
      _selected.style.transform = "translate3d(" + nx + "px, " + ny + "px, 0)";
      all[_ori()][k].x = nx; all[_ori()][k].y = ny;
    } else if (_dragState.mode === "resize") {
      const nw = Math.max(80, Math.round(_dragState.w + (_dragState.corner.includes("e") ? dx : -dx)));
      const nh = Math.max(60, Math.round(_dragState.h + (_dragState.corner.includes("s") ? dy : -dy)));
      _selected.style.width = nw + "px"; _selected.style.height = nh + "px";
      all[_ori()][k].w = nw; all[_ori()][k].h = nh;
    }
    _saveAll(all);
    _positionBubbles();
  });
  document.addEventListener("pointerup", function () { _dragState = null; });
  document.addEventListener("pointercancel", function () { _dragState = null; });
  document.addEventListener("touchstart", function (ev) {
    if (!document.body.classList.contains("jch-layout-editor-active")) return;
    const touch = ev.touches && ev.touches[0];
    if (!touch) return;
    const t = ev.target;
    if (t && t.classList && t.classList.contains("jch-corner-bubble") && _selected) {
      ev.preventDefault(); ev.stopPropagation();
      const r = _selected.getBoundingClientRect();
      _dragState = { mode: "resize", corner: t.getAttribute("data-corner"), sx: touch.clientX, sy: touch.clientY, w: r.width, h: r.height };
      return;
    }
    const editable = t && t.closest ? t.closest(".qw-side-tile, #qwatchInteractiveWrap, #jarvisArcCenterpiece, #m4vrikVideoIntro") : null;
    if (editable) {
      ev.preventDefault();
      _selectEl(editable);
      const k = _elKey(editable);
      const cur = (_loadAll()[_ori()] || {})[k] || { x: 0, y: 0 };
      _dragState = { mode: "move", sx: touch.clientX, sy: touch.clientY, x0: cur.x || 0, y0: cur.y || 0 };
    }
  }, { passive: false });
  document.addEventListener("touchmove", function (ev) {
    if (!_dragState || !_selected) return;
    const touch = ev.touches && ev.touches[0];
    if (!touch) return;
    ev.preventDefault();
    const dx = touch.clientX - _dragState.sx;
    const dy = touch.clientY - _dragState.sy;
    const k = _elKey(_selected);
    const all = _loadAll(); all[_ori()] = all[_ori()] || {}; all[_ori()][k] = all[_ori()][k] || {};
    if (_dragState.mode === "move") {
      const nx = Math.round(_dragState.x0 + dx), ny = Math.round(_dragState.y0 + dy);
      _selected.style.transform = "translate3d(" + nx + "px, " + ny + "px, 0)";
      all[_ori()][k].x = nx; all[_ori()][k].y = ny;
    } else if (_dragState.mode === "resize") {
      const nw = Math.max(80, Math.round(_dragState.w + (_dragState.corner.includes("e") ? dx : -dx)));
      const nh = Math.max(60, Math.round(_dragState.h + (_dragState.corner.includes("s") ? dy : -dy)));
      _selected.style.width = nw + "px"; _selected.style.height = nh + "px";
      all[_ori()][k].w = nw; all[_ori()][k].h = nh;
    }
    _saveAll(all);
    _positionBubbles();
  }, { passive: false });
  document.addEventListener("touchend", function () { _dragState = null; });
  document.addEventListener("touchcancel", function () { _dragState = null; });
  window.addEventListener("resize", function () { _applySaved(); _positionBubbles(); });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", _applySaved);
  else _applySaved();
})();

/* === v0.2.83 BETA: Long-Press #m4vrikBrandIntro Border/Timing Editor + Global playUiEvent() Router === */
(function () {
  "use strict";
  const _BKEY = "jch_intro_custom_borders_v1";
  const _DEF_B = { top: 18, right: 8, bottom: 18, left: 8 };
  let _lpTimer = null;
  let _snapshot = null;
  let _wasPlaying = false;
  let _bDrag = null;

  function _readBorders() {
    try {
      const r = localStorage.getItem(_BKEY);
      if (r) { const o = JSON.parse(r); if (o && typeof o.top === "number") return o; }
    } catch (_e) {}
    return { ..._DEF_B };
  }
  function _applyBorders(b) {
    const ov = document.getElementById("m4vrikBrandIntro");
    const vf = document.getElementById("m4vrikVideoFrame");
    const target = vf || document.getElementById("m4vrikVideoIntro");
    if (!ov || !target) return;
    const isPort = window.innerHeight >= window.innerWidth;
    if (isPort && false) {
      target.style.top = b.top + "%";
      target.style.right = b.right + "%";
      target.style.bottom = b.bottom + "%";
      target.style.left = b.left + "%";
      target.style.width = (100 - b.left - b.right) + "%";
      target.style.height = (100 - b.top - b.bottom) + "%";
    } else {
      target.style.top = ""; target.style.right = ""; target.style.bottom = ""; target.style.left = ""; target.style.width = ""; target.style.height = "";
    }
    const rect = (typeof target.getBoundingClientRect === "function") ? target.getBoundingClientRect() : null;
    if (rect && rect.width > 10 && rect.height > 10) {
      const map = {
        tl: [rect.left, rect.top],
        tr: [rect.right, rect.top],
        bl: [rect.left, rect.bottom],
        br: [rect.right, rect.bottom]
      };
      document.querySelectorAll(".m4vrik-border-bubble").forEach(function (el) {
        const pt = map[el.getAttribute("data-bcorner")];
        if (!pt) return;
        el.style.left = Math.round(pt[0] - 12) + "px";
        el.style.top = Math.round(pt[1] - 12) + "px";
      });
    } else {
      const pts = {
        tl: [b.left, b.top],
        tr: [100 - b.right, b.top],
        bl: [b.left, 100 - b.bottom],
        br: [100 - b.right, 100 - b.bottom]
      };
      document.querySelectorAll(".m4vrik-border-bubble").forEach(function (el) {
        const pt = pts[el.getAttribute("data-bcorner")];
        if (!pt) return;
        el.style.left = "calc(" + pt[0] + "vw - 12px)";
        el.style.top = "calc(" + pt[1] + "dvh - 12px)";
      });
    }
  }
  function _captureSnapshot() {
    _snapshot = {
      ratio: (function () { try { return localStorage.getItem("jch_intro_ratio_v1") || "imax-wide"; } catch (_e) { return "imax-wide"; } })(),
      borders: _readBorders(),
      startHold: (function () { try { return localStorage.getItem("jch_intro_hold_sec_v1") || "0.5"; } catch (_e) { return "1.5"; } })(),
      endHold: (function () { try { return localStorage.getItem("jch_intro_end_hold_sec_v1") || "2.0"; } catch (_e) { return "2.0"; } })()
    };
  }
  function _closeEditMode(restore) {
    const ov = document.getElementById("m4vrikBrandIntro");
    const vid = document.getElementById("m4vrikVideoIntro");
    const pill = document.getElementById("m4vrikContextPill");
    if (pill) pill.classList.remove("is-open");
    if (ov) { ov.classList.remove("is-editing-borders", "is-editing-timing"); }
    if (restore && _snapshot) {
      try {
        localStorage.setItem("jch_intro_ratio_v1", _snapshot.ratio);
        localStorage.setItem(_BKEY, JSON.stringify(_snapshot.borders));
        localStorage.setItem("jch_intro_hold_sec_v1", _snapshot.startHold);
        localStorage.setItem("jch_intro_end_hold_sec_v1", _snapshot.endHold);
      } catch (_e) {}
      if (typeof window.applyM4vrikIntroRatio === "function") window.applyM4vrikIntroRatio(_snapshot.ratio);
      _applyBorders(_snapshot.borders);
    }
    _snapshot = null;
    if (_wasPlaying && vid && typeof vid.play === "function") {
      try { const p = vid.play(); if (p && typeof p.catch === "function") p.catch(function () {}); } catch (_e) {}
    }
  }
  function _syncPopSliders() {
    const ps = document.getElementById("m4vrikPopStartSlider");
    const pv = document.getElementById("m4vrikPopStartVal");
    const pe = document.getElementById("m4vrikPopEndSlider");
    const pev = document.getElementById("m4vrikPopEndVal");
    let sv = "1.5", ev = "2.0";
    try { sv = localStorage.getItem("jch_intro_hold_sec_v1") || "0.5"; ev = localStorage.getItem("jch_intro_end_hold_sec_v1") || "2.0"; } catch (_e) {}
    if (ps) ps.value = sv; if (pv) pv.textContent = sv + "s";
    if (pe) pe.value = ev; if (pev) pev.textContent = ev + "s";
  }

  document.addEventListener("pointerdown", function (ev) {
    const t = ev.target;
    if (!t || !t.closest) return;
    if (t.classList && t.classList.contains("m4vrik-border-bubble")) {
      ev.stopPropagation(); ev.preventDefault();
      _bDrag = { corner: t.getAttribute("data-bcorner") };
      return;
    }
    const ov = document.getElementById("m4vrikBrandIntro");
    if (!ov || ov.classList.contains("is-hidden") || ov.style.display === "none") return;
    if (!t.closest("#m4vrikBrandIntro")) return;
    if (t.closest("#m4vrikContextPill, #m4vrikTimingPopover, #m4vrikEditBackBtn, #m4vrikEditDoneBtn, #m4vrikSkipBtn")) return;
    if (_lpTimer) clearTimeout(_lpTimer);
    _lpTimer = window._m4LpTimer = setTimeout(function () {
      _lpTimer = window._m4LpTimer = null;
      const vid = document.getElementById("m4vrikVideoIntro");
      _wasPlaying = !!(vid && !vid.paused && !vid.ended);
      if (vid && _wasPlaying) { try { vid.pause(); } catch (_e) {} }
      const pill = document.getElementById("m4vrikContextPill");
      window._m4SuppressStartClick = true;
      try { if (window.getSelection && window.getSelection()) window.getSelection().removeAllRanges(); } catch (_e) {}
      if (pill) pill.classList.add("is-open");
    }, 450);
  });
    document.addEventListener("touchstart", function (ev) {
    const t = ev && ev.target;
    if (!t || !t.closest) return;
    const ov = document.getElementById("m4vrikBrandIntro");
    if (!ov || ov.classList.contains("is-hidden") || ov.style.display === "none") return;
    if (!t.closest("#m4vrikBrandIntro")) return;
    if (!t.closest("#m4vrikContextPill, #m4vrikTimingPopover, #m4vrikEditBackBtn, #m4vrikEditDoneBtn, #m4vrikStartBtn, #m4vrikSkipBtn")) {
      if (typeof ev.preventDefault === "function") ev.preventDefault();
    }
    if (t.classList && t.classList.contains("m4vrik-border-bubble")) {
      ev.stopPropagation();
      if (typeof ev.preventDefault === "function") ev.preventDefault();
      _bDrag = { corner: t.getAttribute("data-bcorner") };
      return;
    }
    if (t.closest("#m4vrikStartBtn")) {
      window._m4SuppressStartClick = false;
      if (_lpTimer) clearTimeout(_lpTimer);
      _lpTimer = window._m4LpTimer = setTimeout(function () {
        _lpTimer = window._m4LpTimer = null;
        window._m4SuppressStartClick = true;
        const vid = document.getElementById("m4vrikVideoIntro");
        _wasPlaying = !!(vid && !vid.paused && !vid.ended);
        if (vid && _wasPlaying) { try { vid.pause(); } catch (_e) {} }
        try { if (window.getSelection && window.getSelection()) window.getSelection().removeAllRanges(); } catch (_e) {}
        const pill = document.getElementById("m4vrikContextPill");
        if (pill) pill.classList.add("is-open");
      }, 450);
    }
  }, { passive: false });
  document.addEventListener("pointerup", function () { if (_lpTimer) { clearTimeout(_lpTimer); _lpTimer = null; } _bDrag = null; });
  document.addEventListener("pointercancel", function () { if (_lpTimer) { clearTimeout(_lpTimer); _lpTimer = null; } _bDrag = null; });
  function _mirrorBordersToPreview(b) {
    const pf = document.getElementById("m4vrikPreviewFrame");
    const box = document.getElementById("m4vrikRatioPreviewBox");
    if (!pf || !box) return;
    if (false) {
      pf.style.width = Math.max(20, 100 - b.left - b.right) + "%";
      pf.style.height = Math.max(20, 100 - b.top - b.bottom) + "%";
    } else {
      pf.style.width = "";
      pf.style.height = "";
    }
  }
  function _applyBorderDragAt(cx, cy) {
    const vw = window.innerWidth || 1, vh = window.innerHeight || 1;
    const dx = Math.abs((cx / vw) * 100 - 50);
    const dy = Math.abs((cy / vh) * 100 - 50);
    const mx = Math.round(Math.max(0, Math.min(42, 50 - dx)));
    const my = Math.round(Math.max(0, Math.min(42, 50 - dy)));
    const b = { top: my, bottom: my, left: mx, right: mx };
    try { localStorage.setItem(_BKEY, JSON.stringify(b)); } catch (_e) {}
    _applyBorders(b);
    _mirrorBordersToPreview(b);
  }
  document.addEventListener("touchmove", function (ev) {
    if (!_bDrag) return;
    const touch = ev.touches && ev.touches[0];
    if (!touch) return;
    if (typeof ev.preventDefault === "function") ev.preventDefault();
    _applyBorderDragAt(touch.clientX, touch.clientY);
  }, { passive: false });
  document.addEventListener("touchend", function () { if (_lpTimer) { clearTimeout(_lpTimer); _lpTimer = null; } _bDrag = null; });
  document.addEventListener("touchcancel", function () { if (_lpTimer) { clearTimeout(_lpTimer); _lpTimer = null; } _bDrag = null; });
  document.addEventListener("pointermove", function (ev) {
    if (!_bDrag) return;
    _applyBorderDragAt(ev.clientX, ev.clientY);
  });
  document.addEventListener("click", function (ev) {
    const t = ev.target;
    if (!t || !t.closest) return;
    const ov = document.getElementById("m4vrikBrandIntro");
    const pill = document.getElementById("m4vrikContextPill");
    if (t.closest("#m4vrikEditBordersBtn")) {
      if (pill) pill.classList.remove("is-open");
      _captureSnapshot();
      if (ov) ov.classList.add("is-editing-borders");
      _applyBorders(_readBorders());
      return;
    }
    if (t.closest("#m4vrikEditTimingBtn")) {
      if (pill) pill.classList.remove("is-open");
      _captureSnapshot();
      _syncPopSliders();
      if (ov) ov.classList.add("is-editing-timing");
      return;
    }
    if (t.closest("#m4vrikEditBackBtn")) { _closeEditMode(true); return; }
    if (t.closest("#m4vrikEditDoneBtn")) { _closeEditMode(false); return; }
    if (pill && pill.classList.contains("is-open") && !t.closest("#m4vrikContextPill")) {
      pill.classList.remove("is-open");
    }
  });
  document.addEventListener("input", function (ev) {
    const t = ev.target;
    if (!t) return;
    if (t.id === "m4vrikPopStartSlider") {
      try { localStorage.setItem("jch_intro_hold_sec_v1", t.value); } catch (_e) {}
      const pv = document.getElementById("m4vrikPopStartVal"); if (pv) pv.textContent = t.value + "s";
      const s2 = document.getElementById("introHoldDelaySlider"); const s2v = document.getElementById("introHoldDelayVal");
      if (s2) s2.value = t.value; if (s2v) s2v.textContent = t.value + "s";
    } else if (t.id === "m4vrikPopEndSlider") {
      try { localStorage.setItem("jch_intro_end_hold_sec_v1", t.value); } catch (_e) {}
      const pev = document.getElementById("m4vrikPopEndVal"); if (pev) pev.textContent = t.value + "s";
    }
  });
  window.addEventListener("resize", function () { _applyBorders(_readBorders()); });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { _applyBorders(_readBorders()); });
  else _applyBorders(_readBorders());

  // Global delegated UI click/tap router strictly through window.playUiEvent()
  document.addEventListener("click", function (ev) {
    const t = ev && ev.target;
    if (!t || !t.closest) return;
    if (t.closest('input[type="range"], input[type="text"], input[type="number"], textarea')) return;
    if (t.closest("#m4vrikBrandIntro") && !t.closest("#m4vrikEditBackBtn, #m4vrikEditDoneBtn, #m4vrikContextPill button")) {
      if (window._jchBrandIntroPlaying) return;
    }
    const isBack = !!t.closest(".back-hub-btn, #closeModalBtn, #m4vrikEditBackBtn");
    const isSelect = !!t.closest("button, .qw-side-tile, .settings-nav-card, .m4vrik-ratio-card, [data-open-kind], [data-open-subpage], [data-hub-theme-pick], [role='tab']");
    if (t.closest("#replayM4vrikIntroBtn")) return;
    if (isBack && !t.closest("[data-open-subpage]")) {
      if (typeof window.playUiEvent === "function") window.playUiEvent("back");
    } else if (isSelect) {
      if (typeof window.playUiEvent === "function") window.playUiEvent("select");
    }
  }, true);
})();

/* === v0.2.83 BETA: #openIntroBorderEditorBtn + #m4vrikBrandIntro contextmenu lock === */
(function () {
  "use strict";
  document.addEventListener("contextmenu", function (ev) {
    if (ev && ev.target && ev.target.closest && ev.target.closest("#m4vrikBrandIntro")) {
      ev.preventDefault();
      ev.stopPropagation();
    }
  }, true);
  document.addEventListener("click", function (ev) {
    const btn = ev && ev.target && ev.target.closest ? ev.target.closest("#openIntroBorderEditorBtn") : null;
    if (!btn) return;
    const ov = document.getElementById("m4vrikBrandIntro");
    const vid = document.getElementById("m4vrikVideoIntro");
    if (!ov) return;
    ov.classList.remove("is-hidden", "is-hiding");
    if (ov.style) { ov.style.display = "flex"; ov.style.opacity = "1"; }
    if (vid && typeof vid.pause === "function") { try { vid.pause(); } catch (_e) {} }
    ov.classList.add("is-editing-borders");
    const bBtn = document.getElementById("m4vrikEditBordersBtn");
    if (bBtn && typeof bBtn.click === "function") bBtn.click();
  });
})();

/* === v0.2.83 BETA: Live Real-Video Mini-Simulator Controller (#m4vrikPreviewVideo) === */
(function () {
  "use strict";
  function _startPreview() {
    const pv = document.getElementById("m4vrikPreviewVideo");
    const box = document.getElementById("m4vrikRatioPreviewBox");
    if (!pv) return;
    if (box) box.classList.remove("is-expanded", "was-expanded");
    let _exp = "7.3", _ri = "7.3";
    try { _exp = localStorage.getItem("jch_intro_expand_sec_v1") || "18.5"; } catch (_e) {}
    try { _ri = localStorage.getItem("jch_intro_rollin_speed_v1") || "7.6"; } catch (_e) {}
    const pf = document.getElementById("m4vrikPreviewFrame");
    if (pf && pf.style) { pf.style.setProperty("--m4-exp-dur", _exp + "s"); pf.style.setProperty("--m4-rollin-dur", _ri + "s"); }
    try { pv.muted = true; pv.currentTime = 8.5; const p = pv.play(); if (p && typeof p.catch === "function") p.catch(function () {}); } catch (_e) {}
  }
  function _stopPreview() {
    const pv = document.getElementById("m4vrikPreviewVideo");
    if (pv) { try { pv.pause(); } catch (_e) {} }
  }
  function _syncPvScrub(pv) {
    const ro = document.getElementById("m4vrikPreviewTimeReadout");
    const sc = document.getElementById("m4vrikPreviewScrubSlider");
    const dur = (pv && pv.duration && isFinite(pv.duration)) ? pv.duration : 61.5;
    const cur = (pv && pv.currentTime && isFinite(pv.currentTime)) ? pv.currentTime : 0;
    if (ro) ro.textContent = cur.toFixed(1) + "s / " + dur.toFixed(1) + "s";
    if (sc) {
      sc.max = dur.toFixed(1);
      if (document.activeElement !== sc) sc.value = cur.toFixed(1);
    }
  }
  function _evalPvExpand(pv) {
    const box = document.getElementById("m4vrikRatioPreviewBox");
    const _rPv = box && box.getAttribute("data-ratio");
    if (_rPv !== "dynamic-expand" && _rPv !== "imax-wide" && _rPv !== "ambient-glow") { if (box) box.classList.remove("is-expanded"); return; }
    const _expSec = parseFloat(localStorage.getItem("jch_intro_expand_sec_v1") || "18.5") || 18.5;
    const _riTrig = parseFloat(localStorage.getItem("jch_intro_rollin_trig_v1") || "47.5") || 47.5;
    const _riSpeed = parseFloat(localStorage.getItem("jch_intro_rollin_speed_v1") || "7.6") || 7.6;
    const _dur = (pv && pv.duration && isFinite(pv.duration)) ? pv.duration : 61.5;
    const _t = (pv && pv.currentTime && isFinite(pv.currentTime)) ? pv.currentTime : 0;
    const _tr = parseFloat(localStorage.getItem("jch_intro_expand_trig_v1") || "9.5") || 9.5;
    const _pf = document.getElementById("m4vrikPreviewFrame");
    if (_pf && _pf.style) { _pf.style.setProperty("--m4-exp-dur", _expSec + "s"); _pf.style.setProperty("--m4-rollin-dur", _riSpeed + "s"); }
    let _rollInAt = (_riTrig > _tr) ? _riTrig : Math.max(_tr + 2.0, _dur - (_riSpeed + 4.0));
    if (_dur > 0 && _riSpeed > 0) { const _maxStart = Math.max(_tr + 2.0, _dur - _riSpeed - 2.2); _rollInAt = Math.min(_rollInAt, _maxStart); }
    if (_t >= _tr && _t < _rollInAt) { box.classList.add("is-expanded"); box.classList.add("was-expanded"); }
    else box.classList.remove("is-expanded");
  }
  function _bindPv() {
    const pv = document.getElementById("m4vrikPreviewVideo");
    if (!pv || pv.dataset.v35Bound) return;
    pv.dataset.v35Bound = "1";
    pv.addEventListener("loadedmetadata", function () { _syncPvScrub(pv); _evalPvExpand(pv); });
    pv.addEventListener("timeupdate", function () { _syncPvScrub(pv); _evalPvExpand(pv); });
    const sc = document.getElementById("m4vrikPreviewScrubSlider");
    if (sc && !sc.dataset.v54Bound) {
      sc.dataset.v54Bound = "1";
      sc.addEventListener("input", function () {
        const v = parseFloat(sc.value) || 0;
        try { pv.currentTime = v; } catch (_e) {}
        _syncPvScrub(pv);
        _evalPvExpand(pv);
      });
    }
  }
  document.addEventListener("click", function (ev) {
    const t = ev && ev.target;
    if (!t || !t.closest) return;
    if (t.closest('[data-open-subpage="subpageM4vrikIntro"]')) {
      _bindPv();
      setTimeout(_startPreview, 60);
    }
    if (t.closest("#m4vrikPreviewReplayBtn")) {
      _bindPv();
      _startPreview();
      if (typeof window.syncIntroControlsToVideo === "function") window.syncIntroControlsToVideo(document.getElementById("m4vrikPreviewVideo"));
    }
    if (t.closest('[data-close-subpage="subpageM4vrikIntro"]') || t.closest("#enterLayoutBorderEditorBtn") || t.closest("#replayM4vrikIntroBtn")) {
      _stopPreview();
    }
  });
})();

/* === v0.2.83 BETA: Zero-Data 32x18 Ambient Glow Canvas (#m4vrikAmbientCanvas) === */
(function () {
  "use strict";
  let _ambRaf = 0;
  function _stopAmb() {
    if (_ambRaf && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(_ambRaf);
    }
    _ambRaf = 0;
  }
  function _tickAmb() {
    _ambRaf = 0;
    const ov = document.getElementById("m4vrikBrandIntro");
    const vid = document.getElementById("m4vrikVideoIntro");
    const cvs = document.getElementById("m4vrikAmbientCanvas");
    const _ambR = ov && ov.getAttribute("data-ratio");
    if (!ov || !vid || !cvs || ov.classList.contains("is-hidden") || (_ambR !== "ambient-glow" && _ambR !== "imax-wide") || vid.paused || vid.ended) {
      return;
    }
    if (vid.readyState >= 2) {
      const ctx = typeof cvs.getContext === "function" ? cvs.getContext("2d") : null;
      if (ctx && typeof ctx.drawImage === "function") {
        try { ctx.drawImage(vid, 0, 0, 32, 18); } catch (_e) {}
      }
    }
    if (typeof requestAnimationFrame === "function") _ambRaf = requestAnimationFrame(_tickAmb);
  }
  function _startAmb() {
    _stopAmb();
    if (typeof requestAnimationFrame === "function") _ambRaf = requestAnimationFrame(_tickAmb);
  }
  function _bindAmbCanvas() {
    const vid = document.getElementById("m4vrikVideoIntro");
    if (!vid || vid.dataset.v53AmbBound) return;
    vid.dataset.v53AmbBound = "1";
    vid.addEventListener("play", _startAmb);
    vid.addEventListener("playing", _startAmb);
    vid.addEventListener("pause", _stopAmb);
    vid.addEventListener("ended", _stopAmb);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", _bindAmbCanvas);
  else _bindAmbCanvas();
  document.addEventListener("click", function (ev) {
    const t = ev && ev.target;
    if (t && t.closest && (t.closest("#m4vrikSkipBtn") || t.closest("#m4vrikEditBackBtn"))) _stopAmb();
  });
})();


/* === v0.2.83 BETA: Borderless Contact Editor, Circular Cropper, Pickers, AI Badge & AI Sound Studio === */
(function () {
  "use strict";
  const AI_BADGES_KEY = "jch_saved_ai_badges_v1";
  const AI_SOUNDS_KEY = "jch_saved_ai_sounds_v1";
  const CORE_CT_IDS = ["ct-dad","ct-ryan","ct-alexis","ct-joey","ct-sammi","ct-jose","ct-demo-1","ct-demo-2","ct-demo-3","ct-demo-4"];
  const RING_COLORS = ["#22ff88","#ff3b5c","#38bdf8","#a855f7","#f59e0b","#00e5ff","#f472b6","#84cc16","#fb923c","#6366f1","#2dd4bf","#f8fafc"];
  const TTS_VOICES = ["Puck","Charon","Fenrir","Aoede","Kore"];
  const BUILTIN_BADGES = [
    { id: "butcher", label: "Billy Butcher", img: "assets/badge_butcher.jpg", ring: "#22ff88", icon: "butcher" },
    { id: "dukenukem", label: "Duke Nukem", img: "assets/badge_dukenukem.jpg", ring: "#ff3b5c", icon: "dukenukem" },
    { id: "leon", label: "Leon S. Kennedy", img: "assets/badge_leon.jpg", ring: "#38bdf8", icon: "leon" },
    { id: "kitty", label: "Hello Kitty", img: "", ring: "#f472b6", icon: "kitty" },
    { id: "kuromi", label: "Kuromi", img: "", ring: "#a855f7", icon: "kuromi" },
    { id: "spider", label: "PS4 Spider-Man", img: "", ring: "#ef4444", icon: "spider" }
  ];
  const SOUND_PRESETS = [
    { key: "spider", label: "Spider-Man", file: "assets/audio/spider.mp3" },
    { key: "kitty", label: "Hello Kitty", file: "assets/audio/kitty.mp3" },
    { key: "kuromi", label: "Kuromi", file: "assets/audio/kuromi.mp3" },
    { key: "chime", label: "Q-Watch Chime", file: "assets/audio/watch_chime_back.mp3" },
    { key: "tap", label: "Keyboard Tap", file: "assets/audio/keyboard_tapping.mp3" },
    { key: "none", label: "None", file: "" }
  ];
  window._jchCtDraft = window._jchCtDraft || null;
  window._jchCtReturnTarget = window._jchCtReturnTarget || { kind: "add-contact", id: "add-contact" };
  let _aiTempImg = "", _aiTempRing = "#22ff88", _aiTempName = "";
  let _pickBadgeTemp = null, _pickSoundTemp = null, _pickSoundDataTemp = "";
  let _aiSndMode = "voice", _aiSndPrompt = "", _aiSndStyle = "", _aiSndData = "", _ttsVoiceIdx = 0;

  function _esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
  }
  function _loadArr(k) {
    try { const r = localStorage.getItem(k); const a = r ? JSON.parse(r) : []; return Array.isArray(a) ? a : []; } catch (_e) { return []; }
  }
  function _saveArr(k, arr) {
    try { localStorage.setItem(k, JSON.stringify(arr)); } catch (_e) {}
  }
  window._jchSpeakTtsLine = function (text) {
    try {
      if (!text || typeof window.speechSynthesis === "undefined" || typeof SpeechSynthesisUtterance !== "function") return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(String(text));
      const voices = (typeof window.speechSynthesis.getVoices === "function") ? window.speechSynthesis.getVoices() : [];
      const pick = voices.find(v => /daniel|aaron|fred|alex|google uk english male|microsoft david|english/i.test((v && v.name) || "")) || voices[0];
      if (pick) u.voice = pick;
      u.rate = 0.96; u.pitch = 0.92; u.volume = 0.92;
      window.speechSynthesis.speak(u);
    } catch (_e) {}
  };
  function _playSoundFile(file, key) {
    if (!file && (!key || key === "none")) return;
    try {
      if (typeof file === "string" && file.indexOf("ai-tts:") === 0) {
        window._jchSpeakTtsLine(file.slice(7));
        return;
      }
      if (typeof key === "string" && key.indexOf("ai-tts:") === 0) {
        window._jchSpeakTtsLine(key.slice(7));
        return;
      }
      if (file && typeof Audio === "function") {
        const a = new Audio(file);
        a.volume = 0.78;
        a.currentTime = 0;
        const p = a.play();
        if (p && typeof p.catch === "function") p.catch(() => {});
        return;
      }
      if (key && typeof window.playBadgeSound === "function") window.playBadgeSound(key);
    } catch (_e) {}
  }
  function _encodeWavBase64(samples, sampleRate) {
    const numSamples = samples.length;
    const buf = new ArrayBuffer(44 + numSamples * 2);
    const view = new DataView(buf);
    const wr = (o, s) => { for (let i = 0; i < s.length; i++) view.setUint8(o + i, s.charCodeAt(i)); };
    wr(0, "RIFF"); view.setUint32(4, 36 + numSamples * 2, true); wr(8, "WAVE");
    wr(12, "fmt "); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true); view.setUint16(34, 16, true);
    wr(36, "data"); view.setUint32(40, numSamples * 2, true);
    for (let i = 0; i < numSamples; i++) {
      const s = Math.max(-1, Math.min(1, samples[i]));
      view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
    }
    const bytes = new Uint8Array(buf);
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return "data:audio/wav;base64," + btoa(bin);
  }
  function _pcm16Base64ToWav(b64Pcm, sampleRate) {
    const bin = atob(b64Pcm);
    const n = Math.floor(bin.length / 2);
    const out = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      let lo = bin.charCodeAt(i * 2), hi = bin.charCodeAt(i * 2 + 1);
      let v = (hi << 8) | lo;
      if (v >= 0x8000) v -= 0x10000;
      out[i] = v / 32768;
    }
    return _encodeWavBase64(out, sampleRate || 24000);
  }
  function _bakeCircularJpeg(src, zoom, panX, panY, cb) {
    if (!src) { cb(""); return; }
    if (typeof document === "undefined" || typeof Image !== "function") { cb(src); return; }
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = function () {
      try {
        const c = document.createElement("canvas");
        c.width = 256; c.height = 256;
        const ctx = c.getContext("2d");
        ctx.clearRect(0, 0, 256, 256);
        ctx.save();
        ctx.beginPath();
        ctx.arc(128, 128, 128, 0, Math.PI * 2);
        ctx.clip();
        const sc = Math.max(256 / img.width, 256 / img.height) * (zoom || 1);
        const dw = img.width * sc, dh = img.height * sc;
        const dx = (256 - dw) / 2 + (panX || 0) * 1.94;
        const dy = (256 - dh) / 2 + (panY || 0) * 1.94;
        ctx.drawImage(img, dx, dy, dw, dh);
        ctx.restore();
        cb(c.toDataURL("image/jpeg", 0.90));
      } catch (_e) { cb(src); }
    };
    img.onerror = function () { cb(src); };
    img.src = src;
  }

  window._jchBuildContactDraft = function (mode, ct) {
    if (mode === "edit-contact" && ct) {
      window._jchCtDraft = {
        mode: "edit-contact", editId: ct.id, name: ct.name || "", phone: ct.phone || "", email: ct.email || "",
        group: ct.group || "Friends", ringColor: ct.ringColor || "#22ff88", badgeImg: ct.badgeImg || "",
        icon: ct.icon || "spider", badgeLabel: ct.badge || (ct.group || "FRIENDS").toUpperCase() + " UPLINK",
        soundKey: ct.soundKey || "spider", customSoundData: ct.customSoundData || "",
        zoom: 1, panX: 0, panY: 0, dirtyPhoto: false
      };
    } else {
      window._jchCtDraft = {
        mode: "add-contact", editId: "", name: "", phone: "", email: "",
        group: "Family", ringColor: "#22ff88", badgeImg: "",
        icon: "", badgeLabel: "FAMILY UPLINK",
        soundKey: "none", customSoundData: "",
        zoom: 1, panX: 0, panY: 0, dirtyPhoto: false
      };
    }
    return window._jchCtDraft;
  };

  window._jchRenderContactEditorHTML = function (draft) {
    const isEdit = draft.mode === "edit-contact";
    const formId = isEdit ? "editContactForm" : "addContactForm";
    const initials = (draft.name || "?").trim().slice(0, 2).toUpperCase() || "?";
    const soundObj = SOUND_PRESETS.find(s => s.key === draft.soundKey);
    const soundLbl = draft.soundKey === "custom" ? "Custom / AI Sound" : (soundObj ? soundObj.label : "Spider-Man");
    const isCore = isEdit && CORE_CT_IDS.indexOf(draft.editId) !== -1;
    const retAttr = isEdit ? ("contact-detail:" + draft.editId) : "add-contact:add-contact";
    const swatches = RING_COLORS.map(c =>
      '<button type="button" data-ct-ring="' + c + '" aria-label="Ring ' + c + '" style="width:26px;height:26px;border-radius:50%;padding:0;cursor:pointer;background:' + c + ';border:' + (draft.ringColor === c ? "2px solid #fff" : "2px solid rgba(255,255,255,0.22)") + ';box-shadow:' + (draft.ringColor === c ? ("0 0 10px " + c) : "none") + ';"></button>'
    ).join("");
    return (
      '<form class="brand-edit-box" id="' + formId + '" data-ct-id="' + _esc(draft.editId) + '" style="display:flex;flex-direction:column;gap:14px;border:none;background:transparent;padding:0;">' +
        '<div style="display:flex;flex-direction:column;align-items:center;gap:10px;padding:6px 0;">' +
          '<div id="newCtCropViewport" style="position:relative;width:132px;height:132px;border-radius:50%;overflow:hidden;border:3px solid ' + _esc(draft.ringColor) + ';box-shadow:0 0 18px ' + _esc(draft.ringColor) + '66;background:#05080f;touch-action:none;cursor:grab;display:flex;align-items:center;justify-content:center;">' +
            (draft.badgeImg
              ? '<img id="newCtCropImg" src="' + _esc(draft.badgeImg) + '" alt="Badge preview" style="width:100%;height:100%;object-fit:cover;pointer-events:none;transform:translate(' + (draft.panX || 0) + 'px,' + (draft.panY || 0) + 'px) scale(' + (draft.zoom || 1) + ');">'
              : '<span id="newCtCropFallback" style="font-family:var(--font-mono);font-size:2.2rem;font-weight:700;color:#e2f5ff;">' + _esc(initials) + '</span>') +
          '</div>' +
          '<div style="width:100%;max-width:240px;display:flex;align-items:center;gap:8px;font-family:var(--font-mono);font-size:0.68rem;color:var(--muted);"><span>Zoom</span><input type="range" id="newCtZoomSlider" min="1.0" max="3.0" step="0.05" value="' + (draft.zoom || 1).toFixed(2) + '" style="flex:1;" aria-label="Badge zoom"><span id="newCtZoomVal">' + Number(draft.zoom || 1).toFixed(2) + 'x</span></div>' +
          '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:center;">' +
            '<span id="newCtPreviewPill" style="padding:5px 12px;border-radius:999px;background:rgba(255,255,255,0.06);font-family:var(--font-mono);font-size:0.70rem;color:var(--text);">' + _esc(draft.name || "New Contact") + ' &middot; ' + _esc(draft.group) + '</span>' +
            '<button type="button" class="btn sm" id="newCtTestSoundBtn">Test Sound</button>' +
          '</div>' +
        '</div>' +
        '<div style="display:flex;flex-direction:column;gap:10px;">' +
          '<label style="font-size:0.74rem;color:var(--muted);">Name<input type="text" id="newCtName" required placeholder="Contact name" value="' + _esc(draft.name) + '" style="width:100%;margin-top:4px;"></label>' +
          '<label style="font-size:0.74rem;color:var(--muted);">Phone<input type="tel" id="newCtPhone" placeholder="(555) 123-4567" value="' + _esc(draft.phone) + '" style="width:100%;margin-top:4px;"></label>' +
          '<label style="font-size:0.74rem;color:var(--muted);">Email<input type="email" id="newCtEmail" placeholder="name@example.com" value="' + _esc(draft.email) + '" style="width:100%;margin-top:4px;"></label>' +
          '<div style="display:flex;justify-content:space-between;align-items:center;">' +
            '<span style="font-size:0.74rem;color:var(--muted);">Group</span>' +
            '<div class="owner-tabs" id="newCtGroupPills">' +
              '<button type="button" class="owner-tab-btn' + (draft.group === "Family" ? " active" : "") + '" data-ct-group="Family">Family</button>' +
              '<button type="button" class="owner-tab-btn' + (draft.group === "Friends" ? " active" : "") + '" data-ct-group="Friends">Friends</button>' +
            '</div>' +
            '<input type="hidden" id="newCtGroup" value="' + _esc(draft.group) + '">' +
          '</div>' +
        '</div>' +
        '<div style="display:flex;flex-direction:column;gap:10px;">' +
          '<div style="display:flex;flex-direction:column;gap:6px;">' +
            '<span style="font-size:0.74rem;color:var(--muted);">Ring Color</span>' +
            '<div id="newCtRingSwatches" style="display:flex;gap:8px;flex-wrap:wrap;">' + swatches + '</div>' +
            '<input type="hidden" id="newCtRing" value="' + _esc(draft.ringColor) + '">' +
          '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button type="button" class="btn sm" id="openAiBadgeGenBtn" data-ct-return="' + _esc(retAttr) + '" style="flex:1;">AI Badge Studio</button>' +
            '<button type="button" class="btn sm" id="openBadgePresetPickerBtn" data-ct-return="' + _esc(retAttr) + '" style="flex:1;">Badge Collection</button>' +
          '</div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' + ((typeof window.getJchContactFolders === "function") ? window.getJchContactFolders() : ["Family","Friends"]).map(function(fn){ return '<button type="button" class="owner-tab-btn' + (draft.group === fn ? " active" : "") + '" data-ct-folder-pick="' + _esc(fn) + '">' + _esc(fn) + '</button>'; }).join("") + '<button type="button" class="btn sm" id="toggleNewCtFolderBtn">+ New</button>' + '</div>' + '<div id="newCtFolderRow" style="display:none;gap:6px;align-items:center;">' + '<input type="text" id="newCtFolderInput" placeholder="New folder name" style="flex:1;">' + '<button type="button" class="btn primary sm" id="saveNewCtFolderBtn">Add</button>' + '</div>' + '<input type="file" id="newCtPhoto" accept="image/*" style="display:none;">' +
          '<button type="button" class="btn sm" id="triggerCtPhotoBtn" style="width:100%;justify-content:center;">Upload Custom Photo</button>' +
          '<div style="font-size:0.74rem;color:var(--muted);">Sound: ' + _esc(soundLbl) + '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button type="button" class="btn sm" id="openSoundPresetPickerBtn" data-ct-return="' + _esc(retAttr) + '" style="flex:1;">Choose Sound</button>' +
            '<button type="button" class="btn sm" id="openAiSoundGenBtn" data-ct-return="' + _esc(retAttr) + '" style="flex:1;">AI Sound Studio</button>' +
          '</div>' +
          '<input type="file" id="newCtSound" accept="audio/mpeg,.mp3" style="display:none;">' +
          '<button type="button" class="btn sm" id="triggerCtSoundBtn" style="width:100%;justify-content:center;">Upload Custom Sound (.mp3)</button>' +
        '</div>' +
        '<div style="display:flex;gap:8px;">' +
          '<button type="submit" class="btn primary" style="flex:1;justify-content:center;padding:12px;">Save Contact</button>' +
          (isEdit ? '<button type="button" class="btn" id="cdCancelEditBtn" style="flex:1;justify-content:center;padding:12px;">Cancel</button>' : '') +
        '</div>' +
        ((isEdit && !isCore) ? '<button type="button" class="btn sm" id="deleteContactBtn" data-ct-id="' + _esc(draft.editId) + '" style="width:100%;border-color:rgba(239,68,68,0.55);color:#fca5a5;">Delete Contact</button>' : '') +
      '</form>'
    );
  };

  window._jchRenderAiBadgeStudioHTML = function () {
    const saved = _loadArr(AI_BADGES_KEY);
    const curRing = _aiTempRing || (window._jchCtDraft && window._jchCtDraft.ringColor) || "#22ff88";
    const swatches = RING_COLORS.map(c =>
      '<button type="button" data-ai-ring="' + c + '" aria-label="AI Ring ' + c + '" style="width:26px;height:26px;border-radius:50%;padding:0;cursor:pointer;background:' + c + ';border:' + (curRing === c ? "2px solid #fff" : "2px solid rgba(255,255,255,0.22)") + ';"></button>'
    ).join("");
    return (
      '<div class="brand-edit-box" style="display:flex;flex-direction:column;gap:14px;border:none;background:transparent;padding:0;">' +
        '<div style="display:flex;flex-direction:column;align-items:center;gap:8px;padding:6px 0;">' +
          '<div id="aiBadgePreviewStage" style="width:156px;height:156px;border-radius:50%;overflow:hidden;border:3px solid ' + _esc(curRing) + ';box-shadow:0 0 22px ' + _esc(curRing) + '77;background:#05080f;display:flex;align-items:center;justify-content:center;">' +
            (_aiTempImg ? '<img src="' + _esc(_aiTempImg) + '" alt="AI Badge Preview" style="width:100%;height:100%;object-fit:cover;">' : '<span style="font-family:var(--font-mono);font-size:2rem;color:#e2f5ff;">AI</span>') +
          '</div>' +
          '<div style="font-family:var(--font-mono);font-size:0.68rem;color:var(--muted);">Saved in Collection: ' + saved.length + '</div>' +
        '</div>' +
        '<label style="font-size:0.74rem;color:var(--muted);">Character Name / Description<input type="text" id="aiBadgePromptInput" placeholder="e.g. Tony Stark Mark 85" value="' + _esc(_aiTempName) + '" style="width:100%;margin-top:4px;"></label>' +
        '<div id="aiBadgeRingSwatches" style="display:flex;gap:8px;flex-wrap:wrap;">' + swatches + '</div>' +
        '<div id="aiBadgeStatusMsg" data-key-state="' + ((typeof window.getJchGeminiKey === "function" && window.getJchGeminiKey()) ? "API Key Active ✓" : "") + '" style="font-family:var(--font-mono);font-size:0.70rem;color:var(--cyan-soft);min-height:16px;"></div>' +
        '<div style="display:flex;gap:8px;">' +
          '<button type="button" class="btn primary" id="runAiBadgeGenBtn" style="flex:1;">' + (_aiTempImg ? "Generate Another" : "Generate") + '</button>' +
          '<button type="button" class="btn" id="confirmAiBadgeBtn" style="flex:1;"' + (_aiTempImg ? "" : " disabled") + '>Confirm</button>' +
        '</div>' +
      '</div>'
    );
  };

  window._jchRenderAiSoundStudioHTML = function () {
    const saved = _loadArr(AI_SOUNDS_KEY);
    return (
      '<div class="brand-edit-box" style="display:flex;flex-direction:column;gap:14px;border:none;background:transparent;padding:0;">' +
        '<label style="font-size:0.74rem;color:var(--muted);">Voice / Character Prompt<input type="text" id="aiSoundPromptInput" placeholder="e.g. Duke Nukem line from Duke Nukem 64" value="' + _esc(_aiSndPrompt) + '" style="width:100%;max-width:100%;box-sizing:border-box;margin-top:4px;"></label>' +
        '<div style="display:flex;gap:10px;align-items:center;justify-content:space-between;">' +
          '<button type="button" class="btn sm" id="playAiSoundPreviewBtn"' + (_aiSndData ? "" : " disabled") + '>Play Preview</button>' +
          '<span style="font-family:var(--font-mono);font-size:0.68rem;color:var(--muted);">Saved Sounds: ' + saved.length + '</span>' +
        '</div>' +
        '<div id="aiSoundStatusMsg" style="font-family:var(--font-mono);font-size:0.70rem;color:var(--cyan-soft);min-height:16px;">' + ((typeof window.getJchGeminiKey === "function" && window.getJchGeminiKey()) ? "API Key Active ✓" : "") + '</div>' +
        '<div style="display:flex;gap:8px;">' +
          '<button type="button" class="btn primary" id="runAiSoundGenBtn" style="flex:1;">' + (_aiSndData ? "Generate Another" : "Generate") + '</button>' +
          '<button type="button" class="btn" id="confirmAiSoundBtn" style="flex:1;"' + (_aiSndData ? "" : " disabled") + '>Confirm</button>' +
        '</div>' +
      '</div>'
    );
  };

  window._jchRenderBadgePickerHTML = function () {
    const saved = _loadArr(AI_BADGES_KEY);
    const curImg = (window._jchCtDraft && window._jchCtDraft.badgeImg) || "";
    const curIcon = (window._jchCtDraft && window._jchCtDraft.icon) || "";
    const builtInCards = BUILTIN_BADGES.map(b => {
      const active = (_pickBadgeTemp ? _pickBadgeTemp.id === b.id : ((b.img && curImg === b.img) || (!b.img && curIcon === b.icon)));
      return '<button type="button" class="preset-btn' + (active ? " active" : "") + '" data-pick-badge="' + _esc(b.id) + '" data-pick-img="' + _esc(b.img) + '" data-pick-ring="' + _esc(b.ring) + '" data-pick-icon="' + _esc(b.icon) + '" style="display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 6px;">' +
        '<div style="width:56px;height:56px;border-radius:50%;overflow:hidden;border:2px solid ' + _esc(b.ring) + ';background:#05080f;display:flex;align-items:center;justify-content:center;font-family:var(--font-mono);font-weight:700;">' + (b.img ? '<img src="' + _esc(b.img) + '" alt="' + _esc(b.label) + '" style="width:100%;height:100%;object-fit:cover;">' : _esc(b.label.slice(0,2).toUpperCase())) + '</div>' +
        '<span style="font-size:0.70rem;">' + _esc(b.label) + '</span></button>';
    }).join("");
    const aiCards = saved.map((b, idx) => {
      const active = (_pickBadgeTemp ? _pickBadgeTemp.id === b.id : (b.img && curImg === b.img));
      return '<div class="preset-btn' + (active ? " active" : "") + '" data-pick-badge="' + _esc(b.id) + '" data-pick-img="' + _esc(b.img) + '" data-pick-ring="' + _esc(b.ring || "#00e5ff") + '" data-pick-icon="ai" style="position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 6px;cursor:pointer;">' +
        '<button type="button" data-del-ai-badge="' + idx + '" aria-label="Delete AI badge" style="position:absolute;top:4px;right:4px;width:20px;height:20px;border-radius:50%;border:none;background:rgba(239,68,68,0.85);color:#fff;font-size:0.68rem;line-height:1;cursor:pointer;">&times;</button>' +
        '<div style="width:56px;height:56px;border-radius:50%;overflow:hidden;border:2px solid ' + _esc(b.ring || "#00e5ff") + ';background:#05080f;"><img src="' + _esc(b.img) + '" alt="' + _esc(b.label || "AI Badge") + '" style="width:100%;height:100%;object-fit:cover;"></div>' +
        '<span style="font-size:0.70rem;">' + _esc(b.label || "AI Badge") + '</span></div>';
    }).join("");
    return '<div class="brand-edit-box" style="display:flex;flex-direction:column;gap:14px;border:none;background:transparent;padding:0;">' +
      '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(108px,1fr));gap:10px;">' + builtInCards + aiCards + '</div>' +
      '<button type="button" class="btn primary" id="confirmBadgePresetBtn" style="width:100%;justify-content:center;padding:12px;">Confirm</button></div>';
  };

  window._jchRenderSoundPickerHTML = function () {
    const curKey = _pickSoundTemp || (window._jchCtDraft && window._jchCtDraft.soundKey) || "spider";
    const rows = SOUND_PRESETS.map(s =>
      '<button type="button" class="preset-btn' + (curKey === s.key ? " active" : "") + '" data-pick-sound="' + _esc(s.key) + '" data-pick-sound-file="' + _esc(s.file) + '" style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;width:100%;">' +
        '<span>' + _esc(s.label) + '</span><span style="font-family:var(--font-mono);font-size:0.66rem;opacity:0.7;">' + (s.file ? "Play" : "Silent") + '</span></button>'
    ).join("");
    const aiSaved = _loadArr(AI_SOUNDS_KEY).map((s, idx) =>
      '<div class="preset-btn" data-pick-sound="custom" data-pick-sound-file="' + _esc(s.data) + '" style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;width:100%;cursor:pointer;">' +
        '<span>' + _esc(s.label || "AI Sound") + '</span>' +
        '<button type="button" data-del-ai-sound="' + idx + '" aria-label="Delete AI sound" style="border:none;background:rgba(239,68,68,0.8);color:#fff;border-radius:999px;padding:2px 8px;font-size:0.66rem;cursor:pointer;">Del</button></div>'
    ).join("");
    return '<div class="brand-edit-box" style="display:flex;flex-direction:column;gap:8px;border:none;background:transparent;padding:0;">' + rows + aiSaved +
      '<button type="button" class="btn primary" id="confirmSoundPresetBtn" style="width:100%;justify-content:center;padding:12px;margin-top:6px;">Confirm</button></div>';
  };

  function _returnToOrigin() {
    const rt = window._jchCtReturnTarget || { kind: "add-contact", id: "add-contact" };
    if (typeof window.openDetail === "function") window.openDetail(rt.kind, rt.id);
  }
  window._jchReturnToContactEditor = _returnToOrigin;

  let _panState = null;
  document.addEventListener("pointerdown", function (e) {
    const vp = e.target && e.target.closest ? e.target.closest("#newCtCropViewport") : null;
    if (!vp || !window._jchCtDraft) return;
    _panState = { x: e.clientX, y: e.clientY, px: window._jchCtDraft.panX || 0, py: window._jchCtDraft.panY || 0 };
  });
  document.addEventListener("pointermove", function (e) {
    if (!_panState || !window._jchCtDraft) return;
    const lim = Math.max(0, ((window._jchCtDraft.zoom || 1) - 1) * 66) + 28;
    window._jchCtDraft.panX = Math.max(-lim, Math.min(lim, _panState.px + (e.clientX - _panState.x)));
    window._jchCtDraft.panY = Math.max(-lim, Math.min(lim, _panState.py + (e.clientY - _panState.y)));
    window._jchCtDraft.dirtyPhoto = true;
    const img = document.getElementById("newCtCropImg");
    if (img && img.style) img.style.transform = "translate(" + window._jchCtDraft.panX + "px," + window._jchCtDraft.panY + "px) scale(" + (window._jchCtDraft.zoom || 1) + ")";
  });
  document.addEventListener("pointerup", function () { _panState = null; });

  document.addEventListener("input", function (e) {
    const t = e.target;
    if (!t) return;
    if (t.id === "aiSoundPromptInput") { _aiSndPrompt = t.value; return; }
    if (t.id === "aiBadgePromptInput") { _aiTempName = t.value; return; }
    if (!window._jchCtDraft) return;
    if (t.id === "newCtName") {
      window._jchCtDraft.name = t.value;
      const pill = document.getElementById("newCtPreviewPill");
      if (pill) pill.textContent = (t.value.trim() || "New Contact") + " · " + window._jchCtDraft.group;
      const fb = document.getElementById("newCtCropFallback");
      if (fb) fb.textContent = (t.value.trim() || "?").slice(0, 2).toUpperCase();
    } else if (t.id === "newCtPhone") { window._jchCtDraft.phone = t.value; }
    else if (t.id === "newCtEmail") { window._jchCtDraft.email = t.value; }
    else if (t.id === "newCtZoomSlider") {
      const z = parseFloat(t.value) || 1;
      window._jchCtDraft.zoom = z; window._jchCtDraft.dirtyPhoto = true;
      const zv = document.getElementById("newCtZoomVal"); if (zv) zv.textContent = z.toFixed(2) + "x";
      const img = document.getElementById("newCtCropImg");
      if (img && img.style) img.style.transform = "translate(" + (window._jchCtDraft.panX || 0) + "px," + (window._jchCtDraft.panY || 0) + "px) scale(" + z + ")";
    }
  });

  document.addEventListener("change", function (e) {
    const t = e.target;
    if (!t || !t.files || !t.files[0] || !window._jchCtDraft) return;
    if (t.id === "newCtPhoto") {
      const reader = new FileReader();
      reader.onload = function () {
        window._jchCtDraft.badgeImg = reader.result;
        window._jchCtDraft.zoom = 1; window._jchCtDraft.panX = 0; window._jchCtDraft.panY = 0;
        window._jchCtDraft.dirtyPhoto = true;
        _returnToOrigin();
      };
      reader.readAsDataURL(t.files[0]);
    } else if (t.id === "newCtSound") {
      const reader = new FileReader();
      reader.onload = function () {
        window._jchCtDraft.customSoundData = reader.result;
        window._jchCtDraft.soundKey = "custom";
      };
      reader.readAsDataURL(t.files[0]);
    }
  });

  document.addEventListener("click", function (e) {
    const t = e.target;
    if (!t || !t.closest) return;
    const cdEdit = t.closest("#cdEditToggleBtn, [data-edit-contact]");
    if (cdEdit) {
      const cid = cdEdit.getAttribute("data-edit-contact") || window._jchLastContactId;
      if (cid) {
        window._jchCtInlineEditing = cid;
        window._jchCtDraft = null;
        if (typeof window.openDetail === "function") window.openDetail("contact-detail", cid);
      }
      return;
    }
    if (t.closest("#cdCancelEditBtn")) {
      const cid = window._jchCtInlineEditing || window._jchLastContactId;
      window._jchCtInlineEditing = "";
      window._jchCtDraft = null;
      if (cid && typeof window.openDetail === "function") window.openDetail("contact-detail", cid);
      return;
    }
    const gBtn = t.closest("[data-ct-group]");
    if (gBtn && window._jchCtDraft) {
      const g = gBtn.getAttribute("data-ct-group") || "Friends";
      window._jchCtDraft.group = g;
      const hid = document.getElementById("newCtGroup"); if (hid) hid.value = g;
      document.querySelectorAll("[data-ct-group]").forEach(b => b.classList.toggle("active", b === gBtn));
      const pill = document.getElementById("newCtPreviewPill");
      if (pill) pill.textContent = (window._jchCtDraft.name.trim() || "New Contact") + " · " + g;
      return;
    }
    const rBtn = t.closest("[data-ct-ring]");
    if (rBtn && window._jchCtDraft) {
      const c = rBtn.getAttribute("data-ct-ring");
      window._jchCtDraft.ringColor = c;
      const hid = document.getElementById("newCtRing"); if (hid) hid.value = c;
      document.querySelectorAll("[data-ct-ring]").forEach(b => {
        b.style.border = (b === rBtn) ? "2px solid #fff" : "2px solid rgba(255,255,255,0.22)";
        b.style.boxShadow = (b === rBtn) ? ("0 0 10px " + c) : "none";
      });
      const vp = document.getElementById("newCtCropViewport");
      if (vp && vp.style) { vp.style.borderColor = c; vp.style.boxShadow = "0 0 18px " + c + "66"; }
      return;
    }
    if (t.closest("#newCtTestSoundBtn") && window._jchCtDraft) {
      if (window._jchCtDraft.customSoundData) _playSoundFile(window._jchCtDraft.customSoundData, "");
      else {
        const so = SOUND_PRESETS.find(s => s.key === window._jchCtDraft.soundKey);
        _playSoundFile(so ? so.file : "", window._jchCtDraft.soundKey);
      }
      return;
    }
    const openSub = t.closest("#openAiBadgeGenBtn, #openBadgePresetPickerBtn, #openSoundPresetPickerBtn, #openAiSoundGenBtn");
    if (openSub) {
      const ra = (openSub.getAttribute("data-ct-return") || "add-contact:add-contact").split(":");
      window._jchCtReturnTarget = { kind: ra[0] || "add-contact", id: ra[1] || "add-contact" };
      if (openSub.id === "openAiBadgeGenBtn") { _aiTempRing = (window._jchCtDraft && window._jchCtDraft.ringColor) || "#22ff88"; if (typeof window.openDetail === "function") window.openDetail("ai-badge-gen", window._jchCtReturnTarget.kind); }
      else if (openSub.id === "openBadgePresetPickerBtn") { _pickBadgeTemp = null; if (typeof window.openDetail === "function") window.openDetail("pick-badge-preset", window._jchCtReturnTarget.kind); }
      else if (openSub.id === "openSoundPresetPickerBtn") { _pickSoundTemp = (window._jchCtDraft && window._jchCtDraft.soundKey) || "spider"; _pickSoundDataTemp = ""; if (typeof window.openDetail === "function") window.openDetail("pick-sound-preset", window._jchCtReturnTarget.kind); }
      else if (openSub.id === "openAiSoundGenBtn") { if (typeof window.openDetail === "function") window.openDetail("ai-sound-gen", window._jchCtReturnTarget.kind); }
      return;
    }
    const modeBtn = t.closest("[data-ai-snd-mode]");
    if (modeBtn) {
      _aiSndMode = modeBtn.getAttribute("data-ai-snd-mode") || "voice";
      if (typeof window.openDetail === "function") window.openDetail("ai-sound-gen", (window._jchCtReturnTarget && window._jchCtReturnTarget.kind) || "add-contact");
      return;
    }
    if (t.closest("#playAiSoundPreviewBtn") && _aiSndData) {
      _playSoundFile(_aiSndData, "");
      return;
    }
    if (t.closest("#runAiSoundGenBtn")) {
      const inp = document.getElementById("aiSoundPromptInput");
      const msg = document.getElementById("aiSoundStatusMsg");
      const txt = (inp && inp.value.trim()) || _aiSndPrompt || "Incoming transmission.";
      _aiSndPrompt = txt;
      const _doneQuote = function (quoteLine) {
        const cleanQ = String(quoteLine || txt).replace(/^["']|["']$/g, "").trim();
        _aiSndData = "ai-tts:" + cleanQ;
        const pBtn = document.getElementById("playAiSoundPreviewBtn"); if (pBtn) pBtn.disabled = false;
        const gBtn = document.getElementById("runAiSoundGenBtn"); if (gBtn) gBtn.textContent = "Generate Another";
        const cBtn = document.getElementById("confirmAiSoundBtn"); if (cBtn) cBtn.disabled = false;
        if (msg) msg.textContent = '"' + cleanQ + '" — tap Play Preview or Confirm.';
        if (typeof window._jchSpeakTtsLine === "function") window._jchSpeakTtsLine(cleanQ);
      };
      let key = "";
      try { key = (typeof window.getJchGeminiKey === "function") ? window.getJchGeminiKey() : (localStorage.getItem("jarvis_command_hub_ai_key_v1") || ""); } catch (_e) {}
      if (!key) { _doneQuote(txt); return; }
      if (msg) msg.textContent = "Generating catchphrase (API Key Active ✓)...";
      const quotePrompt = "Write ONE short, punchy, spoken 1-sentence catchphrase (max 14 words, plain text, no quotes or stage directions) inspired by: " + txt;
      window._jchGeminiCascade(quotePrompt, key).then(function (res) {
        const parts = res && res.data && res.data.candidates && res.data.candidates[0] && res.data.candidates[0].content && res.data.candidates[0].content.parts || [];
        const line = parts.map(function (p) { return p.text || ""; }).join(" ").trim();
        if (line) _doneQuote(line);
        else _doneQuote(txt);
      }).catch(function () { _doneQuote(txt); });
      return;
    }
    if (t.closest("#confirmAiSoundBtn") && _aiSndData) {
      const list = _loadArr(AI_SOUNDS_KEY);
      const isTts = (typeof _aiSndData === "string" && _aiSndData.indexOf("ai-tts:") === 0);
      const ttsText = isTts ? _aiSndData.slice(7) : "";
      list.unshift({ id: "snd-" + Date.now(), label: (ttsText || _aiSndPrompt || "AI Voice").slice(0, 32), mode: isTts ? "tts" : "audio", ttsText: ttsText, data: _aiSndData });
      _saveArr(AI_SOUNDS_KEY, list);
      if (window._jchCtDraft) { window._jchCtDraft.customSoundData = _aiSndData; window._jchCtDraft.soundKey = isTts ? _aiSndData : "custom"; }
      _aiSndData = "";
      _returnToOrigin();
      return;
    }
    const aiRing = t.closest("[data-ai-ring]");
    if (aiRing) {
      _aiTempRing = aiRing.getAttribute("data-ai-ring");
      document.querySelectorAll("[data-ai-ring]").forEach(b => { b.style.border = (b === aiRing) ? "2px solid #fff" : "2px solid rgba(255,255,255,0.22)"; });
      const st = document.getElementById("aiBadgePreviewStage");
      if (st && st.style) { st.style.borderColor = _aiTempRing; st.style.boxShadow = "0 0 22px " + _aiTempRing + "77"; }
      return;
    }
    if (t.closest("#runAiBadgeGenBtn")) {
      const inp = document.getElementById("aiBadgePromptInput");
      const msg = document.getElementById("aiBadgeStatusMsg");
      const charName = (inp && inp.value.trim()) || _aiTempName || "";
      if (!charName) { if (msg) msg.textContent = "Enter a character name first."; return; }
      _aiTempName = charName;
      let key = "";
      try { key = (typeof window.getJchGeminiKey === "function") ? window.getJchGeminiKey() : (localStorage.getItem("jarvis_command_hub_ai_key_v1") || ""); } catch (_e) {}
      if (!key) { if (msg) msg.textContent = "Set your Gemini API key in AI Squad settings first."; return; }
      if (msg && msg.textContent.indexOf("API Key Active") === -1) msg.textContent = "API Key Active ✓";
      const prompt = "3D stylized character portrait render of " + charName + ", upper-chest and head centered, face positioned 20% from top, Unreal Engine 5 portrait style, dramatic rim lighting, rich shading, solid #05080f pitch-black background, edge-to-edge portrait with NO circular ring, NO border, NO frame, NO text, and NO watermarks.";
      if (msg) msg.textContent = "Generating real raster portrait...";
      const _applyRes = function (dataUrl) {
        _aiTempImg = dataUrl;
        const st = document.getElementById("aiBadgePreviewStage");
        if (st) st.innerHTML = '<img src="' + _esc(dataUrl) + '" alt="AI Badge Preview" style="width:100%;height:100%;object-fit:cover;">';
        const genBtn = document.getElementById("runAiBadgeGenBtn"); if (genBtn) genBtn.textContent = "Generate Another";
        const cBtn = document.getElementById("confirmAiBadgeBtn"); if (cBtn) cBtn.disabled = false;
        if (msg) msg.textContent = "Ready — tap Confirm to save.";
      };
      const _svgFallback = function (reason) {
        if (msg) msg.textContent = "Raster fallback (" + reason + ") — generating SVG emblem...";
        const svgPrompt = "Return ONLY raw valid SVG markup (no markdown fences, no commentary) for a detailed, multi-layered 512x512 stylized character portrait emblem of " + charName + " on a solid #05080f background with linear/radial gradients, rim lighting, iconic silhouette, and zero outer ring or text.";
        return window._jchGeminiCascade(svgPrompt, key).then(function (res) {
          if (!res || !res.ok) {
            const em = (res && res.data && res.data.error && res.data.error.message) || ("HTTP " + (res ? res.status : "err"));
            if (msg) msg.textContent = "SVG fallback failed: " + em;
            return;
          }
          const rawTxt = (((res.data && res.data.candidates && res.data.candidates[0] && res.data.candidates[0].content && res.data.candidates[0].content.parts) || []).map(function (p) { return p.text || ""; }).join(""));
          const m = rawTxt.match(/<svg[\s\S]*?<\/svg>/i);
          if (!m) { if (msg) msg.textContent = "SVG fallback returned invalid markup."; return; }
          const svgBlob = new Blob([m[0]], { type: "image/svg+xml;charset=utf-8" });
          const objUrl = URL.createObjectURL(svgBlob);
          const img = new Image();
          img.onload = function () {
            try {
              const cv = document.createElement("canvas");
              cv.width = 256; cv.height = 256;
              const cx = cv.getContext("2d");
              cx.fillStyle = "#05080f"; cx.fillRect(0, 0, 256, 256);
              cx.beginPath(); cx.arc(128, 128, 128, 0, Math.PI * 2); cx.closePath(); cx.clip();
              cx.drawImage(img, 0, 0, 256, 256);
              URL.revokeObjectURL(objUrl);
              _applyRes(cv.toDataURL("image/jpeg", 0.9));
            } catch (ce) {
              URL.revokeObjectURL(objUrl);
              if (msg) msg.textContent = "Canvas render error: " + (ce && ce.message || "failed");
            }
          };
          img.onerror = function () { URL.revokeObjectURL(objUrl); if (msg) msg.textContent = "Could not render SVG emblem."; };
          img.src = objUrl;
        }).catch(function () { if (msg) msg.textContent = "SVG backup failed."; });
      };
      const pollUrl = "https://image.pollinations.ai/prompt/" + encodeURIComponent(prompt) + "?width=512&height=512&nologo=true&seed=" + Date.now();
      const probe = new Image();
      probe.crossOrigin = "anonymous";
      let _pollDone = false;
      const _pollTo = setTimeout(function () {
        if (_pollDone) return;
        _pollDone = true;
        probe.src = "";
        _svgFallback("timeout");
      }, 10000);
      probe.onload = function () {
        if (_pollDone) return;
        _pollDone = true;
        clearTimeout(_pollTo);
        try {
          _bakeCircularJpeg(pollUrl, 1, 0, 0, function (baked) {
            if (baked && typeof baked === "string" && baked.indexOf("data:image/") === 0) _applyRes(baked);
            else _applyRes(pollUrl);
          });
        } catch (_taintErr) {
          _applyRes(pollUrl);
        }
      };
      probe.onerror = function () {
        if (_pollDone) return;
        _pollDone = true;
        clearTimeout(_pollTo);
        _svgFallback("load error");
      };
      probe.src = pollUrl;
      return;
    }
    if (t.closest("#confirmAiBadgeBtn") && _aiTempImg) {
      _bakeCircularJpeg(_aiTempImg, 1, 0, 0, function (baked) {
        const list = _loadArr(AI_BADGES_KEY);
        list.unshift({ id: "ai-" + Date.now(), label: _aiTempName || "AI Badge", img: baked, ring: _aiTempRing });
        _saveArr(AI_BADGES_KEY, list);
        if (window._jchCtDraft) { window._jchCtDraft.badgeImg = baked; window._jchCtDraft.ringColor = _aiTempRing; window._jchCtDraft.icon = "ai"; window._jchCtDraft.dirtyPhoto = false; }
        _aiTempImg = "";
        _returnToOrigin();
      });
      return;
    }
    const delAi = t.closest("[data-del-ai-badge]");
    if (delAi) {
      const idx = parseInt(delAi.getAttribute("data-del-ai-badge"), 10);
      const list = _loadArr(AI_BADGES_KEY);
      if (idx >= 0 && idx < list.length) { list.splice(idx, 1); _saveArr(AI_BADGES_KEY, list); }
      if (typeof window.openDetail === "function") window.openDetail("pick-badge-preset", (window._jchCtReturnTarget && window._jchCtReturnTarget.kind) || "add-contact");
      return;
    }
    const delSnd = t.closest("[data-del-ai-sound]");
    if (delSnd) {
      e.stopPropagation();
      const idx = parseInt(delSnd.getAttribute("data-del-ai-sound"), 10);
      const list = _loadArr(AI_SOUNDS_KEY);
      if (idx >= 0 && idx < list.length) { list.splice(idx, 1); _saveArr(AI_SOUNDS_KEY, list); }
      if (typeof window.openDetail === "function") window.openDetail("pick-sound-preset", (window._jchCtReturnTarget && window._jchCtReturnTarget.kind) || "add-contact");
      return;
    }
    const pb = t.closest("[data-pick-badge]");
    if (pb) {
      _pickBadgeTemp = { id: pb.getAttribute("data-pick-badge"), img: pb.getAttribute("data-pick-img") || "", ring: pb.getAttribute("data-pick-ring") || "#00e5ff", icon: pb.getAttribute("data-pick-icon") || "spider" };
      document.querySelectorAll("[data-pick-badge]").forEach(el => el.classList.toggle("active", el === pb));
      return;
    }
    if (t.closest("#confirmBadgePresetBtn")) {
      if (_pickBadgeTemp && window._jchCtDraft) {
        window._jchCtDraft.badgeImg = _pickBadgeTemp.img;
        window._jchCtDraft.ringColor = _pickBadgeTemp.ring;
        window._jchCtDraft.icon = _pickBadgeTemp.icon;
        window._jchCtDraft.dirtyPhoto = false;
      }
      _returnToOrigin();
      return;
    }
    const ps = t.closest("[data-pick-sound]");
    if (ps) {
      _pickSoundTemp = ps.getAttribute("data-pick-sound");
      const sf = ps.getAttribute("data-pick-sound-file") || "";
      _pickSoundDataTemp = (_pickSoundTemp === "custom") ? sf : "";
      document.querySelectorAll("[data-pick-sound]").forEach(el => el.classList.toggle("active", el === ps));
      _playSoundFile(sf, _pickSoundTemp);
      return;
    }
    if (t.closest("#confirmSoundPresetBtn")) {
      if (_pickSoundTemp && window._jchCtDraft) {
        window._jchCtDraft.soundKey = _pickSoundTemp;
        window._jchCtDraft.customSoundData = _pickSoundDataTemp || "";
      }
      _returnToOrigin();
      return;
    }
  });
  window._jchBakeCircularJpeg = _bakeCircularJpeg;
})();


/* v0.2.83 BETA: HUD slab file buttons, folder creator & 503 cascade */
window._jchGeminiCascade = function (promptText, key, idx, retryCount) {
  const models = ["gemini-3.5-flash-lite", "gemini-2.5-flash"];
  const i = idx || 0;
  const tries = retryCount || 0;
  if (i >= models.length) return Promise.reject(new Error("All fallback models exhausted."));
  return fetch("https://generativelanguage.googleapis.com/v1beta/models/" + models[i] + ":generateContent", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({ contents: [{ parts: [{ text: promptText }] }] })
  }).then(function (r) {
    if (r.status === 503) {
      if (tries < 2) {
        return new Promise(function (res) { setTimeout(res, 900); }).then(function () {
          return window._jchGeminiCascade(promptText, key, i, tries + 1);
        });
      }
      return new Promise(function (res) { setTimeout(res, 900); }).then(function () {
        return window._jchGeminiCascade(promptText, key, i + 1, 0);
      });
    }
    return r.json().then(function (d) {
      if (!r.ok && i + 1 < models.length) return window._jchGeminiCascade(promptText, key, i + 1, 0);
      return { ok: r.ok, status: r.status, data: d };
    });
  });
};
document.addEventListener("click", function (ev) {
  const t = ev.target;
  if (!t || !t.closest) return;
  if (t.closest("#triggerCtPhotoBtn")) { const f = document.getElementById("newCtPhoto"); if (f) f.click(); return; }
  if (t.closest("#triggerCtSoundBtn")) { const f = document.getElementById("newCtSound"); if (f) f.click(); return; }
  if (t.closest("#toggleNewCtFolderBtn")) { const row = document.getElementById("newCtFolderRow"); if (row) row.style.display = (row.style.display === "flex" ? "none" : "flex"); return; }
  if (t.closest("#saveNewCtFolderBtn")) {
    const inp = document.getElementById("newCtFolderInput");
    const val = inp ? inp.value.trim() : "";
    if (val && typeof window.saveJchContactFolder === "function") {
      window.saveJchContactFolder(val);
      if (window._jchCtDraft) window._jchCtDraft.group = val;
      if (typeof window.openDetail === "function" && window._jchCtDraft) {
        window.openDetail(window._jchCtDraft.mode === "edit-contact" ? "contact-detail" : "add-contact", window._jchCtDraft.editId || "add-contact");
      }
    }
    return;
  }
  const fp = t.closest("[data-ct-folder-pick]");
  if (fp && window._jchCtDraft) {
    window._jchCtDraft.group = fp.getAttribute("data-ct-folder-pick") || "Family";
    const row = fp.parentElement;
    if (row) row.querySelectorAll("[data-ct-folder-pick]").forEach(function (b) { b.classList.toggle("active", b === fp); });
    return;
  }
});

/* v0.2.83 BETA: Intro preset switcher, custom video upload & Export Preset Values */
(function () {
  document.addEventListener("DOMContentLoaded", function () {
    if (typeof window.renderJchIntroPresetPills === "function") window.renderJchIntroPresetPills();
    const pv = document.getElementById("m4vrikPreviewVideo");
    if (pv) {
      pv.addEventListener("loadedmetadata", function () {
        if (typeof window.syncIntroControlsToVideo === "function") window.syncIntroControlsToVideo(pv);
      });
      if (typeof window.syncIntroControlsToVideo === "function") window.syncIntroControlsToVideo(pv);
    }
  });
  document.addEventListener("click", function (ev) {
    const t = ev.target;
    if (!t || !t.closest) return;
    if (t.closest("#introUploadVideoBtn")) {
      const inp = document.getElementById("introCustomVideoInput");
      if (inp) inp.click();
      return;
    }
    if (t.closest("#introExportPresetBtn")) {
      const list = window.getJchIntroPresets();
      const active = list.find(p => p.id === window.getJchActiveIntroId()) || list[0];
      const txt = JSON.stringify(active, null, 2);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).catch(function () {});
      }
      const btn = document.getElementById("introExportPresetBtn");
      if (btn) {
        btn.textContent = "Copied Preset JSON ✓";
        setTimeout(function () { btn.textContent = "Export Preset Values"; }, 1800);
      }
      return;
    }
    const pill = t.closest("[data-intro-preset-id]");
    if (pill) {
      const pid = pill.getAttribute("data-intro-preset-id");
      const list = window.getJchIntroPresets();
      const preset = list.find(p => p.id === pid);
      if (!preset) return;
      window.setJchActiveIntroId(pid);
      window.renderJchIntroPresetPills();
      const pv = document.getElementById("m4vrikPreviewVideo");
      const applyPv = function (srcUrl) {
        if (pv && srcUrl) {
          pv.src = srcUrl;
          try { pv.load(); } catch (_) {}
        }
        window.syncIntroControlsToVideo(pv, preset);
      };
      if (preset.src) applyPv(preset.src);
      else window.loadCustomIntroVideoBlob(pid, function (blob) {
        if (blob && typeof URL !== "undefined" && URL.createObjectURL) applyPv(URL.createObjectURL(blob));
        else window.syncIntroControlsToVideo(pv, preset);
      });
    }
  });
  document.addEventListener("change", function (ev) {
    const t = ev.target;
    if (!t || t.id !== "introCustomVideoInput" || !t.files || !t.files[0]) return;
    const file = t.files[0];
    const activeId = window.getJchActiveIntroId();
    const list = window.getJchIntroPresets();
    let target = list.find(p => p.id === activeId && !p.locked);
    if (!target) {
      const newId = "custom-" + Date.now();
      target = {
        id: newId,
        label: (file.name || "Custom Intro").replace(/\.[^.]+$/, "").slice(0, 18),
        locked: false,
        ratio: "imax-wide",
        src: "",
        poster: "",
        holdDelay: 0.5,
        expandSec: 18.5,
        expandTrig: 9.5,
        rollinTrig: 47.5,
        rollinSpeed: 7.6,
        calibrated: false
      };
      list.push(target);
      window.saveJchIntroPresets(list);
      window.setJchActiveIntroId(newId);
    } else {
      target.calibrated = false;
      window.saveJchIntroPresets(list);
    }
    const objUrl = (typeof URL !== "undefined" && URL.createObjectURL) ? URL.createObjectURL(file) : "";
    window.saveCustomIntroVideoBlob(target.id, file);
    window.renderJchIntroPresetPills();
    const pv = document.getElementById("m4vrikPreviewVideo");
    if (pv && objUrl) {
      pv.src = objUrl;
      try { pv.load(); } catch (_) {}
    }
  });
})();


/* v0.2.83 BETA: Unified _seqState timeline editor, magnetic drag-to-reorder pills, text boxes, stickers & color grade */
(function () {
  window._seqState = { activeClipIdx: 0, playing: false, timers: [], draggingIdx: -1, holdTimer: null };

  function _cancelSeqTimers() {
    (window._seqState.timers || []).forEach(id => clearTimeout(id));
    window._seqState.timers = [];
  }

  function _ensurePresetClips(preset) {
    if (!preset) return [];
    if (!Array.isArray(preset.clips) || preset.clips.length === 0) {
      preset.clips = [{
        clipId: "clip-" + (preset.id || "main"),
        type: "video",
        name: preset.label || "Main Intro",
        src: preset.src || "assets/video/m4vrik_ui_intro.mp4",
        trimStart: 0,
        trimEnd: 61.5,
        photoDurationSec: 3.0,
        photoMotion: "static",
        playbackRate: 1.0,
        volume: 100,
        transition: "cut"
      }];
    }
    return preset.clips;
  }

  function _getActivePreset() {
    const list = (typeof window.getJchIntroPresets === "function") ? window.getJchIntroPresets() : [];
    const id = (typeof window.getJchActiveIntroId === "function") ? window.getJchActiveIntroId() : "m4vrik-default";
    const p = list.find(x => x && x.id === id) || list[0];
    if (p) _ensurePresetClips(p);
    return { list: list, preset: p };
  }

  function _calcTotalDuration(clips) {
    return clips.reduce(function (sum, c) {
      if (c.type === "image") return sum + Math.max(0.5, Number(c.photoDurationSec) || 3.0);
      const span = Math.max(0.2, (Number(c.trimEnd) || 61.5) - (Number(c.trimStart) || 0));
      return sum + span / Math.max(0.5, Number(c.playbackRate) || 1.0);
    }, 0);
  }

  window._renderIntroClipSequence = function () {
    const strip = document.getElementById("introClipSequenceList");
    if (!strip) return;
    const st = _getActivePreset();
    if (!st.preset) return;
    const clips = _ensurePresetClips(st.preset);
    if (window._seqState.activeClipIdx >= clips.length) window._seqState.activeClipIdx = 0;
    strip.innerHTML = clips.map(function (c, i) {
      const cls = "intro-clip-pill" + (i === window._seqState.activeClipIdx ? " active" : "");
      return '<button type="button" class="' + cls + '" data-seq-clip-idx="' + i + '">' + (i + 1) + ". " + String(c.name || (c.type === "image" ? "Photo" : "Clip")).replace(/</g, "&lt;").slice(0, 18) + '</button>';
    }).join("");
    const total = _calcTotalDuration(clips);
    const ro = document.getElementById("introTrimDurationReadout");
    if (ro) ro.textContent = "Total: " + total.toFixed(1) + "s";

    const sel = clips[window._seqState.activeClipIdx];
    const vBox = document.getElementById("introVideoClipControls");
    const iBox = document.getElementById("introImageClipControls");
    if (sel) {
      if (vBox) vBox.style.display = (sel.type === "image") ? "none" : "";
      if (iBox) iBox.style.display = (sel.type === "image") ? "" : "none";
      const pd = document.getElementById("introPhotoDurSlider");
      const pv = document.getElementById("introPhotoDurVal");
      if (pd) pd.value = String(sel.photoDurationSec || 3.0);
      if (pv) pv.textContent = (Number(sel.photoDurationSec) || 3.0).toFixed(1) + "s";
    }
    const locked = Boolean(st.preset.locked);
    ["imaxSettingsFolder", "videoTrimEditorFolder", "videoOverlayEditorFolder"].forEach(function (fid) {
      const f = document.getElementById(fid);
      if (!f) return;
      f.querySelectorAll("input, select, button:not(.ff-subtile-head)").forEach(function (el) { el.disabled = locked; });
    });
  };

  window._renderIntroTextBoxList = function () {
    const wrap = document.getElementById("introTextBoxList");
    if (!wrap) return;
    const st = _getActivePreset();
    const boxes = (st.preset && Array.isArray(st.preset.textBoxes)) ? st.preset.textBoxes : [];
    wrap.innerHTML = boxes.map(function (b, i) {
      return '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 8px;border:1px solid var(--line);border-radius:8px;font-size:0.72rem;">' +
        '<span>' + String(b.text || "").replace(/</g, "&lt;") + ' (' + b.start + 's–' + b.end + 's)</span>' +
        '<button type="button" class="btn sm" data-del-textbox="' + i + '">&times;</button>' +
      '</div>';
    }).join("");
  };

  document.addEventListener("DOMContentLoaded", function () {
    window._renderIntroClipSequence();
    window._renderIntroTextBoxList();
  });

  // Folder accordion toggle + clip actions + text box save + overlay upload
  document.addEventListener("click", function (ev) {
    const t = ev.target;
    if (!t || !t.closest) return;
    const head = t.closest("[data-toggle-ff-folder]");
    if (head) {
      ev.preventDefault();
      ev.stopPropagation();
      const fid = head.getAttribute("data-toggle-ff-folder");
      const folder = (fid && document.getElementById(fid)) || head.closest(".ff-subtile");
      if (folder) {
        folder.classList.toggle("is-collapsed");
        const isOpen = !folder.classList.contains("is-collapsed");
        folder.classList.toggle("is-open", isOpen);
        const chev = head.querySelector(".ff-subtile-chev");
        if (chev) chev.textContent = isOpen ? "▾" : "▸";
        if (isOpen && folder.id === "imaxSettingsFolder") {
          if (typeof window.renderImaxTransitionStrip === "function") window.renderImaxTransitionStrip();
          if (typeof window.syncIntroControlsToVideo === "function") window.syncIntroControlsToVideo(document.getElementById("m4vrikPreviewVideo"));
        }
      }
      return;
    }
    const pill = t.closest("[data-seq-clip-idx]");
    if (pill && window._seqState.draggingIdx === -1) {
      window._seqState.activeClipIdx = parseInt(pill.getAttribute("data-seq-clip-idx"), 10) || 0;
      window._renderIntroClipSequence();
      return;
    }
    if (t.closest("#introAddSeqClipBtn")) { const i = document.getElementById("introAddSeqClipInput"); if (i) i.click(); return; }
    if (t.closest("#introUploadOverlayImgBtn")) { const i = document.getElementById("introOverlayImgInput"); if (i) i.click(); return; }
    if (t.closest("#deleteClipBtn")) {
      const st = _getActivePreset();
      if (!st.preset || st.preset.locked) return;
      const clips = _ensurePresetClips(st.preset);
      if (clips.length <= 1) return;
      clips.splice(window._seqState.activeClipIdx, 1);
      window._seqState.activeClipIdx = Math.max(0, window._seqState.activeClipIdx - 1);
      window.saveJchIntroPresets(st.list);
      window._renderIntroClipSequence();
      return;
    }
    if (t.closest("#saveIntroTextBoxBtn")) {
      const st = _getActivePreset();
      if (!st.preset || st.preset.locked) return;
      const txtEl = document.getElementById("introOverlayTextInput");
      const text = txtEl ? txtEl.value.trim() : "";
      if (!text) return;
      if (!Array.isArray(st.preset.textBoxes)) st.preset.textBoxes = [];
      st.preset.textBoxes.push({
        text: text,
        font: (document.getElementById("introTextFontSelect") || {}).value || "sans",
        color: (document.getElementById("introTextColorInput") || {}).value || "#e2f5ff",
        bg: (document.getElementById("introTextBgSelect") || {}).value || "none",
        size: Number((document.getElementById("introTextSizeSlider") || {}).value) || 20,
        x: Number((document.getElementById("introOverlayXSlider") || {}).value) || 50,
        y: Number((document.getElementById("introOverlayYSlider") || {}).value) || 80,
        start: Number((document.getElementById("introTextStartInput") || {}).value) || 0,
        end: Number((document.getElementById("introTextEndInput") || {}).value) || 5
      });
      window.saveJchIntroPresets(st.list);
      if (txtEl) txtEl.value = "";
      window._renderIntroTextBoxList();
      return;
    }
    const delTb = t.closest("[data-del-textbox]");
    if (delTb) {
      const st = _getActivePreset();
      if (!st.preset || st.preset.locked || !Array.isArray(st.preset.textBoxes)) return;
      const idx = parseInt(delTb.getAttribute("data-del-textbox"), 10);
      st.preset.textBoxes.splice(idx, 1);
      window.saveJchIntroPresets(st.list);
      window._renderIntroTextBoxList();
      return;
    }
    if (t.closest("#clearIntroOverlayBtn")) {
      ["m4vrikPreviewOverlayLayer", "m4vrikBrandOverlayLayer"].forEach(function (id) {
        const el = document.getElementById(id);
        if (el) el.innerHTML = "";
      });
      return;
    }
  });

  // Magnetic 220ms press-and-hold drag-to-reorder on #introClipSequenceList
  document.addEventListener("pointerdown", function (ev) {
    const pill = ev.target && ev.target.closest ? ev.target.closest(".intro-clip-pill") : null;
    if (!pill) return;
    const st = _getActivePreset();
    if (!st.preset || st.preset.locked) return;
    const idx = parseInt(pill.getAttribute("data-seq-clip-idx"), 10);
    if (isNaN(idx)) return;
    clearTimeout(window._seqState.holdTimer);
    window._seqState.holdTimer = setTimeout(function () {
      window._seqState.draggingIdx = idx;
      pill.classList.add("is-clip-dragging");
    }, 220);
  });
  document.addEventListener("pointermove", function (ev) {
    if (window._seqState.draggingIdx === -1) return;
    const strip = document.getElementById("introClipSequenceList");
    if (!strip) return;
    const pills = Array.from(strip.querySelectorAll(".intro-clip-pill"));
    const px = ev.clientX;
    for (let j = 0; j < pills.length; j++) {
      if (j === window._seqState.draggingIdx) continue;
      const r = pills[j].getBoundingClientRect();
      const mid = r.left + r.width / 2;
      if ((j > window._seqState.draggingIdx && px > mid) || (j < window._seqState.draggingIdx && px < mid)) {
        const st = _getActivePreset();
        const clips = _ensurePresetClips(st.preset);
        const moved = clips.splice(window._seqState.draggingIdx, 1)[0];
        clips.splice(j, 0, moved);
        window._seqState.draggingIdx = j;
        window._seqState.activeClipIdx = j;
        window.saveJchIntroPresets(st.list);
        window._renderIntroClipSequence();
        const np = strip.querySelector('[data-seq-clip-idx="' + j + '"]');
        if (np) np.classList.add("is-clip-dragging");
        break;
      }
    }
  });
  function _endDrag() {
    clearTimeout(window._seqState.holdTimer);
    if (window._seqState.draggingIdx !== -1) {
      window._seqState.draggingIdx = -1;
      document.querySelectorAll(".intro-clip-pill.is-clip-dragging").forEach(function (el) {
        el.classList.remove("is-clip-dragging");
      });
    }
  }
  document.addEventListener("pointerup", _endDrag);
  document.addEventListener("pointercancel", _endDrag);

  // Add video/photo clip to sequence
  document.addEventListener("change", function (ev) {
    const t = ev.target;
    if (!t || t.id !== "introAddSeqClipInput" || !t.files || !t.files[0]) return;
    const st = _getActivePreset();
    if (!st.preset || st.preset.locked) return;
    const file = t.files[0];
    const isImg = /^image\//.test(file.type || "");
    const cid = "clip-" + Date.now();
    const clips = _ensurePresetClips(st.preset);
    clips.push({
      clipId: cid,
      type: isImg ? "image" : "video",
      name: (file.name || (isImg ? "Photo" : "Video")).replace(/\.[^.]+$/, "").slice(0, 18),
      src: "",
      trimStart: 0,
      trimEnd: 61.5,
      photoDurationSec: 3.0,
      photoMotion: "static",
      playbackRate: 1.0,
      volume: 100,
      transition: "cut"
    });
    if (typeof window.saveCustomIntroVideoBlob === "function") window.saveCustomIntroVideoBlob(cid, file);
    window.saveJchIntroPresets(st.list);
    window._seqState.activeClipIdx = clips.length - 1;
    window._renderIntroClipSequence();
    _cancelSeqTimers();
  });
})();


/* v0.2.83 BETA: Full-Screen Intros Vertical Gallery, Lock/Unlock & Persistent Startup Hydration */
(function () {
  window._captureVideoThumb = function (videoEl, cb) {
    try {
      const c = document.createElement("canvas");
      c.width = 320; c.height = 180;
      const ctx = c.getContext("2d");
      ctx.fillStyle = "#05080f"; ctx.fillRect(0, 0, 320, 180);
      if (videoEl && videoEl.videoWidth > 0) ctx.drawImage(videoEl, 0, 0, 320, 180);
      cb(c.toDataURL("image/jpeg", 0.82));
    } catch (_) { cb(""); }
  };

  window.renderJchIntroGallery = function () {
    const list = (typeof window.getJchIntroPresets === "function") ? window.getJchIntroPresets() : [];
    const activeId = (typeof window.getJchActiveIntroId === "function") ? window.getJchActiveIntroId() : "m4vrik-default";
    const active = list.find(p => p.id === activeId) || list[0];
    if (active) {
      const tImg = document.getElementById("introActiveThumbImg");
      const nLbl = document.getElementById("introActiveNameLabel");
      const lBdg = document.getElementById("introActiveLockBadge");
      const rpBtn = document.getElementById("replayM4vrikIntroBtn");
      const lockBtn = document.getElementById("toggleIntroLockBtn");
      const delBtn = document.getElementById("deletePresetBtn");
      if (tImg) tImg.src = active.thumb || active.poster || "assets/video/m4vrik_ui_poster.jpg";
      if (nLbl) nLbl.textContent = "Active Startup Intro: " + (active.label || active.id);
      if (lBdg) lBdg.textContent = active.locked ? "🔒 Locked" : "Unlocked";
      if (rpBtn) rpBtn.textContent = "Play " + (active.label || active.id);
      if (lockBtn) lockBtn.textContent = active.locked ? "Unlock Preset" : "Lock Preset";
      if (delBtn) { delBtn.disabled = Boolean(active.locked); delBtn.style.opacity = active.locked ? "0.45" : "1"; }
    }
    const gList = document.getElementById("introGalleryList");
    if (!gList) return;
    gList.innerHTML = list.map(function (p) {
      const isAct = p.id === activeId;
      const thumb = p.thumb || p.poster || "assets/video/m4vrik_ui_poster.jpg";
      return '<button type="button" class="intro-gallery-card' + (isAct ? " active" : "") + '" data-select-gallery-intro="' + String(p.id).replace(/"/g, "&quot;") + '">' +
        '<img class="intro-gallery-thumb" src="' + String(thumb).replace(/"/g, "&quot;") + '" alt="' + String(p.label || p.id).replace(/"/g, "&quot;") + '">' +
        '<div style="flex:1;min-width:0;">' +
          '<div style="font-size:0.86rem;font-weight:600;color:var(--text);">' + String(p.label || p.id).replace(/</g, "&lt;") + (p.locked ? " 🔒" : "") + '</div>' +
          '<div style="font-family:var(--font-mono);font-size:0.68rem;color:var(--cyan-soft);">' + String(p.ratio || "imax-wide").toUpperCase() + (isAct ? " • ACTIVE" : "") + '</div>' +
        '</div>' +
      '</button>';
    }).join("");
  };

  window.hydrateActiveStartupIntro = function (cb) {
    const list = (typeof window.getJchIntroPresets === "function") ? window.getJchIntroPresets() : [];
    const activeId = (typeof window.getJchActiveIntroId === "function") ? window.getJchActiveIntroId() : "m4vrik-default";
    const active = list.find(p => p.id === activeId) || list[0];
    const mainVid = document.getElementById("m4vrikVideoIntro");
    const pvVid = document.getElementById("m4vrikPreviewVideo");
    const applySrc = function (url) {
      if (mainVid && url && mainVid.getAttribute("src") !== url) {
        mainVid.setAttribute("src", url);
        if (active && active.poster) mainVid.setAttribute("poster", active.poster);
      }
      if (pvVid && url && pvVid.getAttribute("src") !== url) {
        pvVid.setAttribute("src", url);
      }
      if (typeof window.syncIntroControlsToVideo === "function") window.syncIntroControlsToVideo(pvVid || mainVid, active);
      if (cb) cb(active);
    };
    if (active && active.src) applySrc(active.src);
    else if (active && typeof window.loadCustomIntroVideoBlob === "function") {
      window.loadCustomIntroVideoBlob(active.id, function (blob) {
        if (blob && typeof URL !== "undefined" && URL.createObjectURL) applySrc(URL.createObjectURL(blob));
        else applySrc("assets/video/m4vrik_ui_intro.mp4");
      });
    } else applySrc("assets/video/m4vrik_ui_intro.mp4");
  };

  document.addEventListener("DOMContentLoaded", function () {
    window.renderJchIntroGallery();
    window.hydrateActiveStartupIntro();
  });

  document.addEventListener("click", function (ev) {
    const t = ev.target;
    if (!t || !t.closest) return;
    if (t.closest("#openIntroGalleryBtn")) {
      const sub = document.getElementById("subpageIntroGallery");
      if (sub) { window.renderJchIntroGallery(); sub.classList.add("open"); sub.setAttribute("aria-hidden", "false"); }
      return;
    }
    if (t.closest("#addNewIntroPresetBtn")) {
      const row = document.getElementById("newIntroNameRow");
      if (row) row.style.display = (row.style.display === "flex" ? "none" : "flex");
      return;
    }
    if (t.closest("#confirmNewIntroPresetBtn")) {
      const inp = document.getElementById("newIntroPresetNameInput");
      const name = (inp && inp.value.trim()) || "Custom Intro";
      const list = window.getJchIntroPresets();
      const newId = "intro-" + Date.now();
      list.push({ id: newId, label: name, locked: false, ratio: "imax-wide", src: "", poster: "", thumb: "", holdDelay: 0.5, expandSec: 18.5, expandTrig: 9.5, rollinTrig: 47.5, rollinSpeed: 7.6, calibrated: false });
      window.saveJchIntroPresets(list);
      window.setJchActiveIntroId(newId);
      if (inp) inp.value = "";
      window.renderJchIntroGallery();
      const fi = document.getElementById("introCustomVideoInput");
      if (fi) fi.click();
      return;
    }
    if (t.closest("#toggleIntroLockBtn")) {
      const list = window.getJchIntroPresets();
      const active = list.find(p => p.id === window.getJchActiveIntroId()) || list[0];
      if (!active) return;
      active.locked = !active.locked;
      window.saveJchIntroPresets(list);
      window.renderJchIntroGallery();
      if (typeof window._renderIntroClipSequence === "function") window._renderIntroClipSequence();
      return;
    }
    if (t.closest("#replacePresetVideoBtn")) {
      const list = window.getJchIntroPresets();
      const active = list.find(p => p.id === window.getJchActiveIntroId()) || list[0];
      if (!active || active.locked) return;
      const fi = document.getElementById("introCustomVideoInput");
      if (fi) fi.click();
      return;
    }
    if (t.closest("#renamePresetBtn")) {
      const list = window.getJchIntroPresets();
      const active = list.find(p => p.id === window.getJchActiveIntroId()) || list[0];
      if (!active || active.locked) return;
      const row = document.getElementById("newIntroNameRow");
      const inp = document.getElementById("newIntroPresetNameInput");
      if (row) row.style.display = "flex";
      if (inp) { inp.value = active.label || ""; inp.focus(); }
      return;
    }
    if (t.closest("#deletePresetBtn")) {
      const list = window.getJchIntroPresets();
      const id = window.getJchActiveIntroId();
      const idx = list.findIndex(p => p.id === id);
      if (idx === -1 || list[idx].locked) return;
      list.splice(idx, 1);
      window.saveJchIntroPresets(list);
      window.setJchActiveIntroId("m4vrik-default");
      window.renderJchIntroGallery();
      window.hydrateActiveStartupIntro();
      return;
    }
    const card = t.closest("[data-select-gallery-intro]");
    if (card) {
      const pid = card.getAttribute("data-select-gallery-intro");
      window.setJchActiveIntroId(pid);
      window.renderJchIntroGallery();
      window.hydrateActiveStartupIntro();
      const sub = document.getElementById("subpageIntroGallery");
      if (sub) { sub.classList.remove("open"); sub.setAttribute("aria-hidden", "true"); }
      if (typeof window._renderIntroClipSequence === "function") window._renderIntroClipSequence();
      return;
    }
  });
})();


/* v0.2.83 BETA: Single-Source-of-Truth UI Audio Router (120ms debounce) */
(function () {
  let _lastUiAudioTs = 0;
  window.playUiEvent = function (kind) {
    const now = Date.now();
    if (now - _lastUiAudioTs < 120) return;
    _lastUiAudioTs = now;
    const is007 = (typeof hubThemeMode !== "undefined" && hubThemeMode === "007") || (document.body && document.body.classList && document.body.classList.contains("theme-007"));
    if (kind === "back" || kind === "close") {
      if (is007) {
        if (typeof window.playWatchChimeBack === "function") window.playWatchChimeBack();
      } else if (typeof playSfx === "function") {
        playSfx("close");
      }
      return;
    }
    if (is007) {
      if (typeof window._jchTileGunCycle === "function") window._jchTileGunCycle();
      else if (typeof window.fireActiveQwatchGun === "function") window.fireActiveQwatchGun(false);
    } else if (typeof playSfx === "function") {
      playSfx(kind === "tab" ? "tab" : "open");
    }
  };
})();


/* v0.2.83 BETA: Multi-Transition IMAX Curtain Timeline + spiderman-intro preset */
(function () {
  window._jchActiveImaxTrIdx = 0;
  window._jchSpidermanPreset = {
    id: "spiderman-intro",
    label: "Spider-Man Intro",
    locked: false,
    ratio: "imax-wide",
    src: "assets/video/spiderman_ui_intro.mp4",
    poster: "assets/video/spiderman_ui_poster.jpg",
    holdDelay: 0.5,
    imaxTransitions: [
      { id: "sp-1", type: "roll-out", timeSec: 9.5, durationSec: 18.5 },
      { id: "sp-2", type: "roll-in", timeSec: 47.5, durationSec: 7.6 }
    ],
    calibrated: false
  };

  window._ensureImaxTransitions = function (preset) {
    if (!preset) return [];
    if (!Array.isArray(preset.imaxTransitions) || preset.imaxTransitions.length === 0) {
      preset.imaxTransitions = [
        { id: "tr-1", type: "roll-out", timeSec: Number(preset.expandTrig) || 9.5, durationSec: Number(preset.expandSec) || 18.5 },
        { id: "tr-2", type: "roll-in", timeSec: Number(preset.rollinTrig) || 47.5, durationSec: Number(preset.rollinSpeed) || 7.6 }
      ];
    }
    return preset.imaxTransitions;
  };

  window._evalImaxTransitions = function (curTime, preset, ovEl) {
    if (!ovEl || !preset) return;
    const list = window._ensureImaxTransitions(preset).slice().sort(function (a, b) {
      return (Number(a.timeSec) || 0) - (Number(b.timeSec) || 0);
    });
    let active = null;
    for (let i = 0; i < list.length; i++) {
      if ((Number(list[i].timeSec) || 0) <= curTime) active = list[i];
    }
    if (!active) {
      ovEl.classList.remove("is-expanded", "was-expanded");
      return;
    }
    const dur = Math.max(0.2, Number(active.durationSec) || 6.0);
    if (active.type === "roll-out") {
      ovEl.style.setProperty("--m4-exp-dur", dur.toFixed(1) + "s");
      ovEl.classList.add("is-expanded", "was-expanded");
    } else {
      ovEl.style.setProperty("--m4-rollin-dur", dur.toFixed(1) + "s");
      ovEl.classList.remove("is-expanded");
      ovEl.classList.add("was-expanded");
    }
  };

  window.renderImaxTransitionStrip = function () {
    const strip = document.getElementById("imaxTransitionStrip");
    if (!strip || typeof window.getJchIntroPresets !== "function") return;
    const list = window.getJchIntroPresets();
    const preset = list.find(p => p.id === window.getJchActiveIntroId()) || list[0];
    if (!preset) return;
    const trs = window._ensureImaxTransitions(preset);
    if (window._jchActiveImaxTrIdx >= trs.length) window._jchActiveImaxTrIdx = 0;
    const locked = Boolean(preset.locked);
    const _lBan = document.getElementById("imaxLockedBanner");
    if (_lBan) _lBan.style.display = locked ? "block" : "none";
    strip.innerHTML = trs.map(function (tr, idx) {
      const cls = "intro-clip-pill" + (idx === window._jchActiveImaxTrIdx ? " active" : "");
      const lbl = (idx + 1) + ". " + (tr.type === "roll-out" ? "OPEN" : "CLOSE") + " @" + Number(tr.timeSec).toFixed(1) + "s";
      return '<button type="button" class="' + cls + '" data-imax-tr-idx="' + idx + '">' + lbl + '</button>';
    }).join("");
    const sel = trs[window._jchActiveImaxTrIdx];
    if (sel) {
      const outB = document.getElementById("imaxTrTypeOutBtn");
      const inB = document.getElementById("imaxTrTypeInBtn");
      const tS = document.getElementById("imaxTrTimeSlider");
      const tV = document.getElementById("imaxTrTimeVal");
      const spS = document.getElementById("imaxTrSpeedSlider");
      const spV = document.getElementById("imaxTrSpeedVal");
      if (outB) { outB.classList.toggle("active", sel.type === "roll-out"); outB.disabled = locked; }
      if (inB) { inB.classList.toggle("active", sel.type === "roll-in"); inB.disabled = locked; }
      if (tS) { tS.value = Number(sel.timeSec).toFixed(1); tS.disabled = locked; }
      if (tV) tV.textContent = Number(sel.timeSec).toFixed(1) + "s";
      if (spS) { spS.value = Number(sel.durationSec).toFixed(1); spS.disabled = locked; }
      if (spV) spV.textContent = Number(sel.durationSec).toFixed(1) + "s";
    }
    ["imaxAddTransitionBtn", "imaxMoveTrUpBtn", "imaxMoveTrDownBtn", "imaxDelTrBtn", "imaxTrSetNowBtn"].forEach(function (id) {
      const b = document.getElementById(id);
      if (b) b.disabled = locked;
    });
  };

  document.addEventListener("DOMContentLoaded", function () {
    // Ensure spiderman-intro is seeded in jch_intro_presets_v1
    if (typeof window.getJchIntroPresets === "function") {
      const list = window.getJchIntroPresets();
      if (!list.find(p => p && p.id === "spiderman-intro")) {
        list.push(Object.assign({}, window._jchSpidermanPreset));
        if (typeof window.saveJchIntroPresets === "function") window.saveJchIntroPresets(list);
      }
    }
    window.renderImaxTransitionStrip();
  });

  document.addEventListener("click", function (ev) {
    const t = ev.target;
    if (!t || !t.closest || typeof window.getJchIntroPresets !== "function") return;
    const pill = t.closest("[data-imax-tr-idx]");
    if (pill) {
      window._jchActiveImaxTrIdx = parseInt(pill.getAttribute("data-imax-tr-idx"), 10) || 0;
      window.renderImaxTransitionStrip();
      return;
    }
    const list = window.getJchIntroPresets();
    const preset = list.find(p => p.id === window.getJchActiveIntroId()) || list[0];
    if (!preset || preset.locked) return;
    const trs = window._ensureImaxTransitions(preset);
    if (t.closest("#imaxAddTransitionBtn")) {
      const lastType = trs.length ? trs[trs.length - 1].type : "roll-in";
      const lastT = trs.length ? Number(trs[trs.length - 1].timeSec) : 0;
      trs.push({ id: "tr-" + Date.now(), type: lastType === "roll-out" ? "roll-in" : "roll-out", timeSec: +(lastT + 5).toFixed(1), durationSec: 6.0 });
      window._jchActiveImaxTrIdx = trs.length - 1;
      window.saveJchIntroPresets(list); window.renderImaxTransitionStrip(); return;
    }
    if (t.closest("#imaxMoveTrUpBtn") && window._jchActiveImaxTrIdx > 0) {
      const i = window._jchActiveImaxTrIdx;
      const tmp = trs[i - 1]; trs[i - 1] = trs[i]; trs[i] = tmp;
      window._jchActiveImaxTrIdx = i - 1;
      window.saveJchIntroPresets(list); window.renderImaxTransitionStrip(); return;
    }
    if (t.closest("#imaxMoveTrDownBtn") && window._jchActiveImaxTrIdx < trs.length - 1) {
      const i = window._jchActiveImaxTrIdx;
      const tmp = trs[i + 1]; trs[i + 1] = trs[i]; trs[i] = tmp;
      window._jchActiveImaxTrIdx = i + 1;
      window.saveJchIntroPresets(list); window.renderImaxTransitionStrip(); return;
    }
    if (t.closest("#imaxDelTrBtn") && trs.length > 0) {
      trs.splice(window._jchActiveImaxTrIdx, 1);
      window._jchActiveImaxTrIdx = Math.max(0, window._jchActiveImaxTrIdx - 1);
      window.saveJchIntroPresets(list); window.renderImaxTransitionStrip(); return;
    }
    if (t.closest("#imaxTrTypeOutBtn") && trs[window._jchActiveImaxTrIdx]) {
      trs[window._jchActiveImaxTrIdx].type = "roll-out";
      window.saveJchIntroPresets(list); window.renderImaxTransitionStrip(); return;
    }
    if (t.closest("#imaxTrTypeInBtn") && trs[window._jchActiveImaxTrIdx]) {
      trs[window._jchActiveImaxTrIdx].type = "roll-in";
      window.saveJchIntroPresets(list); window.renderImaxTransitionStrip(); return;
    }
    if (t.closest("#imaxTrSetNowBtn") && trs[window._jchActiveImaxTrIdx]) {
      const pv = document.getElementById("m4vrikPreviewVideo");
      trs[window._jchActiveImaxTrIdx].timeSec = +(pv && isFinite(pv.currentTime) ? pv.currentTime : 0).toFixed(1);
      window.saveJchIntroPresets(list); window.renderImaxTransitionStrip(); return;
    }
  });

  document.addEventListener("input", function (ev) {
    const t = ev.target;
    if (!t || (t.id !== "imaxTrTimeSlider" && t.id !== "imaxTrSpeedSlider")) return;
    if (typeof window.getJchIntroPresets !== "function") return;
    const list = window.getJchIntroPresets();
    const preset = list.find(p => p.id === window.getJchActiveIntroId()) || list[0];
    if (!preset || preset.locked) return;
    const trs = window._ensureImaxTransitions(preset);
    const sel = trs[window._jchActiveImaxTrIdx];
    if (!sel) return;
    if (t.id === "imaxTrTimeSlider") sel.timeSec = Number(t.value) || 0;
    if (t.id === "imaxTrSpeedSlider") sel.durationSec = Number(t.value) || 6.0;
    window.saveJchIntroPresets(list);
    window.renderImaxTransitionStrip();
  });
})();


/* v0.2.83 BETA: Client-Side Video Compressor + M4VRIK End Card Splicer & Safe Source Resolver */
(function () {
  function _ensureHudStatus() {
    let el = document.getElementById("introCompressStatus");
    if (el) return el;
    const wrap = document.getElementById("introPresetControlsWrap");
    if (!wrap) return null;
    el = document.createElement("div");
    el.id = "introCompressStatus";
    el.style.cssText = "font-family:var(--font-mono);font-size:0.68rem;color:var(--cyan-soft);min-height:14px;text-align:center;";
    wrap.appendChild(el);
    return el;
  }

  window.resolveIntroVideoSource = function (preset, cb) {
    const fallbackSrc = "assets/video/m4vrik_ui_intro.mp4";
    const fallbackPoster = "assets/video/m4vrik_ui_poster.jpg";
    const mainVid = document.getElementById("m4vrikVideoIntro");
    const pvVid = document.getElementById("m4vrikPreviewVideo");
    const apply = function (src, poster) {
      [mainVid, pvVid].forEach(function (v) {
        if (!v) return;
        v.setAttribute("src", src);
        if (poster) v.setAttribute("poster", poster);
        try { v.load(); } catch (_) {}
      });
      if (cb) cb(src, poster);
    };
    const pid = (preset && preset.id) || "";
    if (pid && typeof window.loadCustomIntroVideoBlob === "function") {
      window.loadCustomIntroVideoBlob(pid, function (blob) {
        if (blob && typeof URL !== "undefined" && URL.createObjectURL) {
          apply(URL.createObjectURL(blob), (preset && (preset.thumb || preset.poster)) || fallbackPoster);
          return;
        }
        if (preset && preset.src) apply(preset.src, preset.poster || fallbackPoster);
        else apply(fallbackSrc, fallbackPoster);
      });
      return;
    }
    if (preset && preset.src) apply(preset.src, preset.poster || fallbackPoster);
    else apply(fallbackSrc, fallbackPoster);
  };

  window.compressAndSpliceIntroVideo = function (fileOrBlob, presetId) {
    const statusEl = _ensureHudStatus();
    const setPct = function (pct, note) {
      if (statusEl) statusEl.textContent = note || ("Compressing & splicing M4VRIK UI end card... " + Math.round(pct) + "%");
    };
    setPct(0);
    return new Promise(function (resolve) {
      if (!fileOrBlob || typeof document === "undefined" || typeof MediaRecorder === "undefined") {
        setPct(100, "Saved raw intro clip (MediaRecorder unavailable).");
        resolve(fileOrBlob || null);
        return;
      }
      const srcUrl = URL.createObjectURL(fileOrBlob);
      const srcVid = document.createElement("video");
      srcVid.muted = true;
      srcVid.playsInline = true;
      srcVid.crossOrigin = "anonymous";
      srcVid.src = srcUrl;

      srcVid.onerror = function () {
        URL.revokeObjectURL(srcUrl);
        if (typeof window.saveCustomIntroVideoBlob === "function") window.saveCustomIntroVideoBlob(presetId, fileOrBlob);
        setPct(100, "Loaded original video.");
        resolve(fileOrBlob);
      };

      srcVid.onloadedmetadata = function () {
        const natW = srcVid.videoWidth || 1280;
        const natH = srcVid.videoHeight || 720;
        const maxDim = 720;
        const scale = Math.min(1, maxDim / Math.max(natW, natH));
        const cw = Math.max(2, Math.round((natW * scale) / 2) * 2);
        const ch = Math.max(2, Math.round((natH * scale) / 2) * 2);
        const trimDur = Math.max(1.0, (isFinite(srcVid.duration) ? srcVid.duration : 10) - 2.5);

        const canvas = document.createElement("canvas");
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext("2d");

        const mime = MediaRecorder.isTypeSupported("video/mp4")
          ? "video/mp4"
          : (MediaRecorder.isTypeSupported("video/webm;codecs=vp8,opus") ? "video/webm;codecs=vp8,opus" : "video/webm");

        let stream = canvas.captureStream(30);
        try {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (AC && typeof srcVid.captureStream === "function") {
            const ac = new AC();
            const dest = ac.createMediaStreamDestination();
            const vStream = srcVid.captureStream();
            vStream.getAudioTracks().forEach(function (t) { dest.stream.addTrack(t); });
            dest.stream.getAudioTracks().forEach(function (t) { stream.addTrack(t); });
          }
        } catch (_) {}

        const chunks = [];
        let rec;
        try {
          rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 2200000 });
        } catch (_) {
          rec = new MediaRecorder(stream);
        }
        rec.ondataavailable = function (e) { if (e.data && e.data.size > 0) chunks.push(e.data); };
        rec.onstop = function () {
          URL.revokeObjectURL(srcUrl);
          const outBlob = new Blob(chunks, { type: mime });
          if (typeof window.saveCustomIntroVideoBlob === "function") window.saveCustomIntroVideoBlob(presetId, outBlob);
          const poster = canvas.toDataURL("image/jpeg", 0.82);
          if (typeof window.getJchIntroPresets === "function") {
            const list = window.getJchIntroPresets();
            const p = list.find(function (x) { return x && x.id === presetId; });
            if (p) { p.thumb = poster; p.poster = poster; if (typeof window.saveJchIntroPresets === "function") window.saveJchIntroPresets(list); }
          }
          const objUrl = URL.createObjectURL(outBlob);
          ["m4vrikPreviewVideo", "m4vrikVideoIntro"].forEach(function (id) {
            const v = document.getElementById(id);
            if (!v) return;
            v.setAttribute("src", objUrl);
            v.setAttribute("poster", poster);
            try { v.load(); const pp = v.play(); if (pp && pp.catch) pp.catch(function () {}); } catch (_) {}
          });
          setPct(100, "Compressed & spliced ✓");
          resolve(outBlob);
        };

        rec.start(250);
        const endVid = document.createElement("video");
        endVid.muted = true;
        endVid.playsInline = true;
        endVid.src = "assets/video/m4vrik_ui_intro.mp4";

        const drawFrame = function () {
          if (srcVid.currentTime < trimDur && !srcVid.ended) {
            ctx.drawImage(srcVid, 0, 0, cw, ch);
            setPct(Math.min(82, (srcVid.currentTime / trimDur) * 82));
            requestAnimationFrame(drawFrame);
          } else {
            try { srcVid.pause(); } catch (_) {}
            const endStart = Date.now();
            const drawEnd = function () {
              const elapsed = (Date.now() - endStart) / 1000;
              if (elapsed < 3.0) {
                ctx.fillStyle = "#000000";
                ctx.fillRect(0, 0, cw, ch);
                if (endVid.readyState >= 2) ctx.drawImage(endVid, 0, 0, cw, ch);
                setPct(82 + (elapsed / 3.0) * 18);
                requestAnimationFrame(drawEnd);
              } else {
                try { endVid.pause(); rec.stop(); } catch (_) {}
              }
            };
            try { endVid.currentTime = Math.max(0, (endVid.duration || 61.5) - 3.0); endVid.play(); } catch (_) {}
            drawEnd();
          }
        };
        srcVid.play().catch(function () {});
        drawFrame();
      };
    });
  };

  function _attachFallbackErrorHandlers() {
    ["m4vrikVideoIntro", "m4vrikPreviewVideo"].forEach(function (id) {
      const v = document.getElementById(id);
      if (!v || v._jchFallbackBound) return;
      v._jchFallbackBound = true;
      v.addEventListener("error", function () {
        const cur = v.getAttribute("src") || "";
        if (cur.indexOf("m4vrik_ui_intro.mp4") === -1) {
          v.setAttribute("src", "assets/video/m4vrik_ui_intro.mp4");
          v.setAttribute("poster", "assets/video/m4vrik_ui_poster.jpg");
          try { v.load(); } catch (_) {}
        }
      });
    });
  }

  document.addEventListener("DOMContentLoaded", _attachFallbackErrorHandlers);
  document.addEventListener("change", function (ev) {
    const t = ev.target;
    if (!t || t.id !== "introCustomVideoInput" || !t.files || !t.files[0]) return;
    const file = t.files[0];
    const pid = (typeof window.getJchActiveIntroId === "function") ? window.getJchActiveIntroId() : "spiderman-intro";
    if (typeof window.compressAndSpliceIntroVideo === "function") {
      window.compressAndSpliceIntroVideo(file, pid);
    }
  });
})();
