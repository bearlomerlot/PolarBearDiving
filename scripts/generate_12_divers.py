import bpy
import math
import os

OUT_DIR = r"C:\Users\海外営業１\.gemini\antigravity\scratch\scuba-360-sim\src\assets\models\divers"
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, color, roughness=0.55, metallic=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (*color, 1.0)
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
    return mat


def smooth_obj(obj):
    if obj.type == "MESH" and obj.data:
        for poly in obj.data.polygons:
            poly.use_smooth = True


# 12 variations: (id, gender, height_scale, width_scale, is_drysuit, suit_rgb, fin_rgb)
VARIANTS = [
    ("diver_01", "male",   1.08, 0.92, False, (0.06, 0.10, 0.18), (0.98, 0.80, 0.08)),
    ("diver_02", "female", 0.94, 0.88, False, (0.08, 0.16, 0.28), (0.96, 0.45, 0.65)),
    ("diver_03", "male",   1.00, 1.16, False, (0.12, 0.14, 0.18), (0.22, 0.74, 0.97)),
    ("diver_04", "female", 1.04, 0.95, False, (0.05, 0.20, 0.24), (0.20, 0.83, 0.60)),
    ("diver_05", "male",   0.92, 1.08, False, (0.18, 0.10, 0.14), (0.98, 0.45, 0.10)),
    ("diver_06", "female", 0.90, 1.12, False, (0.12, 0.12, 0.26), (0.66, 0.33, 0.97)),
    ("diver_07", "male",   1.10, 1.05, True,  (0.14, 0.16, 0.20), (0.98, 0.80, 0.08)),
    ("diver_08", "female", 0.96, 0.96, True,  (0.22, 0.12, 0.14), (0.22, 0.74, 0.97)),
    ("diver_09", "male",   1.02, 1.22, True,  (0.08, 0.14, 0.12), (0.98, 0.45, 0.10)),
    ("diver_10", "female", 1.06, 0.90, True,  (0.10, 0.15, 0.24), (0.20, 0.83, 0.60)),
    ("diver_11", "male",   0.93, 0.94, True,  (0.20, 0.18, 0.12), (0.96, 0.45, 0.65)),
    ("diver_12", "female", 0.92, 1.16, True,  (0.16, 0.10, 0.22), (0.98, 0.80, 0.08)),
]


