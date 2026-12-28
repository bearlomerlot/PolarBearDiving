# PolarBearDiving Iteration Log (`ITERATION_LOG.md`)

## Round 1 — `v.4.0.0` (2026-12-28 01:00 +09:00)
### Completed
1. **Far-Distance Dark Speckles & Z-Fighting Eliminated (Code Complete):**
   - `src/scene/pbrTextures.ts`: Replaced per-pixel white `pseudoNoise` with band-limited quintic periodic 2D fBM noise, 3×3 Sobel normals, lifted AO floor (`0.68–0.76`), explicit `SRGBColorSpace` vs `NoColorSpace`, clamped `anisotropy <= 8`.
   - `src/scene/glbInlineCache.ts`, `src/scene/blenderAssetLoader.ts`, `src/scene/organicMarineTextures.ts`: Unified `configureTextureQuality()` enforcing trilinear mipmaps (`LinearMipmapLinearFilter`), `LinearFilter`, `anisotropy <= 8`, and sRGB/linear separation across all `.glb` and sprite assets.
   - `src/scene/DiveSceneCanvas.tsx`: Tightened camera `near = 0.2, far = 260`, dome radius `215`, removed coplanar `causticPlane` + CPU Voronoi rasterizer, added `polygonOffset` on seabed & contact shadows, switched rocks/terrain to `FrontSide`, tuned shadow bias (`-0.0006` / `normalBias = 0.065`).
2. **Underwater Optics, Natural Corals & Zero-Error Runtime Fix:**
   - `src/scene/underwaterShaders.ts`: Live `uFogColor` & `uFogDensity` sync, 0m–30m Beer-Lambert depth+distance red attenuation, distance-faded dual-layer caustics, oceanic shadow fill lift, softer slanted God Rays.
   - `src/scene/DiveSceneCanvas.tsx`: Desaturated neon coral palettes with per-instance HSL jitter, removed anomalous floating `particleWave` polyhedra & redundant `oceanWave` overlay, grounded debris pickups, removed duplicate turtle GLB loader, calibrated turtle/manta scales, and fixed the `teddyBear` `Object3D.traverse` infinite recursion (`RangeError: Maximum call stack size exceeded`).
3. **Android WebView AR Camera, Hardware Acceleration & Cloud APK Workflow:**
   - `android/app/src/main/AndroidManifest.xml`: Added `hardwareAccelerated="true"`, `CAMERA` permission, and optional camera/gyro features.
   - `android/app/src/main/java/com/polarbeardiving/app/MainActivity.java`: Added immersive fullscreen mode and `BridgeWebChromeClient.onPermissionRequest` runtime `CAMERA` permission handler.
   - `.github/workflows/build-android-apk.yml`: Added automated GitHub Actions Android APK build & release attachment workflow.

### Verified & Released (2026-12-28 01:55 +09:00)
- [x] Ran `stamp-version.mjs`, `tsc -b`, `vite build`, `scripts/verify-release.mjs` (12 divers, Lake Motosu 900m GLB+data, 11 Gemini photos), and `scripts/check-i18n.mjs` (5 languages, 0 CJK leaks in EN/FR).
- [x] Synced Capacitor Android (`cap sync android`) and compiled `releases/PolarBearDiving_v.4.0.0.apk` (56.8 MB) with `gradlew assembleDebug`. Checked `adb devices` (0 devices attached overnight).
- [x] Committed `v4.0.0`, tagged `v4.0.0`, pushed to GitHub `main` + `gh-pages` + GitHub Release APK (`https://github.com/bearlomerlot/PolarBearDiving/releases/tag/v4.0.0`).

## Round 2 — `v.4.1.0` (2026-12-28 02:10 +09:00)
### Completed
- [x] `v.4.1.0`: Added in-game Web + Android AR Camera Overlay + instant zero-reload Gyroscope Look toggle (`DiveSceneCanvas.tsx`, `DiveHUD.tsx`, `App.tsx`, 5-language `translations.ts`) with graceful fallback when HTTPS / camera permission is unavailable. Pushed `main` (`af67ec5`), tag `v4.1.0`, `gh-pages` (`21a23b0`), and GitHub Release `v4.1.0` APK.

## Round 3 — `v.4.2.0` (2026-12-28 02:20 +09:00)
### Completed
- [x] `v.4.2.0`: Upgraded Diver Trim silhouette (dynamic glide pitch, breath micro-trim, flutter hip sway), Boids fish school rapid-approach radial+vertical split reaction, and interactive Garden Eel colonies + symbiotic Clownfish-Anemone clusters. Pushed `main` (`16a0a60`), tag `v4.2.0`, `gh-pages` (`15d76c4`), and GitHub Release `v4.2.0` APK.

## Round 4 — `v.4.3.0` (2026-12-28 02:35 +09:00)
### Completed
- [x] `v.4.3.0`: Upgraded Dive Computer HUD with Clean-Photo uncluttered viewfinder toggle (`EyeOff` / Key `H`) + upgraded Bathymetry Dive Chart with 5m labeled isobaths, depth-colored 2D breadcrumb trail, and live Dive Computer depth-vs-time SVG profile sparkline (with 5m safety stop & thermocline lines) across all 5 languages. Pushed `main` (`3e571c9`), tag `v4.3.0`, `gh-pages` (`1a9e282`), and GitHub Release `v4.3.0` APK.

## Round 5 — `v.4.4.0` (2026-12-28 02:48 +09:00)
### Completed
- [x] `v.4.4.0`: Upgraded Underwater Acoustics & Spatial Hydrophone Engine (reef snapping-shrimp crackle ambience, depth-adaptive regulator exhale resonance, stereo pelagic close-pass hydrodynamic whoosh, distant deep-water whale calls) + full 5-language localized Dive Computer voice alerts. Pushed `main` (`abee4a7`), tag `v4.4.0`, `gh-pages` (`c4d9847`), and GitHub Release `v4.4.0` APK.

## Round 6 — `v.4.5.0` (2026-12-28 03:00 +09:00)
### Completed
- [x] `v.4.5.0`: Added Dive Logbook Lifetime Statistics Dashboard (Total Dives, Bottom Time, Deepest Depth, Avg SAC Efficiency Tier, Total Photos), one-tap JSON backup export (`exportDiveLogJson`), and localized photo unit across all 5 languages. Pushed `main` (`38788ca`), tag `v4.5.0`, `gh-pages` (`ccc8c5a`), and GitHub Release `v4.5.0` APK.

## Round 7 — `v.4.6.0` (2026-12-28 03:12 +09:00)
### Completed
- [x] `v.4.6.0`: Added persistent Dive Site Favorites (`⭐`), Climate/Topography Quick Filter Pills (`All` / `Favorites` / `Tropical` / `Cold & Lake` / `Wreck & Wall`), and one-tap Random Dive Site Picker across all 5 languages. Pushed `main` (`f6652ce`), tag `v4.6.0`, `gh-pages` (`0d03728`), and GitHub Release `v4.6.0` APK.

## Round 8 — `v.4.7.0` (2026-12-28 03:24 +09:00)
### Completed
- [x] `v.4.7.0`: Added Night Dive Bioluminescent Plankton Sparkles (`DiveSceneCanvas.tsx`) — dynamic electric-cyan additive particles that shine brightest when the torch is OFF and flare brighter with diver swim speed. Pushed `main` (`d0c5002`), tag `v4.7.0`, `gh-pages` (`51f44cd`), and GitHub Release `v4.7.0` APK.

## Round 9 — `v.4.8.0` (2026-12-28 03:38 +09:00)
### Completed
- [x] `v.4.8.0`: Added collapsible interactive PADI Nitrox / MOD / Best-Mix / EAD Gas Planner Calculator inside `PreDiveSetup.tsx` across all 5 languages. Pushed `main` (`4521bf4`), tag `v4.8.0`, `gh-pages` (`478b4f6`), and GitHub Release `v4.8.0` APK.

## Round 10 — `v.4.9.0` (2026-12-28 03:50 +09:00)
### Completed
- [x] `v.4.9.0`: Added Stormy Weather underwater surface raindrop ripple rings (`<15m`), subtle distant lightning sky pulses, and enhanced seabed surge oscillation (`DiveSceneCanvas.tsx`, `App.tsx`). Pushed `main` (`a634cd2`), tag `v4.9.0`, `gh-pages` (`d84bc9b`), and GitHub Release `v4.9.0` APK.

## Round 11 — `v.5.0.0` Milestone (2026-12-28 04:05 +09:00)
### Completed
- [x] `v.5.0.0`: Added In-Dive Underwater Photo Gallery Lightbox (mid-dive preview, download, delete) + Live Return-to-Boat/Shore Bearing & Distance Compass Navigation across all 5 languages. Pushed `main` (`0e52600`), tag `v5.0.0`, `gh-pages` (`1ce7fe7`), and GitHub Release `v5.0.0` APK.

## Round 12 — `v.5.1.0` (2026-12-28 04:18 +09:00)
### Completed
- [x] `v.5.1.0`: Added Dive Computer Metric / Imperial Unit Switcher (`diveUnits.ts`, `DiveHUD.tsx`, `App.tsx`) converting Depth (`m`/`ft`), Pressure (`bar`/`psi`), Temp (`°C`/`°F`), and Ascent Rate (`m/m`/`f/m`) with persistent preference and 5-language notifications. Pushed `main` (`7747b95`), tag `v5.1.0`, `gh-pages` (`04d9c64`), and GitHub Release `v5.1.0` APK.

## Round 13 — `v.5.2.0` (2026-12-28 04:30 +09:00)
### Completed
- [x] `v.5.2.0`: Created automated physics, unit-conversion & logbook regression test suite (`scripts/test-dive-engines.mjs`, wired to `npm test`) and expanded `scripts/check-i18n.mjs` to enforce 5-language parity across all v4.1–v5.1 feature keys. Pushed `main` (`2f198cb`), tag `v5.2.0`, `gh-pages` (`10965f5`), and GitHub Release `v5.2.0` APK.

## Round 14 — `v.5.3.0` (2026-12-28 05:22 +09:00)
### Completed
- [x] `v.5.3.0`: Upgraded `SafetyStopComputer.tsx` with a live 0–10m green-zone target corridor marker bar, 3-minute countdown progress bar, and full Metric/Imperial unit sync (including Dive Postcard export). Pushed `main` (`ac30d2e`), tag `v5.3.0`, `gh-pages` (`81c5dc3`), and GitHub Release `v5.3.0` APK.

