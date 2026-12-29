# J.A.R.V.I.S. Command Hub — Architecture & Rules (v0.2.33 BETA)

## 1. Repository Structure & Strict Script Load Order
- `index.html` — Single-page HUD shell, boot overlays (007 Q-Watch CRT + Stark Arc Reactor), 6-tile hub grid, modals, and 2-level Weapon Settings subpages.
- `styles.css` — Consolidated stylesheet (Arc Cyan / Mark Gold / Crimson / Emerald / Violet + `body.theme-007` phosphor green CRT theme, 3D card holo-confetti, Display Shelf, and GPU FLIP boot transitions).
- **Strict `<script>` Load Order (Do NOT reorder):**
  1. `data.js` — `window.JCH_APP_VERSION`, schedules, apps, links, safeguarded categories, deadlines, contacts, open tasks, and all fast-food collab / Pokémon 30th datasets (`FF_CHAIN_PROFILES`, `M26_POKEMON_*`, `HOME_ALONE_DATA`, `WENDYS_HOLIDAY_BOX_DATA`).
  2. `audio.js` — `window.resolveAssetUrl()`, preloaded `HTMLAudioElement` pool, `window.JCH_AUDIO` bank (17 `.mp3` clips), Web Audio fetch/decode (`jchFetchAndDecodeAudio`), badge audio (`playBadgeSound`), gunshot SFX (`playDd44Shot`, `playKlobbShot`, `playCougarMagnumShot`, `playShotgunBlast`), synthesized weapon SFX (`playSniperShot`, `playGrenadeLauncherShot`, `playExplosionBoom`, `playRocketLauncherShot`, `playMilitaryLaserShot` scaled per weapon via `_getWeaponGainScale`), and procedural foley/clinks.
  3. `watch3d.js` — Low-poly 3D geometry builders (`makeBox`, `makeCylX`, `makeBoreHoleX`, `makeDiscX`, `makeRocketAmmoMesh3D`), all 12 weapon face arrays, `GUN_SPECS`, `AMMO_SVGS`, 3D casing/projectile/smoke physics (`ejectGunCasing`, `_jchRenderCasings`), and 2-level Weapon Settings preview renderer.
  4. `collabs.js` — Fast Food Collabs renderer (`renderCollabsCleanHtml`), M26 Pokémon 30th renderer (`_jchRenderM26Html`), Home Alone & Wendy's Holiday Box builders, in-place `NEED` / `OWNED` / `SKIP` toggles, `Master Display Shelf` / `Display Shelf` (`_jchCollabShelfV46`), and Pattern A `folderPath` breadcrumb navigator (`_jchFolderNav`).
  5. `qwatch-ui.js` — Q-Watch 3-screen swipe controller (`setQwatchScreen`), `fireActiveQwatchGun()`, `reloadActiveQwatchGun()`, `window.isWeaponReloading()`, 5-page Pause Menu (`renderQwPage2/3/4`), tap-to-reload ammo counter, and 300ms long-press drag-to-swap on `#qw6TileGrid`.
  6. `app.js` — Core state, `localStorage` persistence, `openDetail()`, `applyHubThemeVisuals()`, `startSoundscape()`, `runBootSequence()`, `renderPp73D()`, `stepBackOneLevel()`, and JSON backup export/import.
- `smoke-test.js` & `vercel.json` — Node regression test suite (`node smoke-test.js` -> `SMOKE_TEST_PASS`) and Vercel static routing/headers.
- `assets/` (115 root files) — `assets/images/collabs/` (65 `.jpg`), `assets/images/pokemon/` (33 `.jpg`), and `assets/audio/` (17 `.mp3` including `goldeneye-pause-loop.mp3` and `magnum_cylinder_spin.mp3`).

## 2. Core Single-Source-of-Truth Contracts
- **Back Navigation (`window.stepBackOneLevel()`):** Strict 9-tier hierarchy (`confirmModal` -> `ffImgLightbox` -> `subpageWeaponDetail` -> `subpageWeaponList` -> `.settings-subpage` -> `settingsModal` -> `_jchFolderNav.depth()` -> nested `detailModal` views -> `closeDetail()`). Bound in capture phase to `#closeModalBtn`, `.back-hub-btn`, `Escape`, and `popstate`.
- **Weapon Reload State (`window.isWeaponReloading()`):** Single source of truth checked by `fireActiveQwatchGun()` and `_drawMuzzleFlash()` (`renderPp73D()`). Blocks recoil, muzzle flash, tracers, and shell ejection while reloading or when `mag <= 0`.
- **Folder Drilldown (`_jchFolderNav` / `folderPath`):** Breadcrumb array driving single-node folder isolation and instant Display Shelf updates without full modal re-renders.

## 3. Preserved `localStorage` Keys, 12 Weapons & 17 Audio Clips
- **Keys:** `jarvis_command_hub_open_items_v1`, `jarvis_command_hub_usage_checks_v1`, `jarvis_command_hub_active_tab_v1`, `jarvis_command_hub_audio_v1`, `jarvis_command_hub_activity_v1`, `jarvis_command_hub_now_status_v1`, `jarvis_command_hub_crt_v1`, `jarvis_command_hub_cmd_counter_v1`, `jarvis_command_hub_theme_v1`, `jarvis_command_hub_custom_theme_v1`, `jarvis_command_hub_theme_mode_v1`, `jarvis_command_hub_contacts_v1`, `jarvis_command_hub_calendar_v1`, `jarvis_command_hub_branding_v1`, `jarvis_command_hub_pp7_speed_v1`, `jarvis_command_hub_pp7_scale_v1`, `jarvis_command_hub_pp7_spin_on_v1`, `jch_collab_owned_v28`, `jch_m26_owned_v31`, `jch_m26_boxes_v32`, `jch_m26_toys_v37`, `jch_6tile_order_v51`, `jch_gun_scale_map_v1`, `jch_gun_fx_vols_v56`.
- **12 Weapons:** PP7 (Silenced), KF7 Soviet, DD44 Dostovei, Cougar Magnum, Klobb, Phantom, RC-P90, Shotgun, Sniper Rifle, Grenade Launcher, Rocket Launcher, Military Laser.
- **17 Audio Files (`assets/audio/`):** `ak_fire.mp3`, `cougar_magnum_gunshot.mp3`, `dd44_gunshot.mp3`, `goldeneye-pause-loop.mp3`, `gun_equip_intro.mp3`, `gun_out_of_ammo.mp3`, `gun_reload.mp3`, `keyboard_tapping.mp3`, `kitty.mp3`, `klobb_gunshot.mp3`, `kuromi.mp3`, `magnum_cylinder_spin.mp3`, `pp7_shot.mp3`, `qwatch_burst.mp3`, `qwatch_full.mp3`, `spider.mp3`, `watch_chime_back.mp3`.

## 4. Coding & Anti-Regression Rules
1. **Direct Wiring Only:** Edit existing functions in place; never add `_legacy` wrappers, duplicate listeners, or new event buses.
2. **Single Source of Truth:** Route shared state through `isWeaponReloading()`, `stepBackOneLevel()`, `resolveAssetUrl()`, and `folderPath`.
3. **Delete in Place:** Remove unused functions, dead transmitters/receivers, and orphaned CSS immediately—never comment them out.
4. **Vercel Linux Safety:** Keep all 115 `assets/` files at exact lowercase repository root paths.
5. **Mandatory Verification:** Run `node --check` on all `.js` files and `node smoke-test.js` (`SMOKE_TEST_PASS`) before pushing.

- **v0.2.33 BETA:** Unified Cougar Magnum (`.357`) and Grenade Launcher (`40mm`) seated chamber discs, 3D reload rounds, and ejected casings against `MAGNUM_ROUND_SPEC` / `GRENADE_SHELL_SPEC`: live `scale * _scMult * bore.p` casing sizing, exact `casingLen` & shared `bandStartFrac`/`bandWidthFrac` driving band, `S.rimCol` rear / `S.noseR` front discs, matched `rgba(88, 130, 96, 0.3)` `0.9px` CRT strokes & spec-shaded gradients, rotated 60° Magnum bore tracking, and X-clamp removal.

- **v0.2.33 BETA:** Additive recoil pitch preserving live `pp7Yaw` viewing angle on shot, `65ms` `_jchMuzzleFlashUntil` mobile visibility guarantee (including final round), synchronous `unlockBootAudio()` + crisp `playBootStepBeep()` on all 4 boot steps (with `bootTick` allowed in `007` theme), `gun_equip_intro.mp3` moved strictly to zoom-in transition start (`9000ms`), and exact 1-to-1 `firedSlots` chamber tracking across Cougar Magnum and Grenade Launcher firing, casing ejection, and reload insertion (with unified casing/round specs kept intact).

- **v0.2.33 BETA:** Eliminated gun firing/tap rotation snap-to-zero across all 12 weapons by gating `set.pp7Yaw()`/`set.pp7Vel()` inside `_pushState(syncOrient)` in `qwatch-ui.js` (root cause: generic `_pushState()` pushed a stale cached `pp7Yaw = 0` back into `app.js` on fire/tap/reload/pointerdown), pulling live orientation on `pointerdown`, and applying auto-fire wobble directly via `get.pp7Vel()`. Added 3-state chamber tracking (`true` live / `"spent"` brass casing + dark struck primer with no front nose / `false` empty bore only between reload dump slide-out and fresh round insert) on Cougar Magnum and Grenade Launcher, synced to the cylinder's leftward (CCW) `slot * 60°` progression.

