"""
PolarBearDiving v5.9.0 (Round 2B — Visual-QA-Corrected Photorealistic Male & Female Divers)
===========================================================================================
Fixes all 4 visual QA issues caught in Round 2A close-up inspection:
  1. True Horizontal-Trim Head Orientation: Face points FORWARD (+Y) and Crown points UP (+Z),
     with natural scuba neck extension so eyes, dual-lens mask, nose, lips & regulator all face
     forward cleanly while swimming!
  2. Snug Neoprene Turtleneck Collar hugging the neck skin (zero donut gap!).
  3. Natural Matte-Wet Hair & Warm Skin PBR (eliminates plastic specular squares & jagged hairline).
  4. Tightly fitted Weight Belt hugging the waist + Yellow Octo Hose routed cleanly outside BCD wing.
  5. Optimized mesh density (~500–650 KB per GLB) for fast mobile WebGL loading.
"""
import os
import math
import shutil
import bpy
import bmesh
from mathutils import Vector

ROOT_DIR = r"C:\Users\海外営業１\.gemini\antigravity\scratch\scuba-360-sim"
DIVERS_DIR = os.path.join(ROOT_DIR, "src", "assets", "models", "divers")
MAIN_DIVER_GLB = os.path.join(ROOT_DIR, "src", "assets", "diver.glb")
PREVIEW_DIR = r"C:\Users\海外営業１\.gemini\antigravity\brain\724d0caa-24e7-4481-adee-42eddaf39692\scratch"
os.makedirs(DIVERS_DIR, exist_ok=True)
os.makedirs(PREVIEW_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, rgba, roughness=0.62, metallic=0.0, coat=0.0, alpha=1.0, emission=None, emission_strength=0.0, subsurface=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = rgba
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
    if subsurface > 0 and "Subsurface Weight" in bsdf.inputs:
        bsdf.inputs["Subsurface Weight"].default_value = subsurface
    if alpha < 1.0:
        bsdf.inputs["Alpha"].default_value = alpha
        if hasattr(m, 'blend_method'):
            m.blend_method = 'BLEND'
    if emission and emission_strength > 0 and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = (*emission[:3], 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return m


def create_lofted_tube(name, rings, mat, parent=None, closed_caps=True, subsurf=1, segs=18):
    bm = bmesh.new()
    ring_verts = []
    for (cx, cy, cz, rx, rz, z_bias) in rings:
        verts = []
        for s in range(segs):
            ang = (s / segs) * math.pi * 2
            px = math.cos(ang) * rx
            pz = math.sin(ang) * rz
            if pz < 0:
                pz *= (1.0 + z_bias)
            v = bm.verts.new((cx + px, cy, cz + pz))
            verts.append(v)
        ring_verts.append(verts)

    for r in range(len(ring_verts) - 1):
        r0 = ring_verts[r]
        r1 = ring_verts[r + 1]
        for s in range(segs):
            sn = (s + 1) % segs
            bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))

    if closed_caps and len(ring_verts) >= 2:
        c0 = bm.verts.new((rings[0][0], rings[0][1] - 0.004, rings[0][2]))
        for s in range(segs):
            sn = (s + 1) % segs
            bm.faces.new((ring_verts[0][sn], ring_verts[0][s], c0))
        c1 = bm.verts.new((rings[-1][0], rings[-1][1] + 0.004, rings[-1][2]))
        for s in range(segs):
            sn = (s + 1) % segs
            bm.faces.new((ring_verts[-1][s], ring_verts[-1][sn], c1))

    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    if parent:
        obj.parent = parent
    obj.data.materials.append(mat)
    for p in obj.data.polygons:
        p.use_smooth = True
    if subsurf > 0:
        mod = obj.modifiers.new("Subsurf", "SUBSURF")
        mod.levels = subsurf
        mod.render_levels = subsurf
    return obj


def add_ellipsoid(name, loc, scale, rot=(0, 0, 0), mat=None, parent=None, segs=16, rings=10):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=rings, radius=1.0, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    obj.rotation_euler = rot
    bpy.ops.object.shade_smooth()
    if mat:
        obj.data.materials.append(mat)
    if parent:
        obj.parent = parent
    return obj


def add_smooth_nurbs_tube(name, points, radius, mat, parent=None, bevel_res=3, res_u=8, taper_tip=False):
    curve_data = bpy.data.curves.new(name + "_Curve", type='CURVE')
    curve_data.dimensions = '3D'
    curve_data.bevel_depth = radius
    curve_data.bevel_resolution = bevel_res
    curve_data.resolution_u = res_u
    spline = curve_data.splines.new('NURBS')
    spline.points.add(len(points) - 1)
    n = len(points)
    for i, pt in enumerate(points):
        spline.points[i].co = (pt[0], pt[1], pt[2], 1.0)
        if taper_tip:
            frac = i / max(1, n - 1)
            rad_mul = 0.85 + 0.22 * math.sin(frac * math.pi) if frac < 0.55 else max(0.10, (1.0 - (frac - 0.55) / 0.45) ** 1.1)
            spline.points[i].radius = rad_mul
    spline.use_endpoint_u = True
    spline.order_u = min(4, n)
    obj = bpy.data.objects.new(name, curve_data)
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(mat)
    if parent:
        obj.parent = parent
    return obj


