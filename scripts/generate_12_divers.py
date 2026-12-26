import bpy
import bmesh
import math
import os
from mathutils import Vector

OUT_DIR = r"C:\Users\海外営業１\.gemini\antigravity\scratch\scuba-360-sim\src\assets\models\divers"
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, color, roughness=0.55, metallic=0.0, alpha=1.0, emission=None, emission_strength=0.0):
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
        if emission and "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
            bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def set_smooth(obj, subsurf_levels=1):
    if obj.type == "MESH" and obj.data:
        for poly in obj.data.polygons:
            poly.use_smooth = True
        if subsurf_levels > 0:
            mod = obj.modifiers.new(name="Subsurf", type="SUBSURF")
            mod.levels = subsurf_levels
            mod.render_levels = subsurf_levels


def create_loft_mesh(name, rings, mat, parent, segs=24, cap_start=True, cap_end=True, subsurf=1, wrinkle_amp=0.0):
    bm = bmesh.new()
    ring_verts = []
    for r_i, (cx, cy, cz, rx, rz, tilt_x, pinch_front) in enumerate(rings):
        verts = []
        ct, st = math.cos(tilt_x), math.sin(tilt_x)
        for i in range(segs):
            ang = (i / segs) * math.pi * 2.0
            ca, sa = math.cos(ang), math.sin(ang)
            x_loc = ca * rx
            z_loc = sa * rz
            if sa < 0 and pinch_front != 0.0:
                z_loc *= 1.0 + pinch_front * (-sa)
            if wrinkle_amp > 0.0:
                fold = math.sin(ang * 5.0 + r_i * 1.7) * wrinkle_amp
                x_loc *= 1.0 + fold
                z_loc *= 1.0 + fold
            y_rot = -z_loc * st
            z_rot = z_loc * ct
            v = bm.verts.new((cx + x_loc, cy + y_rot, cz + z_rot))
            verts.append(v)
        ring_verts.append(verts)

    for r_idx in range(len(ring_verts) - 1):
        r0 = ring_verts[r_idx]
        r1 = ring_verts[r_idx + 1]
        for i in range(segs):
            ni = (i + 1) % segs
            bm.faces.new((r0[i], r0[ni], r1[ni], r1[i]))

    if cap_start and len(ring_verts) > 0:
        bm.faces.new(list(reversed(ring_verts[0])))
    if cap_end and len(ring_verts) > 0:
        bm.faces.new(ring_verts[-1])

    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    set_smooth(obj, subsurf)
    obj.parent = parent
    return obj


def create_tube_along_points(name, points, radii, mat, parent, segs=12, subsurf=1):
    bm = bmesh.new()
    pts = [Vector(p) for p in points]
    ring_verts = []
    prev_up = Vector((0, 0, 1))

    for idx, p in enumerate(pts):
        if idx == 0:
            tangent = (pts[1] - pts[0]).normalized()
        elif idx == len(pts) - 1:
            tangent = (pts[-1] - pts[-2]).normalized()
        else:
            tangent = (pts[idx + 1] - pts[idx - 1]).normalized()

        if abs(tangent.dot(prev_up)) > 0.94:
            prev_up = Vector((1, 0, 0))
        side = tangent.cross(prev_up).normalized()
        up = side.cross(tangent).normalized()
        prev_up = up

        r = radii[idx]
        verts = []
        for i in range(segs):
            ang = (i / segs) * math.pi * 2.0
            offset = side * (math.cos(ang) * r) + up * (math.sin(ang) * r)
            verts.append(bm.verts.new(p + offset))
        ring_verts.append(verts)

    for r_idx in range(len(ring_verts) - 1):
        r0 = ring_verts[r_idx]
        r1 = ring_verts[r_idx + 1]
        for i in range(segs):
            ni = (i + 1) % segs
            bm.faces.new((r0[i], r0[ni], r1[ni], r1[i]))

    bm.faces.new(list(reversed(ring_verts[0])))
    bm.faces.new(ring_verts[-1])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)

    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    set_smooth(obj, subsurf)
    obj.parent = parent
    return obj


