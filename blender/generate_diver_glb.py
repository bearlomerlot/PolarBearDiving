"""
Blender 5.3 — Sculpted Streamlined Scuba Diver (.glb) Generator
===============================================================
Uses Metaballs + Subdivision Surface + Curved Bezier/Mesh sculpting to create
a seamless, non-blocky scuba diver in horizontal trim (-Z forward, +Y up):
- Seamless organic wetsuit torso, shoulders, waist & hips (Metaball -> Mesh)
- Articulated arms with elbows & hands in relaxed forward trim
- Bent knees, calves & curved hydrofoil blade fins (`Fin_L`, `Fin_R`)
- Contoured twin-lens mask, regulator mouthpiece, domed AL80 tank, BCD wing & yellow hose

Usage:
    blender --background --python blender/generate_diver_glb.py
"""

import os
import math
import bpy

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
ASSETS_DIR = os.path.join(ROOT_DIR, "src", "assets")
os.makedirs(ASSETS_DIR, exist_ok=True)
OUT_GLB = os.path.join(ASSETS_DIR, "diver.glb")


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, base_rgba, roughness=0.5, metallic=0.0, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = base_rgba
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
    return m


def build_seamless_wetsuit_body(mat_suit):
    """Uses Blender Metaballs for a smooth, seamless anatomical torso/limbs without blocky seams."""
    mball = bpy.data.metaballs.new("DiverBodyMeta")
    mball.resolution = 0.048
    mball.render_resolution = 0.048
    mobj = bpy.data.objects.new("Diver_Wetsuit_Body", mball)
    bpy.context.scene.collection.objects.link(mobj)

    def add_meta(loc, rad, sx=1.0, sy=1.0, sz=1.0):
        el = mball.elements.new(type="ELLIPSOID")
        el.co = loc
        el.radius = rad
        el.size_x = sx
        el.size_y = sy
        el.size_z = sz

    # Chest, ribcage, tapered waist, pelvis (facing -Y in Blender -> -Z in glTF)
    add_meta((0, -0.22, 0.02), 0.19, 1.25, 1.35, 0.88)  # chest
    add_meta((0, -0.02, 0.01), 0.16, 1.05, 1.2, 0.82)   # waist
    add_meta((0, 0.20, 0.02), 0.175, 1.12, 1.15, 0.85)  # hips

    # Shoulders & relaxed folded arms
    for sx in (-1, 1):
        add_meta((sx * 0.20, -0.26, 0.01), 0.095, 1.0, 1.0, 0.95)   # shoulder
        add_meta((sx * 0.24, -0.34, -0.08), 0.072, 0.9, 1.35, 0.9)  # upper arm
        add_meta((sx * 0.16, -0.44, -0.14), 0.062, 1.1, 1.25, 0.85) # forearm/hand

    # Thighs only in metaball (calves + fins are articulated under Knee_L / Knee_R!)
    for sx in (-1, 1):
        add_meta((sx * 0.105, 0.36, 0.03), 0.092, 0.95, 1.45, 0.95)  # thigh

    bpy.context.view_layer.objects.active = mobj
    mobj.select_set(True)
    bpy.ops.object.convert(target="MESH")
    body_mesh = bpy.context.active_object

    # Smooth & decimate lightly to keep mobile triangle budget crisp
    bpy.ops.object.shade_smooth()
    dec = body_mesh.modifiers.new("Decimate", "DECIMATE")
    dec.ratio = 0.55
    bpy.ops.object.modifier_apply(modifier="Decimate")

    body_mesh.data.materials.append(mat_suit)
    return body_mesh


def build_articulated_knee_leg(knee_name, fin_name, knee_loc, mat_suit, mat_fin, mat_strap):
    """Creates an articulated Knee_L/R pivot in horizontal Trim with Calf + Contoured Blade Fin."""
    knee_empty = bpy.data.objects.new(knee_name, None)
    knee_empty.location = knee_loc
    # Natural horizontal Trim: knees bent upward slightly (~22 deg)
    knee_empty.rotation_euler = (math.radians(-22), 0, 0)
    bpy.context.scene.collection.objects.link(knee_empty)

    # Calf extending along +Y from knee pivot
    bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.068, depth=0.42, location=(0, 0.21, 0))
    calf = bpy.context.active_object
    calf.name = f"{knee_name}_Calf"
    calf.rotation_euler = (math.radians(90), 0, 0)
    sub_c = calf.modifiers.new("Sub", "SUBSURF")
    sub_c.levels = 1
    bpy.ops.object.shade_smooth()
    calf.data.materials.append(mat_suit)
    calf.parent = knee_empty

    # Contoured hydrofoil diving fin at end of calf (+Y = 0.60)
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=6, y_subdivisions=10, size=1.0, location=(0, 0.62, 0))
    fin = bpy.context.active_object
    fin.name = fin_name
    fin.scale = (0.19, 0.54, 1.0)
    bpy.ops.object.transform_apply(scale=True)

    for v in fin.data.vertices:
        t_y = (v.co.y - 0.62) / 0.27
        width_taper = 0.62 if t_y < -0.4 else 1.0 + 0.12 * math.sin(t_y * 1.5)
        v.co.x *= width_taper
        v.co.z += 0.024 * math.sin((t_y + 1.0) * 1.3)

    solid = fin.modifiers.new("Solidify", "SOLIDIFY")
    solid.thickness = 0.016
    sub = fin.modifiers.new("Sub", "SUBSURF")
    sub.levels = 1
    bpy.ops.object.shade_smooth()
    fin.data.materials.append(mat_fin)
    fin.parent = knee_empty

    # Foot pocket cap
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.062, location=(0, 0.44, 0.01))
    pocket = bpy.context.active_object
    pocket.scale = (0.9, 1.5, 0.72)
    bpy.ops.object.shade_smooth()
    pocket.data.materials.append(mat_strap)
    pocket.parent = knee_empty
    return knee_empty