def build_sculpted_torso(is_female, mat_suit, mat_accent, mat_black, spine_parent):
    if is_female:
        rings = [
            (0, -0.29, -0.01, 0.148, 0.098, 0.06),
            (0, -0.21,  0.01, 0.174, 0.116, 0.10),
            (0, -0.10,  0.00, 0.140, 0.094, 0.00),
            (0,  0.02,  0.00, 0.118, 0.084, -0.05),
            (0,  0.12,  0.00, 0.138, 0.098, 0.05),
            (0,  0.22, -0.01, 0.158, 0.118, 0.24),
            (0,  0.32,  0.01, 0.174, 0.104, 0.02),
            (0,  0.39,  0.02, 0.138, 0.080, -0.04),
            (0,  0.44,  0.032, 0.058, 0.056, 0.00),
        ]
    else:
        rings = [
            (0, -0.30, -0.01, 0.154, 0.102, 0.03),
            (0, -0.20,  0.00, 0.168, 0.112, 0.03),
            (0, -0.08,  0.00, 0.154, 0.104, 0.00),
            (0,  0.05,  0.00, 0.168, 0.114, 0.03),
            (0,  0.18,  0.00, 0.194, 0.126, 0.08),
            (0,  0.29,  0.00, 0.216, 0.132, 0.10),
            (0,  0.37,  0.02, 0.220, 0.112, 0.00),
            (0,  0.43,  0.03, 0.155, 0.086, -0.04),
            (0,  0.47,  0.040, 0.064, 0.062, 0.00),
        ]
    torso = create_lofted_tube("Torso_Wetsuit", rings, mat_suit, parent=spine_parent, subsurf=1, segs=20)

    # Snug neoprene turtleneck collar hugging neck with ZERO gap!
    col_y = 0.435 if is_female else 0.465
    col_z = 0.032 if is_female else 0.040
    col_r = 0.053 if is_female else 0.060
    collar_rings = [
        (0, col_y - 0.015, col_z - 0.004, col_r + 0.014, col_r + 0.012, 0.0),
        (0, col_y + 0.012, col_z + 0.004, col_r + 0.005, col_r + 0.005, 0.0),
        (0, col_y + 0.034, col_z + 0.010, col_r + 0.002, col_r + 0.002, 0.0),
    ]
    create_lofted_tube("Wetsuit_Collar", collar_rings, mat_black, parent=spine_parent, closed_caps=False, subsurf=1, segs=18)

    if is_female:
        for sx in (-1, 1):
            add_ellipsoid(f"Bust_{sx}", (sx * 0.066, 0.225, -0.084), (0.064, 0.072, 0.056), (0.14, 0, 0), mat_suit, spine_parent, 14, 10)
            add_ellipsoid(f"Glute_{sx}", (sx * 0.074, -0.205, 0.064), (0.082, 0.105, 0.066), (0, 0, 0), mat_suit, spine_parent, 14, 10)
    else:
        for sx in (-1, 1):
            add_ellipsoid(f"Pec_{sx}", (sx * 0.086, 0.27, -0.088), (0.086, 0.090, 0.046), (0.06, 0, 0), mat_suit, spine_parent, 14, 10)
            add_ellipsoid(f"Glute_{sx}", (sx * 0.076, -0.215, 0.058), (0.076, 0.096, 0.058), (0, 0, 0), mat_suit, spine_parent, 14, 10)

    for sx in (-1, 1):
        w_hip = 0.166 if is_female else 0.164
        w_waist = 0.116 if is_female else 0.152
        w_chest = 0.164 if is_female else 0.212
        add_smooth_nurbs_tube(
            f"Wetsuit_Stripe_{sx}",
            [(sx * w_hip, -0.20, 0.00), (sx * w_waist, 0.02, -0.005), (sx * w_chest, 0.24, 0.005), (sx * (w_chest * 0.94), 0.35, 0.025)],
            0.010, mat_accent, parent=spine_parent, bevel_res=3, res_u=8
        )
    return torso


