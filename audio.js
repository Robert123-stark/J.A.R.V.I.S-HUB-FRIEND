/* === v0.2.30 BETA: Single-source-of-truth asset URL resolver (domain root or subpath) === */
window.resolveAssetUrl = function (relPath) {
  if (!relPath || typeof relPath !== "string") return "";
  if (/^(?:data:|blob:|https?:\/\/)/i.test(relPath)) return relPath;
  const clean = relPath.replace(/^\.\//, "").replace(/^\/+/, "").replace(/^(?:assets\/)+/i, "assets/");
  return "./" + clean;
};

/* Preloaded HTMLAudioElement fallback pool (preload="auto") */
window._jchAudioPool = window._jchAudioPool || {};
window._jchPreloadAudioEl = function (relPath) {
  try {
    if (typeof Audio !== "function" || !relPath) return null;
    const url = window.resolveAssetUrl(relPath);
    if (!window._jchAudioPool[url]) {
      const a = new Audio(url);
      a.preload = "auto";
      window._jchAudioPool[url] = a;
    }
    return window._jchAudioPool[url];
  } catch (_) { return null; }
};

/* === v0.2.30 BETA: Shared fetch-and-decode Web Audio helper (supports http(s):// assets & data: URIs with zero atob) === */
window.jchFetchAndDecodeAudio = function (url, ctx, onSuccess, onError) {
  if (!url || !ctx || !ctx.decodeAudioData) return;
  try {
    fetch(window.resolveAssetUrl ? window.resolveAssetUrl(url) : url)
      .then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.arrayBuffer();
      })
      .then(function (ab) {
        ctx.decodeAudioData(ab, function (buf) {
          if (onSuccess) onSuccess(buf);
        }, function (err) {
          if (onError) onError(err);
        });
      })
      .catch(function (err) {
        if (onError) onError(err);
      });
  } catch (err) {
    if (onError) onError(err);
  }
};

/* === v0.2.30 BETA Section 9: Lightweight shot audio voice limiter (max 3 concurrent) === */
window._jchActiveShotSources = window._jchActiveShotSources || [];
window._jchRegisterShotSource = function (src, ctx) {
  try {
    const arr = window._jchActiveShotSources;
    while (arr.length >= 3) {
      const old = arr.shift();
      try { old.stop(); } catch (_) {}
      try { old.disconnect(); } catch (_) {}
    }
    arr.push(src);
    if (ctx && Number.isFinite(ctx.currentTime)) {
      try { src.stop(ctx.currentTime + 0.22); } catch (_) {}
    }
    src.onended = function () {
      const idx = arr.indexOf(src);
      if (idx !== -1) arr.splice(idx, 1);
    };
  } catch (_) {}
};

/* J.A.R.V.I.S. Command Hub v0.2.30 BETA — Audio Engine Module */

// Module: jch-badge-sounds-v40
(function () {
  "use strict";
  const BADGE_SOUNDS_B64 = {
    spider: "assets/audio/spider.mp3",
    kitty: "assets/audio/kitty.mp3",
    kuromi: "assets/audio/kuromi.mp3",
    butcher: null,
    dukenukem: null,
    leon: null
  };
  const _badgeBufs = {};
  const _badgeLoading = {};
  window._jchActiveBadgeNode = null;
  window._jchActiveBadgeAudio = null;

  function _stopActiveBadgeSound() {
    if (window._jchActiveBadgeNode) {
      try { window._jchActiveBadgeNode.stop(0); } catch (_) {}
      try { window._jchActiveBadgeNode.disconnect(); } catch (_) {}
      window._jchActiveBadgeNode = null;
    }
    if (window._jchActiveBadgeAudio) {
      try {
        window._jchActiveBadgeAudio.pause();
        window._jchActiveBadgeAudio.currentTime = 0;
      } catch (_) {}
      window._jchActiveBadgeAudio = null;
    }
  }
  window.stopBadgeSound = _stopActiveBadgeSound;

  function _decodeBadge(key, cb) {
    const uri = BADGE_SOUNDS_B64[key];
    if (!uri) return;
    if (_badgeBufs[key]) { if (cb) cb(_badgeBufs[key]); return; }
    if (_badgeLoading[key]) return;
    const ctx = (typeof ensureAudioContext === "function") ? ensureAudioContext() : null;
    if (!ctx || !ctx.decodeAudioData) return;
    _badgeLoading[key] = true;
    window.jchFetchAndDecodeAudio(uri, ctx, function (buf) {
      _badgeBufs[key] = buf;
      _badgeLoading[key] = false;
      if (cb) cb(buf);
    }, function () { _badgeLoading[key] = false; });
  }

  function _synthBadgeFallback(key, volPct) {
    try {
      const ctx = (typeof window.ensureAudioContext === "function") ? window.ensureAudioContext() : (window.audioCtx || null);
      if (!ctx) return false;
      if (ctx.state === "suspended" && typeof ctx.resume === "function") { try { ctx.resume(); } catch (_) {} }
      const dest = (typeof window.sfxBus !== "undefined" && window.sfxBus) ? window.sfxBus : ((typeof window.masterGain !== "undefined" && window.masterGain) ? window.masterGain : ctx.destination);
      const v = Math.max(0.05, Math.min(1, (volPct || 80) / 100)) * 0.45;
      const t0 = ctx.currentTime;
      if (key === "spider") {
        // Quick web-thwip: pitch-swept noise burst + taut harmonic snap
        const len = Math.floor(ctx.sampleRate * 0.16);
        const nb = ctx.createBuffer(1, len, ctx.sampleRate);
        const ch = nb.getChannelData(0);
        for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
        const src = ctx.createBufferSource(); src.buffer = nb;
        const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 3.2;
        bp.frequency.setValueAtTime(620, t0);
        bp.frequency.exponentialRampToValueAtTime(3400, t0 + 0.09);
        bp.frequency.exponentialRampToValueAtTime(1200, t0 + 0.16);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.001, t0);
        ng.gain.linearRampToValueAtTime(v * 1.1, t0 + 0.015);
        ng.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16);
        src.connect(bp); bp.connect(ng); ng.connect(dest);
        src.start(t0); src.stop(t0 + 0.17);
        const osc = ctx.createOscillator(); osc.type = "triangle";
        osc.frequency.setValueAtTime(480, t0 + 0.02);
        osc.frequency.exponentialRampToValueAtTime(180, t0 + 0.13);
        const og = ctx.createGain();
        og.gain.setValueAtTime(v * 0.55, t0 + 0.02);
        og.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.13);
        osc.connect(og); og.connect(dest); osc.start(t0 + 0.02); osc.stop(t0 + 0.14);
      } else if (key === "kitty") {
        // Cheerful two-tone bell chime (E6 -> B6)
        [1318.5, 1975.5].forEach(function (freq, idx) {
          const dt = idx * 0.11;
          const osc = ctx.createOscillator(); osc.type = "sine";
          osc.frequency.setValueAtTime(freq, t0 + dt);
          const ov = ctx.createOscillator(); ov.type = "triangle";
          ov.frequency.setValueAtTime(freq * 2, t0 + dt);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.001, t0 + dt);
          g.gain.linearRampToValueAtTime(v * (idx === 0 ? 0.65 : 0.52), t0 + dt + 0.008);
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + 0.34);
          const g2 = ctx.createGain(); g2.gain.value = 0.22;
          osc.connect(g); ov.connect(g2); g2.connect(g); g.connect(dest);
          osc.start(t0 + dt); ov.start(t0 + dt);
          osc.stop(t0 + dt + 0.36); ov.stop(t0 + dt + 0.36);
        });
      } else if (key === "kuromi") {
        // Playful punk synth riff (E4 -> G4 -> A4 -> B4 staccato)
        [329.6, 392.0, 440.0, 493.9].forEach(function (freq, idx) {
          const dt = idx * 0.075;
          const osc = ctx.createOscillator(); osc.type = "sawtooth";
          osc.frequency.setValueAtTime(freq, t0 + dt);
          const lp = ctx.createBiquadFilter(); lp.type = "lowpass";
          lp.frequency.setValueAtTime(2200, t0 + dt);
          lp.frequency.exponentialRampToValueAtTime(700, t0 + dt + 0.11);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.001, t0 + dt);
          g.gain.linearRampToValueAtTime(v * 0.52, t0 + dt + 0.006);
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + 0.12);
          osc.connect(lp); lp.connect(g); g.connect(dest);
          osc.start(t0 + dt); osc.stop(t0 + dt + 0.13);
        });
      }
      return true;
    } catch (_) { return false; }
  }

  function _playBadgeFallbackAudio(key) {
    const uri = BADGE_SOUNDS_B64[key];
    if (!uri) return false;
    const volPct = (window.audioPrefs && typeof window.audioPrefs.volume === "number") ? window.audioPrefs.volume : 80;
    try {
      const a = window._jchPreloadAudioEl(uri) || new Audio(window.resolveAssetUrl(uri));
      try { a.currentTime = 0; } catch (_) {}
      a.volume = Math.max(0, Math.min(1, volPct / 100));
      window._jchActiveBadgeAudio = a;
      a.onended = function () {
        if (window._jchActiveBadgeAudio === a) window._jchActiveBadgeAudio = null;
      };
      const p = a.play();
      if (p && typeof p.catch === "function") {
        p.catch(function () { _synthBadgeFallback(key, volPct); });
      }
      return true;
    } catch (_) {
      return _synthBadgeFallback(key, volPct);
    }
  }

  window.playBadgeSound = function (key) {
    if (!key) return false;
    // Support custom per-contact audio data URLs or absent optional badge clips safely
    if (String(key).indexOf("data:audio/") === 0) {
      try {
        const a = new Audio(key);
        a.volume = Math.max(0, Math.min(1, ((window.audioPrefs && typeof window.audioPrefs.volume === "number") ? window.audioPrefs.volume : 80) / 100));
        const p = a.play(); if (p && typeof p.catch === "function") p.catch(function () {});
        return true;
      } catch (_) { return false; }
    }
    if (!BADGE_SOUNDS_B64[key]) return false;
    if (typeof userManuallyMuted !== "undefined" && userManuallyMuted) return false;
    const volPct = (window.audioPrefs && typeof window.audioPrefs.volume === "number") ? window.audioPrefs.volume : 80;
    if (volPct <= 0) return false;

    _stopActiveBadgeSound();

    // Web Audio primary path routed through sfxBus (respects mute/volume)
    try {
      const ctx = (typeof ensureAudioContext === "function") ? ensureAudioContext() : null;
      if (ctx && _badgeBufs[key]) {
        if (ctx.state === "suspended" && ctx.resume) ctx.resume().catch(function () {});
        const srcNode = ctx.createBufferSource();
        srcNode.buffer = _badgeBufs[key];
        const dest = (typeof sfxBus !== "undefined" && sfxBus) ? sfxBus : ((typeof masterGain !== "undefined" && masterGain) ? masterGain : ctx.destination);
        srcNode.connect(dest);
        window._jchActiveBadgeNode = srcNode;
        srcNode.onended = function () {
          if (window._jchActiveBadgeNode === srcNode) window._jchActiveBadgeNode = null;
        };
        srcNode.start(0);
        return true;
      }
      // Kick off decode for future taps and play immediately via <audio> fallback
      _decodeBadge(key, null);
    } catch (_) {}

    return _playBadgeFallbackAudio(key);
  };

  function _handleBadgeTrigger(e) {
    const badge = e.target && e.target.closest ? e.target.closest(".uplink-corner-badge[data-badge-sound]") : null;
    if (!badge) return;
    if (e.type === "keydown" && e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    e.stopPropagation();
    if (typeof e.stopImmediatePropagation === "function") e.stopImmediatePropagation();
    const key = badge.getAttribute("data-badge-sound");
    badge.classList.add("is-badge-playing");
    setTimeout(function () { badge.classList.remove("is-badge-playing"); }, 220);
    window.playBadgeSound(key);
  }

  document.addEventListener("click", _handleBadgeTrigger, true);
  document.addEventListener("keydown", _handleBadgeTrigger, true);
})();


