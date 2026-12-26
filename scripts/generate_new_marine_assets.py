import bpy
import bmesh
import math
import os
from mathutils import Vector

OUT_DIR = r"C:\Users\海外営業１\.gemini\antigravity\scratch\scuba-360-sim\src\assets\models"
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, color, roughness=0.55, metallic=0.0, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (*color, 1.0)
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
        if emission and "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
            bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def smooth_obj(obj):
    if obj.type == "MESH" and obj.data:
        for poly in obj.data.polygons:
            poly.use_smooth = True


def export_glb(filename):
    path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        export_apply=True,
        export_animations=True,
    )
    print(f"Exported {filename} ({os.path.getsize(path)} bytes)")


def build_sand_crab():
    clear_scene()
    shell_mat = make_mat("CrabShell", (0.85, 0.28, 0.14), roughness=0.42)
    leg_mat = make_mat("CrabLeg", (0.94, 0.45, 0.22), roughness=0.48)
    eye_mat = make_mat("CrabEye", (0.05, 0.05, 0.08), roughness=0.2)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=10, radius=0.45, location=(0, 0, 0.18))
    body = bpy.context.active_object
    body.scale = (1.15, 0.85, 0.45)
    body.data.materials.append(shell_mat)
    smooth_obj(body)

    for side in (-1, 1):
        # Eyes
        bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=6, radius=0.06, location=(side * 0.18, 0.34, 0.32))
        eye = bpy.context.active_object
        eye.data.materials.append(eye_mat)
        smooth_obj(eye)
        # Claws
        bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=8, radius=0.16, location=(side * 0.52, 0.42, 0.18))
        claw = bpy.context.active_object
        claw.scale = (1.2, 0.8, 0.65)
        claw.rotation_euler = (0, 0, side * 0.5)
        claw.data.materials.append(leg_mat)
        smooth_obj(claw)
        # 3 pairs of legs
        for idx in range(3):
            bpy.ops.mesh.primitive_cylinder_add(vertices=7, radius=0.035, depth=0.42, location=(side * 0.56, 0.1 - idx * 0.18, 0.12))
            leg = bpy.context.active_object
            leg.rotation_euler = (0.2, side * 1.15, -idx * 0.22 * side)
            leg.data.materials.append(leg_mat)
            smooth_obj(leg)

    export_glb("sand_crab.glb")


def build_sea_cucumber():
    clear_scene()
    mat = make_mat("CucumberSkin", (0.18, 0.14, 0.12), roughness=0.72)
    bump_mat = make_mat("CucumberTip", (0.48, 0.34, 0.22), roughness=0.65)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=12, radius=0.28, location=(0, 0, 0.16))
    body = bpy.context.active_object
    body.scale = (0.7, 2.4, 0.62)
    body.data.materials.append(mat)
    smooth_obj(body)

    for i in range(14):
        ang = i * 2.399
        y = -0.45 + (i / 13.0) * 0.9
        x = math.sin(ang) * 0.12
        z = 0.26 + math.cos(ang * 0.5) * 0.04
        bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=0.035, radius2=0.008, depth=0.09, location=(x, y, z))
        p = bpy.context.active_object
        p.data.materials.append(bump_mat)
        smooth_obj(p)

    export_glb("sea_cucumber.glb")


def build_sea_urchin():
    clear_scene()
    core_mat = make_mat("UrchinCore", (0.09, 0.05, 0.16), roughness=0.5)
    spine_mat = make_mat("UrchinSpine", (0.16, 0.08, 0.28), roughness=0.35)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.22, location=(0, 0, 0.18))
    core = bpy.context.active_object
    core.scale = (1.0, 1.0, 0.72)
    core.data.materials.append(core_mat)
    smooth_obj(core)

    golden = math.pi * (3 - math.sqrt(5))
    n_spines = 44
    for i in range(n_spines):
        y = 1 - (i / float(n_spines - 1)) * 1.35  # upper hemisphere + equator
        if y < -0.25:
            continue
        r = math.sqrt(max(0.0, 1 - y * y))
        theta = golden * i
        dx = math.cos(theta) * r
        dz = math.sin(theta) * r
        dir_vec = Vector((dx, dz, y)).normalized()
        pos = Vector((0, 0, 0.18)) + dir_vec * 0.32
        bpy.ops.mesh.primitive_cone_add(vertices=5, radius1=0.022, radius2=0.003, depth=0.36, location=pos)
        sp = bpy.context.active_object
        sp.rotation_mode = "QUATERNION"
        sp.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(dir_vec)
        sp.data.materials.append(spine_mat)
        smooth_obj(sp)

    export_glb("sea_urchin.glb")


