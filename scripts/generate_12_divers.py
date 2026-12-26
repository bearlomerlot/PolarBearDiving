import bpy
import math
import os

OUT_DIR = r"C:\Users\海外営業１\.gemini\antigravity\scratch\scuba-360-sim\src\assets\models\divers"
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, color, roughness=0.55, metallic=0.0, alpha=1.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (*color, 1.0)
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
        if alpha < 1.0 and "Alpha" in bsdf.inputs:
            bsdf.inputs["Alpha"].default_value = alpha
            mat.blend_method = "BLEND"
    return mat


def smooth_and_subdiv(obj, levels=1):
    if obj.type == "MESH" and obj.data:
        for poly in obj.data.polygons:
            poly.use_smooth = True
        if levels > 0:
            mod = obj.modifiers.new(name="Subsurf", type="SUBSURF")
            mod.levels = levels
            mod.render_levels = levels


def add_limb(name, p1, p2, r1, r2, mat, parent, segs=14):
    """Creates a smooth tapered organic capsule/frustum between two 3D points."""
    dx, dy, dz = p2[0] - p1[0], p2[1] - p1[1], p2[2] - p1[2]
    length = math.sqrt(dx * dx + dy * dy + dz * dz)
    if length < 1e-4:
        return None
    mx, my, mz = (p1[0] + p2[0]) * 0.5, (p1[1] + p2[1]) * 0.5, (p1[2] + p2[2]) * 0.5
    bpy.ops.mesh.primitive_cone_add(vertices=segs, radius1=r1, radius2=r2, depth=length, location=(mx, my, mz))
    obj = bpy.context.active_object
    obj.name = name
    # Align +Z to (dx, dy, dz)
    from mathutils import Vector
    vec = Vector((dx, dy, dz)).normalized()
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(vec)
    obj.data.materials.append(mat)
    smooth_and_subdiv(obj, 1)
    obj.parent = parent
    # Joint cap spheres for seamless silhouette
    for pt, r in ((p1, r1 * 0.96), (p2, r2 * 0.96)):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=8, radius=r, location=pt)
        cap = bpy.context.active_object
        cap.data.materials.append(mat)
        smooth_and_subdiv(cap, 0)
        cap.parent = parent
    return obj


# 12 realistic variants: (id, gender, height_scale, width_scale, is_drysuit, suit_rgb, fin_rgb)
VARIANTS = [
    ("diver_01", "male",   1.08, 0.92, False, (0.06, 0.10, 0.18), (0.98, 0.80, 0.08)),
    ("diver_02", "female", 0.94, 0.88, False, (0.08, 0.16, 0.28), (0.96, 0.45, 0.65)),
    ("diver_03", "male",   1.00, 1.15, False, (0.12, 0.14, 0.18), (0.22, 0.74, 0.97)),
    ("diver_04", "female", 1.04, 0.95, False, (0.05, 0.20, 0.24), (0.20, 0.83, 0.60)),
    ("diver_05", "male",   0.92, 1.08, False, (0.18, 0.10, 0.14), (0.98, 0.45, 0.10)),
    ("diver_06", "female", 0.90, 1.10, False, (0.12, 0.12, 0.26), (0.66, 0.33, 0.97)),
    ("diver_07", "male",   1.10, 1.04, True,  (0.14, 0.16, 0.20), (0.98, 0.80, 0.08)),
    ("diver_08", "female", 0.96, 0.96, True,  (0.22, 0.12, 0.14), (0.22, 0.74, 0.97)),
    ("diver_09", "male",   1.02, 1.20, True,  (0.08, 0.14, 0.12), (0.98, 0.45, 0.10)),
    ("diver_10", "female", 1.06, 0.90, True,  (0.10, 0.15, 0.24), (0.20, 0.83, 0.60)),
    ("diver_11", "male",   0.93, 0.94, True,  (0.20, 0.18, 0.12), (0.96, 0.45, 0.65)),
    ("diver_12", "female", 0.92, 1.14, True,  (0.16, 0.10, 0.22), (0.98, 0.80, 0.08)),
]


