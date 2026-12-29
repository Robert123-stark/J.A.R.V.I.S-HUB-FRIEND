/* J.A.R.V.I.S. Command Hub v0.2.30 BETA — Q-Watch Interactive UI, Pause Menu, Weapon Firing/Reload & 6-Tile Swap */

// 1. Core-bridged Q-Watch Screen Controller, Gun HUD/Firing/Reload & 5-Page Pause Menu
window._jchAttachQwatchCore = function (_q) {
  "use strict";
  const get = _q.get;
  const set = _q.set;
  const escapeHTML = _q.escapeHTML;
  const showToast = _q.showToast;
  const openDetail = _q.openDetail;
  const ensureAudioContext = _q.ensureAudioContext;
  const playSfx = _q.playSfx;
  const playGunReload = _q.playGunReload;
  const playPp7Shot = _q.playPp7Shot;
  const playAkFireShot = _q.playAkFireShot;
  const playWatchStaticBurst = _q.playWatchStaticBurst;
  const playWatchStaticFull = _q.playWatchStaticFull;
  const renderPp73D = function () { return _q.renderPp73D(); };
  const renderOverviewDeck = function () { return (typeof _q.renderOverviewDeck === "function") ? _q.renderOverviewDeck() : undefined; };
  const applyHubThemeVisuals = _q.applyHubThemeVisuals;
  const applyCrtSetting = _q.applyCrtSetting;
  const saveJSON = _q.saveJSON;
  const STORAGE_KEY_AUDIO = _q.STORAGE_KEY_AUDIO;
  const STORAGE_KEY_CRT = _q.STORAGE_KEY_CRT;
  const openItems = _q.openItems;
  const deadlines = _q.deadlines;
  const readyApps = _q.readyApps;
  const GUN_SPECS = _q.GUN_SPECS;
  const AMMO_SVGS = _q.AMMO_SVGS;

  // Live bridged references to core mutable state
  let activeGunIdx = get.activeGunIdx();
  let pp7Yaw = get.pp7Yaw();
  let pp7Vel = get.pp7Vel();
  let pp7Recoil = get.pp7Recoil();
  let pp7AmmoMag = get.pp7AmmoMag();
  let pp7AmmoRes = get.pp7AmmoRes();
  let pp7Dragging = (typeof get.pp7Dragging === "function") ? get.pp7Dragging() : false;
  let pp7LastX = (typeof get.pp7LastX === "function") ? get.pp7LastX() : 0;
  let pp7Dragged = false;
  const pp7Cfg = get.pp7Cfg();
  const audioPrefs = get.audioPrefs();
  // hubThemeMode read dynamically via get.hubThemeMode()
  // crtEnabled read dynamically via get.crtEnabled()

  function _pullState() {
    activeGunIdx = get.activeGunIdx();
    pp7Yaw = get.pp7Yaw();
    pp7Vel = get.pp7Vel();
    pp7Recoil = get.pp7Recoil();
    pp7AmmoMag = get.pp7AmmoMag();
    pp7AmmoRes = get.pp7AmmoRes();
    if (typeof get.pp7Dragging === "function") pp7Dragging = get.pp7Dragging();
    if (typeof get.pp7LastX === "function") pp7LastX = get.pp7LastX();
  }
  function _pushState(syncOrient) {
    set.activeGunIdx(activeGunIdx);
    if (syncOrient === true) {
      set.pp7Yaw(pp7Yaw);
      set.pp7Vel(pp7Vel);
    }
    set.pp7Recoil(pp7Recoil);
    window.pp7Recoil = pp7Recoil;
    set.pp7AmmoMag(pp7AmmoMag);
    set.pp7AmmoRes(pp7AmmoRes);
    if (typeof set.pp7Dragging === "function") set.pp7Dragging(pp7Dragging);
    if (typeof set.pp7LastX === "function") set.pp7LastX(pp7LastX);
  }

  // v0.2.30 BETA: Single-source-of-truth 12 o'clock TDC chamber slot helper & CCW reload plan builder
  const _CYL_STEP_60 = Math.PI / 3;
  function getTdcChamberSlot(angle) {
    const a = (typeof angle === "number" && Number.isFinite(angle)) ? angle : 0;
    let bestSlot = 3, bestY = Infinity;
    for (let si = 0; si < 6; si++) {
      const sy = Math.cos((si / 6) * Math.PI * 2 + a);
      if (sy < bestY) { bestY = sy; bestSlot = si; }
    }
    return bestSlot;
  }
  window.getTdcChamberSlot = getTdcChamberSlot;

  function _buildTdcReloadPlan(chambers, baseAngle) {
    const plan = [];
    const startA = (typeof baseAngle === "number" && Number.isFinite(baseAngle)) ? baseAngle : 0;
    const seen = new Set();
    for (let step = 0; step < 6; step++) {
      const testA = startA + step * _CYL_STEP_60;
      const tdcSlot = getTdcChamberSlot(testA);
      if (chambers[tdcSlot] !== true && !seen.has(tdcSlot)) {
        seen.add(tdcSlot);
        plan.push({ slot: tdcSlot, angle: testA });
      }
    }
    return plan;
  }

  // v0.2.30 BETA: Single-source-of-truth bolt-cycle lockout helper
  window.isWeaponBoltCycling = function () {
    return Date.now() < (window._jchBoltCycleUntil || 0);
  };
  // v0.2.30 BETA: Single source of truth automatic reload inside open menus/sub-menus when mag <= 0
  window._jchAutoReloadTm = null;
  window.isAnyMenuOpen = function () {
    return !!(document.querySelector("#detailModal.open, #settingsModal.open, .settings-subpage.open, #qwPauseOverlay.open, .qw-subpage.open, #weaponSettingsOverlay.open"));
  };
  window.maybeAutoReloadInMenu = function (delayMs) {
    const g = GUN_SPECS[activeGunIdx];
    if (!g || g.infinite || g.mag > 0) return false;
    if (!window.isAnyMenuOpen()) return false;
    if ((typeof window.isWeaponReloading === "function" && window.isWeaponReloading()) || window.isWeaponBoltCycling()) return false;
    if (window._jchAutoReloadTm) return false;
    window._jchAutoReloadTm = setTimeout(function () {
      window._jchAutoReloadTm = null;
      const cur = GUN_SPECS[activeGunIdx];
      if (!cur || cur.infinite || cur.mag > 0 || !window.isAnyMenuOpen()) return;
      if ((typeof window.isWeaponReloading === "function" && window.isWeaponReloading()) || window.isWeaponBoltCycling()) return;
      if (typeof window.reloadActiveQwatchGun === "function") window.reloadActiveQwatchGun();
    }, typeof delayMs === "number" ? delayMs : 380);
    return true;
  };

  // v0.0.24: Multi-screen Q-Watch controller (0=Weapons, 1=Mission Status, 2=Comms/Clock)
  let _qwScreenIdx = 0;
  window.qwActiveScreen = 0;
  const _QW_SCREENS = ["MAIN STATUS", "CONTROL STYLES", "Q WATCH SETTINGS"];
  function syncQwScreenData() {
    const tEl = document.getElementById("qwScrTasks");
    const dEl = document.getElementById("qwScrDeadlines");
    const iEl = document.getElementById("qwScrInbox");
    const gEl = document.getElementById("qwScrGun");
    const nEl = document.getElementById("qwScrNextDue");
    const cEl = document.getElementById("qwScrClock");
    const dtEl = document.getElementById("qwScrDate");
    const stEl = document.getElementById("qwScrStatus");
    if (tEl && typeof openItems !== "undefined") tEl.textContent = String(openItems.filter(i => !i.done).length);
    if (dEl) {
      const dl = (typeof deadlinesList !== "undefined" && Array.isArray(deadlinesList)) ? deadlinesList.length : ((typeof deadlines !== "undefined" && Array.isArray(deadlines)) ? deadlines.length : 0);
      dEl.textContent = String(dl);
    }
    if (iEl) {
      const inb = (typeof gmailItems !== "undefined" && Array.isArray(gmailItems)) ? gmailItems.length : (document.querySelectorAll(".email-item, .inbox-item").length || 0);
      iEl.textContent = String(inb);
    }
    if (gEl) gEl.textContent = window._jchActiveGunShort || "PP7";
    if (nEl) {
      const openList = (typeof openItems !== "undefined") ? openItems.filter(i => !i.done) : [];
      nEl.textContent = openList.length ? ("NEXT: " + (openList[0].title || openList[0].text || "ACTIVE").slice(0, 20).toUpperCase()) : "ALL OBJECTIVES CLEAR";
    }
    const now = new Date();
    if (cEl) cEl.textContent = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    if (dtEl) dtEl.textContent = now.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" }).toUpperCase();
    if (stEl) {
      const gunName = window._jchActiveGunTitle || "PP7 (SILENCED)";
      stEl.textContent = "ARMED: " + gunName;
    }
  }
  window.setQwatchScreen = function (idx) {
    _qwScreenIdx = (idx + _QW_SCREENS.length) % _QW_SCREENS.length;
    const w = document.getElementById("qwatchInteractiveWrap");
    if (w) w.setAttribute("data-qw-screen", String(_qwScreenIdx));
    window.qwActiveScreen = _qwScreenIdx;
    const dots = document.querySelectorAll("#qwScrDots i");
    dots.forEach((d, i) => d.classList.toggle("active", i === _qwScreenIdx));
    syncQwScreenData();
      if (_qwScreenIdx === 1 && typeof window.renderQwPage3 === "function") window.renderQwPage3();
      if (_qwScreenIdx === 2 && typeof window.renderQwPage4 === "function") window.renderQwPage4();
    if (typeof window.playWatchChimeBack === "function") window.playWatchChimeBack(); else if (typeof window.playWatchChime === "function") window.playWatchChime();
    if (typeof showToast === "function") showToast("Q-WATCH: " + _QW_SCREENS[_qwScreenIdx]);
  };
  setInterval(() => { if (_qwScreenIdx === 2 || _qwScreenIdx === 1) syncQwScreenData(); }, 1000);

  const qwWrap18 = document.getElementById("qwatchInteractiveWrap");
  if (qwWrap18) {
    qwWrap18.setAttribute("data-qw-screen", "0");
    let _gStartX = 0, _gStartY = 0;
    let _gSwipedGun = 0;
    let _gEdgeZone = false;
    let _gOnGunLabel = false;
    let _gScreenSwiped = 0;

    qwWrap18.addEventListener("click", (e) => { if (e.target && e.target.closest && e.target.closest(".qw-ammo-readout")) return; e.stopPropagation(); e.preventDefault(); }, true);
    qwWrap18.addEventListener("pointerdown", (e) => {
      if (e.target && e.target.closest && e.target.closest(".qw-ammo-readout")) return;
      const _isUiCtrl = !!(_qwScreenIdx !== 0 && e.target && e.target.closest && e.target.closest("input, button"));
      if (!_isUiCtrl) {
        if (e.cancelable) e.preventDefault();
        try { if (window.getSelection) window.getSelection().removeAllRanges(); } catch (_) {}
      }
      e.stopPropagation();
      const rect = qwWrap18.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const R = Math.max(1, rect.width / 2);
      const distRatio = Math.hypot(e.clientX - cx, e.clientY - cy) / R;

      _gOnGunLabel = (_qwScreenIdx === 0) && !!(e.target && e.target.closest && (e.target.closest("#qwGunLabel") || e.target.closest("#qwWeaponMenuMini")));
      _gEdgeZone = !_gOnGunLabel && (distRatio >= 0.56 || Math.abs(e.clientX - cx) >= R * 0.52);

      _pullState();
      pp7Dragging = true;
      pp7Dragged = false;
      _gSwipedGun = 0;
      _gScreenSwiped = 0;
      _gStartX = e.clientX;
      _gStartY = e.clientY;
      pp7LastX = e.clientX;
      pp7Vel = 0;
      _pushState(true);
      // Item 4: Full-auto hold-to-fire ONLY for auto weapons (KF7 SOVIET) after 220ms stationary hold
      if (typeof window.stopQwatchAutoFire === "function") window.stopQwatchAutoFire();
      if (_qwScreenIdx === 0 && !_gOnGunLabel && !_gEdgeZone && !!window._jchActiveGunAuto) {
        window._jchAutoHoldTm = setTimeout(() => {
          window._jchAutoHoldTm = null;
          if (!pp7Dragging || pp7Dragged || _qwScreenIdx !== 0 || !window._jchActiveGunAuto) return;
          pp7Dragged = true; // suppress duplicate single-tap shot on pointerup
          if (typeof window.fireActiveQwatchGun === "function") window.fireActiveQwatchGun();
          window._jchAutoFireIv = setInterval(() => {
            if (!pp7Dragging || _qwScreenIdx !== 0 || !window._jchActiveGunAuto) {
              if (typeof window.stopQwatchAutoFire === "function") window.stopQwatchAutoFire();
              return;
            }
            if (typeof window.fireActiveQwatchGun === "function") window.fireActiveQwatchGun();
          }, 105);
        }, 220);
      }
    }, true);

    qwWrap18.addEventListener("pointermove", (e) => {
      if (!pp7Dragging) return;
      const _tdx = e.clientX - _gStartX;
      const _tdy = e.clientY - _gStartY;
      // Item 8: Allow smooth vertical page scrolling when dragging vertically outside #qwGunLabel
      if (!_gOnGunLabel && Math.abs(_tdy) > Math.abs(_tdx) * 1.4 && Math.abs(_tdy) > 18) return;
      e.stopPropagation();
      e.preventDefault();
      const totalDx = e.clientX - _gStartX;
      const totalDy = e.clientY - _gStartY;

      if (_gOnGunLabel) {
        if (Math.abs(totalDy) > 18 && Math.abs(totalDy) > Math.abs(totalDx) * 1.05) {
          _gSwipedGun = totalDy > 0 ? 1 : -1;
          pp7Dragged = true;
        }
        return;
      }

      if (_qwScreenIdx !== 0 || _gEdgeZone) {
        if (Math.abs(totalDx) > 34 && Math.abs(totalDx) > Math.abs(totalDy) * 1.25) {
          _gScreenSwiped = totalDx < 0 ? 1 : -1;
          pp7Dragged = true;
        }
        pp7LastX = e.clientX;
        _pushState();
        return;
      }

      if (_qwScreenIdx === 0 && Math.abs(totalDx) > 8) {
        if (typeof window.stopQwatchAutoFire === "function") window.stopQwatchAutoFire();
        pp7Dragged = true;
        const dx = e.clientX - pp7LastX;
        pp7Yaw += dx * 0.022;
        pp7Vel = dx * 0.35;
      }
      pp7LastX = e.clientX;
      _pushState(pp7Dragged);
    }, true);

    const endDrag = (e) => {
      if (typeof window.stopQwatchAutoFire === "function") window.stopQwatchAutoFire();
      if (e) e.stopPropagation();
      if (!pp7Dragging) return;
      pp7Dragging = false;
      _pushState();

      if (_gSwipedGun) {
        const dir = _gSwipedGun;
        _gSwipedGun = 0;
        if (typeof window.switchQwatchGun === "function") window.switchQwatchGun(dir);
        return;
      }
      if (_gScreenSwiped) {
        const dir = _gScreenSwiped;
        _gScreenSwiped = 0;
        window.setQwatchScreen(_qwScreenIdx + dir);
        return;
      }
      if (!pp7Dragged && _qwScreenIdx === 0 && !_gOnGunLabel) {
        if (typeof window.fireActiveQwatchGun === "function") window.fireActiveQwatchGun();
      }
    };
    qwWrap18.addEventListener("pointerup", (e) => { if (e.target && e.target.closest && e.target.closest(".qw-ammo-readout")) return; endDrag(e); }, true);
    qwWrap18.addEventListener("touchstart", (e) => {
      const _onCanvasOrLbl = !!(e.target && e.target.closest && (e.target.closest("canvas") || e.target.closest("#qwGunLabel")));
      const _onUiCtrl = !!(_qwScreenIdx !== 0 && e.target && e.target.closest && e.target.closest("input, button"));
      if (_onCanvasOrLbl && !_onUiCtrl && e.cancelable) e.preventDefault();
    }, { passive: false });
    qwWrap18.addEventListener("contextmenu", (e) => { e.preventDefault(); e.stopPropagation(); });
    qwWrap18.addEventListener("pointercancel", () => {
      if (typeof window.stopQwatchAutoFire === "function") window.stopQwatchAutoFire();
      pp7Dragging = false; _gSwipedGun = 0; _gScreenSwiped = 0; _gEdgeZone = false; _gOnGunLabel = false; _pushState();
    }, true);
  }

  // Restore PP7 gunshot sound on ALL in-app clicks in 007 Theme (except ENGAGE Q-WATCH boot button!)


  // Deduplicate repeated tiles in bottom Command Modules deck when 007 upper watch tiles already show them!

  if (typeof window.renderOverviewDeck === "function") window.renderOverviewDeck();

  // Dynamic badges on rich 007 side tiles
  const _qwTB = document.getElementById("qwTaskBadge");
  if (_qwTB) _qwTB.textContent = openItems.filter(i => !i.done).length + " Open";
  const _qwCB = document.getElementById("qwContactsBadge");
  if (_qwCB && typeof contactsList !== "undefined") _qwCB.textContent = contactsList.length + " Contacts";


  // ══ v0.0.19 Gun Reload SFX (base64-embedded from Gun reload.m4a) ══
  const GUN_RELOAD_B64 = (window.JCH_AUDIO && window.JCH_AUDIO.GUN_RELOAD_B64) || window.GUN_RELOAD_B64;
  // v0.2.30 BETA Section 6: Centralized reload timer registry + eager pre-decode
  window._jchReloadTimers = [];
  function _schedReloadTimer(fn, ms) {
    const id = setTimeout(fn, ms);
    window._jchReloadTimers.push(id);
    return id;
  }
  window.clearWeaponReloadTimers = function () {
    if (Array.isArray(window._jchReloadTimers)) {
      window._jchReloadTimers.forEach(id => { try { clearTimeout(id); } catch (_) {} });
      window._jchReloadTimers.length = 0;
    }
    window._jchMagnumReloadState = null;
    window._jchShotgunReloadState = null;
    window._jchGrenadeReloadState = null;
    window._jchRocketReloadState = null;
    window._jchKf7ReloadState = null;
    window._jchPistolReloadState = null;
    window._jchP90ReloadState = null;
    window._jchSniperReloadState = null;
    window._jchSmgReloadState = null;
  };


  function syncWeaponMetaGlobals() {
    const g = GUN_SPECS[activeGunIdx];
    window._jchActiveGunIdx = activeGunIdx;
    window._jchActiveGunShort = g.short;
    window._jchActiveGunTitle = g.title;
    window._jchActiveGunAuto = !!g.isAuto;
    window._jchActiveGunSfx = g.sfx;
    window._jchWeaponCycleUntil = 0;
  }

  // v0.2.30 BETA Section 7: Dead renderWeaponMenuMini() removed


  function syncGunHud() {
    syncWeaponMetaGlobals();
    const g = GUN_SPECS[activeGunIdx];
    const lbl = document.getElementById("qwGunLabel");
    const mEl = document.getElementById("qwAmmoMag");
    const rEl = document.getElementById("qwAmmoRes");
    const bEl = document.getElementById("qwBulletIcon");
    if (lbl) lbl.innerHTML = g.nameHtml;
    if (mEl) mEl.textContent = g.infinite ? "∞" : String(g.mag);
    if (rEl) rEl.textContent = g.infinite ? "" : String(g.res);
    if (bEl) {
      bEl.className = "qw-bullet-icon " + g.ammoType;
      if (bEl.dataset.cartridge !== g.ammoType) {
        bEl.innerHTML = AMMO_SVGS[g.ammoType] || AMMO_SVGS.pistol;
        bEl.dataset.cartridge = g.ammoType;
      }
    }
    if (window._jchLastRenderedGunIdx !== activeGunIdx) { window._jchLastRenderedGunIdx = activeGunIdx;  }
  }
  window.syncGunHud = syncGunHud;

  syncGunHud();
  if (typeof syncQwScreenData === "function") syncQwScreenData();

  window.setQwatchGunIndex = function (idx) {
    window._jchEquippedGadget = null;
    if (typeof window.clearWeaponReloadTimers === "function") window.clearWeaponReloadTimers();
    if (typeof window._jchMagnumCylAngle === "number") window._jchMagnumCylAngle = Math.round(window._jchMagnumCylAngle / (Math.PI / 3)) * (Math.PI / 3);
    if (typeof window._jchGrenadeDrumAngle === "number") window._jchGrenadeDrumAngle = Math.round(window._jchGrenadeDrumAngle / (Math.PI / 3)) * (Math.PI / 3);
    activeGunIdx = ((idx % GUN_SPECS.length) + GUN_SPECS.length) % GUN_SPECS.length;
    window._jchBarrelHeatUntil = 0;
    window._jchLastSmokeEmit = 0;
    window._jchRecentShotTimes = [];
    window._jchWeaponCycleUntil = 0;
    window._jchMuzzleFlashUntil = 0;
    if (typeof pp7Recoil !== "undefined") pp7Recoil = 0;
    if (typeof window.stopMagnumCylinderSpin === "function") { try { window.stopMagnumCylinderSpin(); } catch (_) {} }
    if (typeof window.clearWeaponVfx === "function") { try { window.clearWeaponVfx(); } catch (_) {} }
    syncGunHud();
    if (typeof syncQwScreenData === "function") syncQwScreenData();
    if (typeof renderPp73D === "function") renderPp73D();
    if (typeof window.playGunEquipIntro === "function") window.playGunEquipIntro();
    if (typeof showToast === "function") showToast("WEAPON: " + GUN_SPECS[activeGunIdx].title);
  
    _pushState();
    if (typeof window.renderQwPage2 === "function") window.renderQwPage2();
  };

  window.switchQwatchGun = function (dir) {
    const step = dir === -1 ? -1 : 1;
    window.setQwatchGunIndex(activeGunIdx + step);
  };

  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-select-gun]");
    if (!b) return;
    e.stopPropagation();
    window.setQwatchGunIndex(Number(b.dataset.selectGun));
  }, true);

  // Unified fire + reliable reload on empty with 660ms lockout for ALL 13 weapons
  window._jchReloadUntil = 0;
  window._jchAutoFireIv = null;
  window._jchAutoHoldTm = null;
  window.stopQwatchAutoFire = function () {
    if (window._jchAutoHoldTm) { clearTimeout(window._jchAutoHoldTm); window._jchAutoHoldTm = null; }
    if (window._jchAutoFireIv) { clearInterval(window._jchAutoFireIv); window._jchAutoFireIv = null; }
  };
  // v0.2.30 BETA: Unified post-magazine two-stage deadbolt pull & release (180ms pull -> 50ms hold -> 120ms slam)
  function _schedAutoDeadboltCycle(pullStartMs, totalMaxMs) {
    _schedReloadTimer(() => {
      window._jchReloadDeadbolt = { start: Date.now(), pullMs: 180, holdMs: 50, slamMs: 120 };
      if (typeof window.playGunReload === "function") { try { window.playGunReload(); } catch (_) {} }
    }, pullStartMs);
    _schedReloadTimer(() => {
      if (typeof playSfx === "function") { try { playSfx("tick"); } catch (_) {} }
    }, pullStartMs + 230);
    _schedReloadTimer(() => {
      window._jchReloadDeadbolt = null;
    }, Math.max(totalMaxMs, pullStartMs + 370));
  }

  window.reloadActiveQwatchGun = function () {
    if (Date.now() < (window._jchReloadUntil || 0) || !!window.pp7Reloading) return false;
    const g = GUN_SPECS[activeGunIdx];
    if (!g || g.infinite || g.mag === g.magMax) return false;
    const prevMagCount = g.mag;
    const firedCount = Math.max(1, Math.min(6, g.magMax - g.mag));
    const now = Date.now();
    g._awaitingReload = false;
    if (typeof window.clearWeaponReloadTimers === "function") window.clearWeaponReloadTimers();
    window._jchSlideRecoilStart = 0;
    // v0.2.30 BETA Item 5: Reserve depletion deferred to exact round/magazine seat moment
    const _isSingleLoader = /COUGAR|SHOTGUN|GRENADE|ROCKET/.test(String(g.title || "").toUpperCase());
    if (!_isSingleLoader && g.res <= 0 && g.mag <= 0) {
      g.res = g.resMax;
    } else if (_isSingleLoader && g.res <= 0) {
      g.res = g.resMax;
    }
    pp7AmmoMag = g.mag;
    pp7AmmoRes = g.res;
    syncGunHud();
    if (typeof window.stopQwatchAutoFire === "function") window.stopQwatchAutoFire();
    const gTitle = String(g.title || "").replace(/<[^>]+>/g, " ").toUpperCase();
    if (gTitle.indexOf("COUGAR") !== -1) {
      // v0.2.30 BETA: Deterministic 12 o'clock TDC firing-pin-aligned Cougar Magnum reload
      if (!Array.isArray(g.loadedChambers) || g.loadedChambers.length !== 6) {
        g.loadedChambers = Array.from({ length: 6 }, (_, i) => i < g.mag);
      }
      const _baseMgA = window._jchMagnumCylAngle || 0;
      const _mgPlan = _buildTdcReloadPlan(g.loadedChambers, _baseMgA);
      if (_mgPlan.length === 0) {
        const _fallbackSlot = getTdcChamberSlot(_baseMgA);
        _mgPlan.push({ slot: _fallbackSlot, angle: _baseMgA });
      }
      const _mgFiredSlots = _mgPlan.map(p => p.slot);
      const _mgCount = _mgPlan.length;
      const _mgEndAngle = _mgPlan[_mgCount - 1].angle;
      const totalMs = 650 + 600 + _mgCount * 780 + 480 + 760;
      if (typeof window.unlockMagnumSpinAudio === "function") { try { window.unlockMagnumSpinAudio(); } catch (_) {} }
      window._jchMagnumReloadState = { start: now, firedCount: _mgCount, firedSlots: _mgFiredSlots.slice(), plan: _mgPlan, totalMs: totalMs, baseAngle: _baseMgA, endAngle: _mgEndAngle };
      window._jchWeaponCycleUntil = now + totalMs;
      window._jchReloadUntil = now + totalMs;
      if (typeof playSfx === "function") { try { playSfx("tick"); } catch (_) {} }
      _schedReloadTimer(() => {
        if (typeof playSfx === "function") { try { playSfx("uncheck"); } catch (_) {} }
        if (Array.isArray(g.loadedChambers)) {
          _mgFiredSlots.forEach((si) => { g.loadedChambers[si] = false; });
        }
        if (typeof window.ejectGunCasing === "function") {
          try { window.ejectGunCasing("COUGAR MAGNUM", { forceReloadCasing: true, count: _mgCount, firedSlots: _mgFiredSlots.slice() }); } catch (_) {}
        }
      }, 720);
      for (let k = 0; k < _mgCount; k++) {
        const _stepAngle = _mgPlan[k].angle;
        _schedReloadTimer(() => {
          if (typeof window.playMagnumRoundInsert === "function") { try { window.playMagnumRoundInsert(); } catch (_) {} }
          if (Array.isArray(g.loadedChambers)) {
            g.loadedChambers[getTdcChamberSlot(_stepAngle)] = true;
          }
          if (g.res > 0 && g.mag < g.magMax) { g.res -= 1; g.mag += 1; pp7AmmoMag = g.mag; pp7AmmoRes = g.res; if (typeof window.syncGunHud === "function") window.syncGunHud(); }
        }, 1250 + k * 780 + 440);
        _schedReloadTimer(() => {
          if (typeof playSfx === "function") { try { playSfx("tick"); } catch (_) {} }
          if (k < _mgCount - 1 && typeof window.playMagnumCylinderSpin === "function") {
            try { window.playMagnumCylinderSpin(1, 240); } catch (_) {}
          }
        }, 1250 + k * 780 + 480);
      }
      const _s4Start = 1250 + _mgCount * 780;
      _schedReloadTimer(() => {
        if (typeof window.playGunEquipIntro === "function") { try { window.playGunEquipIntro(); } catch (_) {} }
      }, _s4Start);
      const _s5Start = _s4Start + 480;
      _schedReloadTimer(() => {
        if (typeof window.playMagnumCylinderSpin === "function") { try { window.playMagnumCylinderSpin(6, 760); } catch (_) {} }
      }, _s5Start);
      _schedReloadTimer(() => { if (typeof playSfx === "function") { try { playSfx("tick"); } catch (_) {} } }, _s5Start + 700);
      _schedReloadTimer(() => {
        if (typeof window.stopMagnumCylinderSpin === "function") { try { window.stopMagnumCylinderSpin(); } catch (_) {} }
        window._jchMagnumCylAngle = ((_mgEndAngle + Math.PI * 4) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
        if (typeof window.stopMagnumCylinderSpin === "function") { try { window.stopMagnumCylinderSpin(); } catch (_) {} }
      window._jchMagnumReloadState = null;
      }, totalMs + 30);
    } else if (gTitle.indexOf("SHOTGUN") !== -1) {
      // v0.2.30 BETA Item 4: Per-shell Shotgun reload + synced pump rack
      const sgCount = Math.max(1, Math.min(5, firedCount));
      const shellsEnd = sgCount * 480;
      const totalMs = shellsEnd + 520;
      window._jchShotgunReloadState = { start: now, firedCount: sgCount, shellsEnd: shellsEnd, totalMs: totalMs };
      window._jchWeaponCycleUntil = now + totalMs;
      window._jchReloadUntil = now + totalMs;
      for (let k = 0; k < sgCount; k++) {
        _schedReloadTimer(() => {
          if (typeof window.playShotgunShellInsert === "function") { try { window.playShotgunShellInsert(); } catch (_) {} }
          if (g.res > 0 && g.mag < g.magMax) { g.res -= 1; g.mag += 1; pp7AmmoMag = g.mag; pp7AmmoRes = g.res; if (typeof window.syncGunHud === "function") window.syncGunHud(); }
        }, k * 480 + 320);
      }
      _schedReloadTimer(() => {
        if (typeof window.playShotgunPumpBack === "function") { try { window.playShotgunPumpBack(); } catch (_) {} }
      }, shellsEnd);
      _schedReloadTimer(() => {
        if (typeof window.playShotgunPumpForward === "function") { try { window.playShotgunPumpForward(); } catch (_) {} }
      }, shellsEnd + 260);
      _schedReloadTimer(() => { window._jchShotgunReloadState = null; }, totalMs + 30);
    } else if (gTitle.indexOf("KF7") !== -1) {
      // v0.2.30 BETA Sections 4 & 8: 1920ms KF7 reload w/ _schedReloadTimer, 1240ms refill & 1190ms bolt SFX sync
      const totalMs = 1920;
      window._jchKf7ReloadState = { start: now, totalMs: totalMs, oldMag: prevMagCount, newMag: g.mag };
      window._jchWeaponCycleUntil = now + totalMs;
      window._jchReloadUntil = now + totalMs;
      if (typeof playSfx === "function") { try { playSfx("tick"); } catch (_) {} }
      _schedReloadTimer(() => { if (typeof playSfx === "function") { try { playSfx("uncheck"); } catch (_) {} } }, 320);
      _schedReloadTimer(() => {
        if (g.res <= 0) g.res = g.resMax;
        const _take = Math.min(g.magMax, g.res);
        g.res -= _take; g.mag = _take; pp7AmmoMag = g.mag; pp7AmmoRes = g.res;
        if (typeof window.syncGunHud === "function") window.syncGunHud();
        if (typeof window.playMagazineInsert === "function") { try { window.playMagazineInsert("KF7 SOVIET"); } catch (_) {} }
      }, 1240);
      _schedAutoDeadboltCycle(1320, totalMs);
      _schedReloadTimer(() => { window._jchKf7ReloadState = null; }, totalMs + 30);
    } else if (gTitle.indexOf("GRENADE") !== -1) {
      // v0.2.30 BETA: Deterministic 12 o'clock TDC firing-pin-aligned Grenade drum reload
      if (!Array.isArray(g.loadedChambers) || g.loadedChambers.length !== 6) {
        g.loadedChambers = Array.from({ length: 6 }, (_, i) => i < g.mag);
      }
      const _baseGrA = window._jchGrenadeDrumAngle || 0;
      const _grPlan = _buildTdcReloadPlan(g.loadedChambers, _baseGrA);
      if (_grPlan.length === 0) {
        const _fallbackGrSlot = getTdcChamberSlot(_baseGrA);
        _grPlan.push({ slot: _fallbackGrSlot, angle: _baseGrA });
      }
      const _grFiredSlots = _grPlan.map(p => p.slot);
      const grCount = _grPlan.length;
      const _grEndAngle = _grPlan[grCount - 1].angle;
      const s3End = 1250 + grCount * 580;
      const totalMs = s3End + 550;
      window._jchGrenadeReloadState = { start: now, firedCount: grCount, firedSlots: _grFiredSlots.slice(), plan: _grPlan, s3End: s3End, totalMs: totalMs, baseAngle: _baseGrA, endAngle: _grEndAngle };
      window._jchReloadUntil = now + totalMs;
      window._jchWeaponCycleUntil = now + totalMs;
      // Stage 1 (0..620ms): latch tick & fold entire isGrenadeFront downward
      if (typeof playSfx === "function") { try { playSfx("tick"); } catch (_) {} }
      // Stage 2 (620..1250ms): at 700ms eject ONLY the exact fired 40mm chamber slot casings & mark bores empty
      _schedReloadTimer(() => {
        if (Array.isArray(g.loadedChambers)) {
          _grFiredSlots.forEach((si) => { g.loadedChambers[si] = false; });
        }
        if (typeof window.ejectGunCasing === "function") {
          try { window.ejectGunCasing("GRENADE LAUNCHER", { forceReloadCasing: true, count: grCount, firedSlots: _grFiredSlots.slice() }); } catch (_) {}
        }
        if (typeof playSfx === "function") { try { playSfx("uncheck"); } catch (_) {} }
      }, 700);
      for (let k = 0; k < grCount; k++) {
        const _grStepAngle = _grPlan[k].angle;
        _schedReloadTimer(() => {
          if (typeof window.playGrenadeRoundInsert === "function") { try { window.playGrenadeRoundInsert(); } catch (_) {} }
          if (Array.isArray(g.loadedChambers)) {
            g.loadedChambers[getTdcChamberSlot(_grStepAngle)] = true;
          }
          if (g.res > 0 && g.mag < g.magMax) { g.res -= 1; g.mag += 1; pp7AmmoMag = g.mag; pp7AmmoRes = g.res; if (typeof window.syncGunHud === "function") window.syncGunHud(); }
        }, 1250 + k * 580 + 377);
      }
      _schedReloadTimer(() => {
        if (typeof window.playGunEquipIntro === "function") { try { window.playGunEquipIntro(); } catch (_) {} }
        if (typeof playSfx === "function") { try { playSfx("tick"); } catch (_) {} }
      }, s3End);
      _schedReloadTimer(() => {
        window._jchGrenadeDrumAngle = ((_grEndAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        window._jchGrenadeReloadState = null;
      }, totalMs + 30);
    } else if (gTitle.indexOf("ROCKET") !== -1) {
      // v0.2.30 BETA: Heavy 3,400ms Rocket Launcher breech reload (-1.08 rad @ 1.56,-0.28)
      const totalMs = 3400;
      window._jchRocketReloadState = { start: now, totalMs: totalMs };
      window._jchReloadUntil = now + totalMs;
      window._jchWeaponCycleUntil = now + totalMs;
      if (typeof playSfx === "function") { try { playSfx("tick"); } catch (_) {} }
      _schedReloadTimer(() => {
        if (typeof window.playRocketTubeLoad === "function") { try { window.playRocketTubeLoad(); } catch (_) {} }
        if (g.res > 0 && g.mag < g.magMax) { g.res -= 1; g.mag += 1; pp7AmmoMag = g.mag; pp7AmmoRes = g.res; if (typeof window.syncGunHud === "function") window.syncGunHud(); }
      }, 2380);
      _schedReloadTimer(() => {
        if (typeof window.playGunEquipIntro === "function") { try { window.playGunEquipIntro(); } catch (_) {} }
      }, 3220);
      _schedReloadTimer(() => { window._jchRocketReloadState = null; }, totalMs + 30);
    } else if (gTitle.indexOf("P90") !== -1) {
      // v0.2.30 BETA Section 6: RC-P90 1520ms top-magazine lift & swap (HUD deferred to 1120ms)
      const totalMs = 2100;
      window._jchP90ReloadState = { start: now, totalMs: totalMs, oldMag: prevMagCount, newMag: g.mag };
      window._jchReloadUntil = now + totalMs; window._jchWeaponCycleUntil = now + totalMs; window._jchBoltCycleUntil = now + totalMs;
      if (typeof playSfx === "function") { try { playSfx("tick"); } catch (_) {} }
      _schedReloadTimer(() => {
        const _take = Math.min(g.magMax, g.res > 0 ? g.res : g.resMax);
        if (g.res <= 0) g.res = g.resMax;
        g.res -= _take; g.mag = _take; pp7AmmoMag = g.mag; pp7AmmoRes = g.res;
        if (typeof window.syncGunHud === "function") window.syncGunHud();
        if (typeof window.playMagazineInsert === "function") { try { window.playMagazineInsert("RC-P90"); } catch (_) {} }
      }, 1120);
      _schedAutoDeadboltCycle(1240, totalMs);
      _schedReloadTimer(() => { window._jchP90ReloadState = null; }, totalMs + 30);
    } else if (gTitle.indexOf("SNIPER") !== -1) {
      // v0.2.30 BETA Section 6: Sniper Rifle 1560ms mag reload (HUD deferred to 1160ms)
      const totalMs = 1560;
      window._jchSniperReloadState = { start: now, totalMs: totalMs, oldMag: prevMagCount, newMag: g.mag };
      window._jchReloadUntil = now + totalMs; window._jchWeaponCycleUntil = now + totalMs;
      if (typeof playSfx === "function") { try { playSfx("tick"); } catch (_) {} }
      _schedReloadTimer(() => {
        const _take = Math.min(g.magMax, g.res > 0 ? g.res : g.resMax);
        if (g.res <= 0) g.res = g.resMax;
        g.res -= _take; g.mag = _take; pp7AmmoMag = g.mag; pp7AmmoRes = g.res;
        if (typeof window.syncGunHud === "function") window.syncGunHud();
        if (typeof window.playMagazineInsert === "function") { try { window.playMagazineInsert("SNIPER RIFLE"); } catch (_) {} }
      }, 1160);
      _schedReloadTimer(() => { if (typeof window.playGunReload === "function") { try { window.playGunReload(); } catch (_) {} } }, 1170);
      _schedReloadTimer(() => { window._jchSniperReloadState = null; }, totalMs + 30);
    } else if (gTitle.indexOf("KLOBB") !== -1 || gTitle.indexOf("PHANTOM") !== -1) {
      // v0.2.30 BETA: Phantom & Klobb 1480ms SMG mag reload w/ unified post-mag deadbolt cycle
      const totalMs = 1480;
      window._jchSmgReloadState = { start: now, totalMs: totalMs, oldMag: prevMagCount, newMag: g.mag };
      window._jchReloadUntil = now + totalMs; window._jchWeaponCycleUntil = now + totalMs;
      if (typeof playSfx === "function") { try { playSfx("tick"); } catch (_) {} }
      _schedReloadTimer(() => {
        const _take = Math.min(g.magMax, g.res > 0 ? g.res : g.resMax);
        if (g.res <= 0) g.res = g.resMax;
        g.res -= _take; g.mag = _take; pp7AmmoMag = g.mag; pp7AmmoRes = g.res;
        if (typeof window.syncGunHud === "function") window.syncGunHud();
        if (typeof window.playMagazineInsert === "function") { try { window.playMagazineInsert(g.title); } catch (_) {} }
      }, 1060);
      _schedAutoDeadboltCycle(1090, totalMs);
      _schedReloadTimer(() => { window._jchSmgReloadState = null; }, totalMs + 30);
    } else if (gTitle.indexOf("PP7") !== -1 || gTitle.indexOf("DD44") !== -1) {
      // v0.2.30 BETA Item 6: 1520ms detachable pistol magazine reload
      const totalMs = 1420;
      window._jchPistolReloadState = { start: now, totalMs: totalMs, oldMag: prevMagCount, newMag: g.mag, wasEmpty: prevMagCount === 0 };
      window._jchReloadUntil = now + totalMs;
      window._jchWeaponCycleUntil = now + totalMs;
      if (typeof playSfx === "function") { try { playSfx("tick"); } catch (_) {} }
      _schedReloadTimer(() => { if (typeof playSfx === "function") { try { playSfx("uncheck"); } catch (_) {} } }, 260);
      _schedReloadTimer(() => {
        const _take = Math.min(g.magMax, g.res > 0 ? g.res : g.resMax);
        if (g.res <= 0) g.res = g.resMax;
        g.res -= _take; g.mag = _take; pp7AmmoMag = g.mag; pp7AmmoRes = g.res;
        if (typeof window.syncGunHud === "function") window.syncGunHud();
        if (typeof playSfx === "function") { try { playSfx("tick"); } catch (_) {} }
        if (typeof window.playGunReload === "function") { try { window.playGunReload(); } catch (_) {} }
      }, 1180);
      _schedReloadTimer(() => { window._jchPistolReloadState = null; }, totalMs + 30);
    } else {
      window._jchReloadUntil = now + 660;
      if (typeof window.playGunReload === "function") window.playGunReload();
    }
    _pushState();
    return true;
  };

  window.isWeaponReloading = function () {
    const _now = Date.now();
    return !!(window.pp7Reloading || _now < (window._jchReloadUntil || 0) || _now < (window._jchWeaponCycleUntil || 0));
  };

  window.fireActiveQwatchGun = function (isDirectGunTap) {
    if (window._jchBrandIntroPlaying) return;
    const directTap = isDirectGunTap !== false;
    const _nowFire = Date.now();
    const _gInt = GUN_SPECS[activeGunIdx];
    const _gtInt = _gInt ? String(_gInt.title || "").toUpperCase() : "";
    const _canInterrupt = _gInt && _gInt.mag >= 1 && (
      (_gtInt.indexOf("COUGAR") !== -1 && window._jchMagnumReloadState) ||
      (_gtInt.indexOf("SHOTGUN") !== -1 && window._jchShotgunReloadState) ||
      (_gtInt.indexOf("GRENADE") !== -1 && window._jchGrenadeReloadState)
    );
    if (_canInterrupt) {
      if (typeof window.clearWeaponReloadTimers === "function") window.clearWeaponReloadTimers();
      if (typeof window._jchMagnumCylAngle === "number") window._jchMagnumCylAngle = Math.round(window._jchMagnumCylAngle / (Math.PI / 3)) * (Math.PI / 3);
      if (typeof window._jchGrenadeDrumAngle === "number") window._jchGrenadeDrumAngle = Math.round(window._jchGrenadeDrumAngle / (Math.PI / 3)) * (Math.PI / 3);
      window._jchMagnumReloadState = null;
      window._jchShotgunReloadState = null;
      window._jchGrenadeReloadState = null;
      window._jchReloadUntil = 0;
      window._jchWeaponCycleUntil = 0;
    } else if (window.isWeaponReloading() || (typeof window.isWeaponBoltCycling === "function" && window.isWeaponBoltCycling())) { pp7Recoil = 0; _pushState(); return false; }
    const g = GUN_SPECS[activeGunIdx];
    const wrap = document.getElementById("qwatchInteractiveWrap");
  if (wrap && !wrap.dataset.v83Hold) {
    wrap.dataset.v83Hold = "1";
    const _stampInteract = () => { window.lastWeaponInteractTimestamp = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now(); };
    wrap.addEventListener("pointerdown", _stampInteract, { passive: true });
    wrap.addEventListener("pointermove", _stampInteract, { passive: true });
  }
    if (!window.isWeaponReloading() && g && (g.infinite || g.mag > 0)) {
      g._awaitingReload = false;
      pp7Recoil = 1.0;
      const _mfNow = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
      window._jchMuzzleFlashUntil = Math.max(window._jchMuzzleFlashUntil || 0, _mfNow + 65);
      window.lastWeaponFireTimestamp = _mfNow;
      window.lastWeaponInteractTimestamp = _mfNow;
      if (g.isAuto && window._jchAutoFireIv) {
        set.pp7Vel(get.pp7Vel() + (Math.random() - 0.5) * 0.14);
      }
      if (wrap) {
        clearTimeout(window._jchFireClassTimer);
      }
      if (!g.infinite) g.mag--;

      pp7AmmoMag = g.mag;
      pp7AmmoRes = g.res;
      if (g.isAuto) {
        const _magEl = document.getElementById("qwAmmoMag");
        if (_magEl) _magEl.textContent = String(g.mag);
      } else {
        syncGunHud();
      }
      if (!g.infinite && g.mag === 0 && typeof window.stopQwatchAutoFire === "function") window.stopQwatchAutoFire();
      if (!g.infinite && g.mag <= 0) {
        window.maybeAutoReloadInMenu(380);
      }
      const _gt = String(g.title || "").replace(/<[^>]+>/g, " ").toUpperCase();
      if (_gt.indexOf("PP7") !== -1 || _gt.indexOf("DD44") !== -1) {
        window._jchSlideRecoilStart = _nowFire;
      }
      if (_gt.indexOf("KF7") !== -1 || _gt.indexOf("KLOBB") !== -1 || _gt.indexOf("PHANTOM") !== -1 || _gt.indexOf("P90") !== -1 || _gt.indexOf("SNIPER") !== -1) {
        window._jchBoltRecoilStart = _nowFire;
      }
      if (_gt.indexOf("SNIPER") !== -1) {
        // v0.2.30 BETA: Automatic 920ms bolt-action crank cycle + strict fire lockout until locked down
        window._sniperBoltShotStart = _nowFire;
        window._jchBoltCycleUntil = _nowFire + 920;
        setTimeout(function () { if (typeof playSfx === "function") { try { playSfx("tick"); } catch (_) {} } }, 210);
        setTimeout(function () { if (typeof playSfx === "function") { try { playSfx("tick"); } catch (_) {} } }, 680);
      }
      if (typeof window.spawnMuzzleSmokeWisp === "function" && g.ammoType !== "laser" && g.short !== "LASER") {
        const _smkNow = performance.now();
        if (_smkNow - (window._jchLastSmokeTs || 0) >= 90) { window._jchLastSmokeTs = _smkNow; try { window.spawnMuzzleSmokeWisp(g); } catch (_) {} }
      }
      // v0.2.30 BETA Item 12: 5-second barrel heat smoke fizzle (skip GRENADE; 1st shot ROCKET; >=3/2.2s all other 10)
      if (_gt.indexOf("GRENADE") === -1) {
        if (_gt.indexOf("ROCKET") !== -1) {
          window._jchBarrelHeatUntil = _nowFire + 5000;
        } else {
          window._jchRecentShotTimes = (window._jchRecentShotTimes || []).filter(ts => (_nowFire - ts) <= 2200);
          window._jchRecentShotTimes.push(_nowFire);
          if (window._jchRecentShotTimes.length >= 3) window._jchBarrelHeatUntil = _nowFire + 5000;
        }
      }
      if (_gt.indexOf("COUGAR") !== -1) {
        window._jchWeaponCycleUntil = _nowFire + 560;
        window._jchMagnumShotStart = _nowFire;
        const _curMagA = window._jchMagnumCylAngle || 0;
        if (!Array.isArray(g.loadedChambers) || g.loadedChambers.length !== 6) {
          g.loadedChambers = [true, true, true, true, true, true];
        }
        const _firedSlot = getTdcChamberSlot(_curMagA);
        g.loadedChambers[_firedSlot] = "spent";
        window._jchMagnumCylAnim = { start: _nowFire, from: _curMagA, to: _curMagA + Math.PI / 3, dur: 150 };
        window._jchMagnumCylAngle = (_curMagA + Math.PI / 3) % (Math.PI * 2);
      } else if (_gt.indexOf("SHOTGUN") !== -1) {
        window._jchWeaponCycleUntil = _nowFire + 1260;
        window._jchShotgunPumpStart = _nowFire;
        setTimeout(() => { if (typeof window.playShotgunPumpBack === "function") { try { window.playShotgunPumpBack(); } catch (_) {} } }, 720);
        setTimeout(() => { if (typeof window.ejectGunCasing === "function") { try { window.ejectGunCasing("SHOTGUN"); } catch (_) {} } }, 920);
        setTimeout(() => { if (typeof window.playShotgunPumpForward === "function") { try { window.playShotgunPumpForward(); } catch (_) {} } }, 1000);
      } else if (_gt.indexOf("SNIPER") !== -1) {
        window._jchWeaponCycleUntil = _nowFire + 920;
        setTimeout(() => { if (typeof window.ejectGunCasing === "function") { try { window.ejectGunCasing("SNIPER RIFLE"); } catch (_) {} } }, 420);
      } else if (_gt.indexOf("GRENADE") !== -1) {
        window._jchWeaponCycleUntil = _nowFire + 750;
        const _curGrA = window._jchGrenadeDrumAngle || 0;
        if (!Array.isArray(g.loadedChambers) || g.loadedChambers.length !== 6) {
          g.loadedChambers = [true, true, true, true, true, true];
        }
        const _firedSlot = getTdcChamberSlot(_curGrA);
        g.loadedChambers[_firedSlot] = "spent";
        window._jchGrenadeDrumAnim = { start: _nowFire, from: _curGrA, to: _curGrA + Math.PI / 3, dur: 150 };
        window._jchGrenadeDrumAngle = (_curGrA + Math.PI / 3) % (Math.PI * 2);
        if (typeof window.ejectGunCasing === "function") { try { window.ejectGunCasing("GRENADE LAUNCHER"); } catch (_) {} }
      } else if (_gt.indexOf("ROCKET") !== -1) {
        window._jchWeaponCycleUntil = _nowFire + 950;
        if (typeof window.ejectGunCasing === "function") { try { window.ejectGunCasing("ROCKET LAUNCHER"); } catch (_) {} }
      } else if (_gt.indexOf("KF7") !== -1) {
        // Item 5: KF7 SOVIET ejects at 35ms (full bolt kickback)
        setTimeout(() => { if (typeof window.ejectGunCasing === "function") { try { window.ejectGunCasing("KF7 SOVIET"); } catch (_) {} } }, 76);
      } else if (_gt.indexOf("LASER") === -1 && g.ammoType !== "laser") {
        // v0.2.30 BETA Section 7: Delay casing ejection to 35ms for PP7, DD44, KLOBB, PHANTOM & RC-P90
        const _ejTitle = g.title || g.ammoType;
        setTimeout(() => { if (typeof window.ejectGunCasing === "function") { try { window.ejectGunCasing(_ejTitle); } catch (_) {} } }, 35);
      }
      if (g.ammoType !== "laser" && g.short !== "LASER" && g.ammoType !== "grenade") {
        window._jchProjectiles = window._jchProjectiles || [];
        const _muz = (typeof window._jchLastMuzzleTipFn === "function") ? window._jchLastMuzzleTipFn(g) : null;
        const _mX = _muz ? _muz.tip.x : 176;
        const _mY = _muz ? _muz.tip.y : 144;
        const _mUx = _muz ? _muz.ux : -1;
        const _mUy = _muz ? _muz.uy : 0;
        const _mZ = _muz ? _muz.tip.z : 0;
        const _isSgT = g.ammoType === "shotgun";
        const _isRkT = g.ammoType === "rocket";
        const _cntT = _isSgT ? 5 : 1;
        for (let ti = 0; ti < _cntT; ti++) {
          const _spread = _isSgT ? (ti - 2) * 0.055 : 0;
          const _cs = Math.cos(_spread), _sn = Math.sin(_spread);
          window._jchProjectiles.push({
            x: _mX, y: _mY, z3d: _mZ,
            scaleFactor: _muz ? ((_muz.scaleMult || 1) * (_muz.p || 1)) : 1,
            ux: _mUx * _cs - _mUy * _sn,
            uy: _mUx * _sn + _mUy * _cs,
            len: _isRkT ? 34 : 22, width: _isRkT ? 3.4 : 2.0,
            color: _isRkT ? "#fb923c" : "#fef08a",
            start: _nowFire, dur: _isRkT ? 85 : (_isSgT ? 42 : 38)
          });
        }
      }
      switch (_gt) {
        case "PP7 (SILENCED)": if (typeof playPp7Shot === "function") playPp7Shot(true); break;
        case "KF7 SOVIET": if (typeof window.playAkFireShot === "function") window.playAkFireShot(g.title); break;
        case "DD44 DOSTOVEI": if (typeof window.playDd44Shot === "function") window.playDd44Shot(g.title); break;
        case "COUGAR MAGNUM": if (typeof window.playCougarMagnumShot === "function") window.playCougarMagnumShot(g.title); break;
        case "KLOBB": if (typeof window.playKlobbShot === "function") window.playKlobbShot(g.title); break;
        case "PHANTOM": if (typeof window.playAkFireShot === "function") window.playAkFireShot(g.title); break;
        case "RC-P90": if (typeof window.playAkFireShot === "function") window.playAkFireShot(g.title); break;
        case "SHOTGUN": if (typeof window.playShotgunBlast === "function") window.playShotgunBlast(); break;
        case "SNIPER RIFLE": if (typeof window.playSniperShot === "function") window.playSniperShot(); break;
        case "GRENADE LAUNCHER": if (typeof window.playGrenadeLauncherShot === "function") window.playGrenadeLauncherShot(); break;
        case "ROCKET LAUNCHER": if (typeof window.playRocketLauncherShot === "function") window.playRocketLauncherShot(); break;
        case "MILITARY LASER": if (typeof window.playMilitaryLaserShot === "function") window.playMilitaryLaserShot(); break;
        default: break;
      }
      return true;
    }
    if (window.isAnyMenuOpen()) {
      // Inside open menus: never play out-of-ammo; auto-reload cleanly once (deduped + guards)
      window.maybeAutoReloadInMenu(420);
      return false;
    }
    // On Main Hub: direct gun tap plays out-of-ammo dry-fire; hub tile click stays SILENT
    pp7Recoil = 0;
    if (directTap) {
      g._awaitingReload = true;
      if (typeof window.stopQwatchAutoFire === "function") window.stopQwatchAutoFire();
      if (typeof window.playGunOutOfAmmo === "function") window.playGunOutOfAmmo();
    }
    _pushState();
    return false;
  };


  // ══ v0.0.46: Authentic 5-Page GoldenEye 007 Pause Menu Controller ══
  const QW_GADGETS = [
    { id: "gad-laser", title: "WATCH LASER", short: "LASER", icon: "⚡", note: "Q-BRANCH BEAM" },
    { id: "gad-camera", title: "CAMERA", short: "CAM", icon: "◎", note: "RECON SNAP" },
    { id: "gad-briefcase", title: "OURUMOV'S BRIEFCASE", short: "CASE", icon: "▣", note: "INTEL CASE" }
  ];
  window.QW_GADGETS = QW_GADGETS;
  window._jchEquippedGadget = null;

  const QW_CONTROL_STYLES = [
    "1.1 Honey", "1.2 Solitaire", "1.3 Kissy", "1.4 Goodnight",
    "2.1 Plenty", "2.2 Galore", "2.3 Domino", "2.4 Goodhead"
  ];
  window.QW_CONTROL_STYLES = QW_CONTROL_STYLES;
  const STORAGE_KEY_QW_CTRL = "jch_qw_ctrl_style_v31";
  const STORAGE_KEY_QW_GSET = "jch_qw_gameset_v31";

  let qwCtrlStyle = localStorage.getItem(STORAGE_KEY_QW_CTRL) || "1.1 Honey";
  let qwGameSet = { lookAhead: true, autoAim: true, aimControl: "HOLD", sightOnScreen: true, screenRatio: "16:9", musicVol: 70, sfxVol: 85 };
  try {
    const rawGs = localStorage.getItem(STORAGE_KEY_QW_GSET);
    if (rawGs) qwGameSet = Object.assign(qwGameSet, JSON.parse(rawGs));
  } catch (_) {}
  window._jchQwGameSet = qwGameSet;

  // Render Page 2 (12 firearms + 3 gadgets)
  window.renderQwPage2 = function () {
    const listEl = document.getElementById("qwP2List");
    const prevEl = document.getElementById("qwP2Preview");
    if (!listEl) return;
    const eqGad = window._jchEquippedGadget;
    if (prevEl) {
      if (eqGad) prevEl.textContent = eqGad.icon + " " + eqGad.title + " (" + eqGad.note + ")";
      else prevEl.textContent = "▸ " + (window._jchActiveGunTitle || "PP7 (SILENCED)");
    }
    const guns = (typeof GUN_SPECS !== "undefined" ? GUN_SPECS : []).map((g, idx) =>
      '<button type="button" class="qw-p2-row' + (!eqGad && idx === activeGunIdx ? ' active' : '') + '" data-p2-gun="' + idx + '">' +
        '<span>' + escapeHTML(g.title) + '</span><span>' + (g.infinite ? "∞" : (g.mag + "/" + g.res)) + '</span>' +
      '</button>'
    );
    const gads = QW_GADGETS.map((gd, gi) =>
      '<button type="button" class="qw-p2-row' + (eqGad && eqGad.id === gd.id ? ' active' : '') + '" data-p2-gadget="' + gi + '">' +
        '<span>' + gd.icon + ' ' + escapeHTML(gd.title) + '</span><span>GAD</span>' +
      '</button>'
    );
    listEl.innerHTML = guns.concat(gads).join("");
  };

  window.equipQwGadget = function (idx) {
    const gd = QW_GADGETS[((idx % QW_GADGETS.length) + QW_GADGETS.length) % QW_GADGETS.length];
    window._jchEquippedGadget = gd;
    window._jchActiveGunShort = gd.short;
    window._jchActiveGunTitle = gd.title;
    const lbl = document.getElementById("qwGunLabel");
    if (lbl) lbl.innerHTML = escapeHTML(gd.title);
    const mEl = document.getElementById("qwAmmoMag");
    const rEl = document.getElementById("qwAmmoRes");
    if (mEl) mEl.textContent = gd.short;
    if (rEl) rEl.textContent = "";
    window.renderQwPage2();
    if (typeof syncQwScreenData === "function") syncQwScreenData();
    if (typeof window.playWatchChimeBack === "function") window.playWatchChimeBack();
    if (typeof showToast === "function") showToast("EQUIPPED: " + gd.title);
  };

  // Clear equipped gadget whenever switching back to a firearm


  // Render Page 3 (8 Classic Control Styles)
  window.renderQwPage3 = function () {
    const grid = document.getElementById("qwP3Grid");
    const note = document.getElementById("qwP3ActiveNote");
    if (grid) {
      grid.innerHTML = QW_CONTROL_STYLES.map(cs =>
        '<button type="button" class="qw-p3-btn' + (cs === qwCtrlStyle ? ' active' : '') + '" data-qw-ctrl="' + escapeHTML(cs) + '">' + escapeHTML(cs) + '</button>'
      ).join("");
    }
    if (note) note.textContent = "ACTIVE: " + qwCtrlStyle.toUpperCase();
  };

  window.setQwControlStyle = function (styleName) {
    if (!QW_CONTROL_STYLES.includes(styleName)) return;
    qwCtrlStyle = styleName;
    try { localStorage.setItem(STORAGE_KEY_QW_CTRL, qwCtrlStyle); } catch (_) {}
    window.renderQwPage3();
    if (typeof window.playWatchChimeBack === "function") window.playWatchChimeBack();
    if (typeof showToast === "function") showToast("CONTROL: " + qwCtrlStyle);
  };

  // Render Page 4 (Game Settings harboring ALL real Q Watch Settings synced 1:1 with main Settings!)
  window.renderQwPage4 = function () {
    const el = document.getElementById("qwP4List");
    if (!el) return;
    const szEl = document.getElementById("pp7SizeSlider");
    const spEl = document.getElementById("pp7SpeedSlider");
    const icEl = document.getElementById("innerCrtSpeedSlider");
    const fzEl = document.getElementById("settingsInnerDistortToggle");
    const _lsSc = Number(localStorage.getItem("jarvis_command_hub_pp7_scale_v1") || 0);
    const curScale = (Number.isFinite(_lsSc) && _lsSc >= 60 && _lsSc <= 225) ? _lsSc : (szEl ? Number(szEl.value || 100) : 100);
    if (szEl) szEl.value = String(curScale);
    const _qssHyd = document.getElementById("qwSubScale"); if (_qssHyd) _qssHyd.value = String(curScale);
    const curSpin = spEl ? Number(spEl.value || 100) : 100;
    const curInSpd = icEl ? Number(icEl.value || 100) : 100;
    const curFuzz = fzEl ? !!fzEl.checked : !document.body.classList.contains("inner-distort-off");
    const curDir = document.body.classList.contains("inner-crt-off") ? "off" : (document.body.classList.contains("inner-crt-dual") ? "dual" : (document.body.classList.contains("inner-crt-down") ? "down" : "up"));

    el.innerHTML =
      '<div class="qw-p4-sep">Q WATCH SETTINGS</div>' +
      '<div class="qw-p4-row"><span>SCALE</span><input type="range" id="qwP4ScaleRange" min="60" max="225" value="' + curScale + '"></div>' +
      '<div class="qw-p4-row"><span>SPIN</span><input type="range" id="qwP4SpinRange" min="0" max="300" value="' + curSpin + '"></div>' +
      '<div class="qw-p4-row"><span>CRT SPD</span><input type="range" id="qwP4CrtSpdRange" min="20" max="300" value="' + curInSpd + '"></div>' +
      '<div class="qw-p4-row"><span>SCAN</span><span class="qw-p4-modes">' +
        ["up","down","dual","off"].map(d => '<button type="button" class="' + (curDir === d ? "active" : "") + '" data-inner-crt-dir="' + d + '">' + d.toUpperCase() + '</button>').join("") +
      '</span></div>' +
      '<div class="qw-p4-row" id="qwP4FuzzToggleRow"><span>WATCH FUZZ</span><strong id="qwP4FuzzVal">' + (curFuzz ? "ON" : "OFF") + '</strong></div>' +
      '<div class="qw-p4-sep">AUDIO &amp; GAME</div>' +
      '<div class="qw-p4-row"><span>MUSIC</span><input type="range" id="qwP4MusicRange" min="0" max="100" value="' + Number(qwGameSet.musicVol) + '"></div>' +
      '<div class="qw-p4-row"><span>SFX</span><input type="range" id="qwP4SfxRange" min="0" max="100" value="' + Number(qwGameSet.sfxVol) + '"></div>' +
      '<div class="qw-p4-row" data-p4-toggle="lookAhead"><span>LOOK AHEAD</span><strong>' + (qwGameSet.lookAhead ? "ON" : "OFF") + '</strong></div>' +
      '<div class="qw-p4-row" data-p4-toggle="autoAim"><span>AUTO-AIM</span><strong>' + (qwGameSet.autoAim ? "ON" : "OFF") + '</strong></div>' +
      '<div class="qw-p4-row" data-p4-toggle="aimControl"><span>AIM</span><strong>' + escapeHTML(qwGameSet.aimControl) + '</strong></div>' +
      '<div class="qw-p4-row" data-p4-toggle="sightOnScreen"><span>SIGHT</span><strong>' + (qwGameSet.sightOnScreen ? "ON" : "OFF") + '</strong></div>' +
      '<div class="qw-p4-row" data-p4-toggle="screenRatio"><span>RATIO</span><strong>' + escapeHTML(qwGameSet.screenRatio) + '</strong></div>';

    // Stop propagation on scroll/pointer so dragging sliders never triggers bezel swipe or outer drag
    ["pointerdown", "pointermove", "touchstart", "touchmove"].forEach(ev => {
      el.addEventListener(ev, (e) => { e.stopPropagation(); }, { passive: true });
    });

    const wireMirror = (srcId, targetId) => {
      const s = document.getElementById(srcId), t = document.getElementById(targetId);
      if (s && t) s.addEventListener("input", () => { t.value = s.value; t.dispatchEvent(new Event("input")); });
    };
    wireMirror("qwP4ScaleRange", "pp7SizeSlider");
    wireMirror("qwP4SpinRange", "pp7SpeedSlider");
    wireMirror("qwP4CrtSpdRange", "innerCrtSpeedSlider");

    const fzRow = document.getElementById("qwP4FuzzToggleRow");
    if (fzRow) fzRow.addEventListener("click", (e) => {
      e.stopPropagation();
      const mainFz = document.getElementById("settingsInnerDistortToggle");
      if (mainFz) {
        mainFz.checked = !mainFz.checked;
        mainFz.dispatchEvent(new Event("change"));
        const fv = document.getElementById("qwP4FuzzVal");
        if (fv) fv.textContent = mainFz.checked ? "ON" : "OFF";
      }
    });

    const mr = document.getElementById("qwP4MusicRange");
    const sr = document.getElementById("qwP4SfxRange");
    if (mr) mr.addEventListener("input", () => window.setQwAudioGain("music", Number(mr.value)));
    if (sr) sr.addEventListener("input", () => window.setQwAudioGain("sfx", Number(sr.value)));
  };

  window.setQwAudioGain = function (kind, val) {
    const v = Math.max(0, Math.min(100, Number(val) || 0));
    if (kind === "music") {
      qwGameSet.musicVol = v;
      if (typeof audioPrefs !== "undefined" && audioPrefs) audioPrefs.musicVolume = v;
      if (typeof ambientBus !== "undefined" && ambientBus && typeof audioCtx !== "undefined" && audioCtx) {
        try { ambientBus.gain.setValueAtTime((v / 100) * 0.6, audioCtx.currentTime); } catch (_) {}
      }
    } else {
      qwGameSet.sfxVol = v;
      if (typeof audioPrefs !== "undefined" && audioPrefs) audioPrefs.volume = v;
      const _avEl = document.getElementById("audioVolume");
      if (_avEl) _avEl.value = String(v);
      const _avPct = document.getElementById("audioVolPct");
      if (_avPct) _avPct.textContent = v + "%";
      if (typeof pp7Cfg !== "undefined" && pp7Cfg) pp7Cfg.volume = v;
      if (typeof sfxBus !== "undefined" && sfxBus && typeof audioCtx !== "undefined" && audioCtx) {
        try { sfxBus.gain.setValueAtTime((v / 100) * 0.9, audioCtx.currentTime); } catch (_) {}
      }
    }
    try { localStorage.setItem(STORAGE_KEY_QW_GSET, JSON.stringify(qwGameSet)); } catch (_) {}
  };

  window.toggleQwGameSetting = function (key) {
    if (key === "aimControl") qwGameSet.aimControl = qwGameSet.aimControl === "HOLD" ? "TOGGLE" : "HOLD";
    else if (key === "screenRatio") qwGameSet.screenRatio = qwGameSet.screenRatio === "16:9" ? "4:3" : "16:9";
    else if (key in qwGameSet) qwGameSet[key] = !qwGameSet[key];
    try { localStorage.setItem(STORAGE_KEY_QW_GSET, JSON.stringify(qwGameSet)); } catch (_) {}
    window.renderQwPage4();
    if (typeof window.playWatchChimeBack === "function") window.playWatchChimeBack();
  };

  // Delegated click handlers for Page 2, Page 3, Page 4 & ABORT: CANCEL / CONFIRM on Page 1
  document.addEventListener("click", (e) => {
    const ab = e.target.closest("#qwAbortBtn, #qwAbortCancelBtn");
    if (ab) {
      e.stopPropagation();
      if (typeof window.playWatchChimeBack === "function") window.playWatchChimeBack();
      if (typeof showToast === "function") showToast("ABORT CANCELLED");
      return;
    }
    const cf = e.target.closest("#qwAbortConfirmBtn");
    if (cf) {
      e.stopPropagation();
      if (typeof window.playWatchChimeBack === "function") window.playWatchChimeBack();
      if (typeof showToast === "function") showToast("MISSION PAUSED · STANDBY");
      return;
    }
    const p2g = e.target.closest("[data-p2-gun]");
    if (p2g) { e.stopPropagation(); window.setQwatchGunIndex(Number(p2g.dataset.p2Gun)); return; }
    const p2gd = e.target.closest("[data-p2-gadget]");
    if (p2gd) { e.stopPropagation(); window.equipQwGadget(Number(p2gd.dataset.p2Gadget)); return; }
    const p3 = e.target.closest("[data-qw-ctrl]");
    if (p3) { e.stopPropagation(); window.setQwControlStyle(p3.dataset.qwCtrl); return; }
    const p4 = e.target.closest("[data-p4-toggle]");
    if (p4) { e.stopPropagation(); window.toggleQwGameSetting(p4.dataset.p4Toggle); }
  }, true);

  window.renderQwPage2();
  window.renderQwPage3();
  window.renderQwPage4();



  // Expose live state sync hook so core / watch3d can read latest activeGunIdx & reload timers
  window._jchSyncQwatchState = _pushState;
  window._jchPullQwatchState = _pullState;
};

// 2. Gun FX Folder (12 Per-Gun Volume Sliders + Preview)
/* === v0.2.30 BETA: Gun FX Folder (12 Per-Gun Volume Sliders + Preview) === */
(function () {
  "use strict";
  function _previewGunSound(g) {
    if (!g) return;
    const prevTitle = window._jchActiveGunTitle;
    const prevSfx = window._jchActiveGunSfx;
    window._jchActiveGunTitle = g.title;
    window._jchActiveGunSfx = g.sfx;
    try {
      switch ((g.title || "").toUpperCase()) {
        case "PP7 (SILENCED)": if (typeof window.playPp7Shot === "function") window.playPp7Shot(true); break;
        case "KF7 SOVIET": if (typeof window.playAkFireShot === "function") window.playAkFireShot(g.title); break;
        case "DD44 DOSTOVEI": if (typeof window.playDd44Shot === "function") window.playDd44Shot(g.title); break;
        case "COUGAR MAGNUM": if (typeof window.playCougarMagnumShot === "function") window.playCougarMagnumShot(g.title); break;
        case "KLOBB": if (typeof window.playKlobbShot === "function") window.playKlobbShot(g.title); break;
        case "PHANTOM": if (typeof window.playAkFireShot === "function") window.playAkFireShot(g.title); break;
        case "RC-P90": if (typeof window.playAkFireShot === "function") window.playAkFireShot(g.title); break;
        case "SHOTGUN": if (typeof window.playShotgunBlast === "function") window.playShotgunBlast(); break;
        case "SNIPER RIFLE": if (typeof window.playSniperShot === "function") window.playSniperShot(); break;
        case "GRENADE LAUNCHER": if (typeof window.playGrenadeLauncherShot === "function") window.playGrenadeLauncherShot(); break;
        case "ROCKET LAUNCHER": if (typeof window.playRocketLauncherShot === "function") window.playRocketLauncherShot(); break;
        case "MILITARY LASER": if (typeof window.playMilitaryLaserShot === "function") window.playMilitaryLaserShot(); break;
        default: break;
      }
    } finally {
      window._jchActiveGunTitle = prevTitle;
      window._jchActiveGunSfx = prevSfx;
    }
  }

  function _mountGunFxSliders() {
    const wrap = document.getElementById("qwGunFxSliders");
    if (!wrap || wrap.getAttribute("data-v56-built") === "1") return;
    const guns = Array.isArray(window.GUN_SPECS) ? window.GUN_SPECS : [];
    if (!guns.length) return;
    wrap.setAttribute("data-v56-built", "1");
    wrap.innerHTML = "";
    guns.forEach(function (g, idx) {
      const pct = Math.round(((typeof window.getGunFxVolume === "function") ? window.getGunFxVolume(g.title) : 0.85) * 100);
      const row = document.createElement("div");
      row.className = "cslider-row qw-gunfx-row";
      row.style.cssText = "display:flex;align-items:center;gap:8px;";
      const lbl = document.createElement("span");
      lbl.style.cssText = "min-width:118px;font-size:0.68rem;font-family:var(--font-mono);color:var(--text);";
      lbl.textContent = g.title;
      const slider = document.createElement("input");
      slider.type = "range";
      slider.className = "audio-slider";
      slider.min = "0";
      slider.max = "100";
      slider.value = String(pct);
      slider.id = "gunFxSlider_" + idx;
      slider.setAttribute("data-gun-fx-title", g.title);
      slider.setAttribute("aria-label", g.title + " volume");
      const valEl = document.createElement("strong");
      valEl.style.cssText = "min-width:36px;text-align:right;font-size:0.68rem;font-family:var(--font-mono);color:var(--accent);";
      valEl.textContent = pct + "%";
      slider.addEventListener("input", function () {
        const v = Number(slider.value);
        valEl.textContent = v + "%";
        if (typeof window.setGunFxVolume === "function") window.setGunFxVolume(g.title, v);
      });
      const testBtn = document.createElement("button");
      testBtn.type = "button";
      testBtn.className = "btn sm";
      testBtn.style.cssText = "padding:3px 7px;font-size:0.62rem;flex-shrink:0;";
      testBtn.textContent = "Test";
      testBtn.addEventListener("click", function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        _previewGunSound(g);
      });
      row.appendChild(lbl);
      row.appendChild(slider);
      row.appendChild(valEl);
      row.appendChild(testBtn);
      wrap.appendChild(row);
    });
  }
  window._jchMountGunFxSlidersV56 = _mountGunFxSliders;
  window._jchPreviewGunFxV56 = _previewGunSound;
  _mountGunFxSliders();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", _mountGunFxSliders);
  }
})();