## Round 15 — `v.5.4.0` (2026-12-28 06:25 +09:00)
### Completed
- [x] `v.5.4.0`: Added Pre-Dive Setup header Metric/Imperial unit switcher, synced `DiveChartModal` isobaths/scale/depth profile with `unitSystem`, and added desktop diving hotkeys (`M` Chart, `G` Gallery, `P` 1st/3rd Person, `U` Units). Pushed `main` (`335a77f`), tag `v5.4.0`, `gh-pages` (`ab84e97`), and GitHub Release `v5.4.0` APK.

## Round 16 — `v.5.5.0` Final Overnight QA Sweep (2026-12-28 07:40 +09:00)
### Completed
## Round 17 — `v.5.6.0` User Feedback Wave 1 (2026-12-28 09:50 +09:00)
### Completed
- [x] **Item 1:** Fixed steep-wall/slope backface culling holes (`THREE.DoubleSide` on seabed, site GLB terrain, rocks, caves) + replaced hexagonal exhale bubbles with smooth glossy `MeshPhysicalMaterial` spheres.
- [x] **Item 2:** Removed AR Camera Preview & In-Game AR overlay across `PreDiveSetup.tsx`, `DiveHUD.tsx`, `DiveSceneCanvas.tsx`, and `App.tsx`.
- [x] **Item 3 & 4:** Unified Dive Coins + Gear/Lens Shop into ONE primary button and redesigned Home Screen header into a 4-action Primary Grid + compact Secondary Utility Strip.
- [x] **Item 5:** Removed the unused HUD-dimming (`proViewMode`) button from `DiveHUD.tsx` and `App.tsx`.
- [ ] **Item 6 & 7 (`v5.7.0`):** Fix Encyclopedia photo sizing & regenerate accurate species photographs + AI-generated Shop Gear product photos.
- [ ] **Item 8 (`v5.8.0` → `v6.x`):** 5-hour iterative photorealistic Male & Female Diver model + biomechanical GUE/PADI Frog Kick evolution!

## 2026-12-28 10:08 (+09:00) — `v.5.7.0` Encyclopedia Photo Audit + Shop Product Photos
- **Item 6:** Audited all 150 entries in `encyclopediaData.ts` (fixed Mandarinfish Chinese label so it no longer triggers octopus regex), added 12 new dedicated species photos (`shark`, `whale_dolphin`, `clownfish`, `lionfish`, `anemone`, `octopus`, `kelp_seagrass`, `giant_clam`, `starfish_urchin`, `sea_cucumber`, `shell_cowrie`, `tube_worm`), and upgraded `SpeciesPortrait.tsx` + `EncyclopediaModal.tsx` to responsive 16:9 widescreen banners (`maxHeight: 34vh`) with natural color fidelity.
- **Item 7:** Added AI-generated & Blender 3D studio product photography for all 4 camera lenses (`lens_standard`, `lens_macro`, `lens_wide`, `lens_strobe`) and all 6 gear categories (`cat_computer`, `cat_fins`, `cat_suit`, `cat_light`, `cat_safety`, `cat_regulator`) in `PreDiveSetup.tsx`.

## 2026-12-28 10:28 (+09:00) — `v.5.8.0` Photorealistic Male & Female Divers Round 1 + Biomechanical 4-Phase Frog Kick
- **Anatomical Male/Female Rig (`diver_01..12.glb`):** Rebuilt all 12 diver GLBs in Blender 5.3 with full hierarchical joints (`Spine -> Head [+ Hair_Tail], Arm_L/R`, `Hip_L/R -> Knee_L/R -> Ankle_L/R -> Fin_L/R`), distinct male V-taper vs female hourglass + animated ponytail silhouettes, visible sculpted face & eyes behind transparent dual-lens mask, wrist OLED dive computer, and spring-strap hydrofoil Jet Fins.
- **Biomechanical Frog Kick (`src/scene/diverAnimationEngine.ts`):** Implemented authentic GUE/PADI 4-phase asymmetric Frog Kick (Recovery/Cock with ankle eversion → Power Sweep → Inward Squeeze Snap → 32% Streamlined Glide Pause) + hip-driven phase-lagged Flutter Kick + living head look-around & breathing chest motion.
- **Gender Sync (`App.tsx`, `DiveSceneCanvas.tsx`, `diverModelLoader.ts`):** Linked player 3rd-person diver variant to `profile.gender` (`male` / `female`) and live shop wetsuit/fin colors; buddies naturally alternate male/female models.

## 2026-12-28 10:52 (+09:00) — `v.5.9.0` Photorealistic Male & Female Divers Round 2 (Cycles Visual-QA Refined)
- **Visual-QA Fixes Verified in Cycles Close-up:** Corrected horizontal-trim forward head orientation (`+Y` face, `+Z` crown) so eyes, nose, dual-lens clear glass mask & 2nd-stage regulator face naturally ahead; added snug turtleneck wetsuit collar, zero-gap overlapping hip/knee/ankle/wrist sockets, tight contoured waist weight belt, silky-smooth NURBS LP/Octo/SPG/Inflator hoses routed cleanly outside the BCD wing, 7-strand flowing female ponytail, and matte-satin neoprene + warm subsurface human skin PBR.
- **Animation Tuning:** Updated `diverAnimationEngine.ts` baseline head gaze pitch (`-0.14 rad`) to match the corrected upright-trim head geometry.

## 2026-12-28 11:08 (+09:00) — `v.6.0.0` Photorealistic Male & Female Divers Round 3 (Unified Sculpted Head & Pro Gear)
- **Unified Parametric Head (`bmesh`):** Replaced multi-sphere face with a single continuous Gaussian-sculpted human head mesh (orbital sockets, brow ridge, cheekbones, nose, lips, feminine V-jaw vs masculine square jaw), eliminating cheek seams completely.
- **Pro Scuba Hardware & Wetsuit:** Added dual-lens mask center nose bridge & temple buckles, 11-strand flowing female ponytail, multi-panel Scubapro-style wetsuit (dark shoulder/deltoid panels + double accent seams), tank shoulder decal band, power inflator unit, and 3-slot hydro-vented Jet Fins with spring-strap heel grip tabs.
- **Continuous-Phase Biomechanics (`diverAnimationEngine.ts`):** Eliminated start/stop leg-phase discontinuity with continuous phase integration, late-recovery ankle cock/feathering, and hydrodynamic stroke pitch counter-balance.

## 2026-12-28 11:25 (+09:00) — `v.6.1.0` Photorealistic Male & Female Divers Round 4 (Razor-Smooth Hairline & Embedded PBR Textures)
- **Razor-Smooth Parametric Hairline:** Rebuilt hair cap as concentric polar rings starting directly from an analytical curved hairline boundary (`build_razor_smooth_hair_cap`), completely eliminating forehead quad stair-steps.
- **Embedded Procedural PBR Textures:** Generated & packed tileable diamond-knit neoprene fabric weave (`NeopreneTex`) and wet-hair strand streaks (`HairTex`) directly into all 12 GLBs with clean UVs.
- **Hardware & Suit Polish:** Smooth-shaded chrome 1st-stage DIN turret, metallic LP hose swivel nut on 2nd-stage regulator, and dorsal wetsuit zipper seam.

## 2026-12-28 11:40 (+09:00) — `v.6.2.0` Photorealistic Male & Female Divers Round 5 (Seamless Shoulders, Silk Hair & Skin PBR)
- **Seamless Clavicle-to-Elbow Anatomy:** Removed separate spherical deltoid balls; built continuous clavicle-bicep-elbow-forearm-wrist lofted arms matching `WetsuitMat`.
- **Fine Silk Hair & Natural Skin Micro-Texture:** Upgraded `HairTex` to high-frequency longitudinal strands, added subtle `SkinTex` micro-tone variation on UV-mapped `Unified_Head`, added female side-temple hair wisps & 13-strand ponytail, and plugged `Primary_LP_Hose` flush into the chrome 2nd-stage swivel nut.

## 2026-12-28 11:55 (+09:00) — `v.6.3.0` Photorealistic Male & Female Divers Round 6 (Precision Joints, Brushed Tank & Regulator Bubbles)
- **Blender Round 6:** Millimeter-matched Hip/Knee/Ankle joint radii, brushed metallic cylinder texture (`TankTex`), BCD power-inflator buttons, ultra-clear low-iron mask glass (`alpha=0.18`) with pupil catchlight, and tucked female ear wisps.
- **3P Underwater Realism (`DiveSceneCanvas.tsx`):** Emits glossy rising exhale bubbles directly from player & buddy `RegulatorMouth` world positions, refines 3rd-person orbit distance to `3.45m`, and adds a soft underwater rim/fill light on the 3P diver.

## Round 25 — `v.6.4.0` (2026-12-28 12:10 +09:00) — Diver Photorealism Evolution Round 7
- **Completed:**
  - Streamlined flat-profile Donut Wing + AL80 cylinder tucked 3cm closer to the backplate for authentic DIR horizontal trim proportion.
  - Contoured matte-black silicone mask skirt sealing flush against forehead and cheekbones + sleek ergonomic temple strap buckles.
  - Upgraded hands to 2-segment naturally curved fingers (proximal + distal phalanges) for relaxed underwater trim posture.
  - Cycles front-3/4 portrait + full-body visual QA verified across male (`diver_01`) and female (`diver_02`) models.

## Round 26 — `v.6.5.0` (2026-12-28 12:35 +09:00) — Diver Photorealism Evolution Round 8 + GUE Frog-Turn Biomechanics
- **Completed:**
  - Replaced single mask glass with flush twin-pane low-iron optical glass lenses (`alpha=0.08`) + corneal catchlights, lower eyelids, and arched female vs straight male eyebrows (verified zero protrusion in Cycles front-3/4 portrait QA).
  - Upgraded 2nd-stage regulator with chrome front bezel ring & swept ergonomic curved exhaust tee.
  - Added woven neoprene bump/relief shading (`ShaderNodeBump`), right-wrist underwater compass, and male inner-calf dive knife sheath.
  - Upgraded `src/scene/diverAnimationEngine.ts` with GUE modified frog-turn asymmetric footwork (outside leg sweeps wider, inside leg pivots), torso turn banking, head horizon counter-leveling, and power-stroke ponytail flow.

## Round 27 — `v.6.6.0` (2026-12-28 12:58 +09:00) — Diver Photorealism Evolution Round 9 + Fin-Tip Hydrodynamic Micro-Bubbles
- **Completed:**
  - Replaced separate glute ellipsoids with a unified anatomical torso-to-pelvis loft (`subsurf=2`) — verified seamless athletic 3P rear silhouette in `diver_female_rear3p_r9.png`.
  - Added wet underwater skin micro-sheen (`roughness=0.40, coat=0.14`), high-frequency hair-strand bump (`bump_strength=0.24`), sculpted female off-center hair parting, female neoprene mask slap-strap, tapered-both-ends wetsuit stripes, metallic fin-rail trim, and zero-clipping tucked octopus hose routing on both male & female divers.
  - Wired `DiveSceneCanvas.tsx` to `animateDiverBiomechanics()` telemetry to emit subtle fin-tip micro-vortex shimmer bubbles during Frog-Kick Phase 2 Power Sweep.

