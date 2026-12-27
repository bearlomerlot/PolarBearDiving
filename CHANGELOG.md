# Changelog

## [v.4.0.0] - 2026-12-28
### Rendering Core Refactor & Stability
- **Eliminated Far-Distance Dark Speckles & Z-Fighting:** Replaced per-pixel white noise in procedural PBR textures with tileable quintic periodic fBM noise; enforced trilinear mipmaps, `anisotropy <= 8`, and strict `SRGBColorSpace` / `NoColorSpace` separation across all `.glb` and procedural textures; tightened camera clip planes (`0.2..260`); removed coplanar `causticPlane` and switched solid rock/terrain materials to `FrontSide` with tuned shadow bias.
- **Upgraded Underwater Physical Optics:** Synced live depth-adaptive `uFogColor` / `uFogDensity` into Beer-Lambert wavelength absorption shader; added distance-faded dual-layer procedural caustics, oceanic shadow fill, and softer slanted volumetric God Rays.
- **Natural Reef Materials & Geometry Cleanup:** Replaced neon-saturated coral palettes with natural reef hues + per-instance HSL variation; removed anomalous floating `particleWave` polyhedra and redundant `oceanWave` overlay; grounded debris pickups; removed duplicate sea turtle GLB loader and calibrated turtle/manta relative scales.
- **Fixed Runtime Stack Overflow:** Resolved `Uncaught (in promise) RangeError: Maximum call stack size exceeded` caused by mutating children inside Three.js `Object3D.traverse()` during `teddyBear` fur-halo setup.
- **Android WebView AR & CI Readiness:** Added `CAMERA` permission, hardware acceleration, immersive fullscreen, and WebView `onPermissionRequest` handling in `MainActivity.java`; added `.github/workflows/build-android-apk.yml` for automated APK builds.
