# Changelog

## [v.5.6.0] - 2026-12-28
### Steep-Wall Backface Fix, Smooth Bubbles, AR/Dim-HUD Removal & Home UI Redesign
- **Eliminated Steep-Wall Backface Holes (`DiveSceneCanvas.tsx`):** Restored `THREE.DoubleSide` on `seabedMat`, site terrain GLBs, `rockBaseMat`, and cave/terrain optics while keeping `polygonOffset` & tuned shadow bias; replaced faceted hexagonal exhale bubbles with smooth glossy spheres.
- **Removed Impractical AR & Dim-HUD Controls (`PreDiveSetup.tsx`, `DiveHUD.tsx`, `App.tsx`):** Removed AR preview/overlay modes and the unused "Pro View" HUD-dimming button.
- **Home Screen UI/UX Redesign (`PreDiveSetup.tsx`):** Merged Dive Coins + Gear/Lens Shop into a single unified button and reorganized the 10 cluttered buttons into a 4-button Primary Hub + compact Secondary Utility Strip.

## [v.5.5.0] - 2026-12-28
### Overnight Evolution Final QA Audit & Environment Engine Tests
- **Environment Engine Unit Tests (`scripts/test-dive-engines.mjs`):** Added automated assertions for `computeLightingState` (day/storm/night attenuation), `computeWaterTemperatureC` (thermocline drop), and `formatDirectionLabel`.
- **Desktop Hotkey Hint Update (`translations.ts`):** Updated the in-dive desktop hint bar to document `H`, `M`, `G`, `P`, and `U` hotkeys.

## [v.5.4.0] - 2026-12-28
### Full Metric/Imperial Chart Sync, Pre-Dive Unit Switcher & Desktop Hotkeys
- **Pre-Dive & Chart Unit Synchronization (`PreDiveSetup.tsx`, `DiveChartModal.tsx`):** Added a Metric/Imperial toggle button in the Pre-Dive header and synced 2D Bathymetry Chart isobath labels, scale bar, and live depth profile readouts with `unitSystem`.
- **Desktop Diving Hotkeys (`App.tsx`):** Added `M` (2D Dive Chart), `G` (In-Dive Photo Gallery), `P` (1st/3rd-Person Camera), and `U` (Metric/Imperial Toggle) alongside `H` (Clean-Photo HUD).

## [v.5.3.0] - 2026-12-28
### Safety Stop Visual Target Corridor & Full Unit Synchronization
- **Safety Stop Computer (`SafetyStopComputer.tsx`, `App.tsx`):** Added a real-time 0–10m target-zone depth corridor bar (highlighting the 4–6m / 13–20ft green band with a live diver marker) plus a smooth 3-minute countdown progress bar, and synchronized Metric/Imperial units across safety stop telemetry, summary cards, and Dive Postcard exports.

## [v.5.2.0] - 2026-12-28
### Automated Physics, Unit & QA Regression Test Suite
- **Engine Test Suite (`scripts/test-dive-engines.mjs`, `npm test`):** Added automated esbuild-backed Node tests verifying `diveUnits` conversions, `diveLogbook` lifetime stats & CSV/JSON serialization, and `buoyancyPhysics` neoprene compression & pressure group invariants.
- **Expanded 5-Language i18n Audit (`scripts/check-i18n.mjs`):** Added automated 5-language parity checks for all v4.1–v5.1 UI keys (`arHudBtn`, `cleanPhotoBtn`, `chartDepthProfileTitle`, `logStatsTitle`, `siteFilterAll`, `gasCalcTitle`, `photoGalleryTitle`, `unitToggleTitle`).

## [v.5.1.0] - 2026-12-28
### Dive Computer Metric / Imperial Unit Switcher
- **Live Unit Conversion (`diveUnits.ts`, `DiveHUD.tsx`, `App.tsx`):** Added persistent one-tap `m/bar` ↔ `ft/psi` toggle converting Depth (`m`/`ft`), Tank Pressure (`bar`/`psi`), Water Temperature (`°C`/`°F`), and Ascent Rate (`m/m`/`f/m`) in real time across all 5 languages.