## Round 28 — `v.6.7.0` (2026-12-28 13:15 +09:00) — Diver Photorealism Evolution Round 10 + 85° Frog-Kick Joint QA
- **Completed:**
  - Tuned `WetsuitMat` to authentic matte 5mm Yamamoto woven neoprene (`roughness=0.82, coat=0.01, bump=0.22`), eliminating glossy vinyl highlights on thighs in 3P rear view.
  - Added stainless steel cam-band buckles on both cylinder straps, a bright safety-orange rolled SMB clipped to the left hip D-ring, and tailored accent flatlock trim rings on neck collar and wrist cuffs.
  - Rendered and verified `diver_female_frogkick_r10.png` (85° Frog-Kick Power Catch stress test) in Cycles: zero joint pinching or mesh separation across hip, knee, ankle, and fin blade.

## Round 29 — `v.6.8.0` (2026-12-28 13:28 +09:00) — Diver Photorealism Evolution Round 11 + WebGL PBR Clarity Sync
- **Completed:**
  - Upgraded Jet-Fin underside with angled aerodynamic hydro-vent louvers + twin central thrust ribs + molded vulcanized rubber bootie sole (verified in `diver_female_frogkick_r11.png`).
  - Refined athletic quadriceps, gastrocnemius calf swell & Achilles taper, and verified cold-water hooded male (`diver_05`) & golden-blonde female (`diver_08`) diversity in Cycles.
  - Synced `src/scene/diverModelLoader.ts` WebGL PBR parameters (`MaskGlassMat` opacity `0.12`, `WetsuitMat` matte `0.82`, `SkinMat` wet luster `0.38`) so live Three.js rendering matches Cycles studio quality.

## Round 30 — `v.6.9.0` (2026-12-28 13:45 +09:00) — Diver Photorealism Evolution Round 12 (Master Finale) + GUE Scuba Back-Kick
- **Completed:**
  - Added right-chest D-ring anodized backup dive torch & luminous analog SPG pressure dial face, crowning 12 iterative Cycles-QA rounds across all 12 male & female diver GLBs (`1.45–1.59 MB`).
  - Added authentic **GUE Scuba Back-Kick (`isReversing`)** to `src/scene/diverAnimationEngine.ts` & `src/scene/DiveSceneCanvas.tsx` (dorsiflexed forward-scooping reverse propulsion when moving backward away from reefs).
  - Rendered and verified 5 high-sample (1200×800) Cycles Master Showcase images (`diver_male_final_r12`, `diver_female_final_r12`, `diver_male_front_final_r12`, `diver_female_front_final_r12`, `diver_female_frogkick_final_r12`).

## v7.0.0 – v7.5.0 (2026-12-28) — Real Nautical Chart, Mask Clearing Drills, 56-Item Gear Stats, Screenshot Bug Fixes & Entry/DSMB Upgrade
- **Screenshot Visual Bugs Fixed (`src/scene/DiveSceneCanvas.tsx`)**:
  - Replaced 6-sided flat hexagonal `sandCloudPool` (`SphereGeometry(0.16, 6, 6)`) with soft radial billowing `THREE.Sprite` (`softParticleTex`) silt plumes.
  - Upgraded `exhaleBubbles` to smooth high-segment translucent glass spheres (`SphereGeometry(0.028, 20, 14)`, opacity `0.36`, delicate scale `0.34..0.86`, spawned `1.05m` forward/lower).
  - Clamped terrain ridge height (`Math.min(site.maxDepthM - 4.4, ...)`) and capped `kenting-outlet` GLB lift (`Math.min(5.2, Math.max(0, site.maxDepthM - 16))`) so steep terrain never forms shallow overhanging slabs at 5m depth.
  - Trimmed `meadowGeo` seagrass blades from up to 3.6m tall down to realistic `0.5–1.0m` height (`0.95×0.78`, `dist > 4.6m`).
  - Added missing `computeGearBonuses` import and automatic `+X` forward-axis alignment for fish GLBs whose longest horizontal axis is Z.
  - Fixed clownfish backwards orbit around anemones (`Math.atan2(-Math.cos(ang), -Math.sin(ang))`) and grounded corals/rocks/kelp/benthic props/anemones flush into seabed.
- **Full 56-Item Gear Shop Bonuses (`progressionStore.ts`, `buoyancyPhysics.ts`, `PreDiveSetup.tsx`, `App.tsx`)**:
  - Added `statBadge` and `effects` across all 56 catalog items; expanded `EquippedGearBonuses` to 12 stats (`speedMult`, `turnRateMult`, `trimStabilityMult`, `sacMult`, `ndlMult`, `batteryDrainMult`, `coldResistC`, `scoreMult`, `maskFogResistMult`, `currentResistMult`, `fishStealthMult`, `trashBonusMult`).
  - Wired all bonuses into physics, trim drift, fish stealth scatter, photo/discovery score, trash cleanup rewards, thermal comfort, and mask fogging resistance.
- **Mask Fogging & Flooding Clearing Drills (`src/components/MaskClearingOverlay.tsx`, `src/App.tsx`, `src/components/DiveHUD.tsx`)**:
  - Frosted condensation blur (`backdrop-filter`) + animated rising turquoise water meniscus with 5-language PADI step-by-step clearing procedures (Fog 2-step crack & nose exhale; Flood 3-step remove, replace & seal, nose exhale) + HUD `🥽` practice drill button.
- **Real Bathymetry Nautical Chart & Google Maps Site Generator (`src/engine/bathymetryChartService.ts`, `src/components/WorldDiveMapModal.tsx`, `src/engine/reefObstacles.ts`)**:
  - Interactive drag-pan/zoom slippy nautical chart using Esri `World_Ocean_Base` / `World_Ocean_Reference` / `World_Imagery` (`{z}/{y}/{x}`) + toggleable OpenSeaMap seamark overlay (`{z}/{x}/{y}`).
  - Google Maps URL & decimal coordinate parser, external Google Maps / OpenSeaMap deep links, click-anywhere-on-ocean pin drop, `localStorage` saved custom spots, and 1-click 3D `DiveSite` generation with bilinearly interpolated `5×5` bathymetry heightmap sculpting.
- **World Dive Map Representative Photos & 2D Bathymetry Profiler (`src/data/worldDiveMapData.ts`, `src/components/WorldDiveMapModal.tsx`)**:
  - Added representative country hero photos across all 32 countries with guaranteed offline local fallbacks (`public/images/encyclopedia/*.jpg`) plus interactive 2D seabed depth cross-section profiler (0m, 5m Stop, 18m OW, 30m AOW, 40m Rec).
