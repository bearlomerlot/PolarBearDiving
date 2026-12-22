"""
Blender 5.3 Mobile/Tablet GLB Optimizer & Validator for Scuba 360 Sim.
Usage (from terminal where Blender 5.3 is installed):
  blender --background --python blender/prepare_marine_glbs.py -- --input raw_model.glb --slot fishChromis

What it does:
1. Imports .glb / .gltf / .fbx / .obj into a clean Blender scene.
2. Evaluates total triangle count against the mobile/tablet slot budget in SLOT_BUDGETS
   and applies a non-destructive Decimate modifier when over budget.
3. Downscales packed image textures to <= max_tex (256 or 512) to prevent mobile WebGL context loss.
4. Normalizes origin (bottom-center for corals/rocks/terrain; bounding-box center for swimmers).
5. Exports a compressed .glb directly into `src/assets/models/<target_filename>`.
"""

import os
import sys
import math
import bpy
from mathutils import Vector

SLOT_BUDGETS = {
    "diver": ("../src/assets/diver.glb", 4500, 512, False),
    "fishChromis": ("../src/assets/models/fish_chromis.glb", 450, 256, False),
    "fishAngelfish": ("../src/assets/models/fish_angelfish.glb", 1200, 512, False),
    "fishButterfly": ("../src/assets/models/fish_butterfly.glb", 1000, 512, False),
    "fishLionfish": ("../src/assets/models/fish_lionfish.glb", 1800, 512, False),
    "fishGlassfish": ("../src/assets/models/fish_glassfish.glb", 450, 256, False),
    "coralStaghornOrange": ("../src/assets/models/coral_staghorn_orange.glb", 1500, 512, True),
    "coralBrainYellow": ("../src/assets/models/coral_brain_yellow.glb", 1200, 512, True),
    "coralSeafanPink": ("../src/assets/models/coral_seafan_pink.glb", 1200, 512, True),
    "coralTableTeal": ("../src/assets/models/coral_table_teal.glb", 1500, 512, True),
    "coralAnemonePurple": ("../src/assets/models/coral_anemone_purple.glb", 1400, 512, True),
    "turtle": ("../src/assets/turtle.glb", 3500, 512, False),
    "mantaRay": ("../src/assets/models/manta_ray.glb", 3000, 512, False),
    "reefShark": ("../src/assets/models/reef_shark.glb", 2800, 512, False),
    "morayEel": ("../src/assets/models/moray_eel.glb", 2200, 512, False),
    "nudibranch": ("../src/assets/models/nudibranch.glb", 1800, 512, False),
    "seabedRock": ("../src/assets/models/seabed_rock.glb", 3500, 512, True),
    "seabedSand": ("../src/assets/models/seabed_sand.glb", 4000, 512, True),
}


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def import_model(filepath: str):
    ext = os.path.splitext(filepath)[1].lower()
    if ext in (".glb", ".gltf"):
        bpy.ops.import_scene.gltf(filepath=filepath)
    elif ext == ".fbx":
        bpy.ops.import_scene.fbx(filepath=filepath)
    elif ext == ".obj":
        bpy.ops.wm.obj_import(filepath=filepath)
    else:
        raise ValueError(f"Unsupported format: {ext}")


def count_triangles() -> int:
    depsgraph = bpy.context.evaluated_depsgraph_get()
    total = 0
    for obj in bpy.context.scene.objects:
        if obj.type == "MESH":
            eval_obj = obj.evaluated_get(depsgraph)
            mesh = eval_obj.to_mesh()
            mesh.calc_loop_triangles()
            total += len(mesh.loop_triangles)
            eval_obj.to_mesh_clear()
    return total


def decimate_to_budget(max_tris: int):
    current = count_triangles()
    if current <= max_tris or current == 0:
        print(f"[OK] Triangle count {current} <= budget {max_tris}")
        return
    ratio = max(0.05, (max_tris * 0.92) / current)
    print(f"[Decimate] {current} tris -> target {max_tris} (ratio={ratio:.3f})")
    for obj in bpy.context.scene.objects:
        if obj.type == "MESH":
            mod = obj.modifiers.new(name="MobileDecimate", type="DECIMATE")
            mod.ratio = ratio
            bpy.context.view_layer.objects.active = obj
            bpy.ops.object.modifier_apply(modifier=mod.name)


def resize_textures(max_tex: int):
    for img in bpy.data.images:
        if img.size[0] > max_tex or img.size[1] > max_tex:
            scale = max_tex / max(img.size[0], img.size[1])
            new_w = max(64, int(round(img.size[0] * scale)))
            new_h = max(64, int(round(img.size[1] * scale)))
            print(f"[Texture] Resizing {img.name}: {img.size[0]}x{img.size[1]} -> {new_w}x{new_h}")
            img.scale(new_w, new_h)


def normalize_origin(ground_at_zero: bool):
    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    if not meshes:
        return
    min_co = Vector((math.inf, math.inf, math.inf))
    max_co = Vector((-math.inf, -math.inf, -math.inf))
    for obj in meshes:
        for corner in obj.bound_box:
            w = obj.matrix_world @ Vector(corner)
            min_co.x = min(min_co.x, w.x)
            min_co.y = min(min_co.y, w.y)
            min_co.z = min(min_co.z, w.z)
            max_co.x = max(max_co.x, w.x)
            max_co.y = max(max_co.y, w.y)
            max_co.z = max(max_co.z, w.z)
    center = (min_co + max_co) * 0.5
    offset = Vector((-center.x, -center.y, -min_co.z if ground_at_zero else -center.z))
    for obj in bpy.context.scene.objects:
        if obj.parent is None:
            obj.location += offset


def main():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    if "--input" not in argv or "--slot" not in argv:
        print("Available slots:", ", ".join(SLOT_BUDGETS.keys()))
        return
    in_path = argv[argv.index("--input") + 1]
    slot = argv[argv.index("--slot") + 1]
    if slot not in SLOT_BUDGETS:
        raise ValueError(f"Unknown slot '{slot}'. Choose from: {list(SLOT_BUDGETS.keys())}")

    rel_out, max_tris, max_tex, ground_zero = SLOT_BUDGETS[slot]
    out_path = os.path.normpath(os.path.join(os.path.dirname(__file__), rel_out))
    os.makedirs(os.path.dirname(out_path), exist_ok=True)

    clear_scene()
    import_model(in_path)
    decimate_to_budget(max_tris)
    resize_textures(max_tex)
    normalize_origin(ground_zero)

    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_draco_mesh_compression_enable=False,
    )
    print(f"[Exported] {out_path} ({count_triangles()} tris)")


if __name__ == "__main__":
    main()