## [v.5.0.0] - 2026-12-28
### Milestone Release: In-Dive Photo Gallery Lightbox & Compass Return Navigation
- **In-Dive Underwater Photo Gallery (`DiveHUD.tsx`, `App.tsx`, `translations.ts`):** Added a live `🖼️` photo counter pill and mid-dive gallery lightbox modal to preview, download, or delete captured underwater photos without ending the dive, localized across all 5 languages.
- **Return-to-Boat / Shore Compass Navigation (`DiveHUD.tsx`):** Upgraded the rotating dive compass and briefing overlay to compute true return bearing and live distance (`m`) to the dive boat (`z=0`) or shore entry (`z=22`).

## [v.4.9.0] - 2026-12-28
### Stormy Weather Surface Raindrop Ripples & Surge Realism
- **Surface Rain Ripples & Sky Pulse (`DiveSceneCanvas.tsx`, `App.tsx`):** Added 14 expanding raindrop ripple rings on the underside of the ocean surface during stormy weather (visible below `<15m`), subtle distant lightning ambient pulses, and intensified seabed sand-wisp surge oscillation with zero overhead in calm weather.

## [v.4.8.0] - 2026-12-28
### Interactive PADI Nitrox / MOD / Best-Mix / EAD Gas Planner
- **Pre-Dive Gas Calculator (`PreDiveSetup.tsx`, `translations.ts`):** Added a collapsible interactive Nitrox planner supporting FO₂ 21%–40% and PO₂ 1.4/1.6 bar, computing real-time Maximum Operating Depth (MOD), Best Mix for the selected dive site, Equivalent Air Depth (EAD), estimated usable gas time (AL80 / HP100 at 18 L/min SAC), and automatic MOD exceedance warnings across all 5 languages.

## [v.4.7.0] - 2026-12-28
### Night Dive Bioluminescent Plankton Sparkles
- **Bioluminescent Dinoflagellate Field (`DiveSceneCanvas.tsx`):** Added an additive electric-cyan plankton particle field active during night dives that shines brightest when the dive torch is OFF and flares dynamically with diver movement speed, with zero daytime draw-call overhead and clean GPU disposal.

## [v.4.6.0] - 2026-12-28
### Dive Site Favorites, Climate/Topography Quick Filters & Random Site Picker
- **Favorite Dive Sites (`PreDiveSetup.tsx`):** Added persistent `⭐` favorite toggle on the selected site card (saved in `localStorage`) with `⭐` prefix indicators in the site selector.
- **Quick Filter Pills & Random Picker (`translations.ts`):** Added All / Favorites / Tropical Reef / Cold & Lake / Wreck & Wall filter chips and a one-tap Random Dive Site button across all 5 languages.

## [v.4.5.0] - 2026-12-28
### Dive Logbook Lifetime Analytics & JSON Backup Export
- **Lifetime Diver Statistics Dashboard (`diveLogbook.ts`, `PreDiveSetup.tsx`):** Added `computeLogbookStats()` and a live summary banner inside the Dive Logbook displaying Total Dives, Cumulative Bottom Time, Deepest Depth, Average SAC Rate with efficiency tier badge (`Pro Zen Air` / `Optimal Air` / `Slow Breaths`), and Total Photos.
- **One-Tap JSON Backup & i18n Polish (`translations.ts`):** Added `exportDiveLogJson()` alongside CSV export and localized the logbook photo count unit across all 5 languages.

## [v.4.4.0] - 2026-12-28
### Underwater Acoustics, Spatial Hydrophone & 5-Language Voice Alerts
- **Spatial Hydrophone Engine (`audioHaptics.ts`, `DiveSceneCanvas.tsx`):** Added authentic coral reef snapping-shrimp micro-crackles, depth-adaptive regulator exhale resonance, stereo-panned hydrodynamic close-pass whoosh when Mantas, Reef Sharks, or Sea Turtles glide nearby, and ethereal distant whale songs below 8.5m.
- **5-Language Voice Alerts (`App.tsx`):** Localized all Web Speech API Dive Computer alerts (Ear Equalization, High PO2, Low NDL, Fast Ascent) across `zh-TW`, `zh-CN`, `ja`, `en`, and `fr`.