- **Water Entry & DSMB Deployment Animations (`src/components/EntryTransitionModal.tsx`, `src/components/SafetyStopComputer.tsx`)**:
  - Replaced flat SVGs with multi-keyframe cinematic players (Ken-Burns zoom, animated sunbeams, splash burst, Snell's window glow, rising bubble curtains, and `./images/animations/` auto-loading with graceful offline fallback).
  - Note: Generated 1 photorealistic shore-entry keyframe (`entry_shore_1_1798434512657.jpg`) before `image-generator` hit HTTP 429 (`RESOURCE_EXHAUSTED`, quota resets in ~39 min).

## v7.6.0 (2026-12-28) — True 4-Phase GUE Back-Kick, Canvas-Only Instant Mask Defog & Living Diver Visual Evolution
- **Mask Fogging & Flooding UX Fix (`src/components/MaskClearingOverlay.tsx`, `src/App.tsx`)**:
  - Split visual fog/flood (`zIndex: 4`, strictly below `.dive-hud` & `TouchControls`) from the crisp interactive PADI clearing action card (`zIndex: 35`), so ONLY the 3D underwater view blurs/floods and UI buttons remain razor-sharp.
  - Lowered fog buildup rate by 4.25× (`0.0020 * dt`), added a `150s` calm cooldown after clearing, moved periodic flood to `210s`, and triggered the instant defog button immediately at `14%` mist.
- **4-Phase GUE Scuba Back-Kick Posture (`src/scene/diverAnimationEngine.ts`)**:
  - Implemented full 4-phase reverse frog-scoop propulsion (feather extend back → wide knee tuck & dorsiflexed ankle hook → forward-downward scoop push with `reverseSurge` & `-0.95` fin load → compact 26% reverse glide), chest-up counter-trim, balanced GUE scull arms, forward reef-watching head gaze, and velocity-coupled ponytail lift.
- **Photorealistic Living Diver Visuals (`src/scene/underwaterShaders.ts`, `src/scene/diverModelLoader.ts`, `src/scene/DiveSceneCanvas.tsx`)**:
  - Upgraded `applyFinFlexShader` to combine load-driven hydrodynamic blade bending (`uFinFlexLoad`: bends back on power sweep, forward on back-kick, flat during glide pause) with Beer-Lambert optics and cyan Fresnel rim.
  - Tuned wet Yamamoto matte neoprene (`5×5` normal map, `roughness: 0.74`, caustics `0.34`, rim `0.28`), clear cyan-tinted low-iron mask glass (`opacity: 0.14`), brushed stainless hardware, dual GUE/DIR hoses (LP regulator + corrugated BCD inflator), glowing cyan wrist dive computer, and 3-point aqua back-rim lighting.
  - Flipped fin-tip vortex bubble velocity forward during back-kick (`reverseSurge`) and balanced left/right regulator whisker exhaust bubbles.

## v7.7.0 (2026-12-28) — Diver Photorealism & Living Kinematics Round 2
- **Living Swimming Momentum & Balance (`src/scene/diverAnimationEngine.ts`)**:
  - Added smoothed hydrodynamic forward/reverse surge impulse (`surgeOffsetZ`: forward `-0.075` on Frog-Kick sweep, backward `+0.068` on 4-Phase GUE Back-Kick scoop) decaying cleanly during glide pauses.
  - Added gentle buoyant hover micro-sculling (alternating slow ankle/fin balance when hovering) and counter-stabilized flutter-kick pelvic roll (`pelvicRollRad`).
- **Wet Clearcoat Mask Glass & Warm Skin Subsurface (`src/scene/diverModelLoader.ts`, `src/scene/underwaterShaders.ts`)**:
  - Upgraded `MaskGlassMat` to `THREE.MeshPhysicalMaterial` with `clearcoat: 1.0`, `clearcoatRoughness: 0.02`, `reflectivity: 0.92`, subtle cyan tint `#d8f3ff`.
  - Added `warmSkinRim` option to `applyBeerLambertUnderwaterShader` giving exposed diver face/hands lifelike warm underwater subsurface rim glow.
- **Unified Full DIR/GUE Kit & Dynamic Fin Flex for Player + All Buddies (`src/scene/DiveSceneCanvas.tsx`)**:
  - Extracted `enhanceDiverVisuals(h, finLoadU)` applied identically to `playerDiverHandle` AND every buddy diver: `5×5` neoprene PBR + caustics/rim, warm SSS skin, per-diver load-driven fin flex, primary LP hose, high-vis yellow Octopus backup hose & cap, corrugated BCD inflator hose & metal elbow, chrome DIN 1st-stage tank valve, SPG dial, clipped orange hip DSMB, and glowing cyan OLED wrist dive computer.

## v7.8.0 (2026-12-28) — Diver Photorealism & Living Kinematics Round 3
- **Context-Aware Postures (`src/scene/diverAnimationEngine.ts`)**:
  - Added DPV tow-behind streamlined trim (legs locked sleek with micro-ripple, arms extended gripping scooter handles), steady two-hand camera-rig hold posture, steep-descent arm tuck, and gender-calibrated frog-kick cadence, arm clearance, ankle feathering & enhanced ponytail dynamics.
- **3P DPV Prop, Seabed Bounce Light & Micro-Bubble Detachment (`src/scene/DiveSceneCanvas.tsx`)**:
  - Added yellow/black 3D DPV scooter prop (`playerDpv3p`) synced with diver hands when `dpvEnabled`.
  - Added warm sandy seabed bounce light (`playerDiverBounceLight`) fading in within 5m of the floor, plus delicate tank-valve/seam micro-bubbles detaching during ascents and banked turns.
- **Deploy Script Path Fix (`scripts/deploy_latest.mjs`)**:
  - Resolved `root` relative to `import.meta.url` so the script runs from any directory without needing `cd` first.

## v7.9.0 (2026-12-28) — Diver Photorealism & Living Kinematics Round 4
- **Current-Adaptive Cadence, Torch Scan & Breathing (`src/scene/diverAnimationEngine.ts`)**:
  - Head currents (`< -0.35 m/s`) increase frog-kick cadence `1.12×` with `+10%` sweep width and subtle current-cutting forward trim; tail currents (`> +0.35 m/s`) relax cadence to `0.85×`.
  - Active dive torch (`flashlightOn`) sweeps `armR` smoothly left/right across reefs synced to camera gaze pitch.
  - Added diaphragmatic thoracic breathing pitch (`breathPitch`) and subtle relaxed shoulder settle during `isExhaling`.
- **Dynamic Documentary 3P Camera (`src/scene/DiveSceneCanvas.tsx`)**:
  - Smoothly interpolates `orbitDistSmooth` between `3.32m` (close hover), `3.48m` (cruising), and `3.68m` (DPV sprint) while wiring live current and exhale state into the biomechanics engine.

## v8.0.0 (2026-12-28) — Diver Photorealism & Living Kinematics Round 5 (Milestone)
- **Buoyancy-State Trim & Breathing Head Micro-Nod (`src/scene/diverAnimationEngine.ts`)**:
  - Positive buoyancy trims slightly nose-down (`+0.045 rad`, `0.94×` kick amplitude); negative buoyancy lifts chest (`-0.045 rad`, `1.06×` kick amplitude).
  - Added gentle breathing-synced head micro-nod (`Math.sin(breathPhaseRad) * 0.018`).
- **DPV Prop-Wash & Living Buddy Banking (`src/scene/DiveSceneCanvas.tsx`)**:
  - Added shimmering micro-bubble propeller-wash trails behind the 3P DPV scooter when active.
  - Upgraded all buddy divers with terrain-following pitch, smooth turn-banking roll, gender-calibrated cadence, live breathing/turnDir inputs, and fin-tip micro-vortex bubbles on Frog-Kick power sweeps.

## v8.1.0 – v8.5.0 (2026-12-28) — Diver Photorealism & Animation Evolution Rounds 6–10 (Grand Finale)
- **Round 6 (`v8.1.0`) — Remote Peer Parity & Contextual Depth Postures (`src/scene/diverAnimationEngine.ts`, `src/scene/DiveSceneCanvas.tsx`)**:
  - Added gentle surface vertical tread (`depthM <= 1.35`), calm 5m safety-stop zen hover (hands poised before chest), and low-vis/cave fin-lift trim (`0.88×` cadence, lifted knees).
  - Upgraded remote multiplayer peers (`remoteMap`) to share `enhanceDiverVisuals`, per-peer `finLoadU`, and smooth turn-banking roll.
- **Round 7 (`v8.2.0`) — Keyframe Auto-Sync & Image Generation**:
  - Generated photorealistic `entry_shore_1` & `entry_shore_2` keyframes (remaining shots encountered transient HTTP 503 capacity limit).
  - Added automatic keyframe syncing inside `scripts/deploy_latest.mjs` copying matching generated images into `public/images/animations/` prior to build.
- **Round 8 (`v8.3.0`) — Wet Neoprene Grazing Sheen & 3P Handheld Dive Torch (`src/scene/underwaterShaders.ts`, `src/scene/DiveSceneCanvas.tsx`)**:
  - Added crisp blue-white wet grazing sheen on curved Yamamoto neoprene shoulders/thighs (`!warmSkinRim`).
  - Mounted an anodized 3D handheld dive torch & glowing warm-amber lens on `Arm_R` synced to player flashlight mode / buddy night dives.
- **Round 9 (`v8.4.0`) — Boyle's Law Bubble Expansion & Adaptive Contact Shadows (`src/scene/DiveSceneCanvas.tsx`)**:
  - Scaled ascending exhale bubbles by depth-pressure expansion (Boyle's Law, capped `1.38×`) and scaled seabed contact shadows smoothly by ambient light and depth clearance (`3.2m`).
- **Round 10 (`v8.5.0`, `versionCode 100`) — Grand Finale Release Metadata**:
  - Finalized `package.json`, `android/app/build.gradle`, `scripts/stamp-version.mjs` 5-language changelog, and `ITERATION_LOG.md`.

## v8.6.0 – v8.8.0 (2026-12-28) — Rounds 11–13 Keyframe Crossfade, Caustic Shimmer & Social Buddy Awareness
- **Round 11 (`v8.6.0`, `versionCode 101`)**: Dual-layer smooth Crossfade playback across frames 1→2→3 in `EntryTransitionModal.tsx` & `SafetyStopComputer.tsx`.
- **Round 12 (`v8.7.0`, `versionCode 102`)**: Photorealistic frame-1 preview thumbnails on Giant Stride & Back-Roll entry cards + wave-synced caustic shimmer flicker (`diverCausticShimmer`) on 3P diver lights.
- **Round 13 (`v8.8.0`, `versionCode 103`)**: Shore-entry preview banner (`entry_shore_1.jpg`), cohesive DSMB frame-3 `onError` fallback (`smb_deploy_2.jpg`), buddy proximity social glance (`distCam < 7.5m`), and depth/low-vis posture args.

## v8.9.0 (2026-12-28) — Diver Photorealism Round 14 (`versionCode 104`): DIR/GUE Hardware & Low-Air Breathing
- **Full DIR/GUE Harness & Rear-View Detail (`src/scene/DiveSceneCanvas.tsx`)**: Added brushed stainless chest & waist D-rings, left-chest anodized backup dive torch with bezel, waist-webbing dive knife sheath with high-vis handle, dorsal tank cam-band + reflective stripe, and stainless Jet-Fin spring heel straps on `ankleL`/`ankleR` across player, buddies, and remote peers.
- **Low-Air Breathing & Computer Check Glance (`src/scene/diverAnimationEngine.ts`)**: Amplified diaphragmatic chest expansion & thoracic pitch when `tankPressureBar < 60` (`lowAirStress`), plus subtle periodic wrist dive-computer check glances every ~22s while calmly hovering.

## v9.0.0 (2026-12-28) — Diver Photorealism Milestone Round 15 (`versionCode 105`): Fin Torch Lighting & Low-Iron Mask Optics
- **Night-Dive Fin Shader Lighting (`src/scene/underwaterShaders.ts`)**: Wired `uUwFlashPos`, `uUwFlashDir`, `uUwFlashPower`, and `uUwNight` inside `applyFinFlexShader` so dive torches cast warm beam highlights onto fins in caves/night dives and ambient cyan rim fades naturally at night.
- **Low-Iron Mask Glass & Chrome Polish (`src/scene/diverModelLoader.ts`, `src/scene/DiveSceneCanvas.tsx`)**: Upgraded `MaskGlassMat` to physical `ior: 1.52`, `clearcoatRoughness: 0.015`, `envMapIntensity: 1.35`, `opacity: 0.14`, and brushed metallic tank/buckle hardware (`metalness: 0.88`, `roughness: 0.19`).

## v9.1.0 (2026-12-28) — Diver Photorealism Round 16 (`versionCode 106`): BCD Dump-Valve Bubbles & Shader Guard
- **BCD Shoulder Dump-Valve Plume & Depth-Adaptive Exhaust (`src/scene/DiveSceneCanvas.tsx`)**: Added micro-bubble plume venting from the diver's left shoulder BCD elbow when deflating (`ctrl.bcdDeflate`) or ascending rapidly (`verticalVelocityMs < -0.35`), plus depth-pressure-scaled regulator exhaust spawn density.
- **Shader Safety & UI Audit (`src/scene/underwaterShaders.ts`, `SafetyStopComputer.tsx`, `EntryTransitionModal.tsx`)**: Hardened `fDist = max(length(fToObj), 0.0001)` normalization guard inside `applyFinFlexShader` and verified zero CJK leaks in `SafetyStopComputer.tsx` and clean component locals.

## v9.2.0 (2026-12-28) — Deep Audit Round 17 (`versionCode 107`): Buddy Low-Vis Torches, Peer Diversity & Deploy Script Audit
- **Buddy Low-Vis Torch Bug Fix (`src/scene/DiveSceneCanvas.tsx`)**: Fixed `b.torchLight.intensity` being overwritten to `0` during daytime low-visibility silt-outs (now uses `torchOn`).
- **Remote Multiplayer Peer Model Diversity (`src/scene/DiveSceneCanvas.tsx`)**: Fixed `createInlinedDiverInstance(1.75, 0, ...)` passing float `1.75` as variant index → now passes `pIdx` so remote peers display diverse male/female diver variants.
- **Deploy Script Audit (`scripts/deploy_latest.mjs`)**: Verified safe Windows `spawnSync` quoting (`shell: true` only for `.cmd`/`.bat`, zero space-split args) and refreshed commit/release summary notes to reflect `v7.6.0–v9.2.0`.

## v9.3.0 (2026-12-28) — Diver Photorealism Finale Round 18 (`versionCode 108`): Remote Peer Parity & Complete Consolidation
- **Remote Multiplayer Peer Parity (`src/scene/DiveSceneCanvas.tsx`)**: Upgraded `remoteMap` peers with live climb/descent trim pitch, `pelvicRollRad` during flutter kicks, dynamic moving-vs-hover switching (`peerDist > 0.06`), gender-calibrated cadence, depth/low-vis posture awareness, and handheld torch light + LED lens sync.
- **Full Campaign Consolidated (`v7.6.0 → v9.3.0`, 18 Rounds)**: All diver biomechanics, DIR/GUE stainless hardware, low-iron mask optics, fin torch lighting, BCD dump-valve bubbles, low-air breathing & computer check glance, canvas-only instant mask defog, 11/12 photorealistic entry/DSMB keyframes (with cohesive frame-3 fallback), and bug fixes verified statically and ready for final single-command build/deploy.

## v9.4.0 (2026-12-28) — Anti-Fog & Defogging Shop Line + Inverted Fog-Rate Bug Fix (`versionCode 109`)
- **Dedicated `'面鏡/防霧'` Shop Category (`src/engine/progressionStore.ts`, `src/components/PreDiveSetup.tsx`)**: Moved `anti-fog-gel` into `'面鏡/防霧'` and added `anti-fog-spray-pro` (+85% anti-fog, `instantDefog`), `anti-fog-film-insert` (+100% fog prevention), and `heated-anti-fog-mask` (+100% anti-fog, `instantDefog`, +2°C cold tolerance, +8% score).
- **Inverted Fog-Rate Bug Fix & 1-Tap Defog (`src/engine/progressionStore.ts`, `src/App.tsx`, `src/scene/DiveSceneCanvas.tsx`)**: Removed the `0.25` floor on `maskFogResistMult` (now `Math.max(0, 1 - maskFogResistPct / 100)`), fixed `fogRate` to multiply by `maskFogResistMult` instead of dividing by it, wired 1-tap instant defogging in `MaskClearingOverlay.onAdvanceStage` (180s calm cooldown + 5-language toast), and expanded `hasAntiFog` cold-water condensation suppression to all 4 anti-fog items.

## v9.5.0 (2026-12-28) — 2h Chart & Biogeography Cycle Round 1 (`versionCode 110`): Individual Sub-Site Selection & 51 Real Coords
- **World Dive Map Sub-Site Selection Fix (`src/components/WorldDiveMapModal.tsx`, `src/engine/bathymetryChartService.ts`)**: Added `selectedSiteName`, numbered clickable sub-site markers on the live Esri/OpenSeaMap chart, interactive site cards with **Locate** & **Dive Here** buttons (linking directly to curated `DIVE_SITES` via `builtInSiteId` or calling `generateBathymetryDiveSite` with real `overrides` for max depth/topography/region/description).
- **Exact Real-World Coordinates (10 Asia-Pacific Countries / 51 Sites, `src/data/worldDiveMapData.ts`)**: Added `resolveWorldSiteCoords()` and populated real `(lat, lng, topography, builtInSiteId)` for all sites in TW (5), JP (6), PH (5), ID (5), MY (5), TH (5), PW (5), MV (5), AU (5), and FM (5).

## v9.6.0 (2026-12-28) — 2h Chart & Biogeography Cycle Round 2 (`versionCode 111`): Full 41-Country Real Coords & Chart Resize/Search
- **100% Real-World Dive Site Coordinates (`src/data/worldDiveMapData.ts`)**: Populated exact `(lat, lng, topography, builtInSiteId)` across all remaining 31 countries (total **41 countries / 207 dive sites** fully mapped with zero placeholder offsets, including Fiji/Tonga antimeridian sites, Red Sea, Mediterranean, Galapagos, Mexico, Iceland, Norway, Canada, US, and Brazil).
- **Chart Resize & Search Auto-Focus (`src/components/WorldDiveMapModal.tsx`)**: Added responsive `mapWidth` resize listener and Enter-key search auto-focus jumping directly to matching sub-sites.

## v9.7.0 (2026-12-28) — 2h Chart & Biogeography Cycle Round 3 (`versionCode 112`): Strict Biogeography & 9 Biome Species
- **Freshwater / Latitude / Ocean Basin Filtering (`src/types/dive.ts`, `src/engine/environmentEngine.ts`)**: Added `OceanBasin`, `latRange`, `oceanBasins`, and `isFreshwater` to `MarineSpecies`, plus `inferSiteOceanBasin()` and strict biome filtering in `generateSiteMarineLife()` with safe biome-specific fallbacks.
- **Duplicate ID Fix & 9 New Species (`src/data/marineLife.ts`)**: Removed duplicate `emperor-angelfish` ID and added alpine freshwater (`rainbow-trout`, `freshwater-smelt`, `freshwater-crayfish`), Arctic fjord (`arctic-cod`, `arctic-anemone`, `lumpsucker-fish`), Kuroshio pelagic (`scalloped-hammerhead`, `banded-houndshark`), and Caribbean (`french-angelfish`) species.

## v9.8.0 (2026-12-28) — 2h Chart & Biogeography Cycle Round 4 FINAL (`versionCode 113`): Encyclopedia Photo Audit & Ecology Badges
- **150-Entry Photo Classification Audit (`src/data/encyclopediaData.ts`, `src/components/SpeciesPortrait.tsx`)**: Fixed `藍紋砲彈 (小丑砲彈)` matching clownfish regex (`小丑(?!砲彈)`), plus misleading composite labels causing wrong photos (`大鱗鯙 / 台灣龍膽石斑` → `台灣龍膽石斑 (鞍帶石斑)`, `金擬花鮨 (櫻花蝦魚)` → `金擬花鮨 (海金魚)`, `櫻花蝦魚 / 黃金鰺幼魚` → `黃金鰺幼魚 (領航魚)`, `海百合蝦 / 綿羊海蛞蝓` → `綿羊海蛞蝓 (葉羊海蛞蝓)`, `闊帶青斑海蛇`, `北太平洋團扇魚`, `黑岩魚`).
- **Ecology Badges (`src/components/EncyclopediaModal.tsx`)**: Added `inferEcologyBadge()` displaying water temperature (°C), latitude band (°N), and climate zone across all 150 encyclopedia cards and detail pages in all 5 languages.

## v9.9.0 (2026-12-28) — Update 1/20 (`versionCode 114`): Diver Floating Gear Cleanup, Rescue Emergence, Collision & Release Retention
- **Diver Refinement `1/20` (`src/scene/DiveSceneCanvas.tsx`)**: Removed all 17 hardcoded floating/mismatched primitive gear meshes (`hoseMesh`, `octoMesh`, `octoCap`, `bcdHoseMesh`, `bcdElbow`, `dinValve`, `spgGauge`, `hipDsmb`, D-rings, backup torch, knife, tank band/stripe, spring straps) so the Blender GLB sculpted gear renders cleanly; retained only compact bone-parented wrist computer (`Arm_L`) and handheld torch (`Arm_R`).
- **Rescue Training Fixes (`src/types/dive.ts`, `src/engine/buoyancyPhysics.ts`, `src/components/RescueTrainingPanel.tsx`, `src/App.tsx`, `src/scene/DiveSceneCanvas.tsx`)**: Enabled true `0.0m` surface emergence (camera rises to `+0.28m` above waterline), exposed `totalVerticalVelocityMs` for accurate ascent-rate monitoring & violations (`> 9.0 m/min`), spawned unconscious diver relative to player position inside arena bounds & `1.2m` above seabed, and displayed victim depth alongside bearing & 3D distance.
- **Seabed/Rock Collision & Sand-Kick Warning (`src/engine/reefObstacles.ts`, `src/App.tsx`, `src/components/DiveHUD.tsx`, `src/i18n/translations.ts`)**: Hardened floor clearance (`1.15m`), `diverRadius` (`0.95m`), and 2-pass obstacle resolution; added live 5-language `sandKickWarning` banner in `DiveHUD.tsx`.
- **Android Post-Install APK Cleanup, GitHub Release Pruning & iOS IPA CI (`AppUpdaterPlugin.java`, `scripts/deploy_latest.mjs`, `.github/workflows/build-ios-app.yml`)**: Auto-deletes leftover `PolarBearDiving_update.apk` on app launch (`load()` + `cleanupUpdateApk`), prunes GitHub Releases older than latest 5 (`gh release delete`), and adds `macos-latest` GitHub Actions workflow to build & attach unsigned `PolarBearDiving.ipa`.
- **Remaining Roadmap (Updates `2/20–20/20`)**:
  - `2/20–20/20`: Iterative diver Blender GLB / hose proportion / gear snugness / PBR realism upgrades (one improvement per update).
  - Item 3: Dive highlight reel / auto-snapshot summary modal with Save or Exit choice.
  - Item 4: Unique terrain geometry & verified shipwreck silhouettes (e.g. historic Lanyu Yadai Bay wreck) + real per-country representative photos (replacing clownfish/anemone fallbacks).
  - Item 5: Dedicated realistic dive mask product photo in Shop (replacing DSMB fallback `cat_safety.jpg`).
  - Item 6: Audit 3D underwater species sprite/GLB photo vs name + add "Photographed in Dive" counter synced with Encyclopedia.
  - Item 7: Verify & calibrate 3rd-person diver vs marine life relative real-world scales.
  - Item 8: Signature underwater landmarks per named dive site (steel reef, steep wall, shark vortex).
  - Item 10: Pop-up visual photo cards for PADI hand signals + add Half-Air / Remaining Pressure signal.
  - Item 12: Full 5-language audit & translation completion for `WorldDiveMapModal` site names/descriptions + all UI strings.

## v10.0.0 (2026-12-28) — Update 2/20 (`versionCode 115`): Bone-Parented Gear PBR, Mask Shop Photo, Capture Verification & PADI Air Signals
- **Diver Refinement `2/20` (`src/scene/diverModelLoader.ts`, `src/scene/DiveSceneCanvas.tsx`)**: Differentiated wet neoprene (`roughness 0.64`), Cordura BCD webbing (`0.86`), silicone hoses/skirts (`0.56`), and metallic hardware (`metalness 0.88`). Upgraded bone-parented wrist OLED computer with silicone strap + titanium bezel (`Arm_L`), dive torch with Goodman bracket + knurled bezel (`Arm_R`), Spine-anchored SPG clipped to left waist D-ring, RegulatorMouth purge cap, and moved `beacon-strobe-mini` & dual-grip `camera-tray-arms` onto `h.spine` so all gear pitches naturally with the diver.
- **Shop Mask / Anti-Fog Photo (`src/components/PreDiveSetup.tsx`)**: Replaced DSMB image (`cat_safety.jpg`) for `'面鏡/防霧'` with verified Wikimedia Commons low-volume scuba mask photo (`UWH_mask.jpg`) plus crisp offline inline SVG mask fallback (local `cat_mask.jpg` auto-sync hook added in `scripts/deploy_latest.mjs` for when `image-generator` capacity returns).
- **Underwater Photo Accuracy & Encyclopedia Capture Tracking (`src/data/marineLife.ts`, `src/components/SpeciesPortrait.tsx`, `src/components/PhotoMiniGameModal.tsx`, `src/engine/speciesCaptureStore.ts`, `src/components/EncyclopediaModal.tsx`, `src/App.tsx`)**: Fixed 3 mismatched `photoUrl` entries (`golden-glassfish`, `giant-pacific-octopus`, `rose-coral`); added 3-stage photo loading (`primary → local verified fallback → gradient`) with `useEffect` species reset in `PhotoMiniGameModal.tsx`; added persistent `speciesCaptureStore.ts` tracking unique & total captures wired to all 3 capture paths in `App.tsx`; added localized **In-Game Capture Confirmation Field, Card Count Badge, and Captured-Only Filter** across all 5 languages in `EncyclopediaModal.tsx`.
- **PADI Hand Signal Visual Teaching Pop-up & Remaining Air Signals (`src/i18n/handSignalsI18n.ts`, `src/components/DiveHUD.tsx`, `src/App.tsx`)**: Added 8-signal PADI visual guide with 3 dedicated **Remaining Air** signals (`air-check`, `half-air` 100 bar T-sign, `low-air` 50 bar reserve) using verified Wikimedia Commons diving hand-signal files + crisp bespoke offline SVG diagrams (including live tank pressure readout badge for air signals). Kept `DiveHUD.tsx` and `PhotoMiniGameModal.tsx` 100% free of hardcoded CJK.
- **Asset Generation & Verification Note**: Both `image-generator` subagents returned HTTP 503 (`gemini-nano-banana-3` capacity unavailable), so verified Wikimedia Commons photos + offline SVG diagrams were wired instead. Host `powershell.exe` remains hung, so `tsc -b` / `vite build` / `npm test` / `gradlew` await execution via Node.js CMD script `node scripts/deploy_latest.mjs`.
- **Remaining Roadmap (Updates `3/20–20/20`)**:
  - `3/20–20/20`: Continue iterative diver GLB / hose routing / proportion / PBR realism upgrades (one improvement per update).
  - Item 3: Dive highlight reel / auto-snapshot summary modal with Save or Exit choice.
  - Item 4 & 8: Unique terrain geometry, historic non-modern shipwreck silhouette (Lanyu Yadai Bay), signature site landmarks (steel reef, steep wall, shark vortex) & real per-country representative photos.
  - Item 7: Verify & calibrate 3rd-person diver vs marine life relative real-world scales.
  - Item 12: Full 5-language audit & translation completion for `WorldDiveMapModal` site names/descriptions + all UI strings.

## v10.1.0 (2026-12-28) — Update 3/20 (`versionCode 116`): Diver DIN Valve/Hose/Buckle, Real-World Scale Calibration & Dive Highlight Reel
- **Diver Refinement `3/20` (`src/scene/DiveSceneCanvas.tsx`, `src/scene/diverAnimationEngine.ts`)**: Added bone-parented (`h.spine`) DIN tank valve + rubber handwheel + 1st-stage turret, snug left-shoulder corrugated LPI inflator hose (`CatmullRomCurve3` + `TubeGeometry` + LPI mouthpiece), stainless quick-release waist buckle, and twin Cordura hip trim pockets. Added ascent bubble-watch head pitch and frog-kick power-stroke shoulder tuck in `diverAnimationEngine.ts`.
- **3P Diver vs Marine Life Scale Calibration (`src/data/marineLife.ts`, `src/scene/DiveSceneCanvas.tsx`)**: Calibrated 20 species `sizeM` values and GLB spawn multipliers relative to the `1.75m` diver (fixing oversized `4.75m` gray reef shark → `2.00m`, turtles, mantas, morays, nudibranchs, pygmy seahorse, and schooling fish `~0.76x`), and routed `scalloped-hammerhead`, `banded-houndshark`, `french-angelfish`, `sand-crab`, and `freshwater-crayfish` to matching GLB meshes.
- **Dive Highlight Side-Capture Reel & Save-or-Exit Choice (`src/scene/DiveSceneCanvas.tsx`, `src/i18n/safetyStopI18n.ts`, `src/components/SafetyStopComputer.tsx`, `src/App.tsx`)**: Added silent automatic side-capture (up to 6 frames at `640×360` with `● REC` timestamp/depth/species stamp), auto-playing Highlight Reel viewer with Play/Pause + thumbnail selector, `1280×860` JPG Highlight Collage export, and explicit **Save & Exit** vs **Exit Directly** choices on both dive completion and early exit (zero hardcoded CJK in `SafetyStopComputer.tsx`).
- **Verification Note**: Host `powershell.exe` remains hung, so `tsc -b` / `vite build` / `npm test` / `gradlew` await execution via Node.js CMD script `node scripts/deploy_latest.mjs`.
## v10.2.0 (2026-12-28) — Update 4/20 (`versionCode 117`): Diver Hoses/Mask Strap, Historic 1983 Yadai Bay Wreck, Site Landmarks, Shark Vortex & Verified Map Photos
- **Diver Refinement `4/20` (`src/scene/DiveSceneCanvas.tsx`)**: Added bone-parented primary regulator LP hose (`h.spine`), HP SPG hose routing directly into `spgGrp`, right-chest safety-yellow octopus backup 2nd stage, and matte silicone rear mask strap (`h.head`).
- **Distinct Geological Terrain Profiles (`src/engine/reefObstacles.ts`)**: Added dedicated heightmaps for `orchid-island-wreck` (white coral-sand bay), `green-island-shihlang` (coral flat + steel-reef basin), `yonaguni-monument` (stepped megalithic terraces), `silfra-fissure` (narrow twin basalt rift canyon), `lake-motosu-altitude` (volcanic lava slope), and `mikomoto-hammerheads`/`tateyama-shark-scramble` (wave-carved pinnacles); kept `steep-wall` clean without random diagonal noise; added collision bounds for split wreck hulls, giant mushroom coral, steel reef, and Yonaguni terrace.
- **Historic 1983 MV Korean Castle Shipwreck & Signature Site Landmarks (`src/scene/DiveSceneCanvas.tsx`)**: Replaced generic GLB at `orchid-island-wreck` with a faithful two-section fractured bulk-cement carrier (`堡壘號`: flared vintage bow, open rectangular cargo holds with coamings, twin kingpost derrick masts & booms, 2-tier 1970s wheelhouse, smokestack funnel, rudder & bronze 4-blade propeller). Added Green Island giant mushroom coral + 3-tier steel reef + seahorse mailbox, Yonaguni stepped megalithic terraces & pillars, Tateyama underwater vermilion Torii gate, Silfra twin basalt rift walls, Lake Motosu submerged deadwood forest, and circling **14-shark vortexes** (`hammerheadShark` at Mikomoto/Palau/Yonaguni, `reefShark` swarm at Tateyama/shark sites).
- **Verified World Dive Map Per-Site Photos (`src/data/worldDiveMapData.ts`, `src/components/WorldDiveMapModal.tsx`)**: Replaced all 32 broken guessed-MD5 Wikimedia URLs with verified `Special:FilePath` real underwater photographs and added `getDiveSiteHeroPhoto(country, site)` so selecting individual sites shows site-authentic photography & captions with diverse local fallbacks.
- **Verification Note**: Host `powershell.exe` remains hung, so `tsc -b` / `vite build` / `npm test` / `gradlew` await execution via Node.js CMD script `node scripts/deploy_latest.mjs`.
- **Remaining Roadmap (Updates `5/20–20/20`)**:
  - `5/20–20/20`: Continue iterative diver GLB / hose routing / proportion / PBR realism upgrades (one improvement per update).
  - Item 12: Full 5-language audit & translation completion for `WorldDiveMapModal` site names/descriptions + all UI strings.

## v10.3.0 (2026-12-28) — Update 5/20 (`versionCode 118`): GUE/DIR Harness Hardware & World Dive Map 5-Language Localization
- **Diver Refinement `5/20` (`src/scene/DiveSceneCanvas.tsx`)**: Added bone-parented (`h.spine`) twin matte Cordura tank cam-bands wrapping the back cylinder (`y = 0.06` / `-0.08`, `z = 0.16`) with brushed stainless cam buckles, plus 3 stainless GUE/DIR harness D-rings (left/right chest & left waist).
- **World Dive Map 5-Language Localization (`src/i18n/worldMapI18n.ts`, `src/components/WorldDiveMapModal.tsx`)**: Created full 5-language country map (`51` countries, including Japanese katakana names), `localizeBestSeason()`, Traditional→Simplified converter (`convertZhTwToCn`), and `localizeWorldSite()` producing localized names, regions, seasons, and feature summaries across `zh-TW`/`zh-CN`/`ja`/`en`/`fr` (including search matching & chart pin tooltips) while preserving canonical `selectedSiteName` keys.

## v10.4.0 (2026-12-28) — Update 6/20 (`versionCode 119`): Fin Spring Straps, Bootie Cuffs & Wet Rubber Balance
- **Diver Refinement `6/20` (`src/scene/DiveSceneCanvas.tsx`)**: Refined `FinMat` wet rubber specular balance (`roughness <= 0.28`, `metalness >= 0.06`), and added bone-parented (`h.ankleL`, `h.ankleR`) matte neoprene bootie cuff collars, brushed stainless steel fin spring straps wrapping the heels, and matte rubber heel pull tabs.

## v10.5.0 (2026-12-28) — Update 7/20 (`versionCode 120`): Safety Kit (Dump Cord, DSMB/Spool & Wrist Compass)
- **Diver Refinement `7/20` (`src/scene/DiveSceneCanvas.tsx`)**: Added bone-parented (`h.spine`) right-shoulder BCD over-pressure pull-dump cord with high-vis red toggle ball, rear-left hip clipped compact rolled orange DSMB (`13cm`) + anodized aluminum finger spool tucked flush against the body, and right-wrist oil-filled luminous dive compass pod (`h.armR`) with red north needle opposite the handheld torch.

## v10.6.0 (2026-12-28) — Update 8/20 (`versionCode 121`): Kevlar Knee Pads, Calf Line-Cutter & Low-Volume Mask Frame
- **Diver Refinement `8/20` (`src/scene/DiveSceneCanvas.tsx`)**: Added bone-parented matte Kevlar neoprene knee-pad reinforcements (`h.kneeL`, `h.kneeR`), slim titanium line-cutter / micro dive knife sheath strapped with dual calf bands to inner left calf (`h.kneeL`), and sculpted low-volume silicone mask frame rim + nose pocket contour (`h.head`).

## v10.7.0 (2026-12-28) — Update 9/20 (`versionCode 122`): Interactive 3P Hand-Signal Posture & Periodic SPG Check
- **Diver Refinement `9/20` (`src/scene/diverAnimationEngine.ts`, `src/scene/DiveSceneCanvas.tsx`, `src/App.tsx`)**: Wired `activeSignalRef` so triggering any PADI hand signal (`OK`, `Air Check`, `Half Air`, `Low Air`, `Up`, `Down`, `Look`, `Danger`) smoothly raises the 3rd-person diver's arm(s) & head into a realistic `2.2s` underwater gesture. Added alternating periodic left-hip SPG glance when hovering below `130 bar`.

## v10.8.0 (2026-12-28) — Update 10/20 MILESTONE (`versionCode 123`): Live SPG/OLED Emissives, Neoprene Sheen & Full App 5-Language Audit (Item 12 Complete)
- **Diver Refinement `10/20` (`src/scene/DiveSceneCanvas.tsx`, `src/scene/underwaterShaders.ts`)**: Synced live 3P Spine-anchored `spgDialMat` emissive color/intensity with `phys.tankPressureBar` (`#38bdf8` cyan >100 bar → `#fbbf24` amber 50–100 bar → pulsing `#ef4444` red <50 bar), boosted `compFaceMat` OLED brightness in night/low-vis dives, and enhanced wet neoprene grazing `wetSheen` to reflect nearby flashlight cones.
- **Full App 5-Language Sweep (`Item 12` Complete)**:
  - `src/i18n/shopGearI18n.ts` + `src/components/PreDiveSetup.tsx`: Localized all 7 shop categories, all `GEAR_SHOP_CATALOG` names/descriptions, and dynamic `formatGearStatBadge()` across all 5 languages.
  - `src/i18n/siteTranslations.ts`: Added full `en`/`fr`/`ja` entries for all built-in 3D `DIVE_SITES` (including `truk-shipwreck`, `guadalupe-wreck`, `palau-blue-corner`, `yonaguni-monument`, `red-sea-ras-mohammed`, `maldives-manta-point`, `raja-ampat-garden`, `lake-motosu-altitude`) plus Simplified Chinese via `convertZhTwToCn`.
  - `src/App.tsx`: Localized remaining washing-machine current toast, surface-interval exit toast, logbook suit/entry/notes, and all 3 Android in-app APK updater status toasts across all 5 languages.
- **Verification Note**: Host `powershell.exe` remains hung, so `tsc -b` / `vite build` / `npm test` / `gradlew` await execution via Node.js CMD script `node scripts/deploy_latest.mjs`.
- **Remaining Roadmap (Updates `11/20–20/20`)**: Continue iterative photorealistic diver refinements (`11/20–20/20`).

## v10.9.0 (2026-12-28) — Update 11/20 (`versionCode 124`): Flatlock Neoprene PBR, Back-Zip Spine Flap & Neck Seal
- **Diver Refinement `11/20` (`src/scene/pbrTextures.ts`, `src/scene/DiveSceneCanvas.tsx`)**: Added twin-needle flatlock stitch tracks (`stitchTrack`) to `neoprene` procedural PBR roughness/height maps, plus bone-parented (`h.spine`) back-zip spine neoprene flap, neoprene neck collar seal, and trailing back-zipper pull lanyard with T-handle.

## v11.0.0 (2026-12-28) — Update 12/20 (`versionCode 125`): Glideskin Wrist Seals, Exhaust Tee Whiskers & 360° Swivel
- **Diver Refinement `12/20` (`src/scene/DiveSceneCanvas.tsx`)**: Added bone-parented glideskin wetsuit wrist cuff seals (`h.armL`, `h.armR`), compact regulator exhaust tee whiskers, and brushed chrome 360° hose swivel collar (`h.regMouth`).

## v11.1.0 (2026-12-28) — Update 13/20 (`versionCode 126`): Live-Inflating Donut Wing Bladder, Tank Boot & Hydro Collar
- **Diver Refinement `13/20` (`src/scene/DiveSceneCanvas.tsx`)**: Added bone-parented (`h.spine`) sculpted Cordura donut wing bladder (`userData.wingBladderMesh`) dynamically scaling with `phys.bcdAirLiters / phys.bcdMaxLiters`, molded rubber tank bottom boot, and sky-blue hydro-inspection tank neck collar.

## v11.2.0 (2026-12-28) — Update 14/20 (`versionCode 127`): Brushed 316L Stainless Backplate, Wing Bolts & Tank ID Band
- **Diver Refinement `14/20` (`src/scene/DiveSceneCanvas.tsx`)**: Added bone-parented (`h.spine`) brushed 316L stainless backplate spine with twin wing-bolt studs, high-visibility yellow tank shoulder ID band, and DIR crotch-strap scooter D-ring.

## v11.3.0 (2026-12-28) — Update 15/20 (`versionCode 128`): Hydrodynamic Fin Side-Rail Stiffeners & Vent Ribs
- **Diver Refinement `15/20` (`src/scene/DiveSceneCanvas.tsx`)**: Added bone-parented (`h.finL`, `h.finR`) matte graphite hydrodynamic side-rail stiffeners and twin center vent-channel ribs along both fin blades.

## v11.4.0 (2026-12-28) — Update 16/20 (`versionCode 129`): Exposure Suit & Equipped Shop Gear Visual Sync
- **Diver Refinement `16/20` (`src/scene/DiveSceneCanvas.tsx`, `src/App.tsx`)**: Wired `suitId` so selecting `'drysuit'` renders a chest inflator valve & left-shoulder auto-exhaust valve on `h.spine`; dynamically attached equipped shop gear (`canister-light` right-hip battery canister, `reef-hook` clipped stainless hook, `slate-pencil` left forearm dive slate).

## v11.5.0 (2026-12-28) — Update 17/20 (`versionCode 130`): Live Underwater Shoulder Caustics & Mask Glass Optics
- **Diver Refinement `17/20` (`src/scene/DiveSceneCanvas.tsx`, `src/scene/diverModelLoader.ts`)**: Enabled gentle live rippling sun caustics across `WetsuitMat` (`0.22`) and `SkinMat` (`0.18`), and refined `MaskGlassMat` clarity (`#cffafe`, `opacity 0.16`, `clearcoatRoughness 0.012`, `envMapIntensity 1.45`).

## v11.6.0 (2026-12-28) — Update 18/20 (`versionCode 131`): LPI Reach, Valsalva Equalization & Flutter Shoulder Twist
- **Diver Refinement `18/20` (`src/scene/diverAnimationEngine.ts`, `src/scene/DiveSceneCanvas.tsx`, `src/App.tsx`)**: Added `isAdjustingBcd` left-arm LPI inflator-hold reach, `equalizeAgeSec` right-hand Valsalva nose-pinch gesture (`1.2s` smooth envelope triggered by `onEqualize`), and subtle natural counter-shoulder yaw twist during flutter kicks.

## v11.7.0 (2026-12-28) — Update 19/20 (`versionCode 132`): Responsive AI Buddy Signal Replies & Wing/SPG Sync
- **Diver Refinement `19/20` (`src/scene/DiveSceneCanvas.tsx`)**: Nearby AI buddies (`< 14m`) now visibly reply with mirrored underwater hand signals (`OK`, `Air Check`, `Up`, `Down`) after a natural `0.5s` delay, while breathing gently animates their donut wing bladder and low-vis/night dives illuminate buddy SPG dials.

## v11.8.0 (2026-12-28) — Update 20/20 GRAND FINALE (`versionCode 133`): Exact LPI Vent Bubbles & Depth-Adaptive 3-Point Lighting
- **Diver Refinement `20/20` (`src/scene/DiveSceneCanvas.tsx`)**: Stored `lpiHead` world reference (`userData.lpiHeadNode`) so BCD deflation & ascent-venting bubbles emit precisely from the corrugated inflator mouthpiece; upgraded player 3-point fill/rim lighting to smoothly tint by depth (`0m` turquoise `#bae6fd` → `15m` aqua `#38bdf8` → `30m` cobalt `#1d4ed8`).
- **20-Round Diver Photorealism Program COMPLETE (`v9.9.0 → v11.8.0`)**!
- **Verification Note**: Host `powershell.exe` remains hung, so `tsc -b` / `vite build` / `npm test` / `gradlew` await execution via Node.js CMD script `node scripts/deploy_latest.mjs`.

## v11.9.0 (2026-12-28) — Fin Black-Line Fix & Shader Polish Cycle 1 (`versionCode 134`)
- **Root Cause & Fix (`src/scene/DiveSceneCanvas.tsx`)**: Removed the rigid dark `#0f172a` `finRailMat` / `rail` / `rib` `BoxGeometry` bars previously attached to `h.finL` and `h.finR` (Update 15/20). Because those child boxes did not bend with `applyFinFlexShader`, they cut across the flexing colored fin blades as erroneous black lines. Adjusted `h.ankleL`/`h.ankleR` spring-strap, cuff, and heel-tab offsets (`y = 0.036` / `z = 0.026` / `z = 0.076`) for clean blade clearance.
- **Fin Glint Polish (`src/scene/underwaterShaders.ts`)**: Enhanced `applyFinFlexShader` with gentler close-range Beer-Lambert attenuation (`mix(..., 0.52)`) and subtle additive sun-caustic water-glint along upward-facing flexed blades.

## v12.0.0 (2026-12-28) — Wetsuit Pattern Engine Cycle 2 (`versionCode 135`)
- **5 Seamless 512×512 Procedural Wetsuit PBR Patterns (`src/scene/pbrTextures.ts`, `src/engine/progressionStore.ts`)**: Added `WetsuitPatternId` + `createWetsuitPatternPbrSet()` generating `map`/`bumpMap`/`normalMap`/`roughnessMap` for `'pro-panel'` (ergonomic athletic color-blocking & cyan piping), `'ocean-camo'`, `'manta-wave'`, `'reef-topo'` (bathymetric contour lines), and `'carbon-hex'` honeycomb weave with lifted AO (`0.78..1.0`).
- **Shop Selector & Buddy Diversity (`src/components/PreDiveSetup.tsx`, `src/App.tsx`, `src/scene/DiveSceneCanvas.tsx`)**: Added 5-language wetsuit pattern switcher under color swatches; cached and disposed pattern PBR sets cleanly in `DiveSceneCanvas.tsx` (assigning varied patterns across AI buddies and setting `WetsuitMat.color` to `#ffffff` so patterns render true-to-color).

## v12.1.0 (2026-12-28) — Documentary Diver Lighting Cycle 3 (`versionCode 136`)
- **Shader Lighting Upgrade (`src/scene/underwaterShaders.ts`)**: Added soft overhead Snell-window wrap fill (`skyWrap`), dual-lobe wet neoprene specular (broad wet-jersey sheen + crisp Fresnel water film reacting to sunbeams & torch cones), warm underwater skin SSS lift, and gentler close-range Beer-Lambert absorption (`mix(0.45, 0.74, smoothstep(2.5, 9.0, uwDist))`).
- **Zero-GC Depth-Adaptive 3-Point Rig (`src/scene/DiveSceneCanvas.tsx`)**: Replaced per-frame `new THREE.Color()` allocations with pre-allocated scratch colors and calibrated fill/rim/bounce positions and intensities for crisp documentary diver separation across all depths.
- **Verification Note**: Host `powershell.exe` remains hung, so `tsc -b` / `vite build` / `npm test` / `gradlew` await execution via Node.js CMD script `node scripts/deploy_latest.mjs`.

---

## 1-Hour Continuous Optimization Loop (`v12.2.0 → v12.6.0` / `versionCode 137 → 141`)

### Cycle 1 — `v12.2.0` (`versionCode 137`): Drysuit Chest Inflate/Deflate ↔ BCD Coupling + Heavier Ballast
- **Problem Found**: `controls.drysuitInflate` / `controls.drysuitDeflate` only modified `drysuitAirLiters` without updating `bcdAirLiters` or the BCD gauge; `EXPOSURE_SUITS['drysuit'].surfaceBuoyancyKg` was `2.8 kg` (lighter than `wetsuit-5mm`'s `4.1 kg`), causing underweight recommendations; `'cold'` preset was only `7.0 kg`.
- **Fix**:
  - `src/data/gear.ts`: Raised drysuit `surfaceBuoyancyKg` from `2.8` → `6.8` kg (trilaminate shell + 400g fleece thermal undergarment).
  - `src/engine/buoyancyPhysics.ts`: Coupled `controls.drysuitInflate` and `controls.drysuitDeflate` directly into `bcdAirLiters` (preventing double-counted buoyancy lift via `drysuitExtraAir = Math.max(0, drysuitAirLiters - bcdAirLiters)`), increased `estimateRecommendedBallastKg()` drysuit factor (`+3.2 kg` reserve margin + `1.5L` cushion air), updated `isHoveringNeutral` to include drysuit inflate.
  - `src/engine/progressionStore.ts`: Updated `'cold'` preset `ballastKg` from `7.0` → `11.0 kg`.
  - `src/scene/DiveSceneCanvas.tsx`: Wired `suitId === 'drysuit'` chest inflate/deflate into `isAdjustingBcd` and exhaust venting bubbles.
  - `scripts/test-dive-engines.mjs`: Added assertions verifying drysuit recommended ballast >= 5mm wetsuit + 3.5 kg and drysuit chest inflate/deflate strictly moves `bcdAirLiters`.
- **Verified**: `npm.cmd run build && npm.cmd test` PASSED (`exit 0`).

### Cycle 2 — `v12.3.0` (`versionCode 138`): Complete Fish, Shark, Manta, Turtle & Eel Head Alignment Fix
- **Problem Found**: Full GLTF scene-graph world bone/vertex audit proved `fish_angelfish.glb` & `fish_lionfish.glb` faced `-X` (180° backwards), `fish_butterfly.glb`, `manta_ray.glb`, `reef_shark.glb`, & `hammerhead_shark.glb` faced `+Z` (90° sideways), `turtle.glb` faced `-Z` (`-90°` needed), `speciesMeshes` `behavior === 'schooling'` never updated `rotation.y`, and `passingInst` used fixed yaw `0`.
- **Fix**:
  - `src/scene/marineAssetRegistry.ts`: Added authoritative `MARINE_GLB_HEAD_YAW_RAD` table + `getMarineGlbHeadYawRad()` applied automatically in `tryInstantiateMarineGlb()`.
  - `src/scene/DiveSceneCanvas.tsx`: Applied `getMarineGlbHeadYawRad(slotKey)` in `fishBatches` before UV projection; upgraded `behavior === 'schooling'` to a smooth figure-8 loop with instantaneous `Math.atan2(-vz, vx)` yaw; upgraded `passingInst` to compute per-fish instantaneous velocity yaw.
  - `scripts/verify-release.mjs`: Added automated verification of `MARINE_GLB_HEAD_YAW_RAD` coverage and schooling rotation code.
- **Verified**: `npm.cmd run build && npm.cmd test` PASSED (`exit 0`).

### Cycle 3 — `v12.4.0` (`versionCode 139`): Real-Data World Dive Map Bathymetry & 3D Terrain Profiles
- **Problem Found**: `estimateBathymetryProfile(lat, lng)` relied on pure `seededNoise` and ignored real dive-site bathymetry profiles; `WorldDiveMapModal.tsx` didn't pass site hints (`name`, `topography`, `maxDepthM`).
- **Fix**:
  - `src/engine/bathymetryChartService.ts`: Added 14 curated `REAL_SITE_BATHYMETRY_SIGNATURES` grounded in dive maps & video profiles (Palau Blue Corner, Sipadan Barracuda Point, Belize Great Blue Hole, Red Sea Ras Mohammed Shark & Yolanda, Maldives Manta Point, Galapagos Darwin's Pillars, Cenote Angelita, Okinawa Blue Cave, Raja Ampat Cape Kri, Iceland Silfra Fissure, Chuuk Lagoon, Kenting, Green Island, Orchid Island) + 12-pattern `buildPatternBathymetryGrid()` + `profileSourceLabel`.
  - `src/components/WorldDiveMapModal.tsx`: Passed active site metadata into `estimateBathymetryProfile()` & `generateBathymetryDiveSite()` and displayed `bathyProfile.profileSourceLabel` under the 2D profiler header.
  - `src/engine/reefObstacles.ts`: Added safe clamping (`[-14.5, 12.5]`) for high-relief bathymetry walls/blue-hole shafts.
  - `scripts/test-dive-engines.mjs`: Added assertions verifying real profile matching, slope hierarchy (Blue Hole > Manta Point + 40°), and distinct cross-sections.
- **Verified**: `npm.cmd run build && npm.cmd test` PASSED (`exit 0`).

### Cycle 4 — `v12.5.0` (`versionCode 140`): 127 Real Species Encyclopedia Photos & Diver Seals/Valves Upgrade
- **Problem Found**: Encyclopedia showed only 23 generic archetype photos across 150 distinct species; drysuit lacked distinct latex neck/wrist seals and animated chest/shoulder valve gestures.
- **Fix**:
  - `src/data/encyclopediaSpeciesPhotos.ts` (generated via Wikipedia `pageimages` API, **127 / 143** unique species lead photos, **6 / 6** sample HEAD HTTP 200 verified).
  - `src/components/SpeciesPortrait.tsx`: Prioritizes `ENCYCLOPEDIA_SPECIES_PHOTOS[entry.scientificName]` with `referrerPolicy="no-referrer"` and instant `onError` fallback to verified local archetype images (100% offline APK resilient).
  - `src/scene/diverModelLoader.ts`: Upgraded `MaskGlassMat` with thin-film cyan iridescence (`iridescence: 0.45`, `envMapIntensity: 1.75`) and refined neoprene roughness/metalness contrast.
  - `src/scene/DiveSceneCanvas.tsx`: Added drysuit black latex neck seal ring, left/right latex wrist seal cuffs, sculpted Si-Tech chest inflator valve & left-shoulder auto dump valve (`drysuitChestValve` / `drysuitDumpValve`), interactive right-hand chest-inflate reach + chest-valve micro-bubbles, left-shoulder dump tilt + dump-valve bubble stream, and wetsuit titanium-silver reflective shoulder piping.
- **Verified**: `npm.cmd run build && npm.cmd test` in Cycle 4 check.

### Cycle 5 — `v12.6.0` (`versionCode 141`): Full QA Verification & Production Deployment
- Bumped version across `package.json`, `android/app/build.gradle`, `scripts/stamp-version.mjs` (5-language changelogs), and `scripts/deploy_latest.mjs`.
- Executed full automated release pipeline (`node scripts/deploy_latest.mjs`): web build, unit/QA/i18n tests, `cap sync android`, `gradlew assembleDebug`, OneDrive Desktop APK copy, GitHub `main` + `v12.6.0` tag push, `gh-pages` deploy, GitHub Release APK upload, and pruning releases older than 5.

## `v12.7.0` (`versionCode 142`) — AAA Photorealistic Scuba Diver Overhaul (`Blender 5.3` v13c)
- **Generator (`scripts/generate_aaa_divers_v13.py`)**: Rebuilt all 12 Male & Female diver GLBs (`diver_01.glb .. diver_12.glb`, `1396.9–1491.5 KB` each, copied `diver_01.glb` → `src/assets/diver.glb`) matching the user's reference turnaround & studio photo:
  - 8 embedded procedural PBR & dial textures (`NeopreneTex`, `CorduraTex`, `TankTex`, `SkinTex`, `HairTex`, `SPGDialTex`, `CompScreenTex`, `CompassDialTex`).
  - 3 iterative visual QA passes in Cycles (`v13` → `v13b` → `v13c`): tucked harness straps/chest buckle/waist belt flush onto chest; routed yellow octopus cleanly on right D-ring; tucked left-hip analog SPG dial onto pocket; flattened low-profile shoulder armor; eliminated protruding bicep bubbles; cleared mask nose pocket & bridge forward (`zero skin clipping`); arced female ponytail gracefully over tank valve so it shines in 3P rear view; extended articulated black neoprene glove fingers seamlessly.
- **Runtime Cleanup (`src/scene/DiveSceneCanvas.tsx`, `src/scene/diverModelLoader.ts`)**: Removed 375 lines of duplicate bolted-on crude Three.js gear primitives and bound live runtime controls directly to sculpted Blender GLB named nodes (`BCD_Donut_Wing`, `LPI_Head`, `SPG_Dial`, `Computer_Screen`, `Backup_Torch_Lens`); preserved baked Blender suit paneling for `'pro-panel'` default while keeping custom shop patterns (`ocean-camo`, `manta-wave`, `reef-topo`, `carbon-hex`) swappable.