def build_seahorse():
    clear_scene()
    mat = make_mat("SeahorseGold", (0.94, 0.68, 0.16), roughness=0.45)
    belly_mat = make_mat("SeahorseBelly", (0.98, 0.85, 0.45), roughness=0.48)

    # S-curved torso & curled tail
    pts = [
        (0, 0.12, 0.88, 0.13),
        (0, 0.04, 0.74, 0.11),
        (0, -0.04, 0.56, 0.16),
        (0, 0.02, 0.38, 0.13),
        (0, 0.08, 0.22, 0.08),
        (0, 0.14, 0.10, 0.055),
        (0, 0.06, 0.04, 0.04),
    ]
    for idx, (x, y, z, r) in enumerate(pts):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=8, radius=r, location=(x, y, z))
        s = bpy.context.active_object
        s.data.materials.append(belly_mat if idx == 2 else mat)
        smooth_obj(s)

    # Snout
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.032, depth=0.22, location=(0, 0.24, 0.87))
    snout = bpy.context.active_object
    snout.rotation_euler = (math.pi / 2.2, 0, 0)
    snout.data.materials.append(mat)
    smooth_obj(snout)

    # Dorsal fin
    bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.08, depth=0.02, location=(0, -0.18, 0.56))
    fin = bpy.context.active_object
    fin.rotation_euler = (0, math.pi / 2, 0)
    fin.data.materials.append(belly_mat)
    smooth_obj(fin)

    export_glb("seahorse.glb")


def build_giant_shell():
    clear_scene()
    outer_mat = make_mat("ShellOuter", (0.86, 0.78, 0.66), roughness=0.58)
    inner_mat = make_mat("ShellInner", (0.98, 0.92, 0.88), roughness=0.22)
    for valve in (-1, 1):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=0.48, location=(0, valve * 0.14, 0.22))
        sh = bpy.context.active_object
        sh.scale = (1.15, 0.34, 0.82)
        sh.rotation_euler = (valve * 0.38, 0, 0)
        sh.data.materials.append(outer_mat if valve < 0 else inner_mat)
        smooth_obj(sh)
    export_glb("giant_shell.glb")


def build_sea_cave_tunnel():
    clear_scene()
    rock_mat = make_mat("CaveRock", (0.16, 0.24, 0.32), roughness=0.88)
    # 12m long arched swim-through tunnel open at both ends (+Y/-Y -> exported Z)
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=4.2, depth=12.5, location=(0, 0, 2.2), end_fill_type="NOTHING")
    cave = bpy.context.active_object
    cave.rotation_euler = (math.pi / 2, 0, 0)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)

    bm = bmesh.new()
    bm.from_mesh(cave.data)
    for v in bm.verts:
        # Flatten bottom below y=0 and add organic rocky displacement
        if v.co.z < -0.2:
            v.co.z = -0.2
        n = math.sin(v.co.x * 0.9 + v.co.y * 0.7) * 0.45 + math.cos(v.co.z * 1.1) * 0.35
        v.co.x += n * 0.65
        v.co.z += n * 0.45
    bm.to_mesh(cave.data)
    bm.free()

    # Give thickness via Solidify modifier
    mod = cave.modifiers.new(name="Solidify", type="SOLIDIFY")
    mod.thickness = 1.4
    mod.offset = 1.0
    cave.data.materials.append(rock_mat)
    smooth_obj(cave)
    export_glb("sea_cave_tunnel.glb")