// 3. Tap-to-Reload Ammo Counter & 007 Menu Click Gunshots
/* === v0.2.30 BETA: Tap-to-Reload Ammo Counter, 007 Menu Click Gunshots & Authoritative Back === */
(function () {
  "use strict";
  function _wireAmmoReload() {
    document.querySelectorAll(".qw-ammo-readout").forEach(function (el) {
      if (el.getAttribute("data-v60-reload")) return;
      el.setAttribute("data-v60-reload", "1");
      el.addEventListener("click", function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        if (typeof ev.stopImmediatePropagation === "function") ev.stopImmediatePropagation();
        if (typeof window._jchHandleAmmoReadoutTap === "function") window._jchHandleAmmoReadoutTap();
      }, true);
    });
  }
  _wireAmmoReload();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", _wireAmmoReload);

  // Fix 9: Global 007 Theme gunshot on tile, sub-folder, category, tab, or menu button clicks (silent when empty!)
  let _lastMenuShotTs = 0;
  document.addEventListener("click", function (e) {
    if (typeof hubThemeMode === "undefined" || hubThemeMode !== "007") return;
    if (e.target && e.target.closest && e.target.closest("#qwatchInteractiveWrap, .qw-ammo-readout")) return;
    const hit = e.target && e.target.closest
      ? e.target.closest(".qw-side-tile, .ff-subtile-head, .ff-cat-head-btn, .tab-btn, .owner-tab-btn, [data-dl-tab], [data-uplink-filter], [data-cal-tab], [data-act-owner], [data-act-filter], [data-open-kind], [data-ff-chain], .btn")
      : null;
    if (!hit) return;
    const now = Date.now();
    if (now - _lastMenuShotTs < 90) return;
    _lastMenuShotTs = now;
    if (typeof window._jchTileGunCycle === "function") window._jchTileGunCycle(); else if (typeof window.fireActiveQwatchGun === "function") window.fireActiveQwatchGun(false);
  });


})();