def build_realistic_fin(name, fin_mat, bcd_mat, metal_mat, parent, h_sc):
    # Seamless bootie/foot pocket overlapping ankle
    pocket_rings = [
        (0.0,  0.060 * h_sc,  0.00, 0.043, 0.045, 0.0, 0.0),
        (0.0,  0.010 * h_sc,  0.00, 0.048, 0.050, 0.0, 0.0),
        (0.0, -0.045 * h_sc, -0.01, 0.053, 0.048, 0.0, 0.0),
        (0.0, -0.115 * h_sc, -0.02, 0.055, 0.036, 0.0, 0.0),
        (0.0, -0.170 * h_sc, -0.026, 0.050, 0.020, 0.0, 0.0),
    ]
    create_loft_mesh(f"{name}_Pocket", pocket_rings, bcd_mat, parent, segs=18, subsurf=1)

    # Stainless steel spring heel strap
    create_tube_along_points(
        f"{name}_SpringStrap",
        [(-0.054, -0.02 * h_sc, 0.00), (-0.048, 0.055 * h_sc, 0.045), (0.0, 0.072 * h_sc, 0.055), (0.048, 0.055 * h_sc, 0.045), (0.054, -0.02 * h_sc, 0.00)],
        [0.009, 0.011, 0.012, 0.011, 0.009],
        metal_mat,
        parent,
        segs=8,
        subsurf=1,
    )

    # Tapered split-channel blade
    bm = bmesh.new()
    blade_rows = []
    specs = [
        (-0.14 * h_sc, -0.028, 0.056, 0.013),
        (-0.24 * h_sc, -0.024, 0.088, 0.010),
        (-0.38 * h_sc, -0.018, 0.104, 0.008),
        (-0.50 * h_sc, -0.012, 0.100, 0.006),
        (-0.57 * h_sc, -0.008, 0.084, 0.004),
    ]
    for y_pos, z_off, half_w, half_t in specs:
        row_top = []
        row_bot = []
        for ix in range(7):
            u = (ix / 6.0) * 2.0 - 1.0
            x = u * half_w
            arch = (1.0 - u * u) * 0.006
            edge_thick = half_t * (1.0 + 0.55 * (u * u))
            row_top.append(bm.verts.new((x, y_pos, z_off + edge_thick - arch)))
            row_bot.append(bm.verts.new((x, y_pos, z_off - edge_thick - arch)))
        blade_rows.append((row_top, row_bot))

    for r in range(len(blade_rows) - 1):
        t0, b0 = blade_rows[r]
        t1, b1 = blade_rows[r + 1]
        for ix in range(6):
            bm.faces.new((t0[ix], t0[ix + 1], t1[ix + 1], t1[ix]))
            bm.faces.new((b0[ix + 1], b0[ix], b1[ix], b1[ix + 1]))
        bm.faces.new((b0[0], t0[0], t1[0], b1[0]))
        bm.faces.new((t0[-1], b0[-1], b1[-1], t1[-1]))

    for ix in range(6):
        bm.faces.new((blade_rows[0][1][ix], blade_rows[0][1][ix + 1], blade_rows[0][0][ix + 1], blade_rows[0][0][ix]))
        bm.faces.new((blade_rows[-1][0][ix], blade_rows[-1][0][ix + 1], blade_rows[-1][1][ix + 1], blade_rows[-1][1][ix]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(f"{name}_Blade")
    bm.to_mesh(mesh)
    bm.free()
    blade_obj = bpy.data.objects.new(f"{name}_Blade", mesh)
    bpy.context.collection.objects.link(blade_obj)
    blade_obj.data.materials.append(fin_mat)
    set_smooth(blade_obj, 1)
    blade_obj.parent = parent

    for side in (-1, 1):
        create_tube_along_points(
            f"{name}_Rail_{side}",
            [(side * 0.056, -0.14 * h_sc, -0.025), (side * 0.090, -0.25 * h_sc, -0.022), (side * 0.106, -0.40 * h_sc, -0.016), (side * 0.094, -0.54 * h_sc, -0.010)],
            [0.014, 0.013, 0.011, 0.008],
            bcd_mat,
            parent,
            segs=8,
            subsurf=1,
        )


VARIANTS = [
    ("diver_01", "male",   1.06, 0.94, False, (0.06, 0.10, 0.18), (0.98, 0.80, 0.08)),
    ("diver_02", "female", 0.94, 0.88, False, (0.08, 0.16, 0.28), (0.96, 0.45, 0.65)),
    ("diver_03", "male",   1.00, 1.12, False, (0.12, 0.14, 0.18), (0.22, 0.74, 0.97)),
    ("diver_04", "female", 1.03, 0.95, False, (0.05, 0.20, 0.24), (0.20, 0.83, 0.60)),
    ("diver_05", "male",   0.93, 1.05, False, (0.18, 0.10, 0.14), (0.98, 0.45, 0.10)),
    ("diver_06", "female", 0.91, 1.06, False, (0.12, 0.12, 0.26), (0.66, 0.33, 0.97)),
    ("diver_07", "male",   1.08, 1.02, True,  (0.14, 0.16, 0.20), (0.98, 0.80, 0.08)),
    ("diver_08", "female", 0.96, 0.96, True,  (0.22, 0.12, 0.14), (0.22, 0.74, 0.97)),
    ("diver_09", "male",   1.02, 1.16, True,  (0.08, 0.14, 0.12), (0.98, 0.45, 0.10)),
    ("diver_10", "female", 1.05, 0.91, True,  (0.10, 0.15, 0.24), (0.20, 0.83, 0.60)),
    ("diver_11", "male",   0.94, 0.95, True,  (0.20, 0.18, 0.12), (0.96, 0.45, 0.65)),
    ("diver_12", "female", 0.93, 1.10, True,  (0.16, 0.10, 0.22), (0.98, 0.80, 0.08)),
]


def build_realistic_diver(name, gender, h_sc, w_sc, is_drysuit, suit_rgb, fin_rgb):
    clear_scene()
    suit_mat = make_mat("WetsuitMat", suit_rgb, roughness=0.62 if is_drysuit else 0.46)
    suit_accent_mat = make_mat("SuitAccentMat", (suit_rgb[0] * 1.45 + 0.06, suit_rgb[1] * 1.45 + 0.08, suit_rgb[2] * 1.45 + 0.10), roughness=0.42)
    fin_mat = make_mat("FinMat", fin_rgb, roughness=0.32)
    bcd_mat = make_mat("BcdMat", (0.04, 0.06, 0.09), roughness=0.66)
    accent_mat = make_mat("GearAccent", (0.12, 0.68, 0.92), roughness=0.30)
    octo_mat = make_mat("OctoMat", (0.98, 0.78, 0.08), roughness=0.35)
    skin_mat = make_mat("SkinMat", (0.85, 0.66, 0.54), roughness=0.52)
    hair_mat = make_mat("HairMat", (0.12, 0.09, 0.07), roughness=0.78)
    eye_white_mat = make_mat("EyeWhiteMat", (0.96, 0.97, 0.98), roughness=0.14)
    iris_mat = make_mat("IrisMat", (0.16, 0.28, 0.42), roughness=0.10)
    tank_mat = make_mat("TankMat", (0.78, 0.83, 0.88), roughness=0.22, metallic=0.86)
    metal_mat = make_mat("MetalHardwareMat", (0.82, 0.86, 0.90), roughness=0.20, metallic=0.92)
    comp_screen_mat = make_mat("ComputerScreenMat", (0.08, 0.85, 0.96), roughness=0.12, emission=(0.12, 0.88, 0.98), emission_strength=1.4)
    mask_mat = make_mat("MaskGlassMat", (0.60, 0.94, 0.99), roughness=0.04, metallic=0.05, alpha=0.28)

    root = bpy.data.objects.new("DiverRoot", None)
    bpy.context.collection.objects.link(root)

    bulk = w_sc * (1.10 if is_drysuit else 1.0)
    sh_w = bulk * (1.08 if gender == "male" else 0.88)
    waist_w = bulk * (0.90 if gender == "male" else 0.78)
    hip_w = bulk * (0.94 if gender == "male" else 1.08)

    # Hierarchical Pivots for Breathing, Head Look, Arms & Seamless Knees
    spine = bpy.data.objects.new("Spine", None)
    spine.location = (0, 0.0, 0)
    bpy.context.collection.objects.link(spine)
    spine.parent = root

    # 1. Continuous Anatomical Torso -> Neck -> Cranium with Cloth Folds
    body_rings = [
        (0.0, -0.27 * h_sc,  0.00, 0.146 * hip_w,   0.096 * bulk, 0.0,  0.05),
        (0.0, -0.18 * h_sc,  0.00, 0.166 * hip_w,   0.109 * bulk, 0.0,  0.04),
        (0.0, -0.05 * h_sc,  0.00, 0.148 * waist_w, 0.102 * bulk, 0.0,  0.08),
        (0.0,  0.10 * h_sc,  0.00, 0.168 * sh_w,    0.115 * bulk, 0.0,  0.10),
        (0.0,  0.24 * h_sc, -0.01, 0.190 * sh_w,    0.124 * bulk, 0.0,  0.14 if gender == "female" else 0.10),
        (0.0,  0.34 * h_sc, -0.01, 0.175 * sh_w,    0.105 * bulk, 0.0,  0.04),
        (0.0,  0.41 * h_sc, -0.01, 0.072 * bulk,    0.070 * bulk, 0.0,  0.00),
        (0.0,  0.49 * h_sc, -0.01, 0.062 * bulk,    0.064 * bulk, 0.0,  0.00),
        (0.0,  0.53 * h_sc,  0.00, 0.086,           0.096,        0.05, 0.02),
        (0.0,  0.60 * h_sc,  0.00, 0.098,           0.112,        0.0,  0.00),
        (0.0,  0.67 * h_sc,  0.01, 0.086,           0.098,       -0.05, 0.00),
        (0.0,  0.71 * h_sc,  0.02, 0.036,           0.042,        0.0,  0.00),
    ]
    create_loft_mesh("DiverBody", body_rings, suit_mat, spine, segs=28, subsurf=2, wrinkle_amp=0.014 if is_drysuit else 0.006)

    # Wetsuit contrast shoulder & side panels
    for side in (-1, 1):
        create_tube_along_points(
            f"WetsuitPanel_{side}",
            [(side * 0.16 * sh_w, 0.30 * h_sc, 0.0), (side * 0.18 * sh_w, 0.16 * h_sc, -0.02), (side * 0.15 * waist_w, -0.02 * h_sc, -0.01)],
            [0.042, 0.036, 0.028],
            suit_accent_mat,
            spine,
            segs=10,
            subsurf=1,
        )

    # 2. Head Node: Exposed Face, Nose, Eyes, Eyebrows, Wet Hair Edge, Clear Mask & Regulator Mouth
    head_pivot = bpy.data.objects.new("Head", None)
    head_pivot.location = (0, 0.50 * h_sc, 0)
    bpy.context.collection.objects.link(head_pivot)
    head_pivot.parent = spine

    face_rings = [
        (0.0, 0.015 * h_sc, -0.068, 0.052, 0.032, 0.0, 0.15),
        (0.0, 0.060 * h_sc, -0.082, 0.064, 0.036, 0.0, 0.10),
        (0.0, 0.110 * h_sc, -0.084, 0.062, 0.030, 0.0, 0.05),
    ]
    create_loft_mesh("DiverFace", face_rings, skin_mat, head_pivot, segs=16, subsurf=1)

    # Wet hair fringe / hood edge
    bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=8, radius=0.066, location=(0, 0.145 * h_sc, -0.055))
    hair = bpy.context.active_object
    hair.scale = (1.15, 0.48, 0.72)
    hair.data.materials.append(hair_mat)
    set_smooth(hair, 1)
    hair.parent = head_pivot

    for side in (-1, 1):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=10, radius=0.011, location=(side * 0.028, 0.102 * h_sc, -0.102))
        eyeball = bpy.context.active_object
        eyeball.data.materials.append(eye_white_mat)
        eyeball.parent = head_pivot
        bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=8, radius=0.006, location=(side * 0.028, 0.102 * h_sc, -0.109))
        iris = bpy.context.active_object
        iris.data.materials.append(iris_mat)
        iris.parent = head_pivot
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(side * 0.028, 0.118 * h_sc, -0.103))
        brow = bpy.context.active_object
        brow.scale = (0.024, 0.005, 0.006)
        brow.rotation_euler = (0.0, 0.0, -side * 0.12)
        brow.data.materials.append(hair_mat)
        brow.parent = head_pivot

        # Dual-lens mask frame + crystal-clear glass
        bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.032, depth=0.028, location=(side * 0.036, 0.105 * h_sc, -0.106))
        skirt = bpy.context.active_object
        skirt.scale = (1.15, 0.85, 1.0)
        skirt.rotation_euler = (0.0, side * 0.16, 0.0)
        skirt.data.materials.append(bcd_mat)
        set_smooth(skirt, 1)
        skirt.parent = head_pivot

        bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.026, depth=0.010, location=(side * 0.036, 0.105 * h_sc, -0.118))
        lens = bpy.context.active_object
        lens.scale = (1.12, 0.82, 1.0)
        lens.rotation_euler = (0.0, side * 0.16, 0.0)
        lens.data.materials.append(mask_mat)
        lens.parent = head_pivot

    bpy.ops.mesh.primitive_cone_add(vertices=10, radius1=0.016, radius2=0.008, depth=0.032, location=(0, 0.085 * h_sc, -0.112))
    nose_p = bpy.context.active_object
    nose_p.rotation_euler = (-0.4, 0, 0)
    nose_p.data.materials.append(bcd_mat)
    nose_p.parent = head_pivot

    create_tube_along_points(
        "MaskStrap",
        [(-0.078, 0.105 * h_sc, -0.07), (-0.102, 0.105 * h_sc, 0.0), (-0.072, 0.10 * h_sc, 0.095), (0.0, 0.095 * h_sc, 0.115), (0.072, 0.10 * h_sc, 0.095), (0.102, 0.105 * h_sc, 0.0), (0.078, 0.105 * h_sc, -0.07)],
        [0.011] * 7,
        bcd_mat,
        head_pivot,
        segs=8,
        subsurf=1,
    )

    # Regulator Mouth Emitter Node (for exact bubble spawning)
    reg_mouth = bpy.data.objects.new("RegulatorMouth", None)
    reg_mouth.location = (0, 0.025 * h_sc, -0.125)
    bpy.context.collection.objects.link(reg_mouth)
    reg_mouth.parent = head_pivot

    bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.030, depth=0.034, location=(0, 0, 0.006))
    reg_body = bpy.context.active_object
    reg_body.data.materials.append(bcd_mat)
    set_smooth(reg_body, 1)
    reg_body.parent = reg_mouth

    bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.022, depth=0.012, location=(0, 0, -0.010))
    reg_purge = bpy.context.active_object
    reg_purge.data.materials.append(accent_mat)
    reg_purge.parent = reg_mouth

    create_tube_along_points(
        "RegulatorHose",
        [(0.026, 0.525 * h_sc, -0.116), (0.115, 0.46 * h_sc, -0.08), (0.165, 0.39 * h_sc, 0.02), (0.125, 0.42 * h_sc, 0.15 * bulk), (0.04, 0.45 * h_sc, 0.21 * bulk)],
        [0.011] * 5,
        bcd_mat,
        spine,
        segs=8,
        subsurf=1,
    )

    # Octopus + Hanging SPG Pressure Gauge + D-Rings
    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.026, depth=0.028, location=(-0.14 * sh_w, 0.12 * h_sc, -0.145 * bulk))
    octo = bpy.context.active_object
    octo.data.materials.append(octo_mat)
    octo.parent = spine
    create_tube_along_points(
        "OctopusHose",
        [(-0.14 * sh_w, 0.12 * h_sc, -0.14 * bulk), (-0.18 * sh_w, 0.26 * h_sc, -0.04), (-0.12 * sh_w, 0.42 * h_sc, 0.16 * bulk), (-0.03, 0.45 * h_sc, 0.21 * bulk)],
        [0.010] * 4,
        octo_mat,
        spine,
        segs=8,
        subsurf=1,
    )
    create_tube_along_points(
        "SPG_Hose",
        [(-0.05, 0.45 * h_sc, 0.21 * bulk), (-0.16 * sh_w, 0.28 * h_sc, 0.10), (-0.19 * hip_w, 0.04 * h_sc, -0.02), (-0.16 * hip_w, -0.12 * h_sc, -0.08)],
        [0.009] * 4,
        bcd_mat,
        spine,
        segs=8,
        subsurf=1,
    )
    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.026, depth=0.020, location=(-0.16 * hip_w, -0.13 * h_sc, -0.085))
    spg_dial = bpy.context.active_object
    spg_dial.data.materials.append(metal_mat)
    spg_dial.parent = spine

    # 3. Backplate/Wing BCD + Harness + Stainless D-Rings + Waist Weight Belt
    wing_rings = [
        (0.0, -0.14 * h_sc, 0.105 * bulk, 0.155 * sh_w, 0.040 * bulk, 0.0, 0.0),
        (0.0,  0.04 * h_sc, 0.115 * bulk, 0.185 * sh_w, 0.048 * bulk, 0.0, 0.0),
        (0.0,  0.24 * h_sc, 0.110 * bulk, 0.170 * sh_w, 0.042 * bulk, 0.0, 0.0),
        (0.0,  0.34 * h_sc, 0.095 * bulk, 0.110 * sh_w, 0.028 * bulk, 0.0, 0.0),
    ]
    create_loft_mesh("BCD_Wing", wing_rings, bcd_mat, spine, segs=18, subsurf=1)

    for side in (-1, 1):
        create_tube_along_points(
            f"HarnessStrap_{side}",
            [(side * 0.10 * sh_w, 0.36 * h_sc, 0.07 * bulk), (side * 0.12 * sh_w, 0.35 * h_sc, -0.07 * bulk), (side * 0.13 * sh_w, 0.18 * h_sc, -0.125 * bulk), (side * 0.14 * sh_w, -0.06 * h_sc, -0.115 * bulk), (side * 0.15 * hip_w, -0.12 * h_sc, 0.05 * bulk)],
            [0.024] * 5,
            bcd_mat,
            spine,
            segs=8,
            subsurf=1,
        )
        # Stainless D-Ring on chest strap
        bpy.ops.mesh.primitive_torus_add(major_radius=0.018, minor_radius=0.004, location=(side * 0.13 * sh_w, 0.22 * h_sc, -0.135 * bulk))
        dring = bpy.context.active_object
        dring.data.materials.append(metal_mat)
        dring.parent = spine

    create_tube_along_points(
        "WaistBelt",
        [(0.0, -0.09 * h_sc, -0.118 * bulk), (0.14 * waist_w, -0.09 * h_sc, -0.07 * bulk), (0.16 * waist_w, -0.09 * h_sc, 0.03 * bulk), (0.0, -0.09 * h_sc, 0.11 * bulk), (-0.16 * waist_w, -0.09 * h_sc, 0.03 * bulk), (-0.14 * waist_w, -0.09 * h_sc, -0.07 * bulk), (0.0, -0.09 * h_sc, -0.118 * bulk)],
        [0.022] * 7,
        bcd_mat,
        spine,
        segs=8,
        subsurf=1,
    )
    create_tube_along_points(
        "CorrugatedInflator",
        [(-0.07, 0.33 * h_sc, 0.12 * bulk), (-0.13 * sh_w, 0.38 * h_sc, 0.02), (-0.15 * sh_w, 0.28 * h_sc, -0.115 * bulk), (-0.12 * sh_w, 0.14 * h_sc, -0.155 * bulk)],
        [0.018, 0.018, 0.018, 0.016],
        bcd_mat,
        spine,
        segs=10,
        subsurf=1,
    )

    # 4. Scuba Cylinder + Cam Bands + DIN Valve + Handwheel
    tank_z = 0.205 * bulk
    tank_rings = [
        (0.0, -0.22 * h_sc, tank_z, 0.076, 0.076, 0.0, 0.0),
        (0.0, -0.18 * h_sc, tank_z, 0.091, 0.091, 0.0, 0.0),
        (0.0,  0.30 * h_sc, tank_z, 0.091, 0.091, 0.0, 0.0),
        (0.0,  0.39 * h_sc, tank_z, 0.072, 0.072, 0.0, 0.0),
        (0.0,  0.43 * h_sc, tank_z, 0.032, 0.032, 0.0, 0.0),
    ]
    create_loft_mesh("ScubaTank", tank_rings, tank_mat, spine, segs=22, subsurf=1)

    for band_y in (-0.02 * h_sc, 0.20 * h_sc):
        bpy.ops.mesh.primitive_cylinder_add(vertices=18, radius=0.095, depth=0.042, location=(0, band_y, tank_z))
        band = bpy.context.active_object
        band.rotation_euler = (math.pi / 2, 0, 0)
        band.data.materials.append(bcd_mat)
        band.parent = spine

    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.024, depth=0.07, location=(0, 0.465 * h_sc, tank_z))
    valve = bpy.context.active_object
    valve.rotation_euler = (math.pi / 2, 0, 0)
    valve.data.materials.append(metal_mat)
    valve.parent = spine

    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.022, depth=0.016, location=(0.042, 0.47 * h_sc, tank_z))
    knob = bpy.context.active_object
    knob.rotation_euler = (0, math.pi / 2, 0)
    knob.data.materials.append(bcd_mat)
    knob.parent = spine

    # 5. Articulated Arms (Arm_L / Arm_R Pivots) + Glowing Wrist Dive Computer
    for side_label, side in (("L", -1), ("R", 1)):
        sh_pt = Vector((side * 0.19 * sh_w, 0.30 * h_sc, -0.01))
        arm_pivot = bpy.data.objects.new(f"Arm_{side_label}", None)
        arm_pivot.location = sh_pt
        bpy.context.collection.objects.link(arm_pivot)
        arm_pivot.parent = spine

        el_local = Vector((side * 0.05 * sh_w, -0.16 * h_sc, -0.10))
        wr_local = Vector((-side * 0.09 * sh_w, -0.07 * h_sc, -0.185))
        hd_local = Vector((-side * 0.14 * sh_w, -0.03 * h_sc, -0.195))
        create_tube_along_points(
            f"ArmMesh_{side_label}",
            [Vector((0, 0, 0)), el_local * 0.5, el_local, (el_local + wr_local) * 0.5, wr_local],
            [0.062 * bulk, 0.053 * bulk, 0.046 * bulk, 0.042 * bulk, 0.032 * bulk],
            suit_mat,
            arm_pivot,
            segs=14,
            subsurf=1,
        )
        hand_mat = bcd_mat if is_drysuit else skin_mat
        create_tube_along_points(
            f"Hand_{side_label}",
            [wr_local, hd_local, hd_local + Vector((-side * 0.02, 0.045, 0.0))],
            [0.030, 0.032, 0.018],
            hand_mat,
            arm_pivot,
            segs=10,
            subsurf=1,
        )
        if side == -1:
            comp_pt = (el_local + wr_local) * 0.55 + wr_local * 0.45
            bpy.ops.mesh.primitive_cube_add(size=1.0, location=comp_pt + Vector((0, 0, -0.034)))
            comp = bpy.context.active_object
            comp.scale = (0.048, 0.056, 0.016)
            comp.data.materials.append(bcd_mat)
            set_smooth(comp, 1)
            comp.parent = arm_pivot
            bpy.ops.mesh.primitive_cube_add(size=1.0, location=comp_pt + Vector((0, 0, -0.043)))
            scr = bpy.context.active_object
            scr.scale = (0.036, 0.044, 0.004)
            scr.data.materials.append(comp_screen_mat)
            scr.parent = arm_pivot

    if is_drysuit:
        bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.026, depth=0.032, location=(0, 0.22 * h_sc, -0.145 * bulk))
        cvalve = bpy.context.active_object
        cvalve.data.materials.append(accent_mat)
        cvalve.parent = spine
        bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.020, depth=0.024, location=(-0.22 * sh_w, 0.18 * h_sc, -0.08))
        lvalve = bpy.context.active_object
        lvalve.data.materials.append(bcd_mat)
        lvalve.parent = spine

    # 6. Seamless Articulated Anatomical Legs (Overlapping Knee Ball-Joint -> Calf -> Spring-Strap Fin)
    for side_label, s in (("L", -1), ("R", 1)):
        hip_x = s * 0.098 * hip_w
        knee_x = s * 0.106 * hip_w
        knee_y = -0.68 * h_sc
        knee_z = 0.028

        thigh_rings = [
            (hip_x, -0.20 * h_sc, 0.00, 0.094 * hip_w, 0.092 * bulk, 0.0, 0.0),
            ((hip_x + knee_x) * 0.5, -0.44 * h_sc, 0.012, 0.079 * hip_w, 0.078 * bulk, 0.0, 0.05),
            (knee_x, knee_y + 0.05 * h_sc, knee_z - 0.004, 0.064 * hip_w, 0.064 * bulk, 0.0, 0.0),
            (knee_x, knee_y - 0.02 * h_sc, knee_z, 0.056 * hip_w, 0.056 * bulk, 0.0, 0.0),
        ]
        create_loft_mesh(f"Thigh_{side_label}", thigh_rings, suit_mat, root, segs=24, subsurf=2)

        knee = bpy.data.objects.new(f"Knee_{side_label}", None)
        knee.location = (knee_x, knee_y, knee_z)
        bpy.context.collection.objects.link(knee)
        knee.parent = root

        bpy.ops.mesh.primitive_uv_sphere_add(segments=18, ring_count=14, radius=0.061 * hip_w, location=(0, 0, 0))
        kcap = bpy.context.active_object
        kcap.scale = (1.0, 1.08, bulk / max(0.01, hip_w))
        kcap.data.materials.append(suit_mat)
        set_smooth(kcap, 1)
        kcap.parent = knee

        bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=10, radius=0.048, location=(0, -0.02, -0.042 * bulk))
        kpad = bpy.context.active_object
        kpad.scale = (1.02, 1.45, 0.38)
        kpad.data.materials.append(bcd_mat)
        set_smooth(kpad, 1)
        kpad.parent = knee

        ankle_local = (0.0, -0.40 * h_sc, 0.032)
        calf_rings = [
            (0.0,  0.03 * h_sc, -0.004, 0.058 * hip_w, 0.058 * bulk, 0.0, 0.0),
            (0.0, -0.03 * h_sc,  0.004, 0.061 * hip_w, 0.062 * bulk, 0.0, 0.0),
            (0.0, -0.16 * h_sc,  0.016, 0.064 * hip_w, 0.066 * bulk, 0.0, 0.0),
            (0.0, -0.31 * h_sc,  0.026, 0.045 * hip_w, 0.046 * bulk, 0.0, 0.0),
            (0.0, -0.41 * h_sc,  0.032, 0.042 * hip_w, 0.043 * bulk, 0.0, 0.0),
        ]
        create_loft_mesh(f"Calf_{side_label}", calf_rings, suit_mat, knee, segs=24, subsurf=2)

        fin = bpy.data.objects.new(f"Fin_{side_label}", None)
        fin.location = ankle_local
        bpy.context.collection.objects.link(fin)
        fin.parent = knee
        build_realistic_fin(f"Fin_{side_label}", fin_mat, bcd_mat, metal_mat, fin, h_sc)

    out_path = os.path.join(OUT_DIR, f"{name}.glb")
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        export_apply=True,
        export_animations=False,
    )
    print(f"Exported realistic {name}.glb ({os.path.getsize(out_path)} bytes)")


def main():
    for v in VARIANTS:
        build_realistic_diver(*v)
    print("ALL 12 ULTRA-DETAILED DIVER GLBs GENERATED!")


if __name__ == "__main__":
    main()
