"""
Blender 5.3 Generator: Thick-Eyebrowed Brown Teddy Bear (有粗眉毛的棕色泰迪熊)
Exports:
  - src/assets/models/teddy_bear.glb
  - blender/teddy_preview.png
"""

import math
import os
import bpy
import bmesh
from mathutils import Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.dirname(SCRIPT_DIR)
GLB_OUT = os.path.join(PROJECT_ROOT, "src", "assets", "models", "teddy_bear.glb")
PREVIEW_OUT = os.path.join(SCRIPT_DIR, "teddy_preview.png")


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, rgba, roughness=0.75):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = rgba
        bsdf.inputs["Roughness"].default_value = roughness
    return mat


def add_part(name, bm_fn, mat, loc=(0, 0, 0), scale=(1, 1, 1), rot=(0, 0, 0)):
    bm = bmesh.new()
    bm_fn(bm)
    bm.normal_update()
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    obj.location = loc
    obj.scale = scale
    obj.rotation_euler = rot
    bpy.context.collection.objects.link(obj)
    return obj


def main():
    reset_scene()

    fur_brown = make_mat("Fur_Brown", (0.38, 0.19, 0.08, 1.0), roughness=0.86)
    tan_patch = make_mat("Tan_Patch", (0.76, 0.56, 0.36, 1.0), roughness=0.82)
    dark_brow = make_mat("Thick_Eyebrow_BlackBrown", (0.06, 0.03, 0.02, 1.0), roughness=0.72)
    glossy_black = make_mat("Eye_Nose_Black", (0.02, 0.02, 0.02, 1.0), roughness=0.18)

    # 1. Chubby Seated Torso + Belly Patch
    add_part("Teddy_Torso", lambda bm: bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=14, radius=0.62),
             fur_brown, loc=(0, 0, 0.72), scale=(0.95, 0.85, 1.12))
    add_part("Teddy_Belly", lambda bm: bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=12, radius=0.45),
             tan_patch, loc=(0, -0.22, 0.70), scale=(0.85, 0.55, 0.96))

    # 2. Round Head + Snout Muzzle + Nose
    add_part("Teddy_Head", lambda bm: bmesh.ops.create_uvsphere(bm, u_segments=22, v_segments=16, radius=0.56),
             fur_brown, loc=(0, 0, 1.68), scale=(1.04, 0.96, 0.96))
    add_part("Teddy_Muzzle", lambda bm: bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=12, radius=0.25),
             tan_patch, loc=(0, -0.46, 1.56), scale=(1.12, 0.78, 0.88))
    add_part("Teddy_Nose", lambda bm: bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=10, radius=0.10),
             glossy_black, loc=(0, -0.64, 1.64), scale=(1.25, 0.85, 0.85))

    # 3. Rounded Ears (Outer + Inner Tan)
    for sgn in (-1, 1):
        add_part(f"Teddy_Ear_{sgn}", lambda bm: bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=10, radius=0.22),
                 fur_brown, loc=(sgn * 0.45, 0.02, 2.12), scale=(1.0, 0.55, 1.0))
        add_part(f"Teddy_EarIn_{sgn}", lambda bm: bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=8, radius=0.13),
                 tan_patch, loc=(sgn * 0.45, -0.07, 2.12), scale=(1.0, 0.45, 1.0))

    # 4. Glossy Eyes + PROMINENT THICK EYEBROWS (粗眉毛!)
    for sgn in (-1, 1):
        add_part(f"Teddy_Eye_{sgn}", lambda bm: bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=10, radius=0.075),
                 glossy_black, loc=(sgn * 0.21, -0.48, 1.78), scale=(0.95, 0.75, 1.05))
        # Thick bold arched eyebrow bar right above each eye!
        add_part(
            f"Teddy_ThickEyebrow_{sgn}",
            lambda bm: bmesh.ops.create_cube(bm, size=1.0),
            dark_brow,
            loc=(sgn * 0.21, -0.50, 1.92),
            scale=(0.24, 0.10, 0.095),
            rot=(0.0, sgn * 0.16, 0.0),
        )

    # 5. Plump Arms & Seated Legs with Tan Paw Pads
    for sgn in (-1, 1):
        add_part(f"Teddy_Arm_{sgn}", lambda bm: bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=10, radius=0.22),
                 fur_brown, loc=(sgn * 0.58, -0.14, 0.96), scale=(0.82, 0.82, 1.48), rot=(0.4, 0, sgn * -0.45))
        add_part(f"Teddy_Leg_{sgn}", lambda bm: bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=10, radius=0.26),
                 fur_brown, loc=(sgn * 0.36, -0.42, 0.24), scale=(0.86, 1.38, 0.82), rot=(0, 0, sgn * 0.25))
        add_part(f"Teddy_Paw_{sgn}", lambda bm: bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=8, radius=0.17),
                 tan_patch, loc=(sgn * 0.42, -0.72, 0.24), scale=(0.88, 0.42, 0.95), rot=(0, 0, sgn * 0.25))

    # Export GLB
    bpy.ops.export_scene.gltf(
        filepath=GLB_OUT,
        export_format="GLB",
        export_apply=True,
        export_materials="EXPORT",
    )
    print(f"[Teddy] Exported {GLB_OUT} -> {os.path.getsize(GLB_OUT)} bytes")

    # Render quick preview to verify thick eyebrows
    sun = bpy.data.lights.new("Sun", type="SUN")
    sun.energy = 3.5
    sun_o = bpy.data.objects.new("Sun", sun)
    sun_o.rotation_euler = (math.radians(35), math.radians(15), math.radians(-25))
    bpy.context.collection.objects.link(sun_o)

    world = bpy.data.worlds.new("W")
    bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.04, 0.24, 0.38, 1.0)
        bg.inputs["Strength"].default_value = 0.85

    cam_d = bpy.data.cameras.new("Cam")
    cam_d.lens = 35
    cam = bpy.data.objects.new("Cam", cam_d)
    cam.location = (0.3, -3.4, 1.45)
    cam.rotation_euler = (Vector((0, 0, 1.2)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(cam)
    bpy.context.scene.camera = cam

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 512
    scene.render.resolution_y = 512
    scene.render.filepath = PREVIEW_OUT
    bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    main()