/* === v0.2.30 BETA: 5 New Trimmed & Normalized Audio Clips (Dec 21, 2026) === */
window.JCH_AUDIO_V51 = {
  keyboard_tapping: "assets/audio/keyboard_tapping.mp3",
    deploy_alert_007: "assets/audio/deploy_alert_007.mp3",
    deploy_alert_jarvis: "assets/audio/deploy_alert_jarvis.mp3",
  gun_out_of_ammo: "assets/audio/gun_out_of_ammo.mp3",
  dd44_gunshot: "assets/audio/dd44_gunshot.mp3",
  klobb_gunshot: "assets/audio/klobb_gunshot.mp3",
  cougar_magnum_gunshot: "assets/audio/cougar_magnum_gunshot.mp3"
};

(function () {
  "use strict";
  const GUN_FX_STORAGE_KEY = "jch_gun_fx_vols_v56";
  window.JCH_GUN_FX_STORAGE_KEY = GUN_FX_STORAGE_KEY;
  window.getGunFxVolMap = function () {
    try { return JSON.parse(localStorage.getItem(GUN_FX_STORAGE_KEY) || "{}") || {}; } catch (_) { return {}; }
  };
  window.getGunFxVolume = function (gunTitle) {
    const key = String(gunTitle || window._jchActiveGunTitle || "PP7 (SILENCED)").toUpperCase();
    const map = window.getGunFxVolMap();
    const raw = map[key];
    if (key.indexOf("DD44") !== -1 && !Number.isFinite(Number(raw))) return 1.35;
    const pct = Number.isFinite(Number(raw)) ? Number(raw) : 85;
    return key.indexOf("DD44") !== -1 ? Math.max(0, Math.min(1.5, (pct / 100) * 1.35)) : Math.max(0, Math.min(1, pct / 100));
  };
  window.setGunFxVolume = function (gunTitle, pct) {
    const key = String(gunTitle || "").toUpperCase();
    if (!key) return;
    const clamped = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
    const map = window.getGunFxVolMap();
    map[key] = clamped;
    try { localStorage.setItem(GUN_FX_STORAGE_KEY, JSON.stringify(map)); } catch (_) {}
  };

  window._jchClipAudioCacheV86 = window._jchClipAudioCacheV86 || {};
  function _playClipV51(b64, vol, gunTitle, onFail) {
    if (!b64) { if (typeof onFail === "function") onFail(); return false; }
    const prefs = window.audioPrefs || null;
    if (prefs && prefs.sfx === false) return false;
    try {
      const baseVol = typeof vol === "number" ? vol : 0.85;
      const masterPct = (prefs && Number.isFinite(Number(prefs.volume))) ? Number(prefs.volume) : 100;
      const gunMult = gunTitle ? window.getGunFxVolume(gunTitle) : 1;
      const scaledVol = Math.max(0, Math.min(1, baseVol * (masterPct / 100) * gunMult));
      if (scaledVol <= 0) return false;
      const resolvedUrl = (typeof window.resolveAssetUrl === "function") ? window.resolveAssetUrl(b64) : b64;
      const cacheKey = String(resolvedUrl).slice(0, 96);
      let a = window._jchClipAudioCacheV86[cacheKey];
      if (!a) {
        a = new Audio(resolvedUrl);
        window._jchClipAudioCacheV86[cacheKey] = a;
      }
      a.volume = scaledVol;
      try { a.currentTime = 0; } catch (_) {}
      const p = a.play();
      if (p && typeof p.catch === "function") {
        p.catch(function () { if (typeof onFail === "function") onFail(); });
      }
      return true;
    } catch (_) {
      if (typeof onFail === "function") onFail();
      return false;
    }
  }
  window._jchOutOfAmmoBuf = null;
  let _ooaDecoding = false;
  function _ensureOutOfAmmoBuf() {
    if (window._jchOutOfAmmoBuf || _ooaDecoding) return;
    const uri = window.JCH_AUDIO_V51 && window.JCH_AUDIO_V51.gun_out_of_ammo;
    const ctx = (typeof window.ensureAudioContext === "function") ? window.ensureAudioContext() : (window.audioCtx || null);
    if (!uri || !ctx || !ctx.decodeAudioData) return;
    _ooaDecoding = true;
    window.jchFetchAndDecodeAudio(uri, ctx, function (decoded) {
        try {
          let peak = 0;
          for (let c = 0; c < decoded.numberOfChannels; c++) {
            const d = decoded.getChannelData(c);
            for (let i = 0; i < d.length; i++) {
              const av = Math.abs(d[i]);
              if (av > peak) peak = av;
            }
          }
          const thresh = Math.max(0.035, peak * 0.12);
          let firstHit = decoded.length;
          for (let c = 0; c < decoded.numberOfChannels; c++) {
            const d = decoded.getChannelData(c);
            for (let i = 0; i < firstHit; i++) {
              if (Math.abs(d[i]) >= thresh) { firstHit = i; break; }
            }
          }
          const preRoll = Math.floor(decoded.sampleRate * 0.002);
          const startIdx = firstHit < decoded.length ? Math.max(0, firstHit - preRoll) : 0;
          if (startIdx > 0 && startIdx < decoded.length) {
            const newLen = decoded.length - startIdx;
            const trimmed = ctx.createBuffer(decoded.numberOfChannels, newLen, decoded.sampleRate);
            for (let c = 0; c < decoded.numberOfChannels; c++) {
              trimmed.getChannelData(c).set(decoded.getChannelData(c).subarray(startIdx));
            }
            window._jchOutOfAmmoBuf = trimmed;
          } else {
            window._jchOutOfAmmoBuf = decoded;
          }
        } catch (_) {
          window._jchOutOfAmmoBuf = decoded;
        }
        _ooaDecoding = false;
    }, function () { _ooaDecoding = false; });
  }
  document.addEventListener("pointerdown", _ensureOutOfAmmoBuf, { once: true, passive: true });
  try { _ensureOutOfAmmoBuf(); } catch (_) {}
  window.playGunOutOfAmmo = function () {
    const prefs = window.audioPrefs || null;
    if (prefs && prefs.sfx === false) return false;
    const masterPct = (prefs && Number.isFinite(Number(prefs.volume))) ? Number(prefs.volume) : 100;
    const gainVal = 0.90 * (masterPct / 100);
    if (gainVal <= 0) return false;
    const ctx = (typeof window.ensureAudioContext === "function") ? window.ensureAudioContext() : (window.audioCtx || null);
    const bus = window.sfxBus || null;
    if (ctx && window._jchOutOfAmmoBuf) {
      if (ctx.state === "suspended" && typeof ctx.resume === "function") { try { ctx.resume(); } catch (_) {} }
      try {
        const src = ctx.createBufferSource();
        src.buffer = window._jchOutOfAmmoBuf;
        const g = ctx.createGain();
        g.gain.value = gainVal;
        src.connect(g);
        g.connect(bus || ctx.destination);
        src.start(ctx.currentTime);
        return true;
      } catch (_) {}
    }
    _ensureOutOfAmmoBuf();
    if (ctx) {
      if (ctx.state === "suspended" && typeof ctx.resume === "function") { try { ctx.resume(); } catch (_) {} }
      try {
        const t0 = ctx.currentTime;
        const osc = ctx.createOscillator(); osc.type = "triangle";
        osc.frequency.setValueAtTime(1450, t0);
        osc.frequency.exponentialRampToValueAtTime(320, t0 + 0.032);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, t0);
        g.gain.linearRampToValueAtTime(0.45 * gainVal, t0 + 0.002);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.038);
        osc.connect(g); g.connect(bus || ctx.destination);
        osc.start(t0); osc.stop(t0 + 0.042);
      } catch (_) {}
    }
    return _playClipV51(window.JCH_AUDIO_V51.gun_out_of_ammo, 0.90, null);
  };
  // v0.2.30 BETA: Cached Web Audio AudioBuffer for DD44 with 3.0x (~+9.5 dB) boost routed through sfxBus limiter
  window._jchDd44Buf = null;
  window._jchDd44Loading = false;
  function _ensureDd44Buf() {
    const ctx = (typeof window.ensureAudioContext === "function") ? window.ensureAudioContext() : (window.audioCtx || null);
    if (!ctx || window._jchDd44Buf || window._jchDd44Loading) return null;
    const url = (window.JCH_AUDIO_V51 && window.JCH_AUDIO_V51.dd44_gunshot) || "";
    if (!url) return null;
    window._jchDd44Loading = true;
    window.jchFetchAndDecodeAudio(url, ctx,
      function (b) { window._jchDd44Buf = b; },
      function () { window._jchDd44Loading = false; }
    );
    return ctx;
  }
  _ensureDd44Buf(); document.addEventListener("pointerdown", _ensureDd44Buf, { once: true });

  window.playDd44Shot = function (t) {
    const prefs = window.audioPrefs || null;
    if (prefs && prefs.sfx === false) return false;
    const baseVol = 0.88;
    const masterPct = (prefs && Number.isFinite(Number(prefs.volume))) ? Number(prefs.volume) : 100;
    const gunMult = window.getGunFxVolume(t || "DD44 DOSTOVEI");
    const gainVal = Math.min(4.0, Math.max(0.95, 3.6 * 0.92 * (masterPct / 100) * gunMult));
    if (gainVal <= 0) return false;

    const ctx = (typeof window.ensureAudioContext === "function") ? window.ensureAudioContext() : (window.audioCtx || null);
    if (ctx && ctx.state === "suspended" && typeof ctx.resume === "function") { try { ctx.resume(); } catch (_) {} }
    const bus = window.sfxBus || null;
    if (ctx && ctx.state === "running" && window._jchDd44Buf) {
      try {
        const src = ctx.createBufferSource();
        src.buffer = window._jchDd44Buf;
        const g = ctx.createGain();
        g.gain.value = gainVal;
        src.connect(g);
        g.connect(bus || ctx.destination);
        src.start(ctx.currentTime);
        return true;
      } catch (_) {}
    }
    _ensureDd44Buf();
    const _dd44Synth = function () {
      if (!ctx) return;
      try {
        const t0 = ctx.currentTime;
        const vs = Math.min(1.1, Math.max(0.15, (masterPct / 100) * gunMult));
        const len = Math.floor(ctx.sampleRate * 0.14);
        const nb = ctx.createBuffer(1, len, ctx.sampleRate);
        const ch = nb.getChannelData(0);
        for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.8);
        const src = ctx.createBufferSource(); src.buffer = nb;
        const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.setValueAtTime(980, t0); bp.Q.value = 0.9;
        const g = ctx.createGain(); g.gain.setValueAtTime(0.85 * vs, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.14);
        src.connect(bp); bp.connect(g); g.connect(bus || ctx.destination); src.start(t0); src.stop(t0 + 0.15);
        const sub = ctx.createOscillator(); sub.type = "sine";
        sub.frequency.setValueAtTime(210, t0); sub.frequency.exponentialRampToValueAtTime(58, t0 + 0.09);
        const sg = ctx.createGain(); sg.gain.setValueAtTime(0.62 * vs, t0); sg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.10);
        sub.connect(sg); sg.connect(bus || ctx.destination); sub.start(t0); sub.stop(t0 + 0.11);
      } catch (_) {}
    };
    return _playClipV51(window.JCH_AUDIO_V51.dd44_gunshot, 1.0, t || "DD44 DOSTOVEI", _dd44Synth);
  };
  // v0.0.60: Cached Web Audio AudioBuffer for KLOBB routed through sfxBus limiter
  window._jchKlobbBuf = null;
  window._jchKlobbLoading = false;
  function _ensureKlobbBuf() {
    const ctx = (typeof window.ensureAudioContext === "function") ? window.ensureAudioContext() : (window.audioCtx || null);
    if (!ctx || window._jchKlobbBuf || window._jchKlobbLoading) return null;
    const url = (window.JCH_AUDIO_V51 && window.JCH_AUDIO_V51.klobb_gunshot) || "";
    if (!url) return null;
    window._jchKlobbLoading = true;
    window.jchFetchAndDecodeAudio(url, ctx,
      function (b) { window._jchKlobbBuf = b; },
      function () { window._jchKlobbLoading = false; }
    );
    return ctx;
  }
  document.addEventListener("pointerdown", _ensureKlobbBuf, { once: true });

  window.playKlobbShot = function (t) {
    const prefs = window.audioPrefs || null;
    if (prefs && prefs.sfx === false) return false;
    const baseVol = 0.90;
    const masterPct = (prefs && Number.isFinite(Number(prefs.volume))) ? Number(prefs.volume) : 100;
    const gunMult = window.getGunFxVolume(t || "KLOBB");
    const gainVal = 3.0 * 0.90 * (masterPct / 100) * gunMult;
    if (gainVal <= 0) return false;
    const ctx = (typeof window.ensureAudioContext === "function") ? window.ensureAudioContext() : (window.audioCtx || null);
    if (ctx && ctx.state === "suspended" && typeof ctx.resume === "function") { try { ctx.resume(); } catch (_) {} }
    const bus = window.sfxBus || null;
    if (ctx && ctx.state === "running" && window._jchKlobbBuf) {
      try {
        const src = ctx.createBufferSource();
        src.buffer = window._jchKlobbBuf;
        const g = ctx.createGain();
        g.gain.value = gainVal;
        src.connect(g);
        g.connect(bus || ctx.destination);
        src.start(ctx.currentTime);
        return true;
      } catch (_) {}
    }
    _ensureKlobbBuf();
    const _klobbSynth = function () {
      if (!ctx) return;
      try {
        const t0 = ctx.currentTime;
        const vs = Math.min(1.0, Math.max(0.15, (masterPct / 100) * gunMult));
        const len = Math.floor(ctx.sampleRate * 0.085);
        const nb = ctx.createBuffer(1, len, ctx.sampleRate);
        const ch = nb.getChannelData(0);
        for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2);
        const src = ctx.createBufferSource(); src.buffer = nb;
        const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.setValueAtTime(1650, t0); bp.Q.value = 1.6;
        const g = ctx.createGain(); g.gain.setValueAtTime(0.70 * vs, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.085);
        src.connect(bp); bp.connect(g); g.connect(bus || ctx.destination); src.start(t0); src.stop(t0 + 0.09);
      } catch (_) {}
    };
    return _playClipV51(window.JCH_AUDIO_V51.klobb_gunshot, 1.0, t || "KLOBB", _klobbSynth);
  };
  window._jchCougarBuf = null;
  let _cougarDecoding = false;
  function _ensureCougarBuf() {
    if (window._jchCougarBuf || _cougarDecoding) return;
    const uri = window.JCH_AUDIO_V51 && window.JCH_AUDIO_V51.cougar_magnum_gunshot;
    const ctx = (typeof window.ensureAudioContext === "function") ? window.ensureAudioContext() : (window.audioCtx || null);
    if (!uri || !ctx || !ctx.decodeAudioData) return;
    _cougarDecoding = true;
    window.jchFetchAndDecodeAudio(uri, ctx, function (decoded) {
      window._jchCougarBuf = decoded;
      _cougarDecoding = false;
    }, function () { _cougarDecoding = false; });
  }
  document.addEventListener("pointerdown", _ensureCougarBuf, { once: true, passive: true });
  try { _ensureCougarBuf(); } catch (_) {}
  window.playCougarMagnumShot = function (t) {
    const prefs = window.audioPrefs || null;
    if (prefs && prefs.sfx === false) return false;
    const masterPct = (prefs && Number.isFinite(Number(prefs.volume))) ? Number(prefs.volume) : 100;
    const gunMult = window.getGunFxVolume(t || "COUGAR MAGNUM");
    const gainVal = 0.92 * (masterPct / 100) * gunMult;
    if (gainVal <= 0) return false;
    const ctx = (typeof window.ensureAudioContext === "function") ? window.ensureAudioContext() : (window.audioCtx || null);
    if (ctx && ctx.state === "suspended" && typeof ctx.resume === "function") { try { ctx.resume(); } catch (_) {} }
    const bus = window.sfxBus || null;
    if (ctx && ctx.state === "running" && window._jchCougarBuf) {
      try {
        const src = ctx.createBufferSource();
        src.buffer = window._jchCougarBuf;
        const g = ctx.createGain();
        g.gain.value = gainVal;
        src.connect(g);
        g.connect(bus || ctx.destination);
        src.start(ctx.currentTime);
        return true;
      } catch (_) {}
    }
    _ensureCougarBuf();
    const _cougarSynth = function () {
      if (!ctx) return;
      try {
        const t0 = ctx.currentTime;
        const vs = Math.min(1.2, Math.max(0.18, (masterPct / 100) * gunMult));
        const len = Math.floor(ctx.sampleRate * 0.28);
        const nb = ctx.createBuffer(1, len, ctx.sampleRate);
        const ch = nb.getChannelData(0);
        for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.4);
        const src = ctx.createBufferSource(); src.buffer = nb;
        const bp = ctx.createBiquadFilter(); bp.type = "bandpass";
        bp.frequency.setValueAtTime(720, t0); bp.frequency.exponentialRampToValueAtTime(180, t0 + 0.26); bp.Q.value = 0.85;
        const g = ctx.createGain(); g.gain.setValueAtTime(1.05 * vs, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.28);
        src.connect(bp); bp.connect(g); g.connect(bus || ctx.destination); src.start(t0); src.stop(t0 + 0.29);
        const sub = ctx.createOscillator(); sub.type = "sine";
        sub.frequency.setValueAtTime(165, t0); sub.frequency.exponentialRampToValueAtTime(42, t0 + 0.20);
        const sg = ctx.createGain(); sg.gain.setValueAtTime(0.88 * vs, t0); sg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.21);
        sub.connect(sg); sg.connect(bus || ctx.destination); sub.start(t0); sub.stop(t0 + 0.22);
      } catch (_) {}
    };
    return _playClipV51(window.JCH_AUDIO_V51.cougar_magnum_gunshot, 0.92, t || "COUGAR MAGNUM", _cougarSynth);
  };
})();