def build_diver(name, gender, h_sc, w_sc, is_drysuit, suit_rgb, fin_rgb):
    clear_scene()
    suit_mat = make_mat("WetsuitMat", suit_rgb, roughness=0.68 if is_drysuit else 0.55)
    fin_mat = make_mat("FinMat", fin_rgb, roughness=0.38)
    skin_mat = make_mat("SkinMat", (0.88, 0.70, 0.58), roughness=0.62)
    tank_mat = make_mat("TankMat", (0.78, 0.82, 0.88), roughness=0.28, metallic=0.75)
    mask_mat = make_mat("MaskMat", (0.05, 0.75, 0.92), roughness=0.18)

    root = bpy.data.objects.new("DiverRoot", None)
    bpy.context.collection.objects.link(root)

    # Horizontal Trim orientation along Y-axis (Head +Y, Feet -Y)
    bulk = w_sc * (1.14 if is_drysuit else 1.0)
    shoulder_w = bulk * (1.08 if gender == "male" else 0.92)
    hip_w = bulk * (0.94 if gender == "male" else 1.08)

    # Torso
    bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=10, radius=0.21, location=(0, 0.12 * h_sc, 0))
    torso = bpy.context.active_object
    torso.scale = (shoulder_w, 1.75 * h_sc, 0.75 * bulk)
    torso.data.materials.append(suit_mat)
    smooth_obj(torso)
    torso.parent = root

    # Pelvis
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.18, location=(0, -0.22 * h_sc, 0))
    pelvis = bpy.context.active_object
    pelvis.scale = (hip_w, 0.9 * h_sc, 0.72 * bulk)
    pelvis.data.materials.append(suit_mat)
    smooth_obj(pelvis)
    pelvis.parent = root

    # Head + Hood + Mask
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=10, radius=0.13, location=(0, 0.54 * h_sc, 0.04))
    head = bpy.context.active_object
    head.data.materials.append(suit_mat)
    smooth_obj(head)
    head.parent = root

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0.58 * h_sc, -0.05))
    mask = bpy.context.active_object
    mask.scale = (0.16, 0.08, 0.09)
    mask.data.materials.append(mask_mat)
    mask.parent = root

    # Scuba Tank on back (+Z)
    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.095, depth=0.62 * h_sc, location=(0, 0.10 * h_sc, 0.22 * bulk))
    tank = bpy.context.active_object
    tank.rotation_euler = (math.pi / 2, 0, 0)
    tank.data.materials.append(tank_mat)
    smooth_obj(tank)
    tank.parent = root

    # Arms folded in front in relaxed Trim
    for side in (-1, 1):
        bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.055 * bulk, depth=0.46 * h_sc, location=(side * 0.22 * shoulder_w, 0.28 * h_sc, -0.10))
        arm = bpy.context.active_object
        arm.rotation_euler = (math.pi / 2.4, 0, side * -0.35)
        arm.data.materials.append(suit_mat)
        smooth_obj(arm)
        arm.parent = root

    # Drysuit chest inflator valve & left-arm dump valve
    if is_drysuit:
        bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.032, depth=0.04, location=(0, 0.20 * h_sc, -0.16 * bulk))
        valve = bpy.context.active_object
        valve.data.materials.append(tank_mat)
        valve.parent = root

    # Articulated Legs -> Knee_L / Knee_R -> Fin_L / Fin_R
    knees = {}
    for side_label, s in (("L", -1), ("R", 1)):
        # Thigh
        bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.078 * hip_w, depth=0.42 * h_sc, location=(s * 0.11 * hip_w, -0.44 * h_sc, 0.02))
        thigh = bpy.context.active_object
        thigh.rotation_euler = (math.pi / 2 - 0.12, 0, 0)
        thigh.data.materials.append(suit_mat)
        smooth_obj(thigh)
        thigh.parent = root

        knee = bpy.data.objects.new(f"Knee_{side_label}", None)
        knee.location = (s * 0.11 * hip_w, -0.64 * h_sc, 0.04)
        bpy.context.collection.objects.link(knee)
        knee.parent = root
        knees[side_label] = knee

        # Calf
        bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.058 * hip_w, depth=0.40 * h_sc, location=(0, -0.20 * h_sc, 0.04))
        calf = bpy.context.active_object
        calf.rotation_euler = (math.pi / 2 + 0.18, 0, 0)
        calf.data.materials.append(suit_mat)
        smooth_obj(calf)
        calf.parent = knee

        fin = bpy.data.objects.new(f"Fin_{side_label}", None)
        fin.location = (0, -0.40 * h_sc, 0.08)
        bpy.context.collection.objects.link(fin)
        fin.parent = knee

        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, -0.22 * h_sc, 0.0))
        blade = bpy.context.active_object
        blade.scale = (0.16, 0.44 * h_sc, 0.018)
        blade.data.materials.append(fin_mat)
        blade.parent = fin

    # Bake FlutterKick animation clip (frames 1..24)
    bpy.context.scene.frame_start = 1
    bpy.context.scene.frame_end = 24
    for f in (1, 7, 13, 19, 24):
        phase = ((f - 1) / 23.0) * math.pi * 2
        knees["L"].rotation_euler = (math.sin(phase) * 0.36, 0, 0)
        knees["R"].rotation_euler = (math.sin(phase + math.pi) * 0.36, 0, 0)
        knees["L"].keyframe_insert(data_path="rotation_euler", frame=f)
        knees["R"].keyframe_insert(data_path="rotation_euler", frame=f)

    out_path = os.path.join(OUT_DIR, f"{name}.glb")
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        export_apply=True,
        export_animations=True,
    )
    print(f"Exported {name}.glb ({os.path.getsize(out_path)} bytes)")


def main():
    for v in VARIANTS:
        build_diver(*v)
    print("ALL 12 DIVER GLBs GENERATED!")


if __name__ == "__main__":
    main()
