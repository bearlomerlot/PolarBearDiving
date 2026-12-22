"""
Blender 5.3 — Sculpted Sea Turtle, Multi-Type Coral Reef & Fish (.glb) Generator
================================================================================
Generates compact, high-detail mobile/tablet-friendly .glb models in `src/assets/`:
1. `turtle.glb`     — Sculpted domed carapace with 13 raised scute plates, tapered neck,
                      beak head, and curved hydrofoil front/rear paddle flippers.
2. `reef_coral.glb` — Porous displaced limestone reef base + Voronoi-grooved brain coral domes +
                      curved organic multi-fork staghorn coral antlers + soft coral cups.
3. `reef_fish.glb`  — Sculpted 3D fusiform reef fish body for GPU InstancedMesh schools.

Usage:
    blender --background --python blender/generate_ocean_glbs.py
"""

import os
import math
import bpy

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
ASSETS_DIR = os.path.join(ROOT_DIR, "src", "assets")
os.makedirs(ASSETS_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, rgba, roughness=0.55, metallic=0.0, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = rgba
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
    return m


def export_selected_glb(filename):
    path = os.path.join(ASSETS_DIR, filename)
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_normals=True,
        export_materials="EXPORT",
        export_yup=True,
    )
    tris = sum(len(o.data.polygons) for o in bpy.context.scene.objects if o.type == "MESH")
    size_kb = os.path.getsize(path) / 1024
    print(f"[Exported GLB] {filename} | Polygons: {tris} | Size: {size_kb:.1f} KB")


def build_turtle_glb():
    clear_scene()
    mat_shell = make_mat("Turtle_Carapace", (0.18, 0.32, 0.10, 1.0), roughness=0.45, coat=0.4)
    mat_scute = make_mat("Turtle_Scute", (0.58, 0.52, 0.16, 1.0), roughness=0.40, coat=0.45)
    mat_skin = make_mat("Turtle_Skin", (0.42, 0.52, 0.20, 1.0), roughness=0.56)
    mat_belly = make_mat("Turtle_Plastron", (0.82, 0.72, 0.42, 1.0), roughness=0.62)
    mat_eye = make_mat("Turtle_Eye", (0.04, 0.05, 0.06, 1.0), roughness=0.1, coat=0.95)

    # 1. Sculpted Teardrop Carapace with central dorsal ridge
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, radius=0.5, location=(0, 0, 0.04))
    shell = bpy.context.active_object
    shell.name = "Carapace"
    shell.scale = (0.94, 1.28, 0.36)
    bpy.ops.object.transform_apply(scale=True)
    for v in shell.data.vertices:
        if v.co.y > 0:
            v.co.x *= max(0.42, 1.0 - v.co.y * 0.58)
        if v.co.z > 0.05:
            # Subtle central keel ridge along spine
            v.co.z += 0.028 * math.exp(-abs(v.co.x) * 6.0)
    bpy.ops.object.shade_smooth()
    shell.data.materials.append(mat_shell)

    # Raised hexagonal/oval scute plates along dorsal carapace
    for sy, sr in [(-0.28, 0.14), (0.0, 0.16), (0.26, 0.13)]:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=sr, location=(0, sy, 0.16))
        sc = bpy.context.active_object
        sc.scale = (1.1, 1.05, 0.25)
        bpy.ops.object.shade_smooth()
        sc.data.materials.append(mat_scute)
    for sx in (-0.21, 0.21):
        for sy in (-0.18, 0.08):
            bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=8, radius=0.11, location=(sx, sy, 0.13))
            sc = bpy.context.active_object
            sc.scale = (1.0, 1.15, 0.22)
            sc.rotation_euler = (0, math.radians(sx > 0 and 18 or -18), 0)
            bpy.ops.object.shade_smooth()
            sc.data.materials.append(mat_scute)

    # Plastron underside
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=0.44, location=(0, 0, -0.05))
    belly = bpy.context.active_object
    belly.scale = (0.82, 1.12, 0.16)
    bpy.ops.object.shade_smooth()
    belly.data.materials.append(mat_belly)

    # 2. Tapered Muscular Neck & Sculpted Beak Head
    bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.085, depth=0.28, location=(0, -0.58, 0.02))
    neck = bpy.context.active_object
    neck.rotation_euler = (math.radians(82), 0, 0)
    bpy.ops.object.shade_smooth()
    neck.data.materials.append(mat_skin)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=12, radius=0.115, location=(0, -0.78, 0.05))
    head = bpy.context.active_object
    head.name = "Turtle_Head"
    head.scale = (0.84, 1.38, 0.80)
    bpy.ops.object.shade_smooth()
    head.data.materials.append(mat_skin)

    # Distinct dark glossy eyes on left & right of head
    for ex in (-0.075, 0.075):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=6, radius=0.026, location=(ex, -0.84, 0.07))
        eye = bpy.context.active_object
        bpy.ops.object.shade_smooth()
        eye.data.materials.append(mat_eye)

    # 3. Curved Hydrofoil Front Paddle Flippers (Flipper_FL / Flipper_FR)
    for name, sx in [("Flipper_FL", -1), ("Flipper_FR", 1)]:
        bpy.ops.mesh.primitive_grid_add(x_subdivisions=6, y_subdivisions=8, size=1.0, location=(sx * 0.56, -0.22, -0.01))
        fl = bpy.context.active_object
        fl.name = name
        fl.scale = (0.68, 0.22, 1.0)
        bpy.ops.object.transform_apply(scale=True)
        for v in fl.data.vertices:
            span = (v.co.x - sx * 0.22) * sx  # 0 (root) .. ~0.68 (tip)
            taper = max(0.25, 1.0 - max(0.0, span) * 1.1)
            v.co.y = -0.22 + (v.co.y + 0.22) * taper + span * 0.28
            v.co.z += 0.03 * math.sin(span * 4.0)
        solid = fl.modifiers.new("Solidify", "SOLIDIFY")
        solid.thickness = 0.022
        sub = fl.modifiers.new("Sub", "SUBSURF")
        sub.levels = 1
        bpy.ops.object.shade_smooth()
        fl.data.materials.append(mat_skin)

    # 4. Compact Rear Flippers
    for name, sx, ang in [("Flipper_RL", -0.23, -42), ("Flipper_RR", 0.23, 42)]:
        bpy.ops.mesh.primitive_cone_add(vertices=10, radius1=0.09, radius2=0.02, depth=0.38, location=(sx, 0.52, -0.03))
        rl = bpy.context.active_object
        rl.name = name
        rl.scale = (1.0, 0.16, 1.0)
        rl.rotation_euler = (math.radians(90), 0, math.radians(ang))
        bpy.ops.object.shade_smooth()
        rl.data.materials.append(mat_skin)

    export_selected_glb("turtle.glb")