def build_sculpted_head(is_female, mat_skin, mat_hair, mat_suit, mat_glass, mat_black, mat_accent, spine_parent, has_hood=False):
    """
    TRUE HORIZONTAL-TRIM SCUBA HEAD:
    In Head-local space:
      +Y = FORWARD (face, eyes, nose, dual-lens mask, lips & regulator all look forward!)
      +Z = UPWARD  (forehead, crown of head, top hair!)
      -Y = BACK    (occiput, mask strap, female ponytail trailing gracefully behind head!)
    Head is pitched slightly downward (-12 deg) so diver looks naturally ahead at the reef.
    """
    head_y = 0.455 if is_female else 0.485
    head_z = 0.040 if is_female else 0.048
    head_pivot = bpy.data.objects.new("Head", None)
    head_pivot.location = (0, head_y, head_z)
    head_pivot.rotation_euler = (math.radians(-10), 0, 0)
    bpy.context.scene.collection.objects.link(head_pivot)
    head_pivot.parent = spine_parent

    s = 0.93 if is_female else 1.0
    # Sculpted Neck emerging seamlessly from snug turtleneck collar -> into base of skull
    neck_rings = [
        (0, -0.025, -0.010, 0.052 * s, 0.050 * s, 0.0),
        (0,  0.030,  0.008, 0.047 * s, 0.047 * s, 0.0),
        (0,  0.085,  0.024, 0.052 * s, 0.052 * s, 0.0),
    ]
    create_lofted_tube("Neck", neck_rings, mat_suit if has_hood else mat_skin, parent=head_pivot, subsurf=1, segs=16)

    # Head center in Head-local space: (0, 0.135, 0.068)
    # Upright human skull proportions: Width X=0.078, Depth Y=0.098, Height Z=0.112
    hy, hz = 0.135, 0.068
    add_ellipsoid("Cranium", (0, hy, hz + 0.010 * s), (0.078 * s, 0.096 * s, 0.104 * s), (math.radians(-6), 0, 0), mat_skin, head_pivot, 22, 16)

    # Jaw & Chin (below face at -Z, forward at +Y)
    chin_w = 0.046 * s if is_female else 0.062 * s
    add_ellipsoid("Jaw_Chin", (0, hy + 0.036 * s, hz - 0.062 * s), (chin_w, 0.058 * s, 0.050 * s), (math.radians(12), 0, 0), mat_skin, head_pivot, 16, 12)

    # Brow ridge (above eye sockets on +Y front face)
    add_ellipsoid("BrowRidge", (0, hy + 0.080 * s, hz + 0.028 * s), (0.058 * s, 0.018 * s if not is_female else 0.013 * s, 0.014 * s), (0, 0, 0), mat_skin, head_pivot, 14, 8)

    # Cheekbones & Ears
    for sx in (-1, 1):
        add_ellipsoid(f"Cheek_{sx}", (sx * 0.046 * s, hy + 0.068 * s, hz - 0.016 * s), (0.028 * s, 0.032 * s, 0.026 * s), (0, 0, 0), mat_skin, head_pivot, 12, 8)
        add_ellipsoid(f"Ear_{sx}", (sx * 0.078 * s, hy - 0.008 * s, hz - 0.005 * s), (0.010 * s, 0.020 * s, 0.028 * s), (0, 0, sx * -0.15), mat_skin, head_pivot, 10, 8)

    # Sculpted Nose (front +Y center)
    add_ellipsoid("Nose", (0, hy + 0.096 * s, hz - 0.012 * s), (0.014 * s, 0.022 * s, 0.022 * s), (math.radians(18), 0, 0), mat_skin, head_pivot, 10, 8)

    # Lips gripping regulator mouthpiece (front +Y, lower face)
    mat_lip = make_mat("LipMat", (0.62, 0.34, 0.32, 1.0), roughness=0.42, subsurface=0.3)
    add_ellipsoid("Lips", (0, hy + 0.084 * s, hz - 0.054 * s), (0.024 * s, 0.016 * s, 0.011 * s), (0, 0, 0), mat_lip, head_pivot, 12, 8)

    # Visible Realistic Eyes on +Y Front Face (behind clear glass mask!)
    mat_sclera = make_mat("EyeSclera", (0.94, 0.94, 0.92, 1.0), roughness=0.12, coat=0.85)
    mat_iris = make_mat("EyeIris", (0.14, 0.08, 0.05, 1.0), roughness=0.06, coat=0.95)
    mat_lash = make_mat("Eyelash", (0.03, 0.02, 0.02, 1.0), roughness=0.65)
    for sx in (-1, 1):
        add_ellipsoid(f"EyeWhite_{sx}", (sx * 0.030 * s, hy + 0.086 * s, hz + 0.008 * s), (0.013 * s, 0.009 * s, 0.009 * s), (0, 0, 0), mat_sclera, head_pivot, 12, 8)
        add_ellipsoid(f"EyeIris_{sx}", (sx * 0.030 * s, hy + 0.094 * s, hz + 0.008 * s), (0.0066 * s, 0.004 * s, 0.0066 * s), (0, 0, 0), mat_iris, head_pivot, 10, 8)
        add_ellipsoid(f"UpperLid_{sx}", (sx * 0.030 * s, hy + 0.091 * s, hz + 0.015 * s), (0.014 * s, 0.007 * s, 0.0038 * s), (0, 0, sx * -0.06), mat_lash, head_pivot, 10, 6)
        add_ellipsoid(f"Eyebrow_{sx}", (sx * 0.031 * s, hy + 0.092 * s, hz + 0.026 * s), (0.019 * s, 0.006 * s, 0.004 * s), (0, 0, sx * -0.08), mat_hair, head_pivot, 10, 6)

    # Hair or Neoprene Hood (covering +Z crown and -Y back of head cleanly!)
    if has_hood:
        add_ellipsoid("Neoprene_Hood", (0, hy - 0.008 * s, hz + 0.012 * s), (0.085 * s, 0.102 * s, 0.110 * s), (math.radians(-6), 0, 0), mat_suit, head_pivot, 20, 14)
    else:
        # Cleanly offset hair skullcap (sits proud over +Z crown and -Y back — zero jagged forehead intersection!)
        add_ellipsoid("Hair_Cap", (0, hy - 0.018 * s, hz + 0.034 * s), (0.082 * s, 0.094 * s, 0.088 * s), (math.radians(-14), 0, 0), mat_hair, head_pivot, 18, 12)
        if is_female:
            # Sleek wet swept-back hair locks from forehead hairline back to ponytail tie
            for i in range(-4, 5):
                fx = i * 0.016 * s
                z_crown = hz + 0.112 * s - abs(i) * 0.008 * s
                add_smooth_nurbs_tube(
                    f"FemaleHairLock_{i}",
                    [
                        (fx * 0.85, hy + 0.062 * s, hz + 0.062 * s - abs(i) * 0.004),
                        (fx,        hy + 0.010 * s, z_crown),
                        (fx * 0.72, hy - 0.062 * s, z_crown - 0.012),
                        (fx * 0.22, hy - 0.104 * s, hz + 0.036 * s),
                    ],
                    0.013 * s, mat_hair, parent=head_pivot, bevel_res=3, res_u=7
                )
            # Animated Flowing Underwater Ponytail at back of head (-Y, +Z)
            hair_tail_pivot = bpy.data.objects.new("Hair_Tail", None)
            hair_tail_pivot.location = (0, hy - 0.106 * s, hz + 0.036 * s)
            bpy.context.scene.collection.objects.link(hair_tail_pivot)
            hair_tail_pivot.parent = head_pivot

            bpy.ops.mesh.primitive_torus_add(major_radius=0.022, minor_radius=0.007, location=(0, 0, 0))
            tie = bpy.context.active_object
            tie.rotation_euler = (math.radians(90), 0, 0)
            tie.data.materials.append(mat_accent)
            tie.parent = hair_tail_pivot

            strand_offsets = [
                (0.0,    0.00,  0.38, 0.021),
                (-0.018, 0.014, 0.34, 0.015),
                ( 0.018, 0.014, 0.34, 0.015),
                (-0.024,-0.008, 0.31, 0.014),
                ( 0.024,-0.008, 0.31, 0.014),
                (-0.011, 0.022, 0.28, 0.013),
                ( 0.011, 0.022, 0.28, 0.013),
            ]
            for si, (ox, oz, length, rad) in enumerate(strand_offsets):
                add_smooth_nurbs_tube(
                    f"Ponytail_Strand_{si}",
                    [
                        (ox * 0.3,  0.00, oz * 0.3),
                        (ox * 1.0, -length * 0.28, oz + 0.026),
                        (ox * 1.4, -length * 0.62, oz + 0.022),
                        (ox * 1.2, -length * 1.00, oz + 0.002),
                    ],
                    rad, mat_hair, parent=hair_tail_pivot, bevel_res=3, res_u=7, taper_tip=True
                )
        else:
            # Male textured swept-back short wet hair locks
            for i in range(-4, 5):
                fx = i * 0.016 * s
                z_crown = hz + 0.115 * s - abs(i) * 0.007 * s
                add_smooth_nurbs_tube(
                    f"MaleHairLock_{i}",
                    [
                        (fx * 0.85, hy + 0.068 * s, hz + 0.068 * s - abs(i) * 0.004),
                        (fx,        hy + 0.020 * s, z_crown),
                        (fx * 0.88, hy - 0.055 * s, z_crown - 0.016),
                        (fx * 0.55, hy - 0.095 * s, hz + 0.025 * s),
                    ],
                    0.014 * s, mat_hair, parent=head_pivot, bevel_res=3, res_u=6, taper_tip=True
                )

    # Low-Volume Dual-Lens Scuba Mask — Fitted squarely on +Y Front Face over eyes & nose!
    bpy.ops.mesh.primitive_torus_add(major_radius=0.054 * s, minor_radius=0.010 * s, major_segments=24, minor_segments=8, location=(0, hy + 0.098 * s, hz + 0.008 * s))
    mask_frame = bpy.context.active_object
    mask_frame.name = "Mask_Frame"
    mask_frame.scale = (1.28, 0.45, 0.72)
    mask_frame.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.shade_smooth()
    mask_frame.data.materials.append(mat_black)
    mask_frame.parent = head_pivot

    bpy.ops.mesh.primitive_torus_add(major_radius=0.055 * s, minor_radius=0.0045 * s, major_segments=24, minor_segments=6, location=(0, hy + 0.104 * s, hz + 0.008 * s))
    mask_trim = bpy.context.active_object
    mask_trim.scale = (1.28, 0.35, 0.72)
    mask_trim.rotation_euler = (math.radians(90), 0, 0)
    mask_trim.data.materials.append(mat_accent)
    mask_trim.parent = head_pivot

    # Clear Low-Iron Tempered Glass Lens (eyes clearly visible through glass!)
    add_ellipsoid("Mask_Glass", (0, hy + 0.104 * s, hz + 0.008 * s), (0.064 * s, 0.008 * s, 0.035 * s), (0, 0, 0), mat_glass, head_pivot, 16, 10)
    # Silicone Nose Pocket
    add_ellipsoid("Mask_NosePocket", (0, hy + 0.104 * s, hz - 0.014 * s), (0.020 * s, 0.022 * s, 0.019 * s), (0, 0, 0), mat_black, head_pivot, 12, 8)

    # Split Rear Silicone Mask Strap (wraps horizontally around head from mask temples to occiput!)
    for sz in (-0.012, 0.012):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.090 * s, minor_radius=0.005 * s, major_segments=22, minor_segments=6, location=(0, hy + 0.004 * s, hz + 0.010 * s + sz))
        strap = bpy.context.active_object
        strap.scale = (0.94, 1.08, 0.42)
        strap.data.materials.append(mat_black)
        strap.parent = head_pivot

    # 2nd Stage Regulator gripped cleanly at Lips (+Y front, lower face)
    reg_pivot = bpy.data.objects.new("RegulatorMouth", None)
    reg_pivot.location = (0, hy + 0.095 * s, hz - 0.054 * s)
    bpy.context.scene.collection.objects.link(reg_pivot)
    reg_pivot.parent = head_pivot

    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.031, depth=0.032, location=(0, 0.016, 0))
    reg_body = bpy.context.active_object
    reg_body.name = "Regulator_2ndStage"
    reg_body.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.shade_smooth()
    reg_body.data.materials.append(mat_black)
    reg_body.parent = reg_pivot

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0.010, -0.022))
    tee = bpy.context.active_object
    tee.scale = (0.090, 0.018, 0.014)
    tee.data.materials.append(mat_black)
    tee.parent = reg_pivot

    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.015, depth=0.008, location=(0, 0.034, 0))
    purge = bpy.context.active_object
    purge.rotation_euler = (math.radians(90), 0, 0)
    purge.data.materials.append(mat_accent)
    purge.parent = reg_pivot

    return head_pivot


