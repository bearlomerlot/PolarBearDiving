import bpy
import bmesh
import math
import os
from mathutils import Vector, Matrix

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


def set_smooth(obj, subsurf_levels=1):
    if obj.type == "MESH" and obj.data:
        for poly in obj.data.polygons:
            poly.use_smooth = True
        if subsurf_levels > 0:
            mod = obj.modifiers.new(name="Subsurf", type="SUBSURF")
            mod.levels = subsurf_levels
            mod.render_levels = subsurf_levels


def create_loft_mesh(name, rings, mat, parent, segs=20, cap_start=True, cap_end=True, subsurf=1):
    """
    Creates a smooth, continuous, anatomically sculpted mesh by lofting elliptical/super-elliptical
    cross-sections. Each ring is (cx, cy, cz, rx, rz, tilt_x_rad, pinch_front).
    """
    bm = bmesh.new()
    ring_verts = []
    for (cx, cy, cz, rx, rz, tilt_x, pinch_front) in rings:
        verts = []
        ct, st = math.cos(tilt_x), math.sin(tilt_x)
        for i in range(segs):
            ang = (i / segs) * math.pi * 2.0
            ca, sa = math.cos(ang), math.sin(ang)
            # Subtle anatomical shaping: flatten back slightly, contour chest/sternum/spine
            x_loc = ca * rx
            z_loc = sa * rz
            if sa < 0 and pinch_front != 0.0:
                # Front chest/abs contour (-Z is front)
                z_loc *= 1.0 + pinch_front * (-sa)
            # Apply ring pitch tilt around X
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
    """Creates a smooth curved tube (for hoses, straps, sculpted limbs) along 3D points."""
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


def build_realistic_fin(name, fin_mat, bcd_mat, parent, h_sc):
    """Builds a sculpted open-heel scuba fin with foot pocket, heel strap, side rails & center ribs."""
    # 1. Ergonomic Bootie / Foot Pocket
    pocket_rings = [
        (0.0,  0.04 * h_sc,  0.01, 0.050, 0.052, 0.0, 0.0),
        (0.0, -0.02 * h_sc,  0.00, 0.056, 0.054, 0.0, 0.0),
        (0.0, -0.11 * h_sc, -0.02, 0.058, 0.042, 0.0, 0.0),
        (0.0, -0.17 * h_sc, -0.03, 0.052, 0.024, 0.0, 0.0),
    ]
    create_loft_mesh(f"{name}_Pocket", pocket_rings, bcd_mat, parent, segs=16, subsurf=1)

    # Heel strap
    create_tube_along_points(
        f"{name}_HeelStrap",
        [(-0.056, -0.02 * h_sc, 0.00), (-0.048, 0.055 * h_sc, 0.045), (0.0, 0.072 * h_sc, 0.055), (0.048, 0.055 * h_sc, 0.045), (0.056, -0.02 * h_sc, 0.00)],
        [0.010, 0.011, 0.012, 0.011, 0.010],
        bcd_mat,
        parent,
        segs=8,
        subsurf=1,
    )

    # 2. Tapered Flexible Fin Blade (bmesh sculpted profile with center channel)
    bm = bmesh.new()
    blade_rows = []
    specs = [
        (-0.14 * h_sc, -0.028, 0.056, 0.013),
        (-0.24 * h_sc, -0.024, 0.088, 0.010),
        (-0.38 * h_sc, -0.018, 0.102, 0.008),
        (-0.50 * h_sc, -0.012, 0.098, 0.006),
        (-0.56 * h_sc, -0.008, 0.082, 0.004),
    ]
    for y_pos, z_off, half_w, half_t in specs:
        row_top = []
        row_bot = []
        for ix in range(7):
            u = (ix / 6.0) * 2.0 - 1.0  # -1 .. +1
            x = u * half_w
            # Slight concave V-channel & thicker edges
            arch = (1.0 - u * u) * 0.005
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

    # Cap tip and root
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

    # Raised side rails
    for side in (-1, 1):
        create_tube_along_points(
            f"{name}_Rail_{side}",
            [(side * 0.056, -0.14 * h_sc, -0.025), (side * 0.090, -0.25 * h_sc, -0.022), (side * 0.104, -0.40 * h_sc, -0.016), (side * 0.092, -0.53 * h_sc, -0.010)],
            [0.014, 0.013, 0.011, 0.008],
            bcd_mat,
            parent,
            segs=8,
            subsurf=1,
        )