// 4. Unified 0/0 Ammo Tap & Tile Dry-Fire-Then-Reload Cycle + #qwInfAmmoBtn
(function () {
  "use strict";
  // 4. Unified 0/0 Ammo Double-Tap Full Restock + Tile Dry-Fire-Then-Reload Cycle
  let _dryFiredAtZero = false;
  let _lastZeroTapTs = 0;
  window._jchHandleAmmoReadoutTap = function () {
    if (typeof GUN_SPECS === "undefined" || !GUN_SPECS.length) return;
    const idx = (typeof activeGunIdx === "number" ? activeGunIdx : (typeof window._jchActiveGunIdx === "number" ? window._jchActiveGunIdx : 0)) % GUN_SPECS.length;
    const spec = GUN_SPECS[idx];
    if (!spec) return;
    // v0.2.30 BETA BUG 5: Single-tap reload anytime mag < magMax (including 0/0)
    if (spec.mag < spec.magMax && typeof window.reloadActiveQwatchGun === "function") { _dryFiredAtZero = false; _lastZeroTapTs = 0; window.reloadActiveQwatchGun(); return; }
    if (typeof window.reloadActiveQwatchGun === "function") window.reloadActiveQwatchGun();
  };

  window._jchTileGunCycle = function () {
    if (typeof document !== "undefined" && !document.body.classList.contains("theme-007")) return false;
    if (typeof GUN_SPECS === "undefined" || !GUN_SPECS.length) return false;
    const idx = (typeof activeGunIdx === "number" ? activeGunIdx : (typeof window._jchActiveGunIdx === "number" ? window._jchActiveGunIdx : 0)) % GUN_SPECS.length;
    const spec = GUN_SPECS[idx];
    if (!spec) return false;
    if (window.qwInfAmmo || spec.mag > 0) {
      _dryFiredAtZero = false;
      if (typeof window.fireActiveQwatchGun === "function") window.fireActiveQwatchGun(false);
      return true;
    }
    if (spec.mag === 0 && !_dryFiredAtZero) {
      _dryFiredAtZero = true;
      if (typeof window.playGunOutOfAmmo === "function") window.playGunOutOfAmmo();
      return true;
    }
    if (spec.mag === 0 && _dryFiredAtZero) {
      if (spec.res > 0) {
        const take = Math.min(spec.magMax, spec.res);
        spec.mag = take;
        spec.res -= take;
        _dryFiredAtZero = false;
        if (typeof window._jchSyncQwatchState === "function") window._jchSyncQwatchState();
        if (typeof window.playGunReload === "function") window.playGunReload();
        if (typeof window.syncGunHud === "function") window.syncGunHud();
      } else {
        if (typeof window.playGunOutOfAmmo === "function") window.playGunOutOfAmmo();
      }
      return true;
    }
    return false;
  };

  // 7. Wire #qwInfAmmoBtn immediate sync & #staticVolumeRange live gain update
  const infBtn = document.getElementById("qwInfAmmoBtn");
  if (infBtn) {
    infBtn.addEventListener("click", function () {
      window.qwInfAmmo = !window.qwInfAmmo;
      const magEl = document.getElementById("qwAmmoMag");
      const resEl = document.getElementById("qwAmmoRes");
      if (window.qwInfAmmo) {
        if (magEl) magEl.textContent = "\u221E";
        if (resEl) resEl.textContent = "\u221E";
      } else if (typeof window.syncGunHud === "function") {
        window.syncGunHud();
      }
    });
  }

})();