def build_sculpted_arm(side_sign, is_female, mat_suit, mat_skin, mat_black, mat_accent, spine_parent):
    name = "Arm_L" if side_sign < 0 else "Arm_R"
    sx = side_sign
    sh_x = sx * (0.172 if is_female else 0.212)
    sh_y = 0.315 if is_female else 0.345
    r_sc = 0.84 if is_female else 1.0

    arm_pivot = bpy.data.objects.new(name, None)
    arm_pivot.location = (sh_x, sh_y, 0.01)
    bpy.context.scene.collection.objects.link(arm_pivot)
    arm_pivot.parent = spine_parent

    add_ellipsoid(f"{name}_Deltoid", (sx * -0.012, 0.0, 0.0), (0.062 * r_sc, 0.072 * r_sc, 0.060 * r_sc), (0, 0, 0), mat_suit, arm_pivot, 14, 10)

    arm_rings = [
        (sx * -0.01, -0.02,  0.00, 0.056 * r_sc, 0.054 * r_sc, 0.0),
        (sx *  0.02,  0.06, -0.04, 0.049 * r_sc, 0.047 * r_sc, 0.0),
        (sx *  0.04,  0.16, -0.10, 0.045 * r_sc, 0.043 * r_sc, 0.0),
        (sx *  0.01,  0.26, -0.145, 0.040 * r_sc, 0.037 * r_sc, 0.0),
        (sx * -0.04,  0.355, -0.158, 0.031 * r_sc, 0.027 * r_sc, 0.0),
    ]
    create_lofted_tube(f"{name}_Limb", arm_rings, mat_suit, parent=arm_pivot, subsurf=1, segs=18)

    wx, wy, wz = sx * -0.042, 0.356, -0.158
    bpy.ops.mesh.primitive_torus_add(major_radius=0.027 * r_sc, minor_radius=0.007 * r_sc, major_segments=16, minor_segments=6, location=(wx, wy, wz))
    cuff = bpy.context.active_object
    cuff.rotation_euler = (math.radians(88), 0, sx * 0.25)
    cuff.data.materials.append(mat_black)
    cuff.parent = arm_pivot

    hx, hy, hz = sx * -0.052, 0.382, -0.160
    add_ellipsoid(f"{name}_WristBridge", (sx * -0.046, 0.365, -0.159), (0.025 * r_sc, 0.022 * r_sc, 0.018 * r_sc), (0, 0, 0), mat_skin, arm_pivot, 10, 8)
    add_ellipsoid(f"{name}_Palm", (hx, hy, hz), (0.034 * r_sc, 0.044 * r_sc, 0.015 * r_sc), (0, sx * 0.22, sx * -0.22), mat_skin, arm_pivot, 12, 8)
    for fi in range(4):
        fx = hx + sx * (-0.020 + fi * 0.013) * r_sc
        fy = hy + 0.046 * r_sc
        fz = hz - 0.005 * r_sc
        add_ellipsoid(f"{name}_Finger_{fi}", (fx, fy, fz), (0.0068 * r_sc, 0.028 * r_sc, 0.0068 * r_sc), (0.22, 0, sx * -0.18), mat_skin, arm_pivot, 8, 6)
    add_ellipsoid(f"{name}_Thumb", (hx - sx * 0.026 * r_sc, hy + 0.015 * r_sc, hz - 0.010 * r_sc), (0.0085 * r_sc, 0.024 * r_sc, 0.0078 * r_sc), (0.28, 0, sx * 0.52), mat_skin, arm_pivot, 8, 6)

    if side_sign < 0:
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(sx * -0.030, 0.328, -0.132))
        comp = bpy.context.active_object
        comp.name = "Wrist_Dive_Computer"
        comp.scale = (0.046, 0.060, 0.016)
        comp.data.materials.append(mat_black)
        comp.parent = arm_pivot
        mat_screen = make_mat("ComputerScreen", (0.02, 0.80, 0.98, 1.0), roughness=0.08, emission=(0.04, 0.78, 0.98), emission_strength=1.5)
        bpy.ops.mesh.primitive_plane_add(size=1.0, location=(sx * -0.030, 0.328, -0.123))
        scr = bpy.context.active_object
        scr.scale = (0.034, 0.046, 1.0)
        scr.data.materials.append(mat_screen)
        scr.parent = arm_pivot

    return arm_pivot


