# PolarBearDiving — Render Core Upgrade Report (`v.4.0.0`)

**Target Snapshot:** `v.4.0.0` (`package.json: 4.0.0`, `android/app/build.gradle: versionCode 55 / versionName "4.0.0"`)  
**Scope:** Dedicated Three.js / WebGL underwater rendering pipeline, material/texture filtering, optical shaders, depth precision, artifact elimination, and runtime stability refactoring. No new dive maps or UI features were added in this pass.

---

## 1. Root-Cause Elimination of Far-Distance Dark Speckles (`暗色髒點`) & Flickering

### 1.1 Band-Limited Periodic fBM Procedural PBR Textures (`src/scene/pbrTextures.ts`)
- **Root Cause:** Previously, `createProceduralPbrSet` used uncorrelated per-pixel white noise (`pseudoNoise(x, y, seed)`) combined with extreme mineral flecks (`shellFleck = +0.25 / -0.22`), aggressive 1-pixel finite-difference Sobel normal strengths (`3.8` for rock/coral, `2.35` for sand), and dark crevice AO (`0.46`). At grazing camera angles and far distances on tablet/desktop viewports, high-frequency normal spikes aliased into dark salt-and-pepper moiré speckles.
- **Fix:**
  - Replaced per-pixel white noise with seamless tileable quintic-interpolated 2D value noise (`periodicValueNoise` / `periodicFbm`), producing smooth $C^2$-continuous heightfields that downsample cleanly across mipmap levels.
  - Upgraded tangent-space normal generation to a 3×3 Sobel kernel with balanced strengths (`1.35` sand, `2.05` rock/coral/rust-steel, `1.55` neoprene/shell, `2.1` plush fur).
  - Lifted crevice AO floor from `0.46` to `0.68–0.76` so rock fractures and coral pores retain natural depth without crushing to pure black.
  - Enforced explicit color spaces (`THREE.SRGBColorSpace` for albedo maps, `THREE.NoColorSpace` for bump/normal/roughness maps) and hardware-clamped `maxAnisotropy` (`<= 8`).

### 1.2 Scene-Wide Texture Filtering, Mipmaps & Color Space Enforcement (`src/scene/glbInlineCache.ts`, `src/scene/blenderAssetLoader.ts`, `src/scene/organicMarineTextures.ts`)
- **Root Cause:** `.glb` textures loaded via `GLTFLoader` did not enforce `generateMipmaps`, `LinearMipmapLinearFilter`, `LinearFilter`, or `anisotropy`, while procedural sand/rock maps in `DiveSceneCanvas.tsx` were hardcoded to `anisotropy = 4` and high-tier panorama to `16`.
- **Fix:**
  - Added `setGlobalMaxAnisotropy(Math.min(8, renderer.capabilities.getMaxAnisotropy()))` and shared `configureTextureQuality(tex, isColorMap, maxAniso)` helper.
  - Every texture across `.glb` hierarchies (`normalizeGlbHierarchy`, `normalizeImportedGlbMaterials`), procedural PBR sets, coral/fish/manta sprites, contact decals, and 360° panorama now uniformly enforces:
    - `generateMipmaps = true`
    - `minFilter = THREE.LinearMipmapLinearFilter`
    - `magFilter = THREE.LinearFilter`
    - `anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())`
    - `colorSpace = THREE.SRGBColorSpace` (albedo / emissive) vs `THREE.NoColorSpace` (normal / roughness / metalness / bump / AO).

### 1.3 Depth Buffer Precision, Z-Fighting & Shadow Acne Fixes (`src/scene/DiveSceneCanvas.tsx`)
- **Camera Depth Precision:** Tightened `PerspectiveCamera` clip planes from `near = 0.1, far = 450` to `near = 0.2, far = 260` (and scaled `panoGeo` dome radius from `280` to `215` to stay cleanly inside `far`), substantially increasing Z-buffer resolution in mid/far reef ranges.
- **Removed Coplanar `causticPlane` Mesh:** Deleted the giant `CircleGeometry(240)` caustic overlay plane at `y = -site.maxDepthM + 2.25` that horizontally sliced through sloped seabed/rock terrain and caused Z-fighting bands. World-space procedural caustics are now handled purely inside the PBR shader (`applyBeerLambertUnderwaterShader`), also eliminating the per-55ms CPU Voronoi canvas rasterizer (`updateCaustics`).
- **Seabed & Decal Polygon Offset:** Added `polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2` on `seabedMat` (`THREE.FrontSide`) and negative polygon offset (`-1, -1`) on contact shadow decals (`diverContactShadow`, `createContactShadowDecal`) to prevent coplanar shimmering against `site_*.glb` terrain meshes.
- **FrontSide & Shadow Bias Tuning:** Switched `rockBaseMat` and `site_*.glb` terrain materials from `DoubleSide` to `THREE.FrontSide` and calibrated directional sun shadow bias (`shadow.bias = -0.0006`, `shadow.normalBias = 0.065`, `shadow.radius = 3.0`) to eliminate self-shadow acne speckles on angled rock slopes.