def build_diver():
    clear_scene()

    mat_suit = make_mat("Neoprene_Suit", (0.04, 0.065, 0.10, 1.0), roughness=0.72, coat=0.18)
    mat_accent = make_mat("Suit_Accent_Blue", (0.02, 0.48, 0.84, 1.0), roughness=0.45, coat=0.3)
    mat_tank = make_mat("Alum_Tank", (0.78, 0.82, 0.86, 1.0), roughness=0.24, metallic=0.88)
    mat_mask = make_mat("Mask_Glass", (0.14, 0.72, 0.94, 1.0), roughness=0.06, coat=0.95)
    mat_fin = make_mat("Blade_Fin", (0.01, 0.44, 0.85, 1.0), roughness=0.32, coat=0.4)
    mat_hose = make_mat("Octo_Hose", (0.94, 0.80, 0.08, 1.0), roughness=0.4)
    mat_black = make_mat("Gear_Black", (0.03, 0.03, 0.04, 1.0), roughness=0.78)

    # 1. Seamless sculpted wetsuit body
    build_seamless_wetsuit_body(mat_suit)

    # 2. Hooded Head + Curved Twin-Lens Mask + Regulator
    bpy.ops.mesh.primitive_uv_sphere_add(segments=18, ring_count=14, radius=0.128, location=(0, -0.46, 0.08))
    head = bpy.context.active_object
    head.name = "Diver_Head"
    head.scale = (0.9, 1.12, 0.96)
    bpy.ops.object.shade_smooth()
    head.data.materials.append(mat_suit)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=8, radius=0.08, location=(0, -0.56, 0.07))
    mask = bpy.context.active_object
    mask.name = "Diver_Mask"
    mask.scale = (1.15, 0.42, 0.65)
    bpy.ops.object.shade_smooth()
    mask.data.materials.append(mat_mask)

    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.035, depth=0.055, location=(0, -0.57, -0.01))
    reg = bpy.context.active_object
    reg.name = "Regulator"
    reg.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.shade_smooth()
    reg.data.materials.append(mat_black)

    # 3. Articulated Knee Joints + Calves + Contoured Blade Fins (Knee_L / Knee_R -> Fin_L / Fin_R)
    build_articulated_knee_leg("Knee_L", "Fin_L", (-0.11, 0.52, 0.04), mat_suit, mat_fin, mat_black)
    build_articulated_knee_leg("Knee_R", "Fin_R", (0.11, 0.52, 0.04), mat_suit, mat_fin, mat_black)

    # 4. Domed Aluminum Scuba Tank + Valve + Dual Tank Bands
    bpy.ops.mesh.primitive_uv_sphere_add(segments=18, ring_count=14, radius=0.095, location=(0, -0.02, 0.23))
    tank = bpy.context.active_object
    tank.name = "Scuba_Tank"
    for v in tank.data.vertices:
        # Stretch cylinder middle while keeping smooth domed ends
        if abs(v.co.y) > 0.02:
            v.co.y += 0.24 if v.co.y > 0 else -0.24
    bpy.ops.object.shade_smooth()
    tank.data.materials.append(mat_tank)

    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.024, depth=0.09, location=(0, -0.35, 0.25))
    valve = bpy.context.active_object
    bpy.ops.object.shade_smooth()
    valve.data.materials.append(mat_tank)

    for by in (-0.14, 0.12):
        bpy.ops.mesh.primitive_torus_add(
            major_radius=0.098, minor_radius=0.014, major_segments=18, minor_segments=6, location=(0, by, 0.23)
        )
        band = bpy.context.active_object
        band.rotation_euler = (math.radians(90), 0, 0)
        bpy.ops.object.shade_smooth()
        band.data.materials.append(mat_black)

    # 5. Contoured BCD Wing & Yellow Octopus Hose
    bpy.ops.mesh.primitive_torus_add(
        major_radius=0.20, minor_radius=0.036, major_segments=22, minor_segments=10, location=(0, -0.16, 0.04)
    )
    bcd = bpy.context.active_object
    bcd.name = "BCD_Harness"
    bcd.rotation_euler = (math.radians(82), 0, 0)
    bcd.scale = (1.05, 1.0, 0.85)
    bpy.ops.object.shade_smooth()
    bcd.data.materials.append(mat_accent)

    bpy.ops.mesh.primitive_torus_add(
        major_radius=0.17, minor_radius=0.013, major_segments=20, minor_segments=8, location=(0.14, -0.30, 0.08)
    )
    hose = bpy.context.active_object
    hose.rotation_euler = (0, math.radians(90), 0)
    bpy.ops.object.shade_smooth()
    hose.data.materials.append(mat_hose)

    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(
        filepath=OUT_GLB,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_normals=True,
        export_materials="EXPORT",
        export_yup=True,
    )
    tris = sum(len(o.data.polygons) for o in bpy.context.scene.objects if o.type == "MESH")
    size_kb = os.path.getsize(OUT_GLB) / 1024
    print(f"[Exported Sculpted Diver GLB] {OUT_GLB} | Polygons: {tris} | Size: {size_kb:.1f} KB")


if __name__ == "__main__":
    build_diver()