// 5. Canonical 300ms Long-Press Drag-to-Swap on #qw6TileGrid
  // v0.2.30 BETA Section 5: Single canonical 300ms hold-to-arm drag-to-swap on #qw6TileGrid (jch_6tile_order_v51)
  window._initLongPressSwap = function () {
    const ORDER_KEY = "jch_6tile_order_v51";
    const DEFAULT_ORDER = ["kpi-open", "deadlines", "ready-apps", "incubator", "gmail-unified", "uplinks"];
    const grid = document.getElementById("qw6TileGrid") || document.querySelector(".qw-6tile-grid");
    if (!grid || grid.dataset.v106SwapBound === "1") return;
    grid.dataset.v106SwapBound = "1";

    // Restore saved order on load
    try {
      const saved = JSON.parse(localStorage.getItem(ORDER_KEY) || "[]");
      const order = (Array.isArray(saved) && saved.length) ? saved : DEFAULT_ORDER;
      order.forEach(function (id) {
        const el = grid.querySelector('.qw-side-tile[data-open-id="' + id + '"]');
        if (el) grid.appendChild(el);
      });
    } catch (_) {}

    function saveOrder() {
      try {
        const ids = Array.prototype.slice.call(grid.querySelectorAll(".qw-side-tile")).map(function (el) {
          return el.getAttribute("data-open-id") || el.getAttribute("data-open-kind") || "";
        }).filter(Boolean);
        localStorage.setItem(ORDER_KEY, JSON.stringify(ids));
      } catch (_) {}
    }

    let timer = null;
    let armed = null;
    let startX = 0, startY = 0;
    let lastSwapAt = 0;
    let suppressClickUntil = 0;

    grid.addEventListener("contextmenu", function (e) { e.preventDefault(); e.stopPropagation(); });
    grid.addEventListener("click", function (e) {
      if (Date.now() < suppressClickUntil) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);

    grid.addEventListener("pointerdown", function (e) {
      const tile = e.target && e.target.closest ? e.target.closest(".qw-side-tile") : null;
      if (!tile) return;
      startX = e.clientX;
      startY = e.clientY;
      clearTimeout(timer);
      timer = setTimeout(function () {
        armed = tile;
        tile.classList.add("jch-drag-armed");
        grid.classList.add("is-sorting-tiles");
        suppressClickUntil = Date.now() + 600;
        try { if (window.getSelection) window.getSelection().removeAllRanges(); } catch (_) {}
      }, 300);
    });

    function handleMove(clientX, clientY, ev) {
      if (!armed) {
        if (timer && Math.hypot(clientX - startX, clientY - startY) > 10) {
          clearTimeout(timer);
          timer = null;
        }
        return;
      }
      if (ev && ev.cancelable) ev.preventDefault();
      const now = Date.now();
      if (now - lastSwapAt < 110) return;

      let target = null;
      const elAt = document.elementFromPoint(clientX, clientY);
      if (elAt && elAt.closest) {
        const cand = elAt.closest(".qw-side-tile");
        if (cand && cand !== armed && grid.contains(cand)) target = cand;
      }
      if (!target) {
        const tiles = Array.prototype.slice.call(grid.querySelectorAll(".qw-side-tile"));
        for (let i = 0; i < tiles.length; i++) {
          const t = tiles[i];
          if (t === armed) continue;
          const r = t.getBoundingClientRect();
          if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) {
            target = t;
            break;
          }
        }
      }
      if (target) {
        const marker = document.createElement("div");
        grid.insertBefore(marker, armed);
        grid.insertBefore(armed, target);
        grid.insertBefore(target, marker);
        grid.removeChild(marker);
        lastSwapAt = now;
        suppressClickUntil = now + 220;
        saveOrder();
      }
    }

    grid.addEventListener("pointermove", function (e) { handleMove(e.clientX, e.clientY, e); }, { passive: false });
    grid.addEventListener("touchmove", function (e) {
      if (e.touches && e.touches[0]) handleMove(e.touches[0].clientX, e.touches[0].clientY, e);
    }, { passive: false });

    function _release() {
      clearTimeout(timer);
      timer = null;
      if (armed) {
        armed.classList.remove("jch-drag-armed");
        grid.classList.remove("is-sorting-tiles");
        armed = null;
        suppressClickUntil = Date.now() + 150;
      }
    }
    window.addEventListener("pointerup", _release);
    window.addEventListener("pointercancel", _release);
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", window._initLongPressSwap);
  } else {
    window._initLongPressSwap();
  }