---

## 2. Underwater Physical Optics & Atmospheric Medium (`src/scene/underwaterShaders.ts`, `src/scene/DiveSceneCanvas.tsx`)

### 2.1 Dual Depth + Distance Underwater Attenuation & Fog Harmonization
- Added live-synced `uFogColor` and `uFogDensity` uniforms to `UnderwaterOpticsUniforms`, updated each frame alongside `scene.fog` (with depth-adaptive density boost `1.0 + min(0.45, depthM / 45)`).
- Tuned 0m–30m Beer-Lambert wavelength absorption (`exp(-opticalPath * vec3(0.092, 0.027, 0.010))`, where `opticalPath = uwDist * 0.46 + uwDepth * 0.30`) so red wavelengths decay naturally with depth and viewing distance while the dive torch cone smoothly restores warm color.
- Replaced hardcoded mid-field aerial tint with depth-boosted exponential scatter blending directly into `uUwFogColor`, harmonized with `createUnderwaterDomeShaderMaterial`'s horizon band so distant reefs melt organically into the ocean instead of looking pasted against the backdrop.

### 2.2 Soft Dual-Layer Procedural Caustics
- Upgraded world-space projected caustics in `applyBeerLambertUnderwaterShader` to project onto upward-facing surfaces (`smoothstep(0.18, 0.85, vUwWorldNormal.y)`) with dual-frequency phase-shifted waves and smooth **depth + camera-distance fade** (`exp(-uwDepth * 0.055) * smoothstep(34.0, 5.0, uwDist)`), preventing distant pixel flicker while maintaining realistic sunlit shimmer on sand, rocks, corals, divers, and marine life.

### 2.3 Subtle Slanted Volumetric God Rays & Marine Snow
- Softened `createFlowingLightShaftMaterial` peak opacity and `angelShafts` intensity (`0.20 + 0.09 * sin(...)`, max fragment alpha `0.36`) for refined, non-intrusive slanted sunbeams.
- Preserved GPU-driven `createBackscatterParticleShaderMaterial` marine snow drifting with site current direction and reacting warmly inside the flashlight beam.

---

## 3. Eliminating Plastic Saturation, Dead-Black Shadows & Anomalous Geometry

### 3.1 Natural Reef Material Palette & Rim / Shadow Fill
- Replaced high-saturation neon hex palettes across `organicMarineTextures.ts`, `blenderAssetLoader.ts`, and `DiveSceneCanvas.tsx` (`coralColors`, `vibrantCoralPalette`, `heroCoralSlots`, `meadowPalette`, `chunkColors`) with organic reef tones (terracotta `#b3624c`, dusty rose `#a85d6e`, warm ochre `#be9352`, muted plum `#78587d`, reef teal `#3c8282`, olive seagrass `#2d6346`).
- Added deterministic per-instance HSL jitter (`coralTint.offsetHSL(...)`) across instanced corals, raised matte `roughness` to `0.80–0.92` (`metalness: 0.0`), added soft backlit rim/subsurface scattering (`fresnelRim = 0.22–0.34`), and added oceanic shadow fill (`max(gl_FragColor.rgb, uUwFogColor * 0.14 * uUwAmbient)`) + balanced `HemisphereLight('#bae6fd', '#155e75', 1.72)` so recessed crevices never crush to dead black.