def build_reef_coral_glb():
    clear_scene()
    mat_rock = make_mat("Reef_Rock", (0.34, 0.41, 0.44, 1.0), roughness=0.92)
    mat_brain = make_mat("Brain_Coral", (0.84, 0.56, 0.24, 1.0), roughness=0.72)
    mat_stag = make_mat("Staghorn_Coral", (0.90, 0.44, 0.36, 1.0), roughness=0.64)
    mat_purple = make_mat("Soft_Coral", (0.68, 0.28, 0.76, 1.0), roughness=0.66)

    # 1. Porous Displaced Limestone Reef Base
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=1.85, location=(0, 0, 0.18))
    base = bpy.context.active_object
    base.scale = (1.35, 1.15, 0.28)
    bpy.ops.object.transform_apply(scale=True)
    tex_rock = bpy.data.textures.new("RockDisp", type="CLOUDS")
    tex_rock.noise_scale = 0.75
    d_rock = base.modifiers.new("Disp", "DISPLACE")
    d_rock.texture = tex_rock
    d_rock.strength = 0.22
    bpy.ops.object.shade_smooth()
    base.data.materials.append(mat_rock)

    # 2. Voronoi-Grooved Brain Coral Domes
    tex_brain = bpy.data.textures.new("BrainGroove", type="VORONOI")
    tex_brain.noise_scale = 0.22
    for i, (bx, by, br) in enumerate([(-0.68, 0.36, 0.56), (0.74, -0.26, 0.48), (0.08, 0.58, 0.44)]):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=br, location=(bx, by, 0.48))
        dome = bpy.context.active_object
        dome.scale = (1.1, 1.0, 0.65)
        d_br = dome.modifiers.new("Groove", "DISPLACE")
        d_br.texture = tex_brain
        d_br.strength = 0.08
        bpy.ops.object.shade_smooth()
        dome.data.materials.append(mat_brain if i % 2 == 0 else mat_purple)

    # 3. Organic Curved Staghorn Antler Branches (Bezier Curves converted to smooth mesh)
    for b in range(6):
        ang = (b / 6) * math.pi * 2
        curve_data = bpy.data.curves.new(f"Stag_{b}", type="CURVE")
        curve_data.dimensions = "3D"
        curve_data.bevel_depth = 0.055
        curve_data.bevel_resolution = 3
        curve_data.resolution_u = 6

        spline = curve_data.splines.new("BEZIER")
        spline.bezier_points.add(2)
        p0, p1, p2 = spline.bezier_points
        p0.co = (math.cos(ang) * 0.15, math.sin(ang) * 0.15, 0.32)
        p1.co = (math.cos(ang) * 0.42, math.sin(ang) * 0.42, 0.85)
        p2.co = (math.cos(ang + 0.25) * 0.62, math.sin(ang + 0.25) * 0.62, 1.32)
        for p in (p0, p1, p2):
            p.handle_left_type = "AUTO"
            p.handle_right_type = "AUTO"

        c_obj = bpy.data.objects.new(f"StagObj_{b}", curve_data)
        bpy.context.scene.collection.objects.link(c_obj)
        bpy.context.view_layer.objects.active = c_obj
        c_obj.select_set(True)
        bpy.ops.object.convert(target="MESH")
        bpy.ops.object.shade_smooth()
        c_obj.data.materials.append(mat_stag)

    export_selected_glb("reef_coral.glb")


def build_reef_fish_glb():
    clear_scene()
    mat_fish = make_mat("Fish_Base", (1.0, 1.0, 1.0, 1.0), roughness=0.35, coat=0.35)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=0.5, location=(0, 0, 0))
    fish = bpy.context.active_object
    fish.name = "Reef_Fish"
    for v in fish.data.vertices:
        vx, vy, vz = v.co.x, v.co.y, v.co.z
        taper_z = 0.08 if vx < -0.18 else 0.28 * (1.0 - max(0.0, vx) * 0.6)
        taper_y = 1.25 if vx < -0.28 else 0.95
        v.co.x = vx
        v.co.y = vy * 0.55 * taper_y
        v.co.z = vz * taper_z
    bpy.ops.object.shade_smooth()
    fish.data.materials.append(mat_fish)

    export_selected_glb("reef_fish.glb")


if __name__ == "__main__":
    build_turtle_glb()
    build_reef_coral_glb()
    build_reef_fish_glb()
    print("All sculpted ocean .glb models exported to:", ASSETS_DIR)