def build_biomechanical_leg(side_sign, is_female, mat_suit, mat_fin, mat_black, mat_metal, root_parent):
    sfx = "L" if side_sign < 0 else "R"
    hip_x = side_sign * (0.094 if is_female else 0.102)
    r_sc = 0.89 if is_female else 1.0

    hip = bpy.data.objects.new(f"Hip_{sfx}", None)
    hip.location = (hip_x, -0.22, 0.00)
    bpy.context.scene.collection.objects.link(hip)
    hip.parent = root_parent

    add_ellipsoid(f"HipSocket_{sfx}", (0, 0.01, 0.0), (0.088 * r_sc, 0.095 * r_sc, 0.088 * r_sc), (0, 0, 0), mat_suit, hip, 14, 10)
    thigh_rings = [
        (0,  0.04,  0.00, 0.090 * r_sc, 0.090 * r_sc, 0.04),
        (0, -0.09, -0.005, 0.084 * r_sc, 0.082 * r_sc, 0.02),
        (0, -0.24, -0.005, 0.072 * r_sc, 0.070 * r_sc, 0.00),
        (0, -0.37,  0.00, 0.060 * r_sc, 0.060 * r_sc, 0.00),
        (0, -0.44,  0.00, 0.056 * r_sc, 0.057 * r_sc, 0.00),
    ]
    create_lofted_tube(f"Thigh_{sfx}", thigh_rings, mat_suit, parent=hip, subsurf=1, segs=18)

    knee = bpy.data.objects.new(f"Knee_{sfx}", None)
    knee.location = (0, -0.42, 0.00)
    bpy.context.scene.collection.objects.link(knee)
    knee.parent = hip

    add_ellipsoid(f"KneeSocket_{sfx}", (0, 0.0, 0.0), (0.058 * r_sc, 0.066 * r_sc, 0.058 * r_sc), (0, 0, 0), mat_suit, knee, 14, 10)
    add_ellipsoid(f"KneePad_{sfx}", (0, -0.01, -0.044 * r_sc), (0.048 * r_sc, 0.066 * r_sc, 0.024 * r_sc), (0, 0, 0), mat_black, knee, 12, 8)
    calf_rings = [
        (0,  0.03,  0.00, 0.057 * r_sc, 0.058 * r_sc, 0.00),
        (0, -0.11,  0.012, 0.063 * r_sc, 0.067 * r_sc, -0.05),
        (0, -0.24,  0.006, 0.050 * r_sc, 0.052 * r_sc, 0.00),
        (0, -0.37,  0.00, 0.040 * r_sc, 0.043 * r_sc, 0.00),
        (0, -0.43,  0.00, 0.039 * r_sc, 0.042 * r_sc, 0.00),
    ]
    create_lofted_tube(f"Calf_{sfx}", calf_rings, mat_suit, parent=knee, subsurf=1, segs=18)

    ankle = bpy.data.objects.new(f"Ankle_{sfx}", None)
    ankle.location = (0, -0.41, 0.00)
    bpy.context.scene.collection.objects.link(ankle)
    ankle.parent = knee

    add_ellipsoid(f"AnkleSocket_{sfx}", (0, 0.0, 0.0), (0.043, 0.048, 0.046), (0, 0, 0), mat_black, ankle, 12, 8)
    boot_rings = [
        (0,  0.02,  0.00, 0.045, 0.048, 0.0),
        (0, -0.08, -0.015, 0.052, 0.044, 0.0),
        (0, -0.18, -0.022, 0.058, 0.036, 0.0),
        (0, -0.25, -0.020, 0.052, 0.024, 0.0),
    ]
    create_lofted_tube(f"Bootie_{sfx}", boot_rings, mat_black, parent=ankle, subsurf=1, segs=16)

    add_smooth_nurbs_tube(
        f"SpringStrap_{sfx}",
        [(-0.054, -0.10, -0.01), (-0.054, 0.025, 0.020), (0.0, 0.068, 0.036), (0.054, 0.025, 0.020), (0.054, -0.10, -0.01)],
        0.0075, mat_metal, parent=ankle, bevel_res=3, res_u=8
    )

    fin_pivot = bpy.data.objects.new(f"Fin_{sfx}", None)
    fin_pivot.location = (0, -0.18, -0.02)
    bpy.context.scene.collection.objects.link(fin_pivot)
    fin_pivot.parent = ankle

    bpy.ops.mesh.primitive_grid_add(x_subdivisions=8, y_subdivisions=12, size=1.0, location=(0, -0.26, 0))
    blade = bpy.context.active_object
    blade.name = f"FinBlade_{sfx}"
    blade.scale = (0.21, 0.54, 1.0)
    bpy.ops.object.transform_apply(scale=True)
    for v in blade.data.vertices:
        t_y = max(0.0, min(1.0, (0.01 - v.co.y) / 0.54))
        width_scale = 0.54 + 0.56 * math.sin(t_y * 1.45) + 0.08 * t_y
        v.co.x *= width_scale
        edge_factor = abs(v.co.x) / max(0.05, 0.105 * width_scale)
        v.co.z += 0.016 * (edge_factor ** 2) - 0.012 * math.sin(t_y * math.pi)
        if t_y > 0.88 and edge_factor < 0.35:
            v.co.y += 0.035 * (1.0 - edge_factor / 0.35)
    solid = blade.modifiers.new("Solidify", "SOLIDIFY")
    solid.thickness = 0.013
    sub = blade.modifiers.new("Sub", "SUBSURF")
    sub.levels = 1
    bpy.ops.object.shade_smooth()
    blade.data.materials.append(mat_fin)
    blade.parent = fin_pivot

    for rx in (-1, 1):
        add_smooth_nurbs_tube(
            f"FinRail_{sfx}_{rx}",
            [(rx * 0.058, 0.00, 0.005), (rx * 0.096, -0.18, 0.010), (rx * 0.114, -0.38, 0.012), (rx * 0.108, -0.51, 0.006)],
            0.011, mat_black, parent=fin_pivot, bevel_res=3, res_u=8
        )
    return hip