- **v0.2.33 BETA:** Verified 1:1 front/rear cylinder face chamber sync (`slot * 60° + _cylAngle`, matching bore radii `0.042`/`0.065`, and 3-state `true` / `"spent"` / `false` rendering) on Cougar Magnum and Grenade Launcher. Sorted reload `firedSlots` in continuous sequential angular order (`0° -> 60° -> 120° -> 180° -> 240° -> 300°`) relative to current cylinder angle in `qwatch-ui.js`, and tracked the active sequential slot's exact 3D bore coordinates during round insertion in `app.js`.

- **v0.2.33 BETA:** Dynamically resolves the exact 12 o'clock top-dead-center chamber (`min cos(a + angle)` in Canvas Y-down space) aligned with the barrel & firing pin when firing Cougar Magnum or Grenade Launcher (fixing Magnum previously firing 6 o'clock slot `0` instead of 12 o'clock slot `3`). Recessed front copper bullet tips (`-0.237`/`-0.2375`) and 40mm warhead noses (`-0.562`/`-0.5625`) cleanly inside their dark front chamber bores (`-0.238`/`-0.563`) with layered depth bias (`recess -0.038`, `nose -0.046`, `tip -0.056`) and zero Z-fighting.

- **v0.2.33 BETA:** Extracted single-source-of-truth `window.getTdcChamberSlot(angle)` (`qwatch-ui.js`) used by both `fireActiveQwatchGun()` and reload insertion. Added deterministic `_buildTdcReloadPlan(chambers, baseAngle)` on Cougar Magnum and Grenade Launcher so each missing round rotates CCW in `60°` steps (synced with `magnum_cylinder_spin.mp3`) until that empty chamber aligns at 12 o'clock TDC before inserting exclusively into `getTdcChamberSlot(angle)` — closing the cylinder/drum with a live `true` round already under the firing pin. Deleted all superseded sequential reload sort loops and duplicate TDC angle calculations.

- **v0.2.33 BETA:** Smoothed Cougar Magnum and Grenade Launcher `60°` CCW cylinder/drum rotations with cubic ease-out (`150ms` shot step, `320ms` pre-insert alignment, and `240ms` inter-chamber reload step — zero instant teleporting). Fixed both Q-Watch blue armor arcs (boot overlay & live CRT display in `index.html`) where top 3 of 8 segments (`data-aseg="7/6/5"`) were hardcoded dark `#1a2634`/`#1e3144` instead of `#26a6ff` (now `8/8 = 100%` matching the orange health bar). Fixed `ARCHITECTURE.md` Section 4 Rule 4 asset count from `114` to `115`, and audited all 7 JS files + `styles.css` (`0` `_legacy` wrappers).

- **v0.2.33 BETA:** Scaled ALL ejected casings (`pistol`, `magnum`, `rifle`, `shotgun`, `grenade`), fired projectiles (rocket, 40mm grenade), bullet tracers, and laser beams by live `scale * _scMult * p` across all 12 weapons (`watch3d.js`, `app.js`, `qwatch-ui.js`). Exposed `window._jchLastMuzzleTipFn` inside `renderPp73D()` so every tracer, grenade, rocket, and laser spawns directly from the exact 3D barrel bore center (fixing the missing callback that fell back to `(176, 144)` under the barrel). Fixed PP7 Silencer collar clearance (`-0.74..-0.60`, clearing `-0.58` slide face by `0.02`), Cougar Magnum outer grip panels (`Z: ±0.108..±0.128`, `Y: 0.29..0.88`, `0.013` proud of `±0.095` frame tang), and raised KF7 Soviet ejection port, chamber round, bolt carrier, charging handle, and casing spawn Y together by `Δy = -0.100` (`-0.436 -> -0.536`).

- **v0.2.33 BETA:** Raised KF7 Soviet (AK-47) ejection port cutout (`-0.632..-0.568`), bolt carrier (`-0.629..-0.571`), charging handle (`-0.619..-0.579`), `GUN_SPECS[1].ejectY`, and casing spawn (`-0.600`) onto the upper dust-cover line. Added shared `window.makeEjectionPortCutaway()` across all 7 ejection-port weapons (`PP7`, `DD44 Dostovei`, `KF7 Soviet`, `Klobb`, `Phantom`, `Shotgun`, `Sniper Rifle`) with beveled metallic rim, dark recessed interior well, angled feed ramp, stationary steel barrel chamber hood, and live chambered round (copper/brass, or red 12-gauge hull/brass on Shotgun) with layered depth bias (`recess -0.004`, `rim -0.009`, `hood -0.012`, `round -0.016`, `bolt -0.020`). Replaced PP7's stray gray breech box (`makeBox(-0.07, 0.17, -0.28, -0.17, ...)`) with a recessed cylindrical chamber hood tucked inside the frame at `y = -0.11`. Permanently eliminated Cougar Magnum handle/frame clipping by trimming the metal tang (`Y: 0.04..0.26`), keeping narrow exposed frontstrap/backstrap metal strips outside the wood grip X-bounds (`0.34..0.37` / `0.71..0.74`), and placing wood grip panels cleanly at `Z: ±0.088..±0.118`.

- **v0.2.33 BETA:** Strengthened 3D perspective near-plane clamp (`fov = 5.8`, `Math.max(2.2, fov + rz2 + 3.4)`) in `app.js` and `watch3d.js` plus refined painter's depth weighting (`0.85 * avgZ + 0.15 * minZ`) so long barrels (Rocket Launcher, Grenade Launcher) never clip or invert end-on (`0°`/`180°` yaw). Upgraded `makeBoreHoleX()` across all 12 weapons with multi-ring beveled steel muzzle crowns (`isMuzzleCrown`, `doubleSided: true`, `-0.018` bias), chamfered shadow steps, and deep recessed rifled bores (`isMuzzleBore`, `doubleSided: true`, `-0.010` bias), plus Rocket Launcher front blast shield & rear exhaust vent ring, Grenade Launcher thick muzzle collar, Shotgun front brass bead sight & 12-gauge collar, and Sniper Rifle fluted muzzle brake rings.

- **v0.2.33 BETA (Master Unified Build):** Added `3000ms` post-shot idle auto-rotation hold (`window.lastWeaponFireTimestamp`), `window.isWeaponBoltCycling()` fire lockout, and reload spam guard (`reloadActiveQwatchGun`). Rebuilt Cougar Magnum in brushed gunmetal (`#555e68`/`#6b7580`/`#97a2af`/`#3b424a`) with tubular under-barrel ejector rod housing + button, swept single-action spur hammer, watertight tapered walnut plow-handle grip with medallion, and anti-flicker flutes (`+0.0025` radial, `depthBias: -0.012`). Upgraded RC-P90 top magazine unload upward (`~2100ms` pacing), added Sniper turned-down bolt handle & spherical knob, implemented `window.sanitizeWeaponMesh()` + hybrid `0.70/0.30 + depthBias` sorting, upgraded `playShotgunBlast()` to 4-layer WebAudio chain with `±4%` variation, and removed `_spinSynthFallback` so `playMagnumCylinderSpin()` routes exclusively to `assets/audio/magnum_cylinder_spin.mp3` (gain `>= 0.90`).

- **v0.2.33 BETA:** Fixed remaining boot Q-Watch CRT SVG blue armor arc (`index.html:66–68` top 3 segments switched from dark `#1a2634`/`#1e3144` to bright `#26a6ff`, completing `8/8 = 100%` across all 3 watch SVGs). Upgraded `sanitizeWeaponMesh()` (`watch3d.js`) to recursive quad bisection (`MAX_EDGE = 0.16`, `MAX_DEPTH = 6`) eliminating all oversized quads across all 12 weapons and enforced `maxQuadEdge <= 0.16` in `smoke-test.js` Test 12/12.

- **v0.2.33 BETA:** Eliminated visible interior subdivision wireframe grid lines across gun models by tagging split quads `isSubdivided: true` in `sanitizeWeaponMesh()` (`watch3d.js`) and applying a same-color fill-bleed stroke (`lineWidth = 0.7`, `lineJoin = "round"`) in `renderPp73D()` (`app.js`) instead of contrasting `rgba(88, 130, 96, 0.3)` CRT-green strokes — keeping `maxQuadEdge <= 0.16` intact with seamless solid surfaces.