// v0.2.30 BETA: Unified Audio File Bank (window.JCH_AUDIO) + One-Shot Pre-Decode
(function () {
  "use strict";
  const bank = window.JCH_AUDIO = window.JCH_AUDIO || {};
  const consolidated = {
    QWATCH_FULL_B64: "assets/audio/qwatch_full.mp3",
    QWATCH_BURST_B64: "assets/audio/qwatch_burst.mp3",
    PP7_SHOT_B64: "assets/audio/pp7_shot.mp3",
    WATCH_CHIME_BACK_B64: "assets/audio/watch_chime_back.mp3",
    GUN_EQUIP_INTRO_B64: "assets/audio/gun_equip_intro.mp3",
    AK_FIRE_B64: "assets/audio/ak_fire.mp3",
    MAGNUM_CYLINDER_SPIN_B64: "assets/magnum_cylinder_spin.mp3",
    magnum_cylinder_spin: "assets/magnum_cylinder_spin.mp3",
    keyboard_tapping: "assets/audio/keyboard_tapping.mp3",
    deploy_alert_007: "assets/audio/deploy_alert_007.mp3",
    deploy_alert_jarvis: "assets/audio/deploy_alert_jarvis.mp3"
  };
  Object.keys(consolidated).forEach(function (k) {
    if (!bank[k] && consolidated[k]) bank[k] = consolidated[k];
  });
  if (window.JCH_AUDIO_V51) {
    Object.keys(window.JCH_AUDIO_V51).forEach(function (k) {
      if (!bank[k]) bank[k] = window.JCH_AUDIO_V51[k];
    });
  }
  let _preDecoded = false;
  window._jchAudioBuffers = window._jchAudioBuffers || {};
  function _assignLegacyBufAlias(k, buf) {
    if (!buf) return;
    if (k === "QWATCH_FULL_B64") window._jchStaticFullBuf = buf;
    else if (k === "QWATCH_BURST_B64") window._jchStaticBurstBuf = buf;
    else if (k === "PP7_SHOT_B64") window._jchPp7Buf = buf;
    else if (k === "AK_FIRE_B64") window._jchAkFireBuf = buf;
    else if (k === "MAGNUM_CYLINDER_SPIN_B64" || k === "magnum_cylinder_spin") window._jchMagnumSpinBuf = buf;
    else if (k === "keyboard_tapping") window._jchKeyboardTapBuf = buf;
    else if (k === "deploy_alert_007") window._jchDeployAlert007Buf = buf;
    else if (k === "deploy_alert_jarvis") window._jchDeployAlertJarvisBuf = buf;
    else if (k === "WATCH_CHIME_BACK_B64" || k === "watch_static" || k === "WATCH_STATIC_B64") window._jchWatchStaticBuf = buf;
  }
  function _preDecodeOnce() {
    if (_preDecoded) return;
    _preDecoded = true;
    try {
      const ctx = (typeof ensureAudioContext === "function") ? ensureAudioContext() : (window.audioCtx || null);
      if (!ctx || !ctx.decodeAudioData) return;
      const keys = Object.keys(bank).filter(function (k) {
        return bank[k] && typeof bank[k] === "string" && !window._jchAudioBuffers[k];
      });
      keys.forEach(function (k) {
        const val = bank[k];
        if (val && typeof val === "string" && !window._jchAudioBuffers[k]) {
          window._jchPreloadAudioEl(val);
          if (typeof window.jchFetchAndDecodeAudio === "function") {
            window.jchFetchAndDecodeAudio(val, ctx, function (buf) {
              window._jchAudioBuffers[k] = buf;
              _assignLegacyBufAlias(k, buf);
            }, function () {});
          }
        }
      });
    } catch (_) {}
  }
  _preDecodeOnce();
  document.addEventListener("pointerdown", _preDecodeOnce, { once: true, passive: true });
  document.addEventListener("touchstart", _preDecodeOnce, { once: true, passive: true });
})();