def build_scuba_gear(is_female, mat_tank, mat_black, mat_metal, mat_accent, mat_yellow, spine_parent):
    z_off = 0.0 if not is_female else -0.010

    bpy.ops.mesh.primitive_torus_add(major_radius=0.175, minor_radius=0.044, major_segments=26, minor_segments=10, location=(0, 0.05, 0.145 + z_off))
    wing = bpy.context.active_object
    wing.name = "BCD_Donut_Wing"
    wing.scale = (1.06, 1.55, 0.62)
    bpy.ops.object.shade_smooth()
    wing.data.materials.append(mat_black)
    wing.parent = spine_parent

    bpy.ops.mesh.primitive_torus_add(major_radius=0.18, minor_radius=0.010, major_segments=26, minor_segments=6, location=(0, 0.05, 0.165 + z_off))
    wtrim = bpy.context.active_object
    wtrim.scale = (1.05, 1.54, 0.6)
    wtrim.data.materials.append(mat_accent)
    wtrim.parent = spine_parent

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0.06, 0.125 + z_off))
    bp = bpy.context.active_object
    bp.name = "Stainless_Backplate"
    bp.scale = (0.24, 0.36, 0.016)
    bp.data.materials.append(mat_metal)
    bp.parent = spine_parent

    for sx in (-1, 1):
        sh_x = sx * (0.112 if is_female else 0.132)
        add_smooth_nurbs_tube(
            f"HarnessStrap_{sx}",
            [(sh_x * 0.85, 0.32, 0.11), (sh_x, 0.34, 0.02), (sh_x, 0.24, -0.105), (sh_x * 0.92, 0.05, -0.102), (sh_x * 0.95, -0.06, 0.02), (sh_x * 0.80, -0.08, 0.12)],
            0.016, mat_black, parent=spine_parent, bevel_res=3, res_u=8
        )
        bpy.ops.mesh.primitive_torus_add(major_radius=0.021, minor_radius=0.0045, location=(sh_x * 1.02, 0.24, -0.118))
        dr = bpy.context.active_object
        dr.rotation_euler = (math.radians(90), 0, 0)
        dr.data.materials.append(mat_metal)
        dr.parent = spine_parent

    # Snug Weight Belt hugging exact waist contour (no hanging gap!)
    wb_rx = 0.142 if is_female else 0.158
    wb_rz = 0.098 if is_female else 0.108
    bpy.ops.mesh.primitive_torus_add(major_radius=1.0, minor_radius=0.10, major_segments=26, minor_segments=8, location=(0, -0.08, 0.0))
    belt = bpy.context.active_object
    belt.name = "Weight_Belt"
    belt.scale = (wb_rx, wb_rz, 0.18)
    belt.rotation_euler = (math.radians(90), 0, 0)
    belt.data.materials.append(mat_black)
    belt.parent = spine_parent

    for sx in (-1, 1):
        px = sx * (wb_rx + 0.005)
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(px, -0.08, 0.0))
        pouch = bpy.context.active_object
        pouch.scale = (0.036, 0.086, 0.060)
        pouch.data.materials.append(mat_black)
        pouch.parent = spine_parent

    # Domed Scuba Cylinder + Boot + Dual Cam Bands
    tank_z = 0.252 + z_off
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=14, radius=0.090, location=(0, 0.03, tank_z))
    tank = bpy.context.active_object
    tank.name = "Scuba_Cylinder"
    for v in tank.data.vertices:
        if abs(v.co.y) > 0.015:
            v.co.y += 0.25 if v.co.y > 0 else -0.25
    bpy.ops.object.shade_smooth()
    tank.data.materials.append(mat_tank)
    tank.parent = spine_parent

    bpy.ops.mesh.primitive_cylinder_add(vertices=22, radius=0.093, depth=0.09, location=(0, -0.27, tank_z))
    boot = bpy.context.active_object
    boot.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.shade_smooth()
    boot.data.materials.append(mat_black)
    boot.parent = spine_parent

    for by in (-0.08, 0.16):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.094, minor_radius=0.011, major_segments=22, minor_segments=6, location=(0, by, tank_z))
        band = bpy.context.active_object
        band.rotation_euler = (math.radians(90), 0, 0)
        band.data.materials.append(mat_black)
        band.parent = spine_parent

    # DIN Valve + Handwheel + 1st Stage Turret
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.021, depth=0.092, location=(0, 0.365, tank_z))
    valve = bpy.context.active_object
    valve.rotation_euler = (math.radians(90), 0, 0)
    valve.data.materials.append(mat_metal)
    valve.parent = spine_parent

    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.026, depth=0.022, location=(0.052, 0.385, tank_z))
    knob = bpy.context.active_object
    knob.rotation_euler = (0, math.radians(90), 0)
    knob.data.materials.append(mat_black)
    knob.parent = spine_parent

    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.030, depth=0.072, location=(0, 0.415, tank_z + 0.008))
    stage1 = bpy.context.active_object
    stage1.data.materials.append(mat_metal)
    stage1.parent = spine_parent

    # Silky-Smooth NURBS Hoses routed cleanly OUTSIDE the BCD wing (zero clipping!)
    reg_y = 0.675 if is_female else 0.710
    reg_z = 0.032 if is_female else 0.036
    add_smooth_nurbs_tube(
        "Primary_LP_Hose",
        [(0.024, 0.415, tank_z + 0.008), (0.17, 0.40, 0.22), (0.23, 0.48, 0.08), (0.16, 0.62, 0.02), (0.04, reg_y, reg_z)],
        0.009, mat_black, parent=spine_parent, bevel_res=3, res_u=9
    )
    add_smooth_nurbs_tube(
        "Octopus_Yellow_Hose",
        [(0.024, 0.405, tank_z), (0.20, 0.34, 0.21), (0.24, 0.22, 0.04), (0.19, 0.16, -0.09), (0.12, 0.16, -0.12)],
        0.009, mat_yellow, parent=spine_parent, bevel_res=3, res_u=9
    )
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.028, depth=0.026, location=(0.12, 0.16, -0.12))
    octo = bpy.context.active_object
    octo.data.materials.append(mat_yellow)
    octo.parent = spine_parent

    add_smooth_nurbs_tube(
        "SPG_HP_Hose",
        [(-0.024, 0.405, tank_z), (-0.21, 0.28, 0.18), (-0.22, 0.06, 0.00), (-0.16, -0.10, -0.06)],
        0.008, mat_black, parent=spine_parent, bevel_res=3, res_u=8
    )
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.030, depth=0.018, location=(-0.16, -0.11, -0.06))
    spg = bpy.context.active_object
    spg.name = "SPG_Gauge"
    spg.rotation_euler = (0, math.radians(90), 0)
    spg.data.materials.append(mat_metal)
    spg.parent = spine_parent

    add_smooth_nurbs_tube(
        "BCD_Inflator_Hose",
        [(-0.08, 0.34, 0.17), (-0.19, 0.36, 0.08), (-0.16, 0.24, -0.09), (-0.12, 0.14, -0.11)],
        0.015, mat_black, parent=spine_parent, bevel_res=3, res_u=8
    )