### Permanent Architecture Rules (Enforced `v0.2.33 BETA+`)
5. **Zero-Clipping, Zero-Floating & End-On Barrel Safety Rule:** Never leave disconnected, floating, or intersecting sub-parts on any weapon. Every barrel, rail, charging handle, dust cover, and magazine sub-part must attach flush (`>= 0.002` clearance, zero overlap, zero floating gaps) to its parent assembly and move with its parent animation transform. Furthermore, the 3D perspective near-plane clamp (`z > 2.6`) and muzzle-ring depth sorting must guarantee zero end-on barrel clipping (`0°`/`180°` yaw) across all 12 weapons, including DD44 Dostovei and Rocket Launcher.
6. **Strict 1-to-1 Weapon Audio Routing Rule:** Every weapon must route by exact weapon ID/title in a single explicit `switch` statement with ZERO default fallback to `pp7_shot.mp3` and ZERO dual-stacked `.mp3` + synth firing layers.
7. **Inspect Before Adding Rule (Zero Stacked Parts):** Before adding any new mesh, cutaway, cover, or helper to any weapon or UI module, ALWAYS inspect the existing geometry and functions in that exact coordinate zone first. Never layer new parts over existing ones. If an older mesh, wall, or port occupies the same space, delete or replace it in place so only ONE clean assembly exists.
8. **Unified Magazine-Weapon Class Rule (All 7 Magazine Weapons Together):** Every weapon with a detachable magazine (`PP7 (Silenced)`, `KF7 Soviet`, `DD44 Dostovei`, `Klobb`, `Phantom`, `RC-P90`, `Sniper Rifle`) belongs to one unified Magazine + Deadbolt/Slide class for upper receiver/slide ejection ports, stainless dust covers, and bolt/slide reciprocation. NEVER patch a single magazine weapon in isolation, and NEVER alter or break existing detachable magazine meshes, magazine wells, magazine reload transforms, or the 5 non-magazine weapons (`Cougar Magnum`, `Shotgun`, `Grenade Launcher`, `Rocket Launcher`, `Military Laser`).
9. **Plug-and-Play Data-Only Collab Contract:** Any new fast-food collab, brand, folder, or item set MUST be added strictly as structured data in `data.js` (`FF_CHAIN_PROFILES` or collab catalog arrays) using exact lowercase `assets/images/collabs/<slug>.jpg` paths. NEVER duplicate folder navigation, Display Shelf rendering, or back-button handlers in `collabs.js` or `app.js` — every new collab automatically inherits `_jchFolderNav`, `window.stepBackOneLevel()`, centered `object-fit: contain` image framing, and live Display Shelf updates without modifying existing Collab UI logic.



