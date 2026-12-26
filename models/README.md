# Blender 3D Assets (`.glb` / `.gltf`)

Drop your Blender-exported `.glb` models into this directory so the 360° Scuba Simulator loads them automatically in 3D space!

## Expected Default Filenames (Optional — Procedural Fallbacks Built-In)
- `coral_arch.glb` — Tropical coral arch
- `reef_bommie.glb` — Deep reef crevice/overhang
- `steep_wall.glb` — Vertical drop-off wall
- `shipwreck_hull.glb` — Sunken freighter hull
- `relic_anchor.glb` — Admiralty anchor
- `kelp_cluster.glb` — Giant kelp canopy cluster
- `fjord_wall.glb` — Cold basalt fjord canyon wall

## Blender Export Tips
1. In Blender, choose **File → Export → glTF 2.0 (.glb/.gltf)**.
2. Use **glTF Binary (.glb)** with **+Y Up** enabled.
3. Keep textures compressed (WebP/JPEG) and triangle count under ~30k per prop for smooth 60fps mobile/tablet performance.