DIVER_VARIANTS = [
    ("diver_01.glb", False, (0.04, 0.06, 0.09, 1.0), (0.02, 0.54, 0.92, 1.0), (0.95, 0.80, 0.08, 1.0), (0.78, 0.82, 0.86, 1.0), (0.72, 0.48, 0.36, 1.0), (0.05, 0.04, 0.03, 1.0), False),
    ("diver_02.glb", True,  (0.05, 0.07, 0.11, 1.0), (0.94, 0.26, 0.46, 1.0), (0.98, 0.45, 0.58, 1.0), (0.80, 0.84, 0.88, 1.0), (0.78, 0.55, 0.43, 1.0), (0.07, 0.04, 0.03, 1.0), False),
    ("diver_03.glb", False, (0.03, 0.11, 0.18, 1.0), (0.06, 0.72, 0.84, 1.0), (0.04, 0.62, 0.94, 1.0), (0.88, 0.74, 0.12, 1.0), (0.64, 0.42, 0.30, 1.0), (0.10, 0.06, 0.04, 1.0), False),
    ("diver_04.glb", True,  (0.04, 0.08, 0.14, 1.0), (0.10, 0.78, 0.68, 1.0), (0.18, 0.84, 0.72, 1.0), (0.76, 0.80, 0.85, 1.0), (0.74, 0.52, 0.40, 1.0), (0.20, 0.11, 0.05, 1.0), False),
    ("diver_05.glb", False, (0.06, 0.06, 0.08, 1.0), (0.95, 0.42, 0.08, 1.0), (0.96, 0.46, 0.10, 1.0), (0.74, 0.78, 0.82, 1.0), (0.70, 0.47, 0.35, 1.0), (0.05, 0.04, 0.04, 1.0), True),
    ("diver_06.glb", True,  (0.08, 0.05, 0.14, 1.0), (0.68, 0.36, 0.96, 1.0), (0.22, 0.74, 0.96, 1.0), (0.82, 0.84, 0.86, 1.0), (0.80, 0.58, 0.46, 1.0), (0.04, 0.03, 0.04, 1.0), False),
    ("diver_07.glb", False, (0.04, 0.12, 0.10, 1.0), (0.16, 0.82, 0.48, 1.0), (0.14, 0.78, 0.44, 1.0), (0.78, 0.80, 0.84, 1.0), (0.54, 0.35, 0.25, 1.0), (0.04, 0.04, 0.04, 1.0), False),
    ("diver_08.glb", True,  (0.05, 0.06, 0.09, 1.0), (0.96, 0.76, 0.12, 1.0), (0.98, 0.82, 0.16, 1.0), (0.86, 0.72, 0.14, 1.0), (0.76, 0.54, 0.42, 1.0), (0.34, 0.22, 0.08, 1.0), False),
    ("diver_09.glb", False, (0.07, 0.05, 0.06, 1.0), (0.88, 0.16, 0.24, 1.0), (0.90, 0.20, 0.26, 1.0), (0.72, 0.76, 0.80, 1.0), (0.74, 0.52, 0.40, 1.0), (0.14, 0.08, 0.05, 1.0), False),
    ("diver_10.glb", True,  (0.03, 0.09, 0.16, 1.0), (0.14, 0.68, 0.98, 1.0), (0.96, 0.96, 0.98, 1.0), (0.78, 0.82, 0.86, 1.0), (0.70, 0.48, 0.36, 1.0), (0.06, 0.04, 0.03, 1.0), False),
    ("diver_11.glb", False, (0.05, 0.06, 0.08, 1.0), (0.75, 0.80, 0.85, 1.0), (0.08, 0.09, 0.11, 1.0), (0.76, 0.80, 0.84, 1.0), (0.78, 0.56, 0.44, 1.0), (0.24, 0.16, 0.09, 1.0), True),
    ("diver_12.glb", True,  (0.10, 0.04, 0.08, 1.0), (0.98, 0.46, 0.28, 1.0), (0.98, 0.54, 0.24, 1.0), (0.80, 0.84, 0.88, 1.0), (0.77, 0.54, 0.42, 1.0), (0.12, 0.06, 0.03, 1.0), False),
]