// v0.2.30 BETA: Procedural Weapon Foley & Casing Ground Clink Web Audio (sfxBus)
(function () {
  "use strict";
  function _getSfxCtxAndBus() {
    try {
      const ctx = (typeof ensureAudioContext === "function") ? ensureAudioContext() : (window.audioCtx || null);
      if (!ctx) return null;
      if (ctx.state === "suspended") { try { ctx.resume(); } catch (_) {} }
      const bus = (typeof sfxBus !== "undefined" && sfxBus) ? sfxBus : ctx.destination;
      return { ctx, bus };
    } catch (_) { return null; }
  }
  // v0.2.30 BETA Item 8: Pre-allocated reusable 1.0s white-noise AudioBuffer
  let _sharedNoiseBuf = null;
  function _getSharedNoiseBuf(ctx) {
    const sr = ctx.sampleRate || 44100;
    if (_sharedNoiseBuf && _sharedNoiseBuf.sampleRate === sr) return _sharedNoiseBuf;
    const len = Math.max(4096, Math.floor(sr * 1.0));
    const buf = ctx.createBuffer(1, len, sr);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
    _sharedNoiseBuf = buf;
    return buf;
  }
  function _noiseBurst(ctx, bus, startT, durS, freqStart, freqEnd, gainPeak, qVal) {
    try {
      const src = ctx.createBufferSource();
      src.buffer = _getSharedNoiseBuf(ctx);
      src.loop = durS > 0.95;
      const filt = ctx.createBiquadFilter();
      filt.type = "bandpass";
      filt.Q.setValueAtTime(qVal || 2.2, startT);
      filt.frequency.setValueAtTime(Math.max(40, freqStart), startT);
      filt.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), startT + durS);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, startT);
      g.gain.linearRampToValueAtTime(gainPeak, startT + Math.min(0.006, durS * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, startT + durS);
      src.connect(filt); filt.connect(g); g.connect(bus);
      src.start(startT); src.stop(startT + durS + 0.01);
    } catch (_) {}
  }
  function _tonePing(ctx, bus, startT, freq, durS, gainPeak, type) {
    try {
      const osc = ctx.createOscillator();
      osc.type = type || "triangle";
      osc.frequency.setValueAtTime(freq, startT);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, startT);
      g.gain.linearRampToValueAtTime(gainPeak, startT + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, startT + durS);
      osc.connect(g); g.connect(bus);
      osc.start(startT); osc.stop(startT + durS + 0.008);
    } catch (_) {}
  }

  function _getWeaponGainScale(weaponName) {
    try {
      if (typeof audioPrefs !== "undefined" && audioPrefs) {
        if (!audioPrefs.sfx || Number(audioPrefs.volume) <= 0) return 0;
      }
      if (typeof window.getGunFxVolume === "function") {
        const gv = Number(window.getGunFxVolume(weaponName || "SHOTGUN"));
        if (Number.isFinite(gv)) return Math.max(0, Math.min(1.5, gv));
      }
      if (typeof audioPrefs !== "undefined" && audioPrefs && Number.isFinite(Number(audioPrefs.volume))) {
        return Math.max(0, Math.min(1.2, Number(audioPrefs.volume) / 100));
      }
    } catch (_) {}
    return 1.0;
  }
  function _getShotgunGainScale() {
    return _getWeaponGainScale("SHOTGUN");
  }

  function _makeSoftClipCurve(amount) {
    const n = 256;
    const curve = new Float32Array(n);
    const k = amount || 3.2;
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = Math.tanh(x * k);
    }
    return curve;
  }


  function _makePumpWsBus(ctx, dest, drive) {
    try {
      const ws = ctx.createWaveShaper();
      ws.curve = _makeSoftClipCurve(Math.max(1.0, Number(drive) || 2.2));
      ws.oversample = "2x";
      ws.connect(dest);
      return ws;
    } catch (_) {
      return dest;
    }
  }
  window._makePumpWsBus = _makePumpWsBus;

  // v0.2.30 BETA BUG 9: Audible heavy 12-gauge Shotgun blast (0.78x AK transient + broadband noise + 320->140Hz WaveShaper + 135->48Hz thump)
  window.playShotgunBlast = function () {
    const ab = _getSfxCtxAndBus();
    const vs = _getShotgunGainScale();
    if (!ab || vs <= 0) return false;
    const ctx = ab.ctx, bus = ab.bus;
    const t0 = ctx.currentTime;
    const jitter = 0.96 + Math.random() * 0.08; // ±4% per-shot pitch/filter micro-variation
    // Layer 1: Sub-bass chest punch (145 -> 34 Hz, 180ms, 2ms attack, soft-clipping WaveShaperNode)
    try {
      const sub = ctx.createOscillator();
      sub.type = "sine";
      sub.frequency.setValueAtTime(145 * jitter, t0);
      sub.frequency.exponentialRampToValueAtTime(34 * jitter, t0 + 0.180);
      const ws = ctx.createWaveShaper();
      ws.curve = _makeSoftClipCurve(3.4);
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.0001, t0);
      sg.gain.linearRampToValueAtTime(1.50 * vs, t0 + 0.002);
      sg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.195);
      sub.connect(ws); ws.connect(sg); sg.connect(bus);
      sub.start(t0); sub.stop(t0 + 0.21);
    } catch (_) {}
    // Layer 2: 3 micro-staggered noise bursts (0 / 14 / 28ms, 1.1 kHz bandpass + 3.8 kHz highpass)
    [0, 0.014, 0.028].forEach((off, bi) => {
      try {
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.setValueAtTime(1100 * jitter, t0 + off);
        bp.Q.setValueAtTime(0.95, t0 + off);
        const s1 = ctx.createBufferSource();
        s1.buffer = _getSharedNoiseBuf(ctx);
        const g1 = ctx.createGain();
        g1.gain.setValueAtTime(0.0001, t0 + off);
        g1.gain.linearRampToValueAtTime((0.95 - bi * 0.18) * vs, t0 + off + 0.002);
        g1.gain.exponentialRampToValueAtTime(0.0001, t0 + off + 0.14);
        s1.connect(bp); bp.connect(g1); g1.connect(bus);
        s1.start(t0 + off); s1.stop(t0 + off + 0.16);

        const hp = ctx.createBiquadFilter();
        hp.type = "highpass";
        hp.frequency.setValueAtTime(3800 * jitter, t0 + off);
        const s2 = ctx.createBufferSource();
        s2.buffer = _getSharedNoiseBuf(ctx);
        const g2 = ctx.createGain();
        g2.gain.setValueAtTime(0.0001, t0 + off);
        g2.gain.linearRampToValueAtTime((0.55 - bi * 0.10) * vs, t0 + off + 0.002);
        g2.gain.exponentialRampToValueAtTime(0.0001, t0 + off + 0.09);
        s2.connect(hp); hp.connect(g2); g2.connect(bus);
        s2.start(t0 + off); s2.stop(t0 + off + 0.11);
      } catch (_) {}
    });
    // Layer 3: Steel receiver resonance (~2.4 kHz high-Q, 55ms decay)
    try {
      const resOsc = ctx.createBufferSource();
      resOsc.buffer = _getSharedNoiseBuf(ctx);
      const rBp = ctx.createBiquadFilter();
      rBp.type = "bandpass";
      rBp.frequency.setValueAtTime(2400 * jitter, t0);
      rBp.Q.setValueAtTime(9.5, t0);
      const rG = ctx.createGain();
      rG.gain.setValueAtTime(0.0001, t0);
      rG.gain.linearRampToValueAtTime(0.65 * vs, t0 + 0.002);
      rG.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.055);
      resOsc.connect(rBp); rBp.connect(rG); rG.connect(bus);
      resOsc.start(t0); resOsc.stop(t0 + 0.075);
    } catch (_) {}
    // Layer 4: Low-passed outdoor reverb tail (420ms, 650 -> 180 Hz)
    try {
      const tail = ctx.createBufferSource();
      tail.buffer = _getSharedNoiseBuf(ctx);
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(650 * jitter, t0 + 0.02);
      lp.frequency.exponentialRampToValueAtTime(180 * jitter, t0 + 0.42);
      const tg = ctx.createGain();
      tg.gain.setValueAtTime(0.0001, t0 + 0.015);
      tg.gain.linearRampToValueAtTime(0.48 * vs, t0 + 0.045);
      tg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.44);
      tail.connect(lp); lp.connect(tg); tg.connect(bus);
      tail.start(t0 + 0.015); tail.stop(t0 + 0.46);
    } catch (_) {}
    return true;
  };

  window.playShotgunPumpBack = function () {
    const ab = _getSfxCtxAndBus();
    const vs = _getShotgunGainScale();
    if (!ab || vs <= 0) return false;
    const t0 = ab.ctx.currentTime;
    const outBus = _makePumpWsBus(ab.ctx, ab.bus, 2.6 * vs);
    _noiseBurst(ab.ctx, outBus, t0, 0.016, 3200, 2900, 0.30, 3.2);
    _noiseBurst(ab.ctx, outBus, t0 + 0.014, 0.226, 1250, 2050, 0.28, 1.7);
    _noiseBurst(ab.ctx, outBus, t0 + 0.230, 0.030, 1850, 1650, 0.32, 2.6);
    _noiseBurst(ab.ctx, outBus, t0 + 0.232, 0.028, 2950, 2600, 0.26, 2.8);
    return true;
  };

  // v0.2.30 BETA: WaveShaper-boosted zero-oscillator steel "CHUNK" pump-forward (240ms)
  window.playShotgunPumpForward = function () {
    const ab = _getSfxCtxAndBus();
    const vs = _getShotgunGainScale();
    if (!ab || vs <= 0) return false;
    const t0 = ab.ctx.currentTime;
    const outBus = _makePumpWsBus(ab.ctx, ab.bus, 2.6 * vs);
    _noiseBurst(ab.ctx, outBus, t0, 0.200, 1750, 1050, 0.26, 1.7);
    _noiseBurst(ab.ctx, outBus, t0 + 0.195, 0.045, 380, 260, 0.42, 1.8);
    _noiseBurst(ab.ctx, outBus, t0 + 0.197, 0.043, 1180, 920, 0.34, 2.2);
    _noiseBurst(ab.ctx, outBus, t0 + 0.199, 0.040, 2450, 1950, 0.28, 2.6);
    _noiseBurst(ab.ctx, outBus, t0 + 0.195, 0.110, 140, 55, 0.46, 1.1);
    return true;
  };

  // v0.2.30 BETA: Zero-oscillator WaveShaper-boosted magazine insert foley
  window.playMagazineInsert = function (weaponTitle) {
    const ab = _getSfxCtxAndBus();
    if (!ab) return false;
    let vs = 1.0;
    try {
      if (typeof audioPrefs !== "undefined" && audioPrefs) {
        if (!audioPrefs.sfx || Number(audioPrefs.volume) <= 0) return false;
      }
      if (typeof window.getGunFxVolume === "function") {
        const gv = Number(window.getGunFxVolume(weaponTitle || "PP7 (SILENCED)"));
        if (Number.isFinite(gv)) vs = Math.max(0.2, Math.min(1.5, gv));
      }
    } catch (_) {}
    const t0 = ab.ctx.currentTime;
    const outBus = _makePumpWsBus(ab.ctx, ab.bus, 2.2 * vs);
    const wt = String(weaponTitle || "").toUpperCase();
    const isHeavy = wt.indexOf("KF7") !== -1 || wt.indexOf("SNIPER") !== -1 || wt.indexOf("P90") !== -1;
    _noiseBurst(ab.ctx, outBus, t0, 0.058, isHeavy ? 880 : 1280, isHeavy ? 1750 : 2450, 0.30, 2.0);
    _noiseBurst(ab.ctx, outBus, t0 + 0.052, 0.028, isHeavy ? 2100 : 2850, isHeavy ? 1400 : 2100, 0.34, 2.8);
    _noiseBurst(ab.ctx, outBus, t0 + 0.055, 0.044, isHeavy ? 320 : 480, 140, 0.36, 1.4);
    return true;
  };
  // v0.2.30 BETA: Restored 9 Web Audio weapon & foley synthesis helpers routed through sfxBus
  window.playSniperShot = function () {
    const ab = _getSfxCtxAndBus(); if (!ab) return;
    const vs = _getWeaponGainScale("SNIPER RIFLE"); if (vs <= 0) return;
    const { ctx, bus } = ab, now = ctx.currentTime;
    const out = _makePumpWsBus(ctx, bus, 3.0 * vs);
    // High-velocity 7.62x51mm crack + sub punch + 340ms canyon tail
    _noiseBurst(ctx, out, now, 0.055, 4200, 950, 0.52 * vs, 1.4);
    _noiseBurst(ctx, out, now + 0.015, 0.34, 1100, 220, 0.24 * vs, 0.9);
    try {
      const sub = ctx.createOscillator(), sg = ctx.createGain();
      sub.type = "triangle";
      sub.frequency.setValueAtTime(165, now);
      sub.frequency.exponentialRampToValueAtTime(38, now + 0.14);
      sg.gain.setValueAtTime(0.0001, now);
      sg.gain.linearRampToValueAtTime(0.55 * vs, now + 0.004);
      sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
      sub.connect(sg); sg.connect(out); sub.start(now); sub.stop(now + 0.21);
    } catch (_) {}
  };

  window.playGrenadeLauncherShot = function () {
    const ab = _getSfxCtxAndBus(); if (!ab) return;
    const vs = _getWeaponGainScale("GRENADE LAUNCHER"); if (vs <= 0) return;
    const { ctx, bus } = ab, now = ctx.currentTime;
    const out = _makePumpWsBus(ctx, bus, 2.4 * vs);
    // Hollow 40mm thump + launch pop
    try {
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(195, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.18);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.58 * vs, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      osc.connect(g); g.connect(out); osc.start(now); osc.stop(now + 0.24);
    } catch (_) {}
    _noiseBurst(ctx, out, now, 0.085, 680, 180, 0.30 * vs, 1.8);
  };

  window.playExplosionBoom = function () {
    const ab = _getSfxCtxAndBus(); if (!ab) return;
    const vs = _getWeaponGainScale("GRENADE LAUNCHER"); if (vs <= 0) return;
    const { ctx, bus } = ab, now = ctx.currentTime;
    const out = _makePumpWsBus(ctx, bus, 3.6 * vs);
    // Deep 110->28Hz shockwave + broadband debris rumble
    try {
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(110, now);
      osc.frequency.exponentialRampToValueAtTime(28, now + 0.48);
      const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.setValueAtTime(260, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.65 * vs, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
      osc.connect(lp); lp.connect(g); g.connect(out); osc.start(now); osc.stop(now + 0.68);
    } catch (_) {}
    _noiseBurst(ctx, out, now, 0.72, 920, 110, 0.44 * vs, 0.7);
  };

  window.playRocketLauncherShot = function () {
    const ab = _getSfxCtxAndBus(); if (!ab) return;
    const vs = _getWeaponGainScale("ROCKET LAUNCHER"); if (vs <= 0) return;
    const { ctx, bus } = ab, now = ctx.currentTime;
    const out = _makePumpWsBus(ctx, bus, 3.0 * vs);
    // Ignition whoosh + low rocket thrust roar
    _noiseBurst(ctx, out, now, 0.14, 1800, 420, 0.36 * vs, 1.1);
    _noiseBurst(ctx, out, now + 0.03, 0.68, 620, 140, 0.48 * vs, 0.8);
    try {
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(92, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.42);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.38 * vs, now + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.50);
      osc.connect(g); g.connect(out); osc.start(now); osc.stop(now + 0.52);
    } catch (_) {}
  };

  window.playMilitaryLaserShot = function () {
    const ab = _getSfxCtxAndBus(); if (!ab) return;
    const vs = _getWeaponGainScale("MOONRAKER LASER"); if (vs <= 0) return;
    const { ctx, bus } = ab, now = ctx.currentTime;
    const out = _makePumpWsBus(ctx, bus, 1.8 * vs);
    // High-energy sci-fi sweep 2400->420Hz + harmonic shimmer
    try {
      const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain();
      o1.type = "sawtooth"; o2.type = "sine";
      o1.frequency.setValueAtTime(2400, now); o1.frequency.exponentialRampToValueAtTime(420, now + 0.18);
      o2.frequency.setValueAtTime(4800, now); o2.frequency.exponentialRampToValueAtTime(840, now + 0.18);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.30 * vs, now + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.21);
      o1.connect(g); o2.connect(g); g.connect(out);
      o1.start(now); o2.start(now); o1.stop(now + 0.23); o2.stop(now + 0.23);
    } catch (_) {}
  };

  window.playShotgunShellInsert = function () {
    const ab = _getSfxCtxAndBus(); if (!ab) return;
    const vs = _getWeaponGainScale("SHOTGUN"); if (vs <= 0) return;
    const { ctx, bus } = ab, now = ctx.currentTime;
    _noiseBurst(ctx, bus, now, 0.045, 2200, 1400, 0.16 * vs, 3.0);
    _tonePing(ctx, bus, now + 0.025, 980, 0.045, 0.14 * vs, "triangle");
  };

  window.playGrenadeRoundInsert = function () {
    const ab = _getSfxCtxAndBus(); if (!ab) return;
    const vs = _getWeaponGainScale("GRENADE LAUNCHER"); if (vs <= 0) return;
    const { ctx, bus } = ab, now = ctx.currentTime;
    _tonePing(ctx, bus, now, 520, 0.065, 0.20 * vs, "triangle");
    _noiseBurst(ctx, bus, now + 0.015, 0.05, 1100, 620, 0.14 * vs, 2.5);
  };

  window.playRocketTubeLoad = function () {
    const ab = _getSfxCtxAndBus(); if (!ab) return;
    const vs = _getWeaponGainScale("ROCKET LAUNCHER"); if (vs <= 0) return;
    const { ctx, bus } = ab, now = ctx.currentTime;
    _noiseBurst(ctx, bus, now, 0.12, 950, 380, 0.20 * vs, 1.8);
    _tonePing(ctx, bus, now + 0.08, 340, 0.085, 0.22 * vs, "triangle");
  };

  window.playCasingGroundClink = function (ammoType) {
    const ab = _getSfxCtxAndBus(); if (!ab) return;
    const vs = _getWeaponGainScale("PP7 (SILENCED)"); if (vs <= 0) return;
    const { ctx, bus } = ab, now = ctx.currentTime;
    const t = String(ammoType || "pistol").toLowerCase();
    const baseF = t.includes("shotgun") ? 1480 : (t.includes("rifle") || t.includes("sniper") ? 3600 : (t.includes("grenade") ? 920 : 4200));
    _tonePing(ctx, bus, now, baseF + (Math.random() * 260 - 130), 0.038, 0.085 * vs, "sine");
    _tonePing(ctx, bus, now + 0.042, baseF * 1.18 + (Math.random() * 180 - 90), 0.028, 0.045 * vs, "triangle");
  };


  

  // Item 5: Magnum round insert (45ms sweep 1900 -> 3200 Hz + +45ms click 3650 + 5900 Hz, 24ms decay)
  window.playMagnumRoundInsert = function () {
    const ab = _getSfxCtxAndBus();
    if (!ab) return false;
    const t0 = ab.ctx.currentTime + 0.002;
    _noiseBurst(ab.ctx, ab.bus, t0, 0.045, 1900, 3200, 0.18, 2.8);
    _tonePing(ab.ctx, ab.bus, t0 + 0.045, 3650, 0.024, 0.16, "sine");
    _tonePing(ab.ctx, ab.bus, t0 + 0.045, 5900, 0.024, 0.10, "triangle");
    return true;
  };

  // v0.2.30 BETA: Pre-fetch/decode magnum_cylinder_spin.mp3 into Web Audio AudioBuffer + mobile tap unlock
  function _ensureMagnumSpinBuf() {
    if (window._jchMagnumSpinBuf) return;
    const ctx = (typeof ensureAudioContext === "function") ? ensureAudioContext() : (window.audioCtx || null);
    if (!ctx || !ctx.decodeAudioData || typeof window.jchFetchAndDecodeAudio !== "function") return;
    const uri = (window.JCH_AUDIO && window.JCH_AUDIO.magnum_cylinder_spin) || "assets/magnum_cylinder_spin.mp3";
    window.jchFetchAndDecodeAudio(uri, ctx, function (decoded) {
      if (decoded) {
        window._jchMagnumSpinBuf = decoded;
        window._jchAudioBuffers = window._jchAudioBuffers || {};
        window._jchAudioBuffers.MAGNUM_CYLINDER_SPIN_B64 = decoded;
      }
    }, function () {});
  }
  document.addEventListener("pointerdown", _ensureMagnumSpinBuf, { once: true, passive: true });
  document.addEventListener("touchstart", _ensureMagnumSpinBuf, { once: true, passive: true });
  try { _ensureMagnumSpinBuf(); } catch (_) {}

  window.unlockMagnumSpinAudio = function () {
    _ensureMagnumSpinBuf();
    const spinRel = "assets/magnum_cylinder_spin.mp3";
    const resolved = (typeof window.resolveAssetUrl === "function") ? window.resolveAssetUrl(spinRel) : spinRel;
    const ab = _getSfxCtxAndBus();
    if (ab && ab.ctx && ab.ctx.state === "suspended" && typeof ab.ctx.resume === "function") {
      try { ab.ctx.resume().catch(() => {}); } catch (_) {}
    }
    try {
      let el = window._jchMagnumSpinEl;
      if (!el || el.src !== resolved) {
        el = new Audio(resolved);
        el.preload = "auto";
        window._jchMagnumSpinEl = el;
      }
      el.muted = true;
      const p = el.play();
      if (p && typeof p.then === "function") {
        p.then(() => { try { el.pause(); el.currentTime = 0; el.muted = false; } catch (_) {} }).catch(() => { try { el.muted = false; } catch (_) {} });
      } else {
        try { el.pause(); el.currentTime = 0; el.muted = false; } catch (_) {}
      }
      return true;
    } catch (_) { return false; }
  };

  // v0.2.30 BETA: Stop any active Magnum cylinder spin clip cleanly so it never bleeds past reload or across weapons
  window.stopMagnumCylinderSpin = function () {
    if (window._jchMagnumSpinTimer) { clearTimeout(window._jchMagnumSpinTimer); window._jchMagnumSpinTimer = null; }
    if (window._jchMagnumSpinSrc) {
      try { window._jchMagnumSpinSrc.stop(0); } catch (_) {}
      window._jchMagnumSpinSrc = null;
    }
    if (window._jchMagnumSpinEl) {
      try { window._jchMagnumSpinEl.pause(); window._jchMagnumSpinEl.currentTime = 0; } catch (_) {}
    }
  };

  // v0.2.30 BETA: Exclusive assets/magnum_cylinder_spin.mp3 (gain >= 0.90, synced duration, zero synth fallback)
  window.playMagnumCylinderSpin = function (clicks, durationMs) {
    const prefs = window.audioPrefs || null;
    if (prefs && prefs.sfx === false) return false;
    window.stopMagnumCylinderSpin();
    const masterPct = (prefs && Number.isFinite(Number(prefs.volume))) ? Number(prefs.volume) : 100;
    const gunMult = (typeof window.getGunFxVolume === "function") ? window.getGunFxVolume("COUGAR MAGNUM") : 1.0;
    const gainVal = Math.max(0.90, Math.min(1.5, (masterPct / 100) * gunMult));
    const spinRel = "assets/magnum_cylinder_spin.mp3";
    const resolved = (typeof window.resolveAssetUrl === "function") ? window.resolveAssetUrl(spinRel) : spinRel;
    const _dur = (typeof durationMs === "number" && durationMs > 40) ? durationMs : 760;
    const _rate = Math.max(0.85, Math.min(1.45, 760 / _dur));
    const ab = _getSfxCtxAndBus();
    if (ab && ab.ctx && ab.ctx.state === "suspended" && typeof ab.ctx.resume === "function") {
      try { ab.ctx.resume().catch(() => {}); } catch (_) {}
    }
    const spinBuf = window._jchMagnumSpinBuf || (window._jchAudioBuffers && window._jchAudioBuffers.MAGNUM_CYLINDER_SPIN_B64) || null;
    if (ab && ab.ctx && ab.ctx.state === "running" && spinBuf) {
      try {
        const src = ab.ctx.createBufferSource();
        src.buffer = spinBuf;
        src.playbackRate.value = _rate;
        const g = ab.ctx.createGain();
        g.gain.value = gainVal;
        src.connect(g);
        g.connect(ab.bus || ab.ctx.destination);
        const nowT = ab.ctx.currentTime;
        src.start(nowT);
        try { src.stop(nowT + _dur / 1000); } catch (_) {}
        window._jchMagnumSpinSrc = src;
        window._jchMagnumSpinTimer = setTimeout(() => { window._jchMagnumSpinSrc = null; window._jchMagnumSpinTimer = null; }, _dur + 20);
        return true;
      } catch (_) {}
    }
    try {
      let el = window._jchMagnumSpinEl;
      if (!el || el.src !== resolved) {
        el = new Audio(resolved);
        el.preload = "auto";
        window._jchMagnumSpinEl = el;
      }
      el.currentTime = 0;
      el.playbackRate = _rate;
      el.volume = Math.min(1.0, gainVal);
      const p = el.play();
      if (p && typeof p.catch === "function") p.catch(() => {});
      window._jchMagnumSpinTimer = setTimeout(() => { window.stopMagnumCylinderSpin(); }, _dur);
      return true;
    } catch (_) { return false; }
  };
})();