## [v.4.3.0] - 2026-12-28
### Clean-Photo HUD Mode & Upgraded Bathymetry Dive Chart
- **Clean-Photo Viewfinder Mode (`DiveHUD.tsx`, `App.tsx`):** Added one-tap Clean-Photo Mode (plus desktop shortcut `H`) that hides the HUD bar, passive dock, and touch controls, leaving only a subtle restore pill and floating camera shutter button for unobstructed underwater photography.
- **Bathymetry Contours, Breadcrumb Trail & Live Depth Profile (`DiveChartModal.tsx`):** Added 5m major isobath depth badges, real-time depth-colored 2D diver breadcrumb path (sampling every 1.5s, up to 240 points), and a live Dive Computer depth-vs-time SVG sparkline with a 5m safety stop line and thermocline reference band.
- **Full 5-Language i18n (`translations.ts`):** Added Clean-Photo and Depth Profile strings across `zh-TW`, `zh-CN`, `ja`, `en`, and `fr`.

## [v.4.2.0] - 2026-12-28
### Diver Trim Silhouette, Boids Rapid-Approach Reaction & Reef Micro-Ecosystem
- **Diver Trim Silhouette (`DiveSceneCanvas.tsx`):** Added dynamic vertical-velocity glide pitch, breathing micro-trim oscillation, and subtle flutter-kick hip sway for a natural streamlined horizontal Trim posture.
- **Boids Fish School Rapid-Approach Reaction:** Tracked smoothed 3D diver approach velocity so schools expand their scatter radius and split both radially and vertically when approached rapidly or with DPV, while remaining calm around hovering divers.
- **Garden Eel & Clownfish Anemone Micro-Ecosystem:** Added 2 sandy Garden Eel colonies (24 eels) that rapidly retract into burrows on diver approach and slowly peek back out, plus 2 swaying Sea Anemone clusters with symbiotic Clownfish that dart protectively into tentacles.

## [v.4.1.0] - 2026-12-28
### In-Game Web + Android AR Camera Overlay & Instant Gyroscope Look
- **Transparent AR 3D Ocean Compositing (`DiveSceneCanvas.tsx`):** Enabled WebGL alpha compositing over live rear camera feed (`getUserMedia({ video: { facingMode: { ideal: 'environment' } } })`) with automatic underwater dome toggling, oceanic depth tint, and instant cleanup on exit.
- **Graceful Fallback:** Automatically reverts to the 3D Ocean Dome with a localized 5-language toast when HTTPS or camera permissions are unavailable (zero runtime errors).
- **Zero-Reload Gyroscope Toggle:** Moved `gyroEnabled` to a live ref so toggling Gyroscope 360° or AR Camera never rebuilds the WebGL scene, with smooth delta reset and iOS `DeviceOrientationEvent.requestPermission()` support.
- **HUD & 5-Language i18n (`DiveHUD.tsx`, `translations.ts`):** Added compact `AR` toggle button, `AR LIVE` status badge, and full 5-language translations (`zh-TW`, `zh-CN`, `ja`, `en`, `fr`).

## [v.4.0.0] - 2026-12-28
### Rendering Core Refactor & Stability
- **Eliminated Far-Distance Dark Speckles & Z-Fighting:** Replaced per-pixel white noise in procedural PBR textures with tileable quintic periodic fBM noise; enforced trilinear mipmaps, `anisotropy <= 8`, and strict `SRGBColorSpace` / `NoColorSpace` separation across all `.glb` and procedural textures; tightened camera clip planes (`0.2..260`); removed coplanar `causticPlane` and switched solid rock/terrain materials to `FrontSide` with tuned shadow bias.
- **Upgraded Underwater Physical Optics:** Synced live depth-adaptive `uFogColor` / `uFogDensity` into Beer-Lambert wavelength absorption shader; added distance-faded dual-layer procedural caustics, oceanic shadow fill, and softer slanted volumetric God Rays.
- **Natural Reef Materials & Geometry Cleanup:** Replaced neon-saturated coral palettes with natural reef hues + per-instance HSL variation; removed anomalous floating `particleWave` polyhedra and redundant `oceanWave` overlay; grounded debris pickups; removed duplicate sea turtle GLB loader and calibrated turtle/manta relative scales.
- **Fixed Runtime Stack Overflow:** Resolved `Uncaught (in promise) RangeError: Maximum call stack size exceeded` caused by mutating children inside Three.js `Object3D.traverse()` during `teddyBear` fur-halo setup.
- **Android WebView AR & CI Readiness:** Added `CAMERA` permission, hardware acceleration, immersive fullscreen, and WebView `onPermissionRequest` handling in `MainActivity.java`; added `.github/workflows/build-android-apk.yml` for automated APK builds.