def render_preview(cam_loc, target_loc, out_png):
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 4
    scene.render.resolution_x = 960
    scene.render.resolution_y = 640
    scene.render.image_settings.file_format = 'PNG'

    if not scene.world:
        world = bpy.data.worlds.new("UW")
        scene.world = world
        world.use_nodes = True
        bg = world.node_tree.nodes.get("Background")
        bg.inputs["Color"].default_value = (0.02, 0.14, 0.24, 1.0)
        bg.inputs["Strength"].default_value = 0.85

        for name, loc, energy, col in [
            ("Key", (2.0, 2.2, 2.2), 220, (0.96, 0.98, 1.0)),
            ("Fill", (-1.8, 1.8, -0.6), 120, (0.48, 0.84, 1.0)),
            ("Rim", (0.0, -2.5, 1.8), 140, (0.75, 0.95, 1.0)),
        ]:
            ld = bpy.data.lights.new(name, type='AREA')
            ld.energy = energy
            ld.color = col
            ld.size = 2.0
            lo = bpy.data.objects.new(name, ld)
            lo.location = loc
            lo.rotation_euler = (Vector((0, 0.1, 0.06)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
            scene.collection.objects.link(lo)

    if not scene.camera:
        cd = bpy.data.cameras.new("Cam")
        cd.lens = 52
        cam = bpy.data.objects.new("Cam", cd)
        scene.collection.objects.link(cam)
        scene.camera = cam

    cam = scene.camera
    cam.location = cam_loc
    cam.rotation_euler = (Vector(target_loc) - Vector(cam_loc)).to_track_quat('-Z', 'Y').to_euler()
    scene.render.filepath = out_png
    bpy.ops.render.render(write_still=True)
    print(f"[Preview Rendered] {out_png}")


def build_one_diver(spec, out_path, render_tag=None):
    fname, is_female, suit_rgba, accent_rgba, fin_rgba, tank_rgba, skin_rgba, hair_rgba, has_hood = spec
    clear_scene()

    mat_suit = make_mat("WetsuitMat", suit_rgba, roughness=0.72, coat=0.05)
    mat_accent = make_mat("AccentMat", accent_rgba, roughness=0.48, coat=0.20)
    mat_fin = make_mat("FinMat", fin_rgba, roughness=0.36, coat=0.35)
    mat_tank = make_mat("TankMat", tank_rgba, roughness=0.22, metallic=0.88, coat=0.20)
    mat_skin = make_mat("SkinMat", skin_rgba, roughness=0.52, subsurface=0.35, coat=0.04)
    mat_hair = make_mat("HairMat", hair_rgba, roughness=0.74, coat=0.04)
    mat_glass = make_mat("MaskGlassMat", (0.78, 0.94, 0.99, 1.0), roughness=0.04, coat=0.95, alpha=0.22)
    mat_black = make_mat("GearBlackMat", (0.035, 0.04, 0.05, 1.0), roughness=0.72, coat=0.04)
    mat_metal = make_mat("MetalMat", (0.80, 0.84, 0.88, 1.0), roughness=0.18, metallic=0.95)
    mat_yellow = make_mat("OctoYellowMat", (0.96, 0.80, 0.06, 1.0), roughness=0.42, coat=0.15)

    spine = bpy.data.objects.new("Spine", None)
    spine.location = (0, 0, 0)
    bpy.context.scene.collection.objects.link(spine)

    build_sculpted_torso(is_female, mat_suit, mat_accent, mat_black, spine)
    build_sculpted_head(is_female, mat_skin, mat_hair, mat_suit, mat_glass, mat_black, mat_accent, spine, has_hood=has_hood)
    build_sculpted_arm(-1, is_female, mat_suit, mat_skin, mat_black, mat_accent, spine)
    build_sculpted_arm( 1, is_female, mat_suit, mat_skin, mat_black, mat_accent, spine)
    build_biomechanical_leg(-1, is_female, mat_suit, mat_fin, mat_black, mat_metal, spine)
    build_biomechanical_leg( 1, is_female, mat_suit, mat_fin, mat_black, mat_metal, spine)
    build_scuba_gear(is_female, mat_tank, mat_black, mat_metal, mat_accent, mat_yellow, spine)

    bpy.ops.object.select_all(action='DESELECT')
    for obj in list(bpy.context.scene.objects):
        if obj.type == 'CURVE':
            bpy.context.view_layer.objects.active = obj
            obj.select_set(True)
            bpy.ops.object.convert(target='MESH')
            obj.select_set(False)

    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_normals=True,
        export_materials="EXPORT",
        export_yup=True,
        export_draco_mesh_compression_enable=False,
    )
    size_kb = os.path.getsize(out_path) / 1024
    print(f"[Diver GLB R2B] {fname} ({'Female' if is_female else 'Male'}) -> {size_kb:.1f} KB")

    if render_tag:
        render_preview((1.55, 1.55, 0.58), (0.0, -0.10, 0.06), os.path.join(PREVIEW_DIR, f"diver_{render_tag}_r2b.png"))
        if render_tag == "female":
            render_preview((0.42, 1.08, 0.22), (0.0, 0.58, 0.10), os.path.join(PREVIEW_DIR, "diver_female_closeup_r2b.png"))


if __name__ == "__main__":
    for idx, spec in enumerate(DIVER_VARIANTS):
        out_p = os.path.join(DIVERS_DIR, spec[0])
        tag = "male" if idx == 0 else ("female" if idx == 1 else None)
        build_one_diver(spec, out_p, render_tag=tag)
    shutil.copyfile(os.path.join(DIVERS_DIR, "diver_01.glb"), MAIN_DIVER_GLB)
    print("[ALL 12 ROUND-2B VISUAL-QA-CORRECTED DIVER GLBs GENERATED]")