// v0.2.30 BETA BUG 9: Eager buffer pre-decode on startup
try { if (typeof _ensureKlobbBuf === "function") _ensureKlobbBuf(); } catch (_) {}
try { if (typeof _ensureCougarBuf === "function") _ensureCougarBuf(); } catch (_) {}
try { if (typeof _ensureOutOfAmmoBuf === "function") _ensureOutOfAmmoBuf(); } catch (_) {}


/* === v0.2.30 BETA: Extracted GUN_RELOAD_B64 (from app.js) === */
window.JCH_AUDIO = window.JCH_AUDIO || {};
window.JCH_AUDIO.GUN_RELOAD_B64 = "assets/audio/gun_reload.mp3";
window.GUN_RELOAD_B64 = window.JCH_AUDIO.GUN_RELOAD_B64;


/* === v0.2.30 BETA: Static Audio Fetch/Decode Helper (replaces inline base64) === */
window.jchLoadAudioBuf = function (url, ctx) {
  if (!url || !ctx || typeof window.jchFetchAndDecodeAudio !== "function") return Promise.resolve(null);
  return new Promise(function (resolve) {
    window.jchFetchAndDecodeAudio(url, ctx,
      function (buf) { resolve(buf); },
      function () { resolve(null); }
    );
  });
};
window.jchPlayAudioUrlFallback = function (url, vol) {
  try {
    if (typeof Audio !== "function") return null;
    const a = new Audio(url);
    a.volume = Math.max(0, Math.min(1, Number(vol) || 0.85));
    a.play().catch(function () {});
    return a;
  } catch (_) { return null; }
};