## Release Notes — v0.2.33 BETA
- **Unified All-7-Magazine-Weapons Integrated Bolt & Dust-Cover Overhaul (Rules #5, #7, #8):**
  - `KF7 Soviet`: Recessed 3-band brushed stainless bolt carrier inside right-side receiver track (`z: 0.068..0.078`), with only the upturned charging handle stem & knob protruding outward (`z: 0.080..0.178`).
  - `Sniper Rifle`: Seated cylindrical stainless bolt inside tubular rear receiver bore (`z = 0.082`, `r = 0.024`); upgraded full-throw bolt-action cycle to `dx = +0.54` with peak-retraction `7.62x51mm` casing ejection at `420ms` (`920ms` fire lockout).
  - `Phantom`, `RC-P90`, `Klobb`, `PP7`, `DD44`: Verified every `isDustCover: true` cover sits inside its recessed cutout channel (`Phantom` moved `z: 0.104..0.111`), `RC-P90` tagged `isSteelEdge: true`.
  - `smoke-test.js`: Added **Test 16/16** verifying recessed bolt/dust-cover clearances across all 7 magazine weapons and Sniper `dx = 0.54` + `420ms` ejection.


### Permanent Architecture Rule #12 — Single-File `update.zip` Release Staging
12. **Single-File `update.zip` Release Staging:** On every release:
    (a) Develop and verify (`node --check` + `node smoke-test.js`) inside `Source — vX.Y.Z/` and `Public Source — vX.Y.Z/`.
    (b) Package `update.zip` (all 11 flat root files + full `assets/` directory, excluding any `.zip` files, verified with `zipfile.testzip()`) into `Current — vX.Y.Z/update.zip` and `Public — vX.Y.Z/update.zip`.
    (c) Keep `Current — vX.Y.Z/` and `Public — vX.Y.Z/` strictly **single-file** (`update.zip` ONLY — zero loose `.js`, `.html`, `.css`, `.md`, or `assets/` folders in those release folders).


### Permanent Architecture Rule #13 — Mandatory Top-Right `← Back` Full-Screen Menu Standard
13. **Mandatory Top-Right `← Back` Full-Screen Menu Standard:** Every menu, sub-menu, drawer, or screen across the entire app (existing and all future additions) MUST render inside the canonical full-screen `.detail-sheet` / `.settings-subpage` shell with the sticky top `.detail-head` header and the exact `.back-hub-btn` (`← Back`) button pinned in the top-right corner, wired through `window.stepBackOneLevel()`. Never create a popup menu without the top-right `← Back` button, never use `×` close buttons, never use `window.prompt()`, and never nest bordered folder boxes inside each other.

## Release Notes — v0.2.33 BETA
- **PP7 Dust Cover `+Z` Winding Fix (`watch3d.js`, `smoke-test.js`):** Reversed `PP7_FACES` `oval()` vertex winding (`-(i / segs) * Math.PI * 2`) and added `isRightSideDetail: true` so the right-side port rim, dark well, and brushed stainless dust cover render visibly at rest and slide back (`0.85`).
- **Canonical Full-Screen Menus & Rule #13 (`index.html`, `app.js`, `styles.css`):** Deleted `#aiSquadModal` popup, `.ai-squad-card`, `#closeAiSquadBtn` (`×`), and `window.prompt()`. Converted **AI Squad**, **`+ New Bot`**, **Add Contact**, and **Edit Contact** into full-screen Hub menus inside `#detailModal` with top-right `← Back` wired through `stepBackOneLevel()`, stripped nested `.ff-subtile` folder borders/padding, and added Rule #13.
- **KF7 Bolt Z-Buffer Override & Uplink Audio (`app.js`, `index.html`, `smoke-test.js`):** Removed `detailOverlay: true` and `portLayer: "bolt"` from KF7's 3 internal bolt carrier boxes (`depthBias: 0.004`), retained `-0.028` only on the charging handle, added `Test` typing sound button in Settings, and routed `#openAiSquadBtn` / `#toggleAddContactDrawer` through `fireActiveQwatchGun(false)` in `007` theme.

## Release Notes — v0.2.33 BETA
- **Unified 7-Magazine-Weapon Overhaul (`watch3d.js`, `app.js`, `qwatch-ui.js`, `smoke-test.js`):**
  - Unified post-magazine two-stage deadbolt pull (`180ms`) -> hold (`50ms`) -> slam release (`120ms`) across `KF7 Soviet` (`+0.42`), `Klobb` (`+0.20`), `Phantom` (`+0.28`), and `RC-P90` (`+0.24`).
  - Fixed `PP7` & `DD44` curved dust cover `doubleSided: true`, `isRightSideDetail: true`, `depthBias: -0.010`, and slide-synced travel (`0.85`).
  - Merged `KF7` solid rear gunmetal receiver wall (`depthBias: -0.024`, removed `isKf7SlotWell`), recessed `KF7` / `Phantom` / `Klobb` bolts & dust covers (`depthBias: -0.014`), carved `Klobb` right-side port + `isKlobbChargingKnob` track (`0.20`), sculpted `Sniper Rifle` receiver cutout (`dx=0.22`), and reversed `RC-P90` charging handle (`+0.24`) with bright stainless cocking channel & deepened underside dust cover.
- **4-Bot Rules-Trained AI Squad + Bot Settings + Voice-to-Text (`app.js`, `styles.css`):** Added `Gemini` handoff specialist alongside `J.A.R.V.I.S.`, `Q-Branch`, and `Archivist` with `JCH_RULES_CHARTER`, full-screen Rule #13 `ai-squad-bot-settings` menu, Google-style mic pulse/equalizer voice-to-text, 4 quick-action chips, and one-tap `Copy Handoff`.

## Release Notes — v0.2.33 BETA
- **Klobb Forward Deadbolt Knob (`app.js`, `smoke-test.js`):** Rear selector dial (`c[0]===56`, `x: 0.45..0.70`) locked stationary; forward barrel-side deadbolt knob (`c[0]===40`, `x: -0.21..-0.145`) reciprocates `+0.24` inside relocated forward guide slot (`x: -0.22..0.10, y: -0.182..-0.158, z: -0.116..-0.114`).
- **5000ms Auto-Spin Pause & Menu Tab Gunfire (`app.js`, `watch3d.js`, `qwatch-ui.js`):** Added `window.lastWeaponInteractTimestamp` across `#qwatchInteractiveWrap` and `#qwWeaponPreviewCanvas` holding auto-spin for `5000ms`; added `.owner-tab-btn` and filter tabs to the 007 Theme gunfire click listener.
- **Uplink Audio & Archivist Collab Importer (`audio.js`, `collabs.js`, `app.js`):** Eagerly pre-decoded `keyboard_tapping.mp3` into `window._jchKeyboardTapBuf` with `audioPrefs`/pool fallback; added `jchNormalizeCollabProfile` & `jchImportFullCollabProfile` + auto-detected fenced JSON `Add to Fast Food Collabs` and `Copy collabs.js Snippet` buttons on Archivist replies.

## Release Notes — v0.2.33 BETA
- **Single Clean Hero & Real Studio Artwork (`app.js`, `data.js`, `collabs.js`, `styles.css`):** Removed `.ff-crop-strip` and `crops` arrays so chain showcases display strictly 1 hero photo; replaced `assets/images/pokemon/box-01.jpg`..`box-03.jpg` with full-size cardboard Happy Meal collector boxes (no keyring clasps); replaced all 8 `HOME_ALONE_DATA` SVGs + `mcd-home-alone` banner with verified `>5KB` `600x600` studio JPEGs (`collab-66.jpg`..`collab-73.jpg`).
- **AI Squad Rich Markdown, Gemini Persona & Thread Bar (`app.js`, `styles.css`):** Added `_formatSquadMarkdown()` (copyable fenced code blocks, `###` headings, bold, inline code, bullet lists), lead-architect `Gemini` persona, and `jch_gemini_thread_url_v1` quick-launch bar inside the `Gemini` tab.
- **Archivist Strict Box vs. Toy Taxonomy & Custom Collab Lifecycle (`collabs.js`, `app.js`):** Added `jchHydrateCustomCollabs()`, `jchDeleteCustomCollab()`, `jchNormalizeCollabImage()`, and `jch_custom_collabs_ls_v1` persistence with one-tap `Delete Collab`.
- **Google-Style Auto-Stop Voice-to-Text (`app.js`, `styles.css`):** Upgraded `_toggleVoice()` to `continuous: true` with `5000ms` initial no-speech timeout, `1600ms` silence auto-stop (`700ms` on `onspeechend`), `400ms` hard unlock, explicit `✓ Done` / `×` controls, and automatic stop on modal close/back.

## Release Notes — v0.2.33 BETA
- **Gemini 3.5 Model Upgrade & Auto-Migration (`app.js`, `smoke-test.js`):** Replaced deprecated `gemini-2.5-flash` / `gemini-2.5-pro` across `DEFAULT_BOTS`, `_callGemini()`, and `#bsModel` with `gemini-3.5-flash-lite` and `gemini-3.5-pro` (with automatic fallback retry to `gemini-3.5-flash-lite` on availability errors). Added automatic migration inside `_mergeDefaultBots()` so cached `localStorage` bots (`jch_ai_squad_bots_v1`) upgrade automatically.
- **Historical Collab Archive Routing (`collabs.js`):** Normalized `isPrevious` flag (`raw.isPrevious || year < 2026`) and updated `jchSaveCustomCollab()` to attach past-year imported collabs directly under the matching chain's `previous` array (`Previous Collabs -> <Year>`) without creating duplicate chain tiles.

## Release Notes — v0.2.33 BETA
- **PP7 Stationary Brushed Stainless Barrel Hood (`watch3d.js`, `app.js`):** Kept `isBarrelHood` stationary (`!isSlidePart`) at `z = 0.111` (`depthBias: -0.022`), recessed port well to `z = 0.1075` and `9mm` round to `z = 0.1095`.
- **KF7 Rear Bolt Recess & 68ms Ejection (`app.js`, `qwatch-ui.js`):** Recessed KF7 internal bolt carrier (`z: 0.056..0.068`), bounded `_bMax` / `_dbMax` to `0.36`, added `0..55..85..175ms` peak hold, and delayed casing ejection from `35ms` to `68ms`.
- **Contact Click, Squad Declutter, Live Voice EQ & Cache-Bust (`app.js`, `index.html`, `styles.css`):** Restored `.uplink-card[data-open-kind="contact-detail"]` click delegation, hid `#squadKeyInput` once saved (`API Key ✓` badge + Replace/Clear inside Bot Settings), added live Web Audio `AnalyserNode` equalizer driving `.squad-eq span`, removed `[data-app-version]` hiding rule, and appended `?v=0.2.30` cache-busters.

### Permanent Architecture Rule #14 — Google Drive Auto-Deploy Drop
14. **Google Drive Auto-Deploy Drop:** On every future release build (`v0.2.33 BETA` onward), automatically copy `Current — vX.Y.Z/update.zip` into `JCH_AUTO_DEPLOY/update.zip` and `Public — vX.Y.Z/update.zip` into `JCH_AUTO_DEPLOY_PUBLIC/update.zip` (keeping strictly 1 file inside each drop folder — NEVER placing `JARVIS_CODE_BUNDLE.txt` inside either drop folder).

## Release Notes — v0.2.33 BETA
- **007 Boot Screen Cleanup (`styles.css`):** Removed `.boot-arc-emblem` from `html.init-007` flex display override and locked `display: none !important;` so the cyan ring never shows under the Q-Watch.
- **PP7 Barrel Hood Z-Depth Fix (`watch3d.js`):** Recessed PP7 inner frame to `z = 0.072`, dark recess to `z = 0.1065` (`depthBias: -0.002`), `9mm` round to `z = 0.108` (`depthBias: -0.006`), and stationary brushed stainless hood to `z = 0.112` (`depthBias: -0.010`, effective `0.102`).
- **Clickable Contact Cards (`app.js`):** Wired `.uplink-card[data-open-kind="contact-detail"]` delegation inside `detailModal` and ensured `contact-detail` sets `data-active-kind="contact-detail"` and opens `#detailModal` with `open` + `holo-flash`.
- **KF7 Rear Bolt & 72ms Ejection (`app.js`, `qwatch-ui.js`):** Bounded `_bMax`/`_dbMax` to `0.34` (`0.90 + 0.34 = 1.24 <= 1.628` rear wall) and delayed casing ejection to `72ms`.

## Release Notes — v0.2.33 BETA
- **WebGL Z-Depth Handedness Fix (`app.js`, `smoke-test.js`):** Fixed `toNdcZ` sign convention (`-z / 6.0`) and `p.z - _zBias` so camera-facing `+Z` faces and negative `depthBias` offsets strictly produce smaller/more-negative NDC Z under `gl.LEQUAL`, fixing PP7 brushed stainless barrel hood occlusion behind interior walls.
- **KF7 Soviet Full-Travel `_bMax = 0.42` & 76ms Ejection (`app.js`, `qwatch-ui.js`):** Matched KF7 firing `_bMax = 0.42` to reload `_dbMax = 0.42` (`0..55..90..180ms`), delayed casing ejection to `76ms`, and kept the `7.62×39mm` chamber round visible during `_jchKf7ReloadState` (`cosY > 0.15`).

## Release Notes — v0.2.33 BETA
- **Stark (`jarvis`) Boot Overlay Isolation & Unlock Failsafe (`styles.css`, `app.js`):** Hid `.boot-qwatch-bars` and `.qw-boot-watch-wrap` in `jarvis` theme, centered `.boot-arc-emblem` (`display: grid !important;`), pinned `#bootEngageBtn` (`pointer-events: auto !important; z-index: 20 !important;`), enforced unlocked `.app-shell` visibility/pointer-events, and added `window._jchUnlockBootHud()` + double-tap `#bootOverlay` failsafe.
- **WebGL Z-Depth & KF7 Checks Verified (`app.js`, `qwatch-ui.js`, `smoke-test.js`):** Verified `toNdcZ = -z / 6.0`, `p.z - _zBias`, PP7 stationary brushed stainless barrel hood, KF7 `_bMax`/`_dbMax = 0.42`, `76ms` ejection delay, and reload chamber round visibility (`cosY > 0.15`).
- **Live Deployment Detector (`v0.2.33 BETA` update):** Background poller in `app.js` fetches `./data.js?t=` + `Date.now()` (`cache: "no-store"`) every `25000ms` and on `visibilitychange` (`document.visibilityState === "visible"`), parses `window.JCH_APP_VERSION`, plays `playBootStepBeep(2)` chime, fires a native `Notification` alert (requesting permission once on first user tap when `"default"`), and renders a deduplicated clickable `.jch-live-update-banner` (`"UPDATE LIVE: <newVer> — TAP TO APPLY"`) that calls `window.location.reload()`.
## v0.2.33 BETA — 12-Weapon 3D Depth & Mechanics Audit
- **Pure WebGL `zBias` Separation (`app.js`):** Removed `0.30 * (_minZ - _rawAvgZ)` bleed from WebGL `_zBias` calculation (previously recovered via `f.avgZ - _rawAvgZ`), which caused tilted receiver/box faces to jump forward ahead of flat detail overlays across all 12 weapons. Every projected face now carries an isolated `zBias` field (combining `face.depthBias`, `isInnerBarrel`, `isMuzzleCrown`, `isMuzzleBore`, `pumpDepthBias`, and `detailOverlay` deltas) passed verbatim to `toNdcZ(p.z - _zBias)`.
- **2D Canvas Fallback Painter Sort (`app.js`):** Added back-to-front `proj.slice().sort((a, b) => b.avgZ - a.avgZ)` on the non-WebGL fallback path so smaller/negative `avgZ` overlays always draw last.
- **12-Weapon Audit Confirmed:** Verified `toNdcZ = -z / 6.0` matches `nzRaw > 0` CCW `+Z` camera-facing winding, negative `depthBias` shifts closer under `gl.LEQUAL`, and all 12 weapons (`PP7`, `KF7`, `DD44`, `Cougar Magnum`, `Klobb`, `Phantom`, `RC-P90`, `Shotgun`, `Sniper Rifle`, `Grenade Launcher`, `Rocket Launcher`, `Military Laser`) pass geometry, moving-part, ejection (`KF7 76ms`), and reload checks.
## v0.2.33 BETA — Pitch-Black Boot, Watch in Both Themes & Clean 007 UI
- **Pitch-Black Boot Screen & 2500ms Watchdog (`styles.css` / `app.js`):** Forced `html, body.boot-locked, #bootOverlay` to `#000000` and kept `.app-shell` strictly hidden (`opacity: 0; visibility: hidden; pointer-events: none;`) until `window._jchUnlockBootHud()`. Wrapped boot SFX/timer callbacks inside `try { ... } catch (err) { console.warn(err); }` and added a `2500ms` boot watchdog timer that cleanly enables `#bootEngageBtn` (`opacity: 1; pointer-events: auto; disabled = false`).
- **Q-Watch Visible in Both Themes (`styles.css`):** Removed `body.theme-jarvis #qwatchInteractiveWrap { display: none !important; }` so `#qwatchInteractiveWrap` stays interactive in both `007` and `jarvis` themes.
- **Clean `007` UI (`styles.css`):** Hidden extra bars (`.toolbar-row`, `.tab-bar`, `.now-bar`, `.status-strip`, `.qwatch-hero-banner`, and non-gear `.hud-header` items) in `body.theme-007` so only the Q-Watch, 6 Hub Tiles, and top-right Settings gear render. Gated `.jch-live-update-banner` behind `.is-live`.
## v0.2.33 BETA — Single Q-Watch Bar on 007 Theme & Smooth 100% Boot Completion
- **Strictly One Loading Bar Per Theme (`styles.css`):** In `007` theme (`body.theme-007`, `html.init-007`, `#bootOverlay.theme-007`), `.boot-progress-wrap`, `#bootStatus`, `#bootPct`, `#bootHex`, and `.boot-arc-emblem` are hidden (`display: none !important;`) so only the Q-Watch unit and its single built-in bar render. In `jarvis` theme (`body.theme-jarvis`), `.boot-qwatch-bars` and `.qw-boot-watch-wrap` stay hidden so only `.boot-arc-emblem` + `.boot-progress-wrap` render.
- **Deterministic `0% -> 100%` Boot Progression (`app.js`):** Added `initDeterministicBootV92` (`0% -> 25% -> 50% -> 75% -> 100%` over `1400ms`, updating both `#bootProgressFill`/`#bootPct` and `#qwBootCrtBarFill`/`#qwBootCrtPct`) plus `window._jchCompleteBootProgress()` invoked by the `2500ms` failsafe watchdog to guarantee `100%` / `"ONLINE"` and a centered, clickable `#bootEngageBtn`.
## v0.2.33 BETA — Permanent Dead-Code Gate (Rule #3), Boot Wait-for-Engage & Uplinks MP3 AudioBuffer
- **Permanent Dead-Code Gate (Rule #3 — Test 18 in `smoke-test.js`):** Every build automatically scans `styles.css` for `#id` selectors and fails if any `#id` is absent from both `index.html` and all 6 `.js` files, verifies zero boot auto-dismiss timers, and asserts pure Web Audio `AudioBuffer` double-tick scheduling (`_ktBuf.duration + 0.08`).
- **Pruned Dead Code in `v0.2.33 BETA`:** Removed orphaned `#signalScopeCanvas` selector and orphaned `#settingsBtn` exclusion from `styles.css`; deleted superseded `1800ms` boot auto-unlock `setTimeout` and dead `HTMLAudioElement` fallback inside `playUplinkTapSound()` in `app.js`.
- **Boot Wait-for-Engage (`app.js`):** Boot progression runs smoothly `0% -> 100%` over `1800ms` (`STANDBY` → `ONLINE`) and waits strictly for the user's tap on `#bootEngageBtn` to call `window._jchUnlockBootHud()`.
- **Transmission Uplinks `keyboard_tapping.mp3` (`app.js` / `audio.js`):** Pure pre-decoded Web Audio `AudioBuffer` playback via unlocked `AudioContext`; every 3rd tick with `doubleEvery3rd` enabled schedules the second burst sample-accurately at `(_ktBuf.duration + 0.08)s` and stops cleanly on `stepBackOneLevel()`.
## v0.2.33 BETA — Full Cold-Boot Sequence Restored on Launch
- **Root Cause & Fix (`index.html` / `styles.css` / `app.js`):** On cold launch in `007` mode, the `<head>` inline script queried `#bootOverlay` before it existed in the DOM (so `#bootOverlay` lacked `.theme-007`), while two legacy `setTimeout` callbacks inside `_runJarvisBootChoreo()` and `runBootSequence()` still auto-added `.boot-hidden`. Now `#bootOverlay` receives `.theme-007` immediately in `initDeterministicBootV92`, `body.boot-locked #bootOverlay:not(.boot-hidden)` forces pitch-black `#000000` full-screen visibility, `runBootSequence()` + the `1800ms` deterministic `0% -> 100%` bar run automatically on every launch and wait strictly for the user's tap on `#bootEngageBtn`, and `window._jchReplayBootSequence()` resets progress to `0%` cleanly for **Replay Intro Sequence**.
## v0.2.33 BETA — Boot Unlock Fix & Full Self-Troubleshooting Audit
- **Root Cause of Missing `#bootEngageBtn` (`styles.css` / `app.js`):** `#bootOverlay.boot-running .boot-engage-btn { display: none !important; }` overrode inline `eb.style.display = "inline-flex"`, while `runBootSequence()` also set `bo.style.pointerEvents = "none"` and `window._bootEngaged = true` (which bypassed the watchdog). Removed the `.boot-running` hide rule, added `#bootOverlay.boot-ready #bootEngageBtn, #bootEngageBtn.is-ready` (`display: inline-flex; opacity: 1; visibility: visible; pointer-events: auto; z-index: 30`), set `window._jchBootReadyToEngage = true` at `100%` (`ONLINE`), and enabled tap-anywhere unlock on `#bootOverlay` once ready.
- **Static DOM Audit Fixes (`app.js` / `collabs.js`):** Null-guarded 8 dynamic collab form `getElementById(...).value` chains (`cfChain`, `cfTag`, `cfTitle`, `cfDates`, `cfDetails`, `cfcChain`, `cfcTitle`, `cfcEnd`).
- **Tap-to-Boot Sequence Order & `deploy-alert.txt` Engine (`v0.2.33 BETA` in-place update):** On page load, `#bootOverlay` waits on pure `#000000` at `0%` (`STANDBY`) with `.app-shell` and `#qw6TileGrid` hidden and `#bootEngageBtn` immediately visible/clickable (zero auto-start). Tapping `#bootEngageBtn` unlocks audio and runs `runBootSequence()` + `_startDeterministicProg()` (`0% -> 100%` over `1800ms`), then auto-unlocks via `window._jchUnlockBootHud()` after a `220ms` beat. `smoke-test.js` automatically writes `deploy-alert.txt` with synced `🟢`/`🟡`/`🔴` status circles (`Personal Hub` vs `Friend Hub`); `initLiveDeploymentDetector()` fetches `./deploy-alert.txt?t=` to show the matching circle inside `.jch-live-update-banner` and native `Notification`.
## v0.2.33 BETA — Full Multi-Stage Boot Sequence, Watch Zoom & CRT Power-On
- **Restored Full Cinematic Boot (`app.js` / `smoke-test.js`):** Replaced the rushed `1800ms` timer + `2500ms` watchdog + premature `v95TapUnlock` click-anywhere handler with a full `5800ms` multi-stage progression (`0% -> 18% -> 36% -> 58% -> 78% -> 92% -> 100%`, synchronized `playBootStepBeep()`, watch zoom / `qw-crt-tv-off` / `boot-zooming`, and post-unlock `qw-tv-power-on` CRT flash), `"ENGAGING..."` button lock against double-taps, and an `8500ms` safety-net watchdog. Background behind `#bootOverlay` remains pitch black (`#000000`) until the final CRT power-on transition completes.
## v0.2.33 BETA — Boot Collision Fix, Double-Beep Elimination & Header Restoration
- **Double-Beep Boot Collision Fixed (`app.js`):** Added strict single-instance lock (`window._jchBootRunning`), bound `#bootEngageBtn` once via `dataset.v97Bound`, and removed the duplicate `playBootStepBeep(idx)` call inside `_startDeterministicProg()` so only `runBootSequence()` drives each step beep once.
- **Guaranteed `#bootOverlay` Dismissal (`app.js` / `styles.css`):** `window._jchUnlockBootHud()` now resets `window._jchBootRunning = false` and explicitly sets `bo.style.display = "none"` alongside `.boot-hidden` (`display: none !important; opacity: 0 !important; visibility: hidden !important; pointer-events: none !important;`).
- **Top Command Hub Header & Settings Gear Restored (`styles.css`):** Deleted the broken `.header-actions` exclusion rule (which matched `.brand` and `.header-right` in `007` mode, hiding the entire header and `#openSettingsBtn`) and forced `body:not(.boot-locked) .hud-header`, `.brand`, `.header-right`, and `#openSettingsBtn` visible (`display: flex !important; opacity: 1 !important; z-index: 50 !important;`) in both `007` and `jarvis` themes.
## v0.2.33 BETA — Single Smooth GPU Boot Zoom (Zero Double-Pop)
- **Root Cause & Fix (`styles.css` / `app.js`):** A competing `0.46s` FLIP `translate3d(...)/scale(...)` override inside `runBootSequence()` fired during the `boot-zooming` stage while `_startDeterministicProg()` dismissed `#bootOverlay` after only `420ms`, causing a double-pop and snap-back. Removed the competing `0.46s` override, added a single unified GPU transition (`animation: none !important; transition: transform 1.1s cubic-bezier(0.22, 1, 0.36, 1) !important; transform: scale(1.22) !important;`) on `#bootOverlay.boot-zooming .qw-boot-watch-wrap` and `.boot-arc-emblem`, held the zoomed scale until `#bootOverlay` closes (`1150ms`), and reset inline transforms cleanly in `window._jchReplayBootSequence()`.
## v0.2.33 BETA — Unified Boot Timeline, Recessed PP7 Port Cover & KF7 Bolt Fix
- **Single Boot Timeline (`app.js` / `styles.css`):** Eliminated dual-timer collision by clearing boot timers inside `window._jchUnlockBootHud()`, guarding legacy `6000ms`/`7640ms`/`8000ms`/`8460ms` callbacks inside `runBootSequence()`, and running one smooth GPU zoom (`scale(0.88) -> scale(1.16)` over `0.85s cubic-bezier(0.22, 1, 0.36, 1)`) followed by a single `qw-tv-power-on` reveal.
- **PP7 Recessed Stainless Cover (`watch3d.js` / `app.js`):** Seated `isBarrelHood` recessed at `z = 0.1045 / 0.1050` (`rx * 0.88`, `ry * 0.82`, `doubleSided: false`, `depthBias: -0.007`), hiding once `_slideTravel > 0.14` so the brass `9mm` round renders cleanly in front on slide recoil with zero top pop-up.
- **KF7 Bolt Horizontal Lock & Left-Side Cull (`app.js`):** Removed upward `-0.016` Y-lift on KF7 `isDustCover` (strictly horizontal track `ly += 0`), tagged KF7's 3 internal bolt carrier boxes (`z: 0.056..0.068`) with `isRightSideDetail: true`, and culled `isRightSideDetail` faces when `cosY < -0.15` to eliminate left-side bleed.
## v0.2.33 BETA — Theme-Switch Replay, Hide ENGAGE on Tap, Resume Music & 3D Weapon Fixes
- **Audio & Boot Lifecycle (`app.js` / `styles.css`):** `[data-hub-theme-pick]` stops active music, switches theme, and invokes `window._jchReplayBootSequence()` (deleting duplicate reset lines). Tapping `#bootEngageBtn` immediately hides the button (`#bootOverlay.boot-running #bootEngageBtn { display: none !important; }`) and starts the active theme's background music (`bond-watch` / `stark-v3`). Completely deleted the 6 orphaned raw `setTimeout` blocks (`6000ms`–`8460ms` & `_preFlipRects`) inside `runBootSequence()`.
- **PP7 Brushed Stainless Cover (`watch3d.js` / `app.js`):** Positioned `isBarrelHood` at `z = 0.1072` (`rx * 0.84, ry * 0.76`, `depthBias: -0.0045`, `doubleSided: false`), sliding backward smoothly with `_slideTravel * 0.85` and hiding once `_slideTravel > 0.12`.
- **KF7 Bolt Carrier Z-Order (`app.js`):** Moved KF7's 3 internal brushed stainless bolt carrier boxes to `z: 0.072..0.080` with `depthBias: -0.016` (effective `z = 0.096`), keeping `isRightSideDetail: true`.


## v0.2.33 BETA — PP7 Rectangular Ejection Port Cutout, Sliding Stainless Dust Cover & Empty Slide Lock
- Rebuilt `PP7_FACES` right-side slide wall around a precision-aligned rectangular/beveled Walther PPK ejection port cutout (`x: -0.14..0.24`, `y: -0.235..-0.105`), keeping left slide wall (`z: -0.106..0.00`) 100% solid and tagging rear wall `x: 0.24..0.80` with `depthBias: -0.022`.
- Added stationary dark gunmetal steel chamber well (`[26, 31, 38]`, `z = 0.096`, `depthBias: -0.002`), angled steel feed ramp (`[74, 82, 92]`, `z = 0.097`, `depthBias: -0.003`), beveled metallic rim (`[128, 138, 150]`, `z = 0.098`, `depthBias: -0.004`, `isSlidePart: true`), stationary brass 9mm chamber round (`z = 0.100`, `depthBias: -0.006`, hidden when `gSpec.mag <= 0`), and brushed stainless dust cover (`z = 0.1035`, `depthBias: -0.008`, `isSlidePart: true`, `1:1` recoil, hidden when `_slideTravel > 0.18`).
- Tightened `renderPp73D()` `isRightSideDetail` camera-facing cull to `cosY <= 0.05` and fixed `_jchRenderBotSettingsInto(itemId)` → `_jchRenderBotSettingsInto(id)`.


## v0.2.33 BETA — Restored Weapon/Foley Audio Helpers & PP7 Oblique-Angle Port Visibility
- Restored `_makePumpWsBus(ctx, dest, drive)` (soft-clipping WaveShaper bus via `_makeSoftClipCurve`) and all 9 missing Web Audio helpers on `window` routed through `sfxBus`: `playSniperShot`, `playGrenadeLauncherShot`, `playExplosionBoom`, `playRocketLauncherShot`, `playMilitaryLaserShot`, `playShotgunShellInsert`, `playGrenadeRoundInsert`, `playRocketTubeLoad`, and `playCasingGroundClink(ammoType)`.
- Updated `renderPp73D()` `isEjectionPort` cull in `app.js` to keep PP7's right-side chamber well, beveled rim, `isChamberRound`, and brushed stainless dust cover visible at all oblique right-side angles (`cosY > 0.05`) while still strictly culling `cosY <= 0.05`.


## v0.2.33 BETA — True 3D Recessed PP7 Pocket, Strict Theme Isolation & Zero X-Ray
- Rebuilt PP7's ejection port with 4 inner 3D pocket walls (`z: 0.084..0.106`, `[30, 36, 44]`, `isSlidePart: true`, `isPocketWall: true`), recessed dark gunmetal floor (`z = 0.084`) + barrel breech cylinder (`r = 0.058`), 3D brass 9mm chamber cartridge (`z = 0.094`, hidden when `mag <= 0`), and flush satin-steel dust cover (`z = 0.102`, `[148, 158, 170]` / `[126, 136, 148]`, `noStroke: true`, `isSlidePart: true`, hides when `_slideTravel > 0.18`).
- Restored strict `_nzNorm <= 0.015` backface culling on `face.isEjectionPort` in `renderPp73D()` to eliminate X-ray bleed.
- Completely hid `#qwatchInteractiveWrap` and all 007 boot elements (`.qw-boot-watch-wrap`, `.boot-qwatch-bars`, `.qw-arc-svg`) when `jarvis` theme is active, toggled `body.theme-jarvis` in `applyHubThemeVisuals()`, and gated `playWatchChimeBack()` / `playGunReload()` inside `_startDeterministicProg()` behind `hubThemeMode === '007'`.

### v0.2.33 BETA (In-Place Update) — DD44 3D Recessed Pocket & 0.6x–2.25x Watch Scale Persistence
- Applied true 3D recessed Walther-style ejection port pocket to `DD44 DOSTOVEI` (`x: -0.78..-0.28`, `y: -0.32..-0.135`, `z: 0.092..0.115`): 4 inner dark gunmetal walls (`[30, 36, 44]`, `isSlidePart: true`, `isPocketWall: true`), recessed gunmetal floor (`z = 0.092`) + barrel breech cylinder (`[38, 44, 54]`), stationary `7.62x25` chamber round (`z = 0.102`, hidden when `mag <= 0`), flush satin-steel dust cover (`z = 0.111`, `[148, 158, 170]` / `[126, 136, 148]`, `noStroke: true`, `isSlidePart: true`, `1:1` recoil, hidden when `_slideTravel > 0.18`), and rear slide plate `depthBias: -0.022`.
- Raised `pp7ModelScale` and `applyWholeWatchScale(sc)` clamp from `1.5` to `2.25` (`0.6x–2.25x`), hydrated `#pp7SizeSlider`, `#qwSubScale`, and `#qwP4ScaleRange` from `localStorage` (`jarvis_command_hub_pp7_scale_v1`), and re-applied `applyWholeWatchScale(pp7ModelScale)` inside `window._jchUnlockBootHud()`.


## v0.2.33 BETA — Remove Bar Above Boot Q-Watch & Restore 007 Top Header Slab Card
- Removed `html.init-007 #bootOverlay .boot-qwatch-bars` from the `display: flex !important` rule in `styles.css` and enforced `.boot-qwatch-bars, html.init-007 #bootOverlay .boot-qwatch-bars, #bootOverlay.theme-007 .boot-qwatch-bars { display: none !important; }` so zero bar renders above `#qwBootWatchWrap` during boot.
- Replaced the transparent `body.theme-007 .hud-header` override with the framed 007 Q-Watch phosphor-green HUD slab card (`body:not(.boot-locked).theme-007 .hud-header`) featuring matching border, shadow, `justify-content: space-between !important`, and phosphor-green `::after` top accent line.


## Rule #15 — `BUILD_REPORT.md` Scorecard
- **Permanent Batch-Split Rule (`> 3` major tasks):** Whenever a prompt requests `> 3` major tasks, Jarvis MUST warn the user (`⚠️ BATCH SPLIT REQUIRED: Split into Batch 1 and Batch 2`) in chat and in `BUILD_REPORT.md` / `deploy-alert.txt` rather than silently skipping tasks.
On every release:
1. Prepend `===== FILE: BUILD_REPORT.md =====` at the very top of `JARVIS_CODE_BUNDLE.txt` (outside `update.zip`) with **Scope Check** (`OPTIMAL` for `<= 4` tasks vs `SCOPE WARNING` for `> 4`), **Task-by-Task Scorecard** (`[DONE]` / `[DEFERRED]` / `[BLOCKED]`), **Bugs & Dead Code Caught** + `126/126` asset manifest, and **Open Follow-Ups**.

## v0.2.33 BETA — Centralized Theme & Audio Dispatcher, Full Stark Menu Styling & Rule #15
- Added `window.JCH_THEME_PROFILES` (`data.js`) and `window.playUiEvent(eventKind)` (`audio.js`), routing all 5 `stepBackOneLevel()` back handlers through `playUiEvent('back')` with zero cross-theme audio leaks.
- Applied Stark Industries Arc-Cyan & Mark-Gold holographic styling across `#qw6TileGrid` and all internal menus under `body:not(.theme-007)`, replaced hardcoded `#4ef56e` on `.ff-chain-owned-row` (`collabs.js`) with `var(--accent)`, upgraded all 6 `.qw-mod-icon` tiles (`index.html`) to uniform `22×22px` inline SVG emblems inside `38×38px` containers, and cleaned `_runJarvisBootChoreo()` copy.


## v0.2.33 BETA — Single-Email Auto-Deploy Workflows, Theme-Specific Live Update Audio & Rule #15 `deploy-alert.txt`
- Packaged `.github/workflows/drive-auto-deploy.yml` in both `update.zip` bundles (`141` entries): Personal sends 1 unified email via `file://deploy-alert.txt`; Public deploys silently with zero email step and zero personal email address. Both run `git pull --rebase origin main` before pushing.
- Synthesized `assets/audio/deploy_alert_007.mp3` and `assets/audio/deploy_alert_jarvis.mp3` (`20,942` bytes each), registered in `window.JCH_AUDIO` & `window.JCH_THEME_PROFILES`, exposed `window.playDeployUpdateAlert(themeMode)`, updated `_showLiveUpdateBanner()` with theme-specific banners/titles, and added `#testLiveUpdateAlertBtn` inside `Settings -> Theme & Sound Map`.
- Expanded **Rule #15**: `deploy-alert.txt` starts with the `🟢`/`🟡`/`🔴` circle header on Line 1 followed immediately by the complete `BUILD_REPORT` summary (Status Badge, Scope Check, Task Scorecard, Bugs & Dead Code Caught, Open Follow-Ups).


## v0.2.33 BETA — Auto-Deploy Workflow Fix (Rule #12 Enforcement) & Version Bump
- **Rule #12 Updated:** `update.zip` MUST contain ONLY the `12` flat root files (`index.html`, `styles.css`, `data.js`, `audio.js`, `watch3d.js`, `collabs.js`, `qwatch-ui.js`, `app.js`, `smoke-test.js`, `vercel.json`, `ARCHITECTURE.md`, `deploy-alert.txt`) + all `128` `assets/` files (`140` entries total). `.github/`, `.git/`, and `JARVIS_CODE_BUNDLE.txt` are strictly **banned** from staging folders and both `update.zip` archives.
- Verified all `v0.2.12 BETA` features intact (`JCH_THEME_PROFILES`, `playUiEvent`, `deploy_alert_007.mp3`, `deploy_alert_jarvis.mp3`, `playDeployUpdateAlert`, `BUILD_REPORT` in `deploy-alert.txt`).


## v0.2.33 BETA — Mobile Notification Left/Right Status Circles & Smooth Q-Watch FLIP Boot Zoom
- Parsed strictly Line 1 (`split(/\r?\n/)[0]`) of `deploy-alert.txt` in `_checkLiveDeployment()` and `_showLiveUpdateBanner()` so multi-line `BUILD_REPORT` text never pushes status circles off-screen on mobile; pinned matching left/right `.jch-banner-dot` circles flanking `.jch-banner-text`.
- Removed the `transform: scale(1.16) !important;` lock on `#bootOverlay.boot-zooming .qw-boot-watch-wrap`, restored live-measured GPU `translate3d(dx, dy, 0) scale(targetScale)` FLIP zoom into `#qwatchInteractiveWrap` with `window.playGunEquipIntro()` (`007` mode only), added `0.24s` crossfade at `860ms`, and cleared inline styles in `_jchUnlockBootHud()` & `_jchReplayBootSequence()`.

### v0.2.33 BETA (In-Place Update) — Isolate 007 Settings, Zero-Pop Suspend/Resume & Centered Notification Bubble
- Hidden all Q-Watch & GoldenEye 007 settings cards and controls under `body:not(.theme-007)` (`[data-open-subpage="subpageQWatch"]`, `[data-open-subpage="subpage007Ui"]`, and `.jch-007-only-setting` rows inside `#subpageAudio`, `#subpageColor`, and `#subpageEffects`).
- Added zero-pop Web Audio ramping to `_suspendAll()` (stops static/spin/badge SFX, ramps `masterGain.gain` → `0.0001` over `0.025s`, calls `ctx.suspend()` after `30ms`) and `_resumeAll()` (sets `0.0001` before `ctx.resume()`, ramps to target over `0.035s`).
- Updated `.jch-live-update-banner` to centered responsive pill layout (`width: min(92vw, 440px)`, `border-radius: 22px`, `text-align: center`) with pinned `.jch-banner-dot` status circles.


## v0.2.33 BETA — Pre-Boot `M4VRIK UI` Terracotta Brand Intro (Private Only) & Version Bump
- **Private Build (`v0.2.33`):** Added full-screen `#m4vrikBrandIntro` (`#c86d4d` terracotta, `Georgia` serif, safe-area edge-to-edge, `@media (orientation: portrait)` + `@media (orientation: landscape)` widescreen cinema mode), `window.playM4vrikBrandIntro(fromUserGesture)` (`0ms` Keep → `650ms` Keep discovering. → `1450ms` Keep thinking. → `2350ms` 12-ray starburst SVG + `M4VRIK UI` → `3550ms` fade → `3920ms` `#bootOverlay`, tap-to-skip), and `#replayM4vrikIntroBtn` inside `Settings -> Theme & Sound Map`.
- **Public Build (`public_v0.2.33`):** Strictly scrubbed of `#m4vrikBrandIntro`, `#replayM4vrikIntroBtn`, and `M4VRIK UI` personal branding.


## v0.2.33 BETA (In-Place Video Intro Update — Private Only)
- Replaced CSS terracotta (`#c86d4d`) pre-boot intro with full `M4VRIK UI INTRO` MP4 + AAC audio player (`assets/video/m4vrik_ui_intro.mp4`, `1280x720`, `59.55s`, pure `#000000` opening/closing cards with white 12-ray starburst + bold serif `M4VRIK UI`).
- Added `video/mp4` + `Accept-Ranges: bytes` header rule in `vercel.json` for `/assets/video/(.*)\.mp4`.
- Added `#m4vrikVideoIntro`, `#m4vrikUnmuteBtn` (`TAP FOR SOUND` autoplay fallback), `#m4vrikSkipBtn` (`Skip Intro →`), and fullscreen user-gesture handling in `window.playM4vrikBrandIntro(fromUserGesture)`.
- Public build (`public_v0.2.33`) remains 100% untouched (`140` entries, zero personal branding/video).


## v0.2.33 BETA (Forced Unmuted Video Intro + Full Background Audio Silence)
- Removed `#m4vrikUnmuteBtn` (`TAP FOR SOUND`) completely from `index.html`, `styles.css`, and `app.js` (Rule #3 dead-code hygiene).
- Added `window._jchBrandIntroPlaying` gating across `attemptAutoStartAudio()`, `onFirstUserGesture()`, `startSoundscape()`, `playSfx()`, `playStaticClip()`, `scheduleNextPeriodicGlitch()`, and `fireActiveQwatchGun()`.
- `window.playM4vrikBrandIntro()` now immediately silences active Web Audio (`stopCurrentVoice(0.02)`, `stopAll007StaticAudio()`, `isAmbientPlaying = false`, `masterGain` ramp + `ctx.suspend()`), forces `<video id="m4vrikVideoIntro">` unmuted at `volume = 1.0`, and attaches a one-time capture-phase `pointerdown`/`touchstart` unlock fallback excluding `#m4vrikSkipBtn`.


## v0.2.33 BETA (Instant Opening Card + Zero-Tap Auto-Play at 2500ms + Drive Deduplication)
- Removed stray extra `</div>` after `#m4vrikBrandIntro` in `index.html`.
- Added `#m4vrikOpeningCard` (12-ray white starburst SVG + bold uppercase serif `M4VRIK UI` on pure `#000000` black) visible immediately from `0ms` for `2500ms`.
- Added `autoplay muted playsinline webkit-playsinline preload="auto"` on `<video id="m4vrikVideoIntro">`; `window.playM4vrikBrandIntro()` primes/unlocks `<video>` at `0ms` behind `#m4vrikOpeningCard`, then hides the card and auto-plays at `2500ms` with passive capture-phase unmute-on-touch.
- Deduplicated `Current — v0.2.16` older duplicate `JARVIS_CODE_BUNDLE.txt` and `update.zip` into `Version Log`.


## v0.2.33 BETA (2s Frozen Video Frame 0 Hold + Wide Centered Portrait Video)
- Removed `#m4vrikOpeningCard` completely from `index.html`, `styles.css`, and `app.js` (Rule #3 dead-code hygiene).
- Widened & centered `#m4vrikVideoIntro` in portrait (`width: 100vw; height: auto; min-height: 44dvh; max-height: 82dvh; object-fit: cover; margin: auto;`).
- Holds frame `0.0s` (`M4VRIK UI` + starburst on pure `#000000` black, verified via `ffmpeg`) paused cleanly for `2000ms`, then plays unmuted at `volume = 1.0` with muted-motion fallback and earliest `pointerdown`/`touchstart`/`keydown` unmute.


## v0.2.33 BETA (Uncropped Full-Width Video + Baked 2.0s Card + Smooth Saved-Theme Crossfade + Clean 007 Boot Screen)
- Hidden `.boot-header` and `#bootConsoleBox` / `.boot-console-box` strictly inside `#bootOverlay.theme-007`.
- Baked `2.0s` `M4VRIK UI` opening frame + silent 2.0s stereo AAC into `assets/video/m4vrik_ui_intro.mp4` (`960x540`, `61.55s`, `crf 28`, `4.76 MB`, `+faststart`).
- Changed `#m4vrikVideoIntro` to uncropped full-width (`width: 100vw; height: auto; max-height: 100dvh; object-fit: contain;`).
- Added `#m4vrikTapSoundPill` (`TAP FOR SOUND`, shown only when autoplay forces muted), `_syncSavedThemeUnderlay()` before intro finishes, and smooth `0.45s` `cubic-bezier(0.22, 1, 0.36, 1)` crossfade into the saved theme boot screen.


## v0.2.33 BETA (Real M4VRIK UI Video Poster Frame + Clean START Button Below Frame)
- Deleted `#m4vrikTapSoundPill` (`TAP FOR SOUND`) completely from `index.html`, `styles.css`, and `app.js` (Rule #3).
- Extracted `assets/video/m4vrik_ui_poster.jpg` via `ffmpeg -ss 0.1 -vframes 1 -q:v 2` and wired `poster="assets/video/m4vrik_ui_poster.jpg"` on `<video id="m4vrikVideoIntro">` (no `autoplay`, no `controls`).
- Structured `#m4vrikBrandIntro` as a centered flex column with `#m4vrikStartBtn` (`START`) cleanly below the video frame (`margin-top: 24px`). Tapping `START` (or replaying from Settings) hides `START` and launches full unmuted video + audio at `0ms`.


## v0.2.33 BETA (KF7 Bolt Clipping Fix, PP7 Bore/Pocket X-Ray Fix, 007 Boot Beam Removed + Full-Screen Intro Video Toggle)
- Recessed KF7 internal brushed-steel bolt carrier boxes to `z: 0.056..0.068` (`depthBias: 0`, `detailOverlay: false`), clamped `_bMax = 0.36` & `_dbMax = 0.36`, keeping charging handle stem/knob at `z: 0.083..0.178` (`depthBias: -0.008`, `detailOverlay: false`).
- Set `doubleSided: false` on all `makeBoreHoleX()` faces (`isMuzzleBore`, `isMuzzleCrown`) and `depthBias: 0` on PP7 `isPocketWall` + rear slide block (`x: 0.24..0.80`).
- Hidden `.boot-beam` expanding bar above Q-Watch in `#bootOverlay.theme-007`.
- Added `#settingsIntroFullscreenToggle` (`Full-Screen Intro Video`, `localStorage.getItem("jch_intro_fullscreen")`), keeping `object-fit: contain` (never `cover`) and requesting fullscreen + landscape orientation lock safely when enabled.


## v0.2.33 BETA (PP7 Dust Cover X-Ray Fix, Clean KF7 Cutout Outline + Consolidated M4VRIK UI Intro Subpage)
- Built from `v0.2.22 BETA` (`v0.2.23` not present in Drive).
- Tightened `isRightSideDetail` culling to `cosY < 0.35`, sealed PP7 left-and-core slide body watertight (`-0.106..0.083`, `doubleSided: false`), and set PP7 `isBarrelHood` dust cover `detailOverlay: false` + `depthBias: -0.003`.
- Updated `makeEjectionPortCutaway()` to flush dark gunmetal bevel (`[68, 76, 86]`, `depthBias: -0.003`, `noStroke: true`) with KF7 `zWall = 0.0825`.
- Consolidated `M4VRIK UI Intro` into `#subpageM4vrikIntro` with live preview (`#m4vrikRatioPreviewBox`), 5 uncropped `[data-intro-ratio]` presets (`cinema-16-9`, `ultrawide-21-9`, `classic-4-3`, `square-1-1`, `fullscreen`), `#replayM4vrikIntroBtn`, `HUD Branding`, and `Hub Data Backup (JSON)` moved cleanly out of `#subpageTheme`, `#subpageColor`, and `#subpageQWatch`.

## Rule #17 — Rolling 3-Version Drive Retention
- On every release build, automatically delete any `Source — v*`, `Current — v*`, `Public Source — v*`, and `Public — v*` folders older than the 3 most recent versions, and permanently purge them so Google Drive never fills up with 20–30 stale builds. Protected folders `Current — v0.0.3` and `PWA Static Files` remain permanently excluded from retention pruning.

- **v0.2.33 BETA Update:** Replaced superseded inline `#jchHudEditorToggle` card with dedicated **Layout & Border Editor** Settings card & subpage (`#settingsLayoutEditorPage`, sticky `.detail-head` + `.back-hub-btn` wired to `stepBackOneLevel()`). Added full mobile touch (`touchstart`/`touchmove`/`touchend`/`touchcancel`) drag support for both `.jch-corner-bubble` and `.m4vrik-border-bubble` 4-corner editors with dual-theme isolation (`body.theme-007` green / `body:not(.theme-007)` cyan). Retained versions under Rule #17: `v0.2.33`, `v0.2.30`, `v0.2.29` (`v0.2.28` eligible for manual deletion).

## Rule #18 — Zero Chat File Cards / Clean Text-Only Replies
- **NEVER** create, update, or reference the standing Google Doc `JARVIS_CODE_BUNDLE_LIVE` (deprecated and removed from Rule #15).
- **NEVER** use the Google Docs tool or attach Drive file cards/widgets into the chat conversation — every Drive file reference triggers bulky Open cards that block copying on mobile.
- Save `JARVIS_CODE_BUNDLE.txt` silently inside `Source — vX.Y.Z/` and `Current — vX.Y.Z/` (outside `update.zip` per Rule #12) using Python/Drive file operations ONLY, without surfacing Drive file attachment cards in chat.
- Keep every chat reply concise, plain-text only (status line + bullet summary), so M4VRIK can read and copy cleanly on iPhone.

- **v0.2.33 BETA Update:** Promoted `Edit Mode & Border Editor` to a full-width top Settings card (`.settings-nav-card-full { grid-column: 1 / -1; }`, visible in both `body.theme-007` and `body:not(.theme-007)`). Added zero-cache `vercel.json` header (`Cache-Control: no-cache, no-store, must-revalidate`) on `/((?!assets/).*)` for instant iOS Safari/PWA updates while retaining immutable 1-year caching on `/assets/`. Retained versions under Rule #17: `v0.2.33`, `v0.2.31`, `v0.2.30` (`v0.2.29` eligible for manual deletion).

- **v0.2.33 BETA Update:** Reduced portrait `#m4vrikVideoIntro` `max-height` from `74dvh` to `62dvh` and set `#m4vrikVersionTag` visible (`display: block; opacity: 0.85; font-size: 0.72rem; color: rgba(255,255,255,0.78); z-index: 10`). Fixed Q-Watch boot zoom-in at `pair[1] === 100` (`display: flex` + `visibility: visible` + forced reflow before measuring `getBoundingClientRect()`, `requestAnimationFrame` GPU `transform 0.80s`, `820ms` fade). Added hard CDN/Edge no-cache headers (`Pragma`, `Expires`, `CDN-Cache-Control`, `Vercel-CDN-Cache-Control`, `Cache-Control`) on `/` and `/((?!assets/).*)` in `vercel.json`. Retained versions under Rule #17: `v0.2.33`, `v0.2.32`, `v0.2.31` (`v0.2.30` eligible for manual deletion).