def build_realistic_diver(name, gender, h_sc, w_sc, is_drysuit, suit_rgb, fin_rgb):
    clear_scene()
    suit_mat = make_mat("WetsuitMat", suit_rgb, roughness=0.66 if is_drysuit else 0.52)
    fin_mat = make_mat("FinMat", fin_rgb, roughness=0.35)
    bcd_mat = make_mat("BcdMat", (0.05, 0.07, 0.10), roughness=0.72)
    accent_mat = make_mat("GearAccent", (0.12, 0.68, 0.92), roughness=0.35)
    skin_mat = make_mat("SkinMat", (0.86, 0.68, 0.56), roughness=0.58)
    tank_mat = make_mat("TankMat", (0.76, 0.81, 0.86), roughness=0.26, metallic=0.82)
    mask_mat = make_mat("MaskGlassMat", (0.35, 0.88, 0.98), roughness=0.12, metallic=0.1, alpha=0.85)

    root = bpy.data.objects.new("DiverRoot", None)
    bpy.context.collection.objects.link(root)

    bulk = w_sc * (1.12 if is_drysuit else 1.0)
    sh_w = bulk * (1.10 if gender == "male" else 0.90)
    waist_w = bulk * (0.92 if gender == "male" else 0.80)
    hip_w = bulk * (0.94 if gender == "male" else 1.10)

    # 1. Realistic Anatomically Tapered Torso (Ribcage + Waist + Pelvis)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=18, ring_count=12, radius=0.18, location=(0, 0.24 * h_sc, 0.01))
    chest = bpy.context.active_object
    chest.scale = (1.12 * sh_w, 1.15 * h_sc, 0.72 * bulk)
    chest.data.materials.append(suit_mat)
    smooth_and_subdiv(chest, 1)
    chest.parent = root

    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=0.15, location=(0, 0.02 * h_sc, 0.0))
    abdomen = bpy.context.active_object
    abdomen.scale = (0.96 * waist_w, 1.10 * h_sc, 0.68 * bulk)
    abdomen.data.materials.append(suit_mat)
    smooth_and_subdiv(abdomen, 1)
    abdomen.parent = root

    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=0.17, location=(0, -0.20 * h_sc, 0.0))
    pelvis = bpy.context.active_object
    pelvis.scale = (1.02 * hip_w, 0.92 * h_sc, 0.72 * bulk)
    pelvis.data.materials.append(suit_mat)
    smooth_and_subdiv(pelvis, 1)
    pelvis.parent = root

    # 2. BCD Harness, Shoulder Straps & Weight Belt
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=0.19, location=(0, 0.14 * h_sc, 0.06 * bulk))
    bcd_wing = bpy.context.active_object
    bcd_wing.scale = (1.18 * sh_w, 1.45 * h_sc, 0.42 * bulk)
    bcd_wing.data.materials.append(bcd_mat)
    smooth_and_subdiv(bcd_wing, 1)
    bcd_wing.parent = root

    for side in (-1, 1):
        add_limb(f"Strap_{side}", (side * 0.12 * sh_w, 0.36 * h_sc, -0.09 * bulk), (side * 0.14 * sh_w, -0.04 * h_sc, -0.12 * bulk), 0.028, 0.026, bcd_mat, root, 8)

    # 3. Scuba Tank + Valve + Regulator First Stage
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.092, depth=0.62 * h_sc, location=(0, 0.08 * h_sc, 0.21 * bulk))
    tank = bpy.context.active_object
    tank.rotation_euler = (math.pi / 2, 0, 0)
    tank.data.materials.append(tank_mat)
    smooth_and_subdiv(tank, 1)
    tank.parent = root

    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.092, location=(0, 0.39 * h_sc, 0.21 * bulk))
    tank_dome = bpy.context.active_object
    tank_dome.data.materials.append(tank_mat)
    smooth_and_subdiv(tank_dome, 0)
    tank_dome.parent = root

    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.026, depth=0.09, location=(0, 0.48 * h_sc, 0.21 * bulk))
    valve = bpy.context.active_object
    valve.rotation_euler = (math.pi / 2, 0, 0)
    valve.data.materials.append(bcd_mat)
    valve.parent = root

    # 4. Neck, Hooded Head, Face, Tempered Glass Mask & Regulator Mouthpiece
    add_limb("Neck", (0, 0.38 * h_sc, 0.0), (0, 0.48 * h_sc, 0.01), 0.068, 0.062, suit_mat, root, 12)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=18, ring_count=14, radius=0.118, location=(0, 0.57 * h_sc, 0.01))
    head = bpy.context.active_object
    head.scale = (0.90, 1.08, 0.96)
    head.data.materials.append(suit_mat)
    smooth_and_subdiv(head, 1)
    head.parent = root

    # Exposed lower face
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=10, radius=0.072, location=(0, 0.56 * h_sc, -0.065))
    face = bpy.context.active_object
    face.scale = (0.88, 1.05, 0.65)
    face.data.materials.append(skin_mat)
    smooth_and_subdiv(face, 0)
    face.parent = root

    # Dive Mask Frame + Lens
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0.60 * h_sc, -0.092))
    mask_frame = bpy.context.active_object
    mask_frame.scale = (0.145, 0.065, 0.042)
    mask_frame.data.materials.append(bcd_mat)
    smooth_and_subdiv(mask_frame, 1)
    mask_frame.parent = root

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0.60 * h_sc, -0.104))
    mask_lens = bpy.context.active_object
    mask_lens.scale = (0.125, 0.048, 0.022)
    mask_lens.data.materials.append(mask_mat)
    mask_lens.parent = root

    # Regulator 2nd stage + LP Hose
    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.032, depth=0.038, location=(0, 0.51 * h_sc, -0.115))
    reg = bpy.context.active_object
    reg.data.materials.append(accent_mat)
    reg.parent = root
    add_limb("RegHose", (0.02, 0.51 * h_sc, -0.10), (0.09, 0.46 * h_sc, 0.14 * bulk), 0.012, 0.012, bcd_mat, root, 8)

    # 5. Relaxed Streamlined Arms & Hands (folded cleanly in front of chest)
    for side in (-1, 1):
        sh_pt = (side * 0.21 * sh_w, 0.32 * h_sc, -0.01)
        el_pt = (side * 0.25 * sh_w, 0.14 * h_sc, -0.12)
        hd_pt = (side * 0.08 * sh_w, 0.26 * h_sc, -0.19)
        add_limb(f"UpperArm_{side}", sh_pt, el_pt, 0.056 * bulk, 0.046 * bulk, suit_mat, root, 12)
        add_limb(f"Forearm_{side}", el_pt, hd_pt, 0.044 * bulk, 0.034 * bulk, suit_mat, root, 12)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=8, radius=0.036, location=hd_pt)
        hand = bpy.context.active_object
        hand.scale = (0.85, 1.3, 0.55)
        hand.data.materials.append(bcd_mat if is_drysuit else skin_mat)
        hand.parent = root

    # Drysuit chest inflator + left-arm dump valve
    if is_drysuit:
        bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.028, depth=0.036, location=(0, 0.22 * h_sc, -0.14 * bulk))
        cvalve = bpy.context.active_object
        cvalve.data.materials.append(accent_mat)
        cvalve.parent = root
        bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.022, depth=0.026, location=(-0.23 * sh_w, 0.19 * h_sc, -0.08))
        lvalve = bpy.context.active_object
        lvalve.data.materials.append(bcd_mat)
        lvalve.parent = root

    # 6. Articulated Legs (Thigh -> Knee_L/R -> Calf -> Bootie -> Fin_L/R with side rails)
    knees = {}
    for side_label, s in (("L", -1), ("R", 1)):
        hip_pt = (s * 0.105 * hip_w, -0.26 * h_sc, 0.0)
        knee_pt = (s * 0.115 * hip_w, -0.68 * h_sc, 0.04)
        add_limb(f"Thigh_{side_label}", hip_pt, knee_pt, 0.088 * hip_w, 0.064 * hip_w, suit_mat, root, 14)

        knee = bpy.data.objects.new(f"Knee_{side_label}", None)
        knee.location = knee_pt
        bpy.context.collection.objects.link(knee)
        knee.parent = root
        knees[side_label] = knee

        ankle_local = (0, -0.40 * h_sc, 0.06)
        add_limb(f"Calf_{side_label}", (0, 0, 0), ankle_local, 0.062 * hip_w, 0.042 * hip_w, suit_mat, knee, 14)

        fin = bpy.data.objects.new(f"Fin_{side_label}", None)
        fin.location = ankle_local
        bpy.context.collection.objects.link(fin)
        fin.parent = knee

        # Bootie / Fin foot pocket
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.058, location=(0, -0.06 * h_sc, 0.0))
        pocket = bpy.context.active_object
        pocket.scale = (1.15, 1.8, 0.72)
        pocket.data.materials.append(bcd_mat)
        smooth_and_subdiv(pocket, 1)
        pocket.parent = fin

        # Fin blade + side rails
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, -0.28 * h_sc, 0.0))
        blade = bpy.context.active_object
        blade.scale = (0.175, 0.44 * h_sc, 0.014)
        blade.data.materials.append(fin_mat)
        smooth_and_subdiv(blade, 1)
        blade.parent = fin

        for rail_s in (-1, 1):
            add_limb(f"FinRail_{side_label}_{rail_s}", (rail_s * 0.088, -0.06 * h_sc, 0.0), (rail_s * 0.092, -0.50 * h_sc, 0.0), 0.014, 0.010, bcd_mat, fin, 8)

    # Bake FlutterKick animation clip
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
    print(f"Exported realistic {name}.glb ({os.path.getsize(out_path)} bytes)")


def main():
    for v in VARIANTS:
        build_realistic_diver(*v)
    print("ALL 12 REALISTIC DIVER GLBs GENERATED!")


if __name__ == "__main__":
    main()