// v0.2.30 BETA Part B: Synchronous boot audio unlock & 4-step boot beep (works before jarvis_command_hub_audio_v1 toggle)
window.unlockBootAudio = function () {
  try {
    const ctx = (typeof ensureAudioContext === "function") ? ensureAudioContext() : (window.audioCtx || null);
    if (ctx && ctx.state === "suspended" && typeof ctx.resume === "function") {
      try { ctx.resume(); } catch (_) {}
    }
    if (typeof window._jchPreloadAudioEl === "function") {
      window._jchPreloadAudioEl("assets/audio/gun_equip_intro.mp3");
      window._jchPreloadAudioEl("assets/audio/watch_chime_back.mp3");
      window._jchPreloadAudioEl("assets/audio/keyboard_tapping.mp3");
    }
  } catch (_) {}
};

window.playBootStepBeep = function (stepIdx) {
  try {
    const ctx = (typeof ensureAudioContext === "function") ? ensureAudioContext() : (window.audioCtx || null);
    if (!ctx) return;
    if (ctx.state === "suspended" && typeof ctx.resume === "function") {
      try { ctx.resume(); } catch (_) {}
    }
    const bus = (typeof sfxBus !== "undefined" && sfxBus) ? sfxBus : ctx.destination;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const fStart = 1480 + ((stepIdx || 0) % 4) * 35;
    osc.type = "sine";
    osc.frequency.setValueAtTime(fStart, now);
    osc.frequency.exponentialRampToValueAtTime(fStart + 280, now + 0.048);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.155, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);
    osc.connect(g);
    g.connect(bus);
    osc.start(now);
    osc.stop(now + 0.075);
  } catch (_) {}
};