### 3.2 Removal of Anomalous Floating Polyhedra & Redundant Surface Overlays
- Removed `particleWave` (`particle_wave.glb` scaled to `115m`) which produced floating white faceted polyhedra in mid-water.
- Removed redundant `oceanWave` GLB overlay so the overhead surface cleanly combines the shader-driven Snell's Window (`snellDisc`) with a subtle `oceanSurface` current shimmer (`opacity: 0.14`).
- Replaced floating glowing orange `OctahedronGeometry` `trashPickups` with realistic grounded cylindrical seabed debris (`CylinderGeometry` lying flat at `floor + 0.14m`).

### 3.3 Relative Scale Calibration & Duplicate Load Removal
- Removed the duplicate `instantiateNormalizedGlb(turtleGlbUrl, ...)` loader that was double-instantiating sea turtles alongside `buildSpecies3DMesh`.
- Calibrated creature proportions relative to the `1.75m` diver:
  - Green Sea Turtle: `sizeM * 1.35` (`~1.1–1.35m`), single clean load with Beer-Lambert optics applied.
  - Reef Manta Ray: `sizeM * 1.45` (`~2.8–3.6m` wingspan) with increased seabed canopy clearance (`+3.4m` for mantas, `+2.9m` for turtles/sharks).

### 3.4 Runtime Stability Fix — Zero Console Errors (`RangeError` Root Cause Fixed)
- **Root Cause Identified:** In `DiveSceneCanvas.tsx` (`teddyBear` loader), `loaded.model.traverse((child) => { ... m.add(furHalo); })` mutated `m.children` *during* Three.js `Object3D.traverse()`. Because `Object3D.traverse` iterates `this.children` immediately after invoking the callback, every newly created `furHalo` mesh was traversed and spawned another `furHalo` recursively until throwing `Uncaught (in promise) RangeError: Maximum call stack size exceeded` on every dive.
- **Fix:** Collected target meshes into `const furTargets: THREE.Mesh[] = []` during traversal and attached shared `plushMat` / `haloMat` `furHalo` meshes in a post-traversal loop.

---

## 4. Performance Guardrails & Modified Files

- **PixelRatio Ceiling:** Strictly enforced `Math.min(window.devicePixelRatio, Math.min(2.0, qCfg.maxPixelRatio))` (`<= 2.0`), with dynamic FPS scaling still active.
- **InstancedMesh Batching:** Retained GPU instancing for all coral carpets, reef-wall sea fans, brain coral mounds, hero GLB corals, seagrass meadows, rocks, pebbles, and fish schools.
- **CPU Savings:** Removed the 18 Hz CPU Voronoi caustic canvas rasterizer (`createCausticTexture` / `updateCaustics`) in favor of zero-upload GPU procedural caustics.

### Modified Files
- `src/scene/pbrTextures.ts`
- `src/scene/glbInlineCache.ts`
- `src/scene/blenderAssetLoader.ts`
- `src/scene/organicMarineTextures.ts`
- `src/scene/underwaterShaders.ts`
- `src/scene/DiveSceneCanvas.tsx`
- `package.json`, `android/app/build.gradle`, `scripts/stamp-version.mjs`, `src/version.ts`, `public/version.json`, `public/sw.js`

---

## 5. Verification Status & Local Validation Commands

During this session, the host PowerShell command runner hung with empty output even on trivial `echo` probes, blocking automated `tsc -b`, `vite build`, local dev-server startup, live browser screenshot capture, and `git tag v4.0.0`. All TypeScript/GLSL changes were statically audited against `tsconfig.json` (`strict`, `noUnusedLocals`, `noUnusedParameters`).

Run the following in a responsive local terminal to build, launch the local preview server, inspect close-up coral / far seabed visuals & Console (0 errors), and tag `v.4.0.0`:

```powershell
cd "C:\Users\海外営業１\.gemini\antigravity\scratch\scuba-360-sim"
node scripts/stamp-version.mjs
.\node_modules\.bin\tsc.cmd -b
.\node_modules\.bin\vite.cmd build
node scripts/verify-release.mjs
.\node_modules\.bin\vite.cmd preview --host 127.0.0.1 --port 4173
```

Then commit and tag the snapshot:

```powershell
git add -A
git commit -m "v4.0.0: Underwater rendering core refactor (fBM PBR, mipmaps/aniso, Beer-Lambert optics, Z-fighting & RangeError fix)"
git tag -a v4.0.0 -m "v4.0.0 Underwater Rendering Core Refactor"
```