def build_cargo_shipwreck():
    clear_scene()
    hull_mat = make_mat("WreckHull", (0.24, 0.16, 0.13), roughness=0.84, metallic=0.35)
    rust_mat = make_mat("WreckRust", (0.42, 0.21, 0.11), roughness=0.9, metallic=0.2)
    coral_mat = make_mat("WreckCoral", (0.85, 0.32, 0.48), roughness=0.65)

    # Main 44m cargo hull (Y-axis in Blender -> Z-axis in glTF)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, 2.5))
    hull = bpy.context.active_object
    hull.scale = (8.5, 42.0, 5.2)
    hull.data.materials.append(hull_mat)

    # Tapered bow
    bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=4.4, radius2=0.4, depth=10.5, location=(0, 25.0, 2.6))
    bow = bpy.context.active_object
    bow.rotation_euler = (-math.pi / 2, 0, 0)
    bow.scale = (0.95, 1.0, 0.62)
    bow.data.materials.append(hull_mat)
    smooth_obj(bow)

    # Aft Bridge Superstructure
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, -14.5, 7.6))
    bridge = bpy.context.active_object
    bridge.scale = (6.8, 7.5, 5.2)
    bridge.data.materials.append(rust_mat)

    # Funnel & Masts
    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=1.1, depth=4.5, location=(0, -16.5, 11.2))
    funnel = bpy.context.active_object
    funnel.data.materials.append(rust_mat)
    smooth_obj(funnel)

    for my in (-3.0, 9.5):
        bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.28, depth=12.0, location=(0, my, 10.5))
        mast = bpy.context.active_object
        mast.data.materials.append(rust_mat)
        smooth_obj(mast)
        bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.14, depth=6.2, location=(0, my, 13.5))
        yard = bpy.context.active_object
        yard.rotation_euler = (0, math.pi / 2, 0)
        yard.data.materials.append(rust_mat)

    # Encrusting coral clusters on deck & hull
    for idx in range(14):
        cx = ((idx % 3) - 1) * 2.6
        cy = -10.0 + idx * 2.3
        cz = 5.3 if idx % 2 == 0 else 4.9
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.85, location=(cx, cy, cz))
        c = bpy.context.active_object
        c.data.materials.append(coral_mat)
        smooth_obj(c)

    export_glb("cargo_shipwreck.glb")


def build_artificial_reef():
    clear_scene()
    concrete_mat = make_mat("ReefConcrete", (0.42, 0.45, 0.44), roughness=0.92)
    algae_mat = make_mat("ReefAlgae", (0.18, 0.48, 0.32), roughness=0.78)

    # Hollow Reef-Ball dome with swim-through ports
    bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=10, radius=2.2, location=(0, 0, 1.4))
    dome = bpy.context.active_object
    dome.scale = (1.1, 1.1, 0.85)
    dome.data.materials.append(concrete_mat)
    smooth_obj(dome)

    # Concrete frame beams & coral encrustations
    for ang_deg in (0, 60, 120):
        rad = math.radians(ang_deg)
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(math.cos(rad) * 2.1, math.sin(rad) * 2.1, 1.3))
        pillar = bpy.context.active_object
        pillar.scale = (0.55, 0.55, 2.4)
        pillar.data.materials.append(algae_mat)

    export_glb("artificial_reef.glb")


def build_dsmb_anim():
    clear_scene()
    buoy_mat = make_mat("DsmbOrange", (0.98, 0.42, 0.08), roughness=0.35, emission=(0.95, 0.35, 0.05), emission_strength=0.4)
    line_mat = make_mat("DsmbLine", (0.95, 0.98, 1.0), roughness=0.5)

    bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.14, depth=1.6, location=(0, 0, 1.2))
    buoy = bpy.context.active_object
    buoy.name = "DSMB_Buoy"
    buoy.data.materials.append(buoy_mat)
    smooth_obj(buoy)

    # 2-second animation @ 24fps = 48 frames (rises from 0.2m to 4.5m)
    bpy.context.scene.frame_start = 1
    bpy.context.scene.frame_end = 48
    buoy.location = (0, 0, 0.3)
    buoy.scale = (0.5, 0.5, 0.25)
    buoy.keyframe_insert(data_path="location", frame=1)
    buoy.keyframe_insert(data_path="scale", frame=1)

    buoy.location = (0, 0, 4.5)
    buoy.scale = (1.0, 1.0, 1.0)
    buoy.keyframe_insert(data_path="location", frame=48)
    buoy.keyframe_insert(data_path="scale", frame=48)

    bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.015, depth=4.2, location=(0, 0, 2.1))
    line = bpy.context.active_object
    line.data.materials.append(line_mat)

    export_glb("dsmb_anim.glb")


def main():
    build_sand_crab()
    build_sea_cucumber()
    build_sea_urchin()
    build_seahorse()
    build_giant_shell()
    build_sea_cave_tunnel()
    build_cargo_shipwreck()
    build_artificial_reef()
    build_dsmb_anim()
    print("ALL BLENDER ASSETS GENERATED SUCCESSFULLY.")


if __name__ == "__main__":
    main()