// v0.2.30 BETA: Semantic UI audio dispatcher (strict theme isolation via JCH_THEME_PROFILES)
window.playUiEvent = function (eventKind) {
  try {
    const mode = (typeof document !== "undefined" && document.body && document.body.classList.contains("theme-007")) ? "007" : "jarvis";
    const profiles = window.JCH_THEME_PROFILES || {};
    const prof = profiles[mode] || profiles.jarvis || { select: "open", tab: "tab", back: "close", uplink: "tick" };
    const action = prof[eventKind] || prof.select;
    if (action === "watch_chime") {
      if (typeof window.playWatchChimeBack === "function") window.playWatchChimeBack();
    } else if (action === "keyboard_tapping") {
      if (typeof window.playKeyboardTapping === "function") window.playKeyboardTapping();
      else if (typeof window.playSfx === "function") window.playSfx("tick");
    } else if (action === "weapon") {
      if (typeof window.playEquippedWeaponShot === "function") window.playEquippedWeaponShot();
      else if (typeof window.playActiveQwatchGunshot === "function") window.playActiveQwatchGunshot();
      else if (typeof window.playWatchChimeBack === "function") window.playWatchChimeBack();
    } else if (typeof window.playSfx === "function") {
      window.playSfx(action);
    }
  } catch (_) {}
};