# 12 realistic variants: (id, gender, height_scale, width_scale, is_drysuit, suit_rgb, fin_rgb)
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
    suit_mat = make_mat("WetsuitMat", suit_rgb, roughness=0.64 if is_drysuit else 0.48)
    fin_mat = make_mat("FinMat", fin_rgb, roughness=0.34)
    bcd_mat = make_mat("BcdMat", (0.04, 0.06, 0.09), roughness=0.68)
    accent_mat = make_mat("GearAccent", (0.12, 0.68, 0.92), roughness=0.32)
    octo_mat = make_mat("OctoMat", (0.98, 0.78, 0.08), roughness=0.35)
    skin_mat = make_mat("SkinMat", (0.85, 0.66, 0.54), roughness=0.55)
    eye_white_mat = make_mat("EyeWhiteMat", (0.95, 0.96, 0.97), roughness=0.18)
    iris_mat = make_mat("IrisMat", (0.16, 0.28, 0.42), roughness=0.12)
    tank_mat = make_mat("TankMat", (0.78, 0.83, 0.88), roughness=0.22, metallic=0.85)
    mask_mat = make_mat("MaskGlassMat", (0.55, 0.92, 0.98), roughness=0.04, metallic=0.08, alpha=0.35)

    root = bpy.data.objects.new("DiverRoot", None)
    bpy.context.collection.objects.link(root)

    bulk = w_sc * (1.10 if is_drysuit else 1.0)
    sh_w = bulk * (1.08 if gender == "male" else 0.88)
    waist_w = bulk * (0.90 if gender == "male" else 0.78)
    hip_w = bulk * (0.94 if gender == "male" else 1.08)

    # 1. Continuous Anatomical Torso -> Neck -> Hooded Cranium Loft
    # Note: +Y is head-forward along swim axis, -Z is chest/face (facing seabed in horizontal trim), +Z is back/tank.
    body_rings = [
        (0.0, -0.27 * h_sc,  0.00, 0.145 * hip_w,   0.095 * bulk, 0.0,  0.05),  # Pelvis base
        (0.0, -0.18 * h_sc,  0.00, 0.165 * hip_w,   0.108 * bulk, 0.0,  0.04),  # Hips
        (0.0, -0.05 * h_sc,  0.00, 0.148 * waist_w, 0.102 * bulk, 0.0,  0.08),  # Waist
        (0.0,  0.10 * h_sc,  0.00, 0.166 * sh_w,    0.114 * bulk, 0.0,  0.10),  # Lower ribcage
        (0.0,  0.24 * h_sc, -0.01, 0.188 * sh_w,    0.122 * bulk, 0.0,  0.14 if gender == "female" else 0.10),  # Chest
        (0.0,  0.34 * h_sc, -0.01, 0.175 * sh_w,    0.105 * bulk, 0.0,  0.04),  # Upper shoulders / trapezius
        (0.0,  0.41 * h_sc, -0.01, 0.072 * bulk,    0.070 * bulk, 0.0,  0.00),  # Neck base
        (0.0,  0.49 * h_sc, -0.01, 0.062 * bulk,    0.064 * bulk, 0.0,  0.00),  # Upper neck
        (0.0,  0.53 * h_sc,  0.00, 0.086,           0.096,        0.05, 0.02),  # Jaw / hood collar
        (0.0,  0.60 * h_sc,  0.00, 0.098,           0.112,        0.0,  0.00),  # Mid cranium
        (0.0,  0.67 * h_sc,  0.01, 0.086,           0.098,       -0.05, 0.00),  # Upper cranium
        (0.0,  0.71 * h_sc,  0.02, 0.036,           0.042,        0.0,  0.00),  # Crown
    ]
    create_loft_mesh("DiverBody", body_rings, suit_mat, root, segs=22, subsurf=1)

    # 2. Sculpted Exposed Face (Nose, Cheeks, Jawline, Eyes, Eyebrows) + Clear Mask + Octopus
    face_rings = [
        (0.0, 0.515 * h_sc, -0.068, 0.052, 0.032, 0.0, 0.15),
        (0.0, 0.560 * h_sc, -0.082, 0.064, 0.036, 0.0, 0.10),
        (0.0, 0.610 * h_sc, -0.084, 0.062, 0.030, 0.0, 0.05),
    ]
    create_loft_mesh("DiverFace", face_rings, skin_mat, root, segs=14, subsurf=1)

    # Proposal 3: Realistic Eyes & Eyebrows visible behind transparent mask lens
    for side in (-1, 1):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=8, radius=0.011, location=(side * 0.028, 0.602 * h_sc, -0.102))
        eyeball = bpy.context.active_object
        eyeball.data.materials.append(eye_white_mat)
        eyeball.parent = root
        bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=6, radius=0.006, location=(side * 0.028, 0.602 * h_sc, -0.109))
        iris = bpy.context.active_object
        iris.data.materials.append(iris_mat)
        iris.parent = root
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(side * 0.028, 0.618 * h_sc, -0.103))
        brow = bpy.context.active_object
        brow.scale = (0.024, 0.005, 0.006)
        brow.rotation_euler = (0.0, 0.0, -side * 0.12)
        brow.data.materials.append(bcd_mat)
        brow.parent = root

    # Dual-lens scuba mask frame + angled lenses + rear strap
    for side in (-1, 1):
        bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.032, depth=0.028, location=(side * 0.036, 0.605 * h_sc, -0.106))
        skirt = bpy.context.active_object
        skirt.scale = (1.15, 0.85, 1.0)
        skirt.rotation_euler = (0.0, side * 0.16, 0.0)
        skirt.data.materials.append(bcd_mat)
        set_smooth(skirt, 1)
        skirt.parent = root

        bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.026, depth=0.014, location=(side * 0.036, 0.605 * h_sc, -0.118))
        lens = bpy.context.active_object
        lens.scale = (1.12, 0.82, 1.0)
        lens.rotation_euler = (0.0, side * 0.16, 0.0)
        lens.data.materials.append(mask_mat)
        lens.parent = root

    # Nose bridge pocket
    bpy.ops.mesh.primitive_cone_add(vertices=10, radius1=0.016, radius2=0.008, depth=0.032, location=(0, 0.585 * h_sc, -0.112))
    nose_p = bpy.context.active_object
    nose_p.rotation_euler = (-0.4, 0, 0)
    nose_p.data.materials.append(bcd_mat)
    nose_p.parent = root

    # Mask strap wrapping around hood
    create_tube_along_points(
        "MaskStrap",
        [(-0.078, 0.605 * h_sc, -0.07), (-0.102, 0.605 * h_sc, 0.0), (-0.072, 0.60 * h_sc, 0.095), (0.0, 0.595 * h_sc, 0.115), (0.072, 0.60 * h_sc, 0.095), (0.102, 0.605 * h_sc, 0.0), (0.078, 0.605 * h_sc, -0.07)],
        [0.011] * 7,
        bcd_mat,
        root,
        segs=8,
        subsurf=1,
    )

    # Regulator 2nd-stage + exhaust tee + curved LP hose over right shoulder to tank valve
    bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.030, depth=0.034, location=(0, 0.525 * h_sc, -0.118))
    reg_body = bpy.context.active_object
    reg_body.data.materials.append(bcd_mat)
    set_smooth(reg_body, 1)
    reg_body.parent = root

    bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.022, depth=0.012, location=(0, 0.525 * h_sc, -0.134))
    reg_purge = bpy.context.active_object
    reg_purge.data.materials.append(accent_mat)
    reg_purge.parent = root

    create_tube_along_points(
        "RegulatorHose",
        [(0.026, 0.525 * h_sc, -0.116), (0.115, 0.46 * h_sc, -0.08), (0.165, 0.39 * h_sc, 0.02), (0.125, 0.42 * h_sc, 0.15 * bulk), (0.04, 0.45 * h_sc, 0.21 * bulk)],
        [0.011, 0.011, 0.011, 0.011, 0.011],
        bcd_mat,
        root,
        segs=8,
        subsurf=1,
    )

    # Proposal 4: Secondary Octopus Regulator (yellow) + SPG Gauge on left hip + Under-chest Torch
    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.026, depth=0.028, location=(-0.14 * sh_w, 0.12 * h_sc, -0.145 * bulk))
    octo = bpy.context.active_object
    octo.data.materials.append(octo_mat)
    octo.parent = root
    create_tube_along_points(
        "OctopusHose",
        [(-0.14 * sh_w, 0.12 * h_sc, -0.14 * bulk), (-0.18 * sh_w, 0.26 * h_sc, -0.04), (-0.12 * sh_w, 0.42 * h_sc, 0.16 * bulk), (-0.03, 0.45 * h_sc, 0.21 * bulk)],
        [0.010] * 4,
        octo_mat,
        root,
        segs=8,
        subsurf=1,
    )
    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.022, depth=0.14, location=(0.08 * sh_w, 0.26 * h_sc, -0.22 * bulk))
    torch_prop = bpy.context.active_object
    torch_prop.rotation_euler = (math.pi / 2, 0, 0)
    torch_prop.data.materials.append(bcd_mat)
    torch_prop.parent = root

    # 3. Backplate/Wing BCD Bladder + Harness Straps + Waist Weight Belt + Corrugated Inflator Hose
    wing_rings = [
        (0.0, -0.14 * h_sc, 0.105 * bulk, 0.155 * sh_w, 0.040 * bulk, 0.0, 0.0),
        (0.0,  0.04 * h_sc, 0.115 * bulk, 0.185 * sh_w, 0.048 * bulk, 0.0, 0.0),
        (0.0,  0.24 * h_sc, 0.110 * bulk, 0.170 * sh_w, 0.042 * bulk, 0.0, 0.0),
        (0.0,  0.34 * h_sc, 0.095 * bulk, 0.110 * sh_w, 0.028 * bulk, 0.0, 0.0),
    ]
    create_loft_mesh("BCD_Wing", wing_rings, bcd_mat, root, segs=18, subsurf=1)

    for side in (-1, 1):
        create_tube_along_points(
            f"HarnessStrap_{side}",
            [(side * 0.10 * sh_w, 0.36 * h_sc, 0.07 * bulk), (side * 0.12 * sh_w, 0.35 * h_sc, -0.07 * bulk), (side * 0.13 * sh_w, 0.18 * h_sc, -0.125 * bulk), (side * 0.14 * sh_w, -0.06 * h_sc, -0.115 * bulk), (side * 0.15 * hip_w, -0.12 * h_sc, 0.05 * bulk)],
            [0.024, 0.024, 0.024, 0.024, 0.024],
            bcd_mat,
            root,
            segs=8,
            subsurf=1,
        )

    # Waist belt & quick-release buckle
    create_tube_along_points(
        "WaistBelt",
        [(0.0, -0.09 * h_sc, -0.118 * bulk), (0.14 * waist_w, -0.09 * h_sc, -0.07 * bulk), (0.16 * waist_w, -0.09 * h_sc, 0.03 * bulk), (0.0, -0.09 * h_sc, 0.11 * bulk), (-0.16 * waist_w, -0.09 * h_sc, 0.03 * bulk), (-0.14 * waist_w, -0.09 * h_sc, -0.07 * bulk), (0.0, -0.09 * h_sc, -0.118 * bulk)],
        [0.022] * 7,
        bcd_mat,
        root,
        segs=8,
        subsurf=1,
    )

    # Corrugated BCD power inflator hose over left shoulder
    create_tube_along_points(
        "CorrugatedInflator",
        [(-0.07, 0.33 * h_sc, 0.12 * bulk), (-0.13 * sh_w, 0.38 * h_sc, 0.02), (-0.15 * sh_w, 0.28 * h_sc, -0.115 * bulk), (-0.12 * sh_w, 0.14 * h_sc, -0.155 * bulk)],
        [0.018, 0.018, 0.018, 0.016],
        bcd_mat,
        root,
        segs=10,
        subsurf=1,
    )

    # 4. Sculpted Scuba Cylinder (AL80/HP100 profile) + Cam Bands + Valve + Handwheel
    tank_z = 0.205 * bulk
    tank_rings = [
        (0.0, -0.22 * h_sc, tank_z, 0.076, 0.076, 0.0, 0.0),
        (0.0, -0.18 * h_sc, tank_z, 0.091, 0.091, 0.0, 0.0),
        (0.0,  0.30 * h_sc, tank_z, 0.091, 0.091, 0.0, 0.0),
        (0.0,  0.39 * h_sc, tank_z, 0.072, 0.072, 0.0, 0.0),
        (0.0,  0.43 * h_sc, tank_z, 0.032, 0.032, 0.0, 0.0),
    ]
    create_loft_mesh("ScubaTank", tank_rings, tank_mat, root, segs=22, subsurf=1)

    for band_y in (-0.02 * h_sc, 0.20 * h_sc):
        bpy.ops.mesh.primitive_cylinder_add(vertices=18, radius=0.095, depth=0.042, location=(0, band_y, tank_z))
        band = bpy.context.active_object
        band.rotation_euler = (math.pi / 2, 0, 0)
        band.data.materials.append(bcd_mat)
        band.parent = root

    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.024, depth=0.07, location=(0, 0.465 * h_sc, tank_z))
    valve = bpy.context.active_object
    valve.rotation_euler = (math.pi / 2, 0, 0)
    valve.data.materials.append(tank_mat)
    valve.parent = root

    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.022, depth=0.016, location=(0.042, 0.47 * h_sc, tank_z))
    knob = bpy.context.active_object
    knob.rotation_euler = (0, math.pi / 2, 0)
    knob.data.materials.append(bcd_mat)
    knob.parent = root

    # 5. Sculpted Arms, Forearms, Wrist Dive Computer & Hands (in relaxed horizontal trim clasp)
    for side in (-1, 1):
        sh_pt = Vector((side * 0.19 * sh_w, 0.30 * h_sc, -0.01))
        el_pt = Vector((side * 0.24 * sh_w, 0.14 * h_sc, -0.11))
        wr_pt = Vector((side * 0.10 * sh_w, 0.23 * h_sc, -0.195))
        hd_pt = Vector((side * 0.05 * sh_w, 0.27 * h_sc, -0.205))
        create_tube_along_points(
            f"Arm_{side}",
            [sh_pt, (sh_pt + el_pt) * 0.5, el_pt, (el_pt + wr_pt) * 0.5, wr_pt],
            [0.062 * bulk, 0.053 * bulk, 0.046 * bulk, 0.042 * bulk, 0.032 * bulk],
            suit_mat,
            root,
            segs=14,
            subsurf=1,
        )
        # Sculpted Hand (palm + thumb)
        hand_mat = bcd_mat if is_drysuit else skin_mat
        create_tube_along_points(
            f"Hand_{side}",
            [wr_pt, hd_pt, hd_pt + Vector((-side * 0.02, 0.045, 0.0))],
            [0.030, 0.032, 0.018],
            hand_mat,
            root,
            segs=10,
            subsurf=1,
        )
        # Wrist dive computer on left forearm
        if side == -1:
            comp_pt = (el_pt + wr_pt) * 0.55 + wr_pt * 0.45
            bpy.ops.mesh.primitive_cube_add(size=1.0, location=comp_pt + Vector((0, 0, -0.035)))
            comp = bpy.context.active_object
            comp.scale = (0.048, 0.056, 0.016)
            comp.data.materials.append(accent_mat)
            set_smooth(comp, 1)
            comp.parent = root

    if is_drysuit:
        bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.026, depth=0.032, location=(0, 0.22 * h_sc, -0.145 * bulk))
        cvalve = bpy.context.active_object
        cvalve.data.materials.append(accent_mat)
        cvalve.parent = root
        bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.020, depth=0.024, location=(-0.22 * sh_w, 0.18 * h_sc, -0.08))
        lvalve = bpy.context.active_object
        lvalve.data.materials.append(bcd_mat)
        lvalve.parent = root

    # 6. Proposal 1: Continuous Skinned-Style Anatomical Legs (Armature + Smooth Knee Deformation)
    arm_data = bpy.data.armatures.new("DiverRigData")
    arm_obj = bpy.data.objects.new("DiverRig", arm_data)
    bpy.context.collection.objects.link(arm_obj)
    arm_obj.parent = root
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")

    knees = {}
    for side_label, s in (("L", -1), ("R", 1)):
        hip_x = s * 0.098 * hip_w
        knee_x = s * 0.108 * hip_w
        knee_y = -0.68 * h_sc
        knee_z = 0.035

        b_thigh = arm_data.edit_bones.new(f"BoneThigh_{side_label}")
        b_thigh.head = (hip_x, -0.23 * h_sc, 0.0)
        b_thigh.tail = (knee_x, knee_y, knee_z)

        b_knee = arm_data.edit_bones.new(f"BoneKnee_{side_label}")
        b_knee.head = (knee_x, knee_y, knee_z)
        b_knee.tail = (knee_x, knee_y - 0.41 * h_sc, knee_z + 0.055)
        b_knee.parent = b_thigh
        b_knee.use_connect = True

    bpy.ops.object.mode_set(mode="OBJECT")

    for side_label, s in (("L", -1), ("R", 1)):
        hip_x = s * 0.098 * hip_w
        knee_x = s * 0.108 * hip_w
        knee_y = -0.68 * h_sc
        knee_z = 0.035

        # Continuous single leg mesh (hip -> thigh -> knee -> calf -> ankle) for seamless SkinnedMesh bending
        leg_rings = [
            (hip_x, -0.23 * h_sc, 0.00, 0.090 * hip_w, 0.088 * bulk, 0.0, 0.0),
            ((hip_x + knee_x) * 0.5, -0.45 * h_sc, 0.015, 0.078 * hip_w, 0.076 * bulk, 0.0, 0.05),
            (knee_x, knee_y + 0.06 * h_sc, knee_z - 0.01, 0.063 * hip_w, 0.063 * bulk, 0.0, 0.0),
            (knee_x, knee_y, knee_z, 0.059 * hip_w, 0.059 * bulk, 0.0, 0.0),
            (knee_x, knee_y - 0.06 * h_sc, knee_z + 0.01, 0.060 * hip_w, 0.061 * bulk, 0.0, 0.0),
            (knee_x, knee_y - 0.18 * h_sc, knee_z + 0.024, 0.062 * hip_w, 0.064 * bulk, 0.0, 0.0),
            (knee_x, knee_y - 0.33 * h_sc, knee_z + 0.045, 0.044 * hip_w, 0.045 * bulk, 0.0, 0.0),
            (knee_x, knee_y - 0.41 * h_sc, knee_z + 0.055, 0.039 * hip_w, 0.041 * bulk, 0.0, 0.0),
        ]
        leg_obj = create_loft_mesh(f"Leg_{side_label}", leg_rings, suit_mat, arm_obj, segs=18, subsurf=1)
        vg_thigh = leg_obj.vertex_groups.new(name=f"BoneThigh_{side_label}")
        vg_knee = leg_obj.vertex_groups.new(name=f"BoneKnee_{side_label}")
        for v in leg_obj.data.vertices:
            dy = v.co.y - knee_y
            # Smooth blend across +-0.09m around knee joint
            w_knee = max(0.0, min(1.0, (0.09 - dy) / 0.18))
            vg_knee.add([v.index], w_knee, "REPLACE")
            vg_thigh.add([v.index], 1.0 - w_knee, "REPLACE")
        arm_mod = leg_obj.modifiers.new(name="Armature", type="ARMATURE")
        arm_mod.object = arm_obj

        # Also keep Knee_L / Knee_R empty pivot for procedural Fin + KneePad sync
        knee = bpy.data.objects.new(f"Knee_{side_label}", None)
        knee.location = (knee_x, knee_y, knee_z)
        bpy.context.collection.objects.link(knee)
        knee.parent = root
        knees[side_label] = knee

        # Sculpted knee pad
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.052, location=(0, -0.01, -0.038 * bulk))
        kpad = bpy.context.active_object
        kpad.scale = (1.05, 1.45, 0.45)
        kpad.data.materials.append(bcd_mat)
        set_smooth(kpad, 1)
        kpad.parent = knee

        ankle_local = (0.0, -0.41 * h_sc, 0.055)
        fin = bpy.data.objects.new(f"Fin_{side_label}", None)
        fin.location = ankle_local
        bpy.context.collection.objects.link(fin)
        fin.parent = knee
        build_realistic_fin(f"Fin_{side_label}", fin_mat, bcd_mat, fin, h_sc)

    # Bake FlutterKick animation clip on both Armature bones and Knee pivots
    bpy.context.scene.frame_start = 1
    bpy.context.scene.frame_end = 24
    for f in (1, 7, 13, 19, 24):
        phase = ((f - 1) / 23.0) * math.pi * 2
        ang_l = math.sin(phase) * 0.36
        ang_r = math.sin(phase + math.pi) * 0.36
        knees["L"].rotation_euler = (ang_l, 0, 0)
        knees["R"].rotation_euler = (ang_r, 0, 0)
        knees["L"].keyframe_insert(data_path="rotation_euler", frame=f)
        knees["R"].keyframe_insert(data_path="rotation_euler", frame=f)
        arm_obj.pose.bones["BoneKnee_L"].rotation_mode = "XYZ"
        arm_obj.pose.bones["BoneKnee_R"].rotation_mode = "XYZ"
        arm_obj.pose.bones["BoneKnee_L"].rotation_euler = (ang_l, 0, 0)
        arm_obj.pose.bones["BoneKnee_R"].rotation_euler = (ang_r, 0, 0)
        arm_obj.pose.bones["BoneKnee_L"].keyframe_insert(data_path="rotation_euler", frame=f)
        arm_obj.pose.bones["BoneKnee_R"].keyframe_insert(data_path="rotation_euler", frame=f)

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
    print("ALL 12 REALISTIC SCULPTED DIVER GLBs GENERATED!")


if __name__ == "__main__":
    main()
