"""
Blender 5.3 Site-Specific Underwater Map Generator
Generates tailored 3D underwater terrain .glb maps for every dive site in diveSites.ts,
including Grand Canyon / Steep Fault boundary walls, underwater caves, and site landmarks.

Outputs:
  - public/models/sites/site_<site_id>.glb (17 site maps)
"""

import math
import os
import random
import bpy
import bmesh
from mathutils import Vector, noise

random.seed(77)

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.dirname(SCRIPT_DIR)
SITES_DIR = os.path.join(PROJECT_ROOT, "public", "models", "sites")
os.makedirs(SITES_DIR, exist_ok=True)


SITE_SPECS = [
    ("kenting-houbihu", "coral-reef", (0.86, 0.80, 0.67, 1.0), (0.26, 0.36, 0.32, 1.0), True),
    ("kenting-wanlitong", "steep-wall", (0.84, 0.78, 0.65, 1.0), (0.24, 0.33, 0.30, 1.0), True),
    ("truk-shipwreck", "shipwreck", (0.72, 0.68, 0.56, 1.0), (0.28, 0.24, 0.20, 1.0), True),
    ("monterey-kelp-forest", "kelp-forest", (0.52, 0.54, 0.46, 1.0), (0.18, 0.26, 0.20, 1.0), False),
    ("norway-cold-fjord", "cold-fjord", (0.36, 0.42, 0.46, 1.0), (0.14, 0.18, 0.22, 1.0), False),
    ("random-mystery", "coral-reef", (0.82, 0.76, 0.64, 1.0), (0.25, 0.34, 0.31, 1.0), True),
    ("christ-of-the-abyss", "coral-reef", (0.68, 0.64, 0.54, 1.0), (0.24, 0.34, 0.32, 1.0), True),
    ("palau-blue-corner", "steep-wall", (0.82, 0.78, 0.68, 1.0), (0.22, 0.32, 0.30, 1.0), True),
    ("guadalupe-wreck", "shipwreck", (0.58, 0.56, 0.50, 1.0), (0.26, 0.24, 0.22, 1.0), False),
    ("green-island-shihlang", "coral-reef", (0.84, 0.80, 0.70, 1.0), (0.20, 0.26, 0.25, 1.0), True),
    ("orchid-island-wreck", "shipwreck", (0.80, 0.76, 0.66, 1.0), (0.22, 0.26, 0.24, 1.0), True),
    ("yonaguni-monument", "steep-wall", (0.56, 0.54, 0.48, 1.0), (0.26, 0.29, 0.32, 1.0), False),
    ("red-sea-ras-mohammed", "coral-reef", (0.90, 0.82, 0.66, 1.0), (0.34, 0.28, 0.24, 1.0), True),
    ("maldives-manta-point", "coral-reef", (0.92, 0.88, 0.78, 1.0), (0.28, 0.36, 0.34, 1.0), True),
    ("silfra-fissure", "cold-fjord", (0.30, 0.34, 0.38, 1.0), (0.12, 0.15, 0.18, 1.0), False),
    ("raja-ampat-garden", "coral-reef", (0.86, 0.82, 0.70, 1.0), (0.26, 0.38, 0.32, 1.0), True),
    ("mikomoto-hammerheads", "steep-wall", (0.48, 0.50, 0.48, 1.0), (0.18, 0.22, 0.25, 1.0), False),
    ("tateyama-shark-scramble", "coral-reef", (0.56, 0.54, 0.48, 1.0), (0.22, 0.28, 0.26, 1.0), True),
]


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_site_mat(name, col_low, col_high):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Object"], sep.inputs["Vector"])
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = -2.0
    mr.inputs["From Max"].default_value = 5.0
    nt.links.new(sep.outputs["Z"], mr.inputs["Value"])
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.inputs["A"].default_value = col_low
    mix.inputs["B"].default_value = col_high
    nt.links.new(mr.outputs["Result"], mix.inputs["Factor"])
    nt.links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.88
    return mat


def site_height(x, y, site_id, topo, idx):
    r = math.hypot(x, y)
    # Grand Canyon / Fault Wall outer rim rising sharply around r > 44m (scaled to 88m in game)
    canyon_rim = max(0.0, (r - 44.0) * 0.75)
    base = noise.noise(Vector((x * 0.08 + idx, y * 0.08 + idx, 1.2))) * 2.4

    if site_id == "yonaguni-monument":
        terraces = round((math.sin(x * 0.14) * 3.5 + math.cos(y * 0.14) * 3.0) * 1.2) / 1.2
        return canyon_rim + terraces + base * 0.35
    if topo == "cold-fjord":
        fissure = min(9.0, abs(x * 0.36)) - 4.5
        return canyon_rim + fissure + base * 0.9
    if topo == "steep-wall":
        wall = math.tanh((-x - 4.0) * 0.22) * 7.5
        return canyon_rim + wall + base
    if topo == "shipwreck":
        crater = -4.5 * math.exp(-(r * r) / 220.0) + 3.2 * math.exp(-((r - 18.0) ** 2) / 70.0)
        return canyon_rim + crater + base
    # coral-reef / kelp-forest
    channel = -3.8 * math.exp(-((x - math.sin(y * 0.08) * 5.0) ** 2) / 45.0)
    return canyon_rim + channel + base * 1.2


def generate_site(idx, site_id, topo, col_low, col_high, has_caves):
    reset_scene()
    mat = make_site_mat(f"Mat_{site_id}", col_low, col_high)
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=64, y_segments=64, size=56.0)
    for v in bm.verts:
        v.co.z = site_height(v.co.x, v.co.y, site_id, topo, idx)

    # Add 2 hollow cave arches per site
    if has_caves or topo in ("steep-wall", "cold-fjord"):
        for c in range(2):
            cx = -14.0 if c == 0 else 15.0
            cy = 8.0 if c == 0 else -12.0
            gz = site_height(cx, cy, site_id, topo, idx)
            rings = []
            for r in range(6):
                ty = cy + (r / 5.0 - 0.5) * 7.0
                rv = []
                for a in range(8):
                    th = (a / 7.0) * math.pi
                    crag = noise.noise(Vector((math.cos(th) + idx + c, ty * 0.2, math.sin(th)))) * 0.8
                    rv.append(bm.verts.new((cx + 3.5 * math.cos(th) + crag, ty, gz - 0.5 + 3.6 * math.sin(th) + abs(crag) * 0.4)))
                rings.append(rv)
            for r in range(5):
                for a in range(7):
                    bm.faces.new((rings[r][a], rings[r + 1][a], rings[r + 1][a + 1], rings[r][a + 1]))

    bm.normal_update()
    mesh = bpy.data.meshes.new(f"Site_{site_id}")
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(f"Site_{site_id}", mesh)
    bpy.context.collection.objects.link(obj)

    out_path = os.path.join(SITES_DIR, f"site_{site_id}.glb")
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        export_apply=True,
        export_materials="EXPORT",
    )
    print(f"[Sites] Exported site_{site_id}.glb -> {os.path.getsize(out_path)} bytes")


def main():
    for idx, (site_id, topo, col_low, col_high, has_caves) in enumerate(SITE_SPECS):
        generate_site(idx, site_id, topo, col_low, col_high, has_caves)


if __name__ == "__main__":
    main()