// v0.2.30 BETA: Theme-specific deploy alert ringtones (AudioBuffer + <audio> fallback)
window.playDeployUpdateAlert = function (themeMode) {
  try {
    const mode = themeMode === "007" ? "007" : (themeMode === "jarvis" ? "jarvis" : ((typeof document !== "undefined" && document.body && document.body.classList.contains("theme-007")) ? "007" : "jarvis"));
    const key = mode === "007" ? "deploy_alert_007" : "deploy_alert_jarvis";
    const url = (window.JCH_AUDIO && window.JCH_AUDIO[key]) || ("assets/audio/" + key + ".mp3");
    const cachedBuf = mode === "007" ? window._jchDeployAlert007Buf : window._jchDeployAlertJarvisBuf;
    const ctx = (typeof ensureAudioContext === "function") ? ensureAudioContext() : (window.audioCtx || null);
    if (ctx && cachedBuf) {
      if (ctx.state === "suspended" && typeof ctx.resume === "function") { try { ctx.resume(); } catch (_) {} }
      const src = ctx.createBufferSource();
      src.buffer = cachedBuf;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.88, ctx.currentTime);
      const bus = (typeof sfxBus !== "undefined" && sfxBus) ? sfxBus : ctx.destination;
      src.connect(g); g.connect(bus);
      src.start(ctx.currentTime);
      return true;
    }
    if (typeof window.jchPlayAudioUrlFallback === "function") {
      window.jchPlayAudioUrlFallback(url, 0.88);
      return true;
    }
  } catch (_) {}
  return false;
};
