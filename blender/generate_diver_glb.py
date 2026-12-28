"""
PolarBearDiving v5.8.0 (Round A) — Photorealistic Anatomical Male & Female Diver GLB Generator
==============================================================================================
Generates 12 high-detail anatomical diver GLBs (`diver_01..12.glb`, >120 KB each) + `diver.glb`:
  - Odd file numbers  (diver_01, 03, 05, 07, 09, 11 -> index 0,2,4,6,8,10): MALE anatomy
  - Even file numbers (diver_02, 04, 06, 08, 10, 12 -> index 1,3,5,7,9,11): FEMALE anatomy
  - Coordinate convention: Blender +Y = Forward (-Z in Three.js glTF), +Z = Dorsal Up (+Y in glTF)
  - Full biomechanical joint hierarchy:
      Spine -> Head (+ Hair_Tail on female), Arm_L, Arm_R
      Hip_L -> Knee_L -> Ankle_L -> Fin_L
      Hip_R -> Knee_R -> Ankle_R -> Fin_R
  - Material names preserved for Three.js live customization & PBR shaders:
      WetsuitMat, FinMat, SkinMat, MaskGlassMat, HairMat, GearBlackMat, MetalMat, AccentMat
  - Also renders Cycles turnaround previews (`diver_male_r1.png`, `diver_female_r1.png`) for visual QA!

Usage:
    blender --background --python generate_photoreal_divers_v1.py
"""
import os
import math
import bpy
import bmesh
from mathutils import Vector, Matrix

ROOT_DIR = r"C:\Users\海外営業１\.gemini\antigravity\scratch\scuba-360-sim"
DIVERS_DIR = os.path.join(ROOT_DIR, "src", "assets", "models", "divers")
MAIN_DIVER_GLB = os.path.join(ROOT_DIR, "src", "assets", "diver.glb")
PREVIEW_DIR = r"C:\Users\海外営業１\.gemini\antigravity\brain\724d0caa-24e7-4481-adee-42eddaf39692\scratch"
os.makedirs(DIVERS_DIR, exist_ok=True)
os.makedirs(PREVIEW_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, rgba, roughness=0.5, metallic=0.0, coat=0.0, alpha=1.0, emission=None, emission_strength=0.0, subsurface=0.0):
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
        m.blend_method = 'BLEND' if hasattr(m, 'blend_method') else 'HASHED'
    if emission and emission_strength > 0 and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = (*emission[:3], 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return m


def create_lofted_tube(name, rings, mat, parent=None, closed_caps=True, subsurf=1):
    """
    Creates a smooth organic lofted mesh from a list of cross-section rings.
    Each ring is (center_xyz, rx, rz, tilt_x, y_or_z_axis) or a list of 3D points.
    Here rings is a list of tuples: (cx, cy, cz, rx, rz, flat_bottom_factor) along Y axis,
    where cross-section lies in the X-Z plane.
    """
    segs = 20
    bm = bmesh.new()
    ring_verts = []
    for (cx, cy, cz, rx, rz, z_bias) in rings:
        verts = []
        for s in range(segs):
            ang = (s / segs) * math.pi * 2
            px = math.cos(ang) * rx
            pz = math.sin(ang) * rz
            # Subtle anatomical dorsal/ventral shaping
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
        # Cap start
        c0 = bm.verts.new((rings[0][0], rings[0][1] - 0.008, rings[0][2]))
        for s in range(segs):
            sn = (s + 1) % segs
            bm.faces.new((ring_verts[0][sn], ring_verts[0][s], c0))
        # Cap end
        c1 = bm.verts.new((rings[-1][0], rings[-1][1] + 0.008, rings[-1][2]))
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


def add_ellipsoid(name, loc, scale, rot=(0, 0, 0), mat=None, parent=None, segs=18, rings=12):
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


def add_curve_tube(name, points, radius, mat, parent=None, bevel_res=6):
    curve_data = bpy.data.curves.new(name + "_Curve", type='CURVE')
    curve_data.dimensions = '3D'
    curve_data.bevel_depth = radius
    curve_data.bevel_resolution = bevel_res
    curve_data.resolution_u = 10
    spline = curve_data.splines.new('POLY')
    spline.points.add(len(points) - 1)
    for i, pt in enumerate(points):
        spline.points[i].co = (pt[0], pt[1], pt[2], 1.0)
    obj = bpy.data.objects.new(name, curve_data)
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(mat)
    if parent:
        obj.parent = parent
    return obj


def build_sculpted_torso(is_female, mat_suit, mat_accent, spine_parent):
    """Lofted anatomical human torso in horizontal trim (+Y forward/head, +Z dorsal/back)."""
    if is_female:
        # Hourglass feminine scuba silhouette: narrower shoulders, sculpted bust, tapered waist, fuller hips
        rings = [
            (0, -0.26, -0.01, 0.145, 0.098, 0.05),  # lower pelvis / glutes
            (0, -0.18,  0.01, 0.172, 0.114, 0.08),  # hip crest / glute curve
            (0, -0.08,  0.00, 0.142, 0.095, 0.00),  # lower waist
            (0,  0.02,  0.00, 0.122, 0.086, -0.04), # narrow hourglass waist
            (0,  0.12,  0.00, 0.140, 0.098, 0.04),  # lower ribcage
            (0,  0.22, -0.01, 0.160, 0.116, 0.22),  # bust / chest (ventral fullness)
            (0,  0.32,  0.01, 0.178, 0.106, 0.02),  # upper chest / clavicles
            (0,  0.38,  0.02, 0.155, 0.086, -0.05), # trapezius taper
            (0,  0.42,  0.03, 0.068, 0.064, 0.00),  # wetsuit collar base
        ]
    else:
        # Athletic V-taper masculine silhouette: broad shoulders, defined chest/lats, solid waist & hips
        rings = [
            (0, -0.27, -0.01, 0.152, 0.102, 0.02),  # lower pelvis
            (0, -0.18,  0.00, 0.168, 0.112, 0.02),  # hips
            (0, -0.06,  0.00, 0.156, 0.106, 0.00),  # waist
            (0,  0.06,  0.00, 0.168, 0.114, 0.02),  # mid-torso / obliques
            (0,  0.18,  0.00, 0.192, 0.126, 0.08),  # lower chest / lats
            (0,  0.28,  0.00, 0.214, 0.132, 0.10),  # broad pectorals
            (0,  0.36,  0.02, 0.218, 0.112, 0.00),  # broad shoulders / deltoid line
            (0,  0.42,  0.03, 0.165, 0.088, -0.04), # trapezius
            (0,  0.46,  0.04, 0.078, 0.072, 0.00),  # collar base
        ]
    torso = create_lofted_tube("Torso_Wetsuit", rings, mat_suit, parent=spine_parent, subsurf=1)

    # Subtle anatomical chest/bust sculpting
    if is_female:
        for sx in (-1, 1):
            add_ellipsoid(f"Bust_{sx}", (sx * 0.068, 0.225, -0.088), (0.062, 0.068, 0.056), (0.12, 0, 0), mat_suit, spine_parent, 14, 10)
            # Glute contour
            add_ellipsoid(f"Glute_{sx}", (sx * 0.072, -0.19, 0.068), (0.078, 0.095, 0.064), (0, 0, 0), mat_suit, spine_parent, 14, 10)
    else:
        for sx in (-1, 1):
            add_ellipsoid(f"Pec_{sx}", (sx * 0.085, 0.26, -0.088), (0.082, 0.085, 0.044), (0.05, 0, 0), mat_suit, spine_parent, 14, 10)
            add_ellipsoid(f"Glute_{sx}", (sx * 0.074, -0.20, 0.062), (0.074, 0.088, 0.056), (0, 0, 0), mat_suit, spine_parent, 14, 10)

    # Athletic wetsuit side accent panels (sleek vertical piping)
    for sx in (-1, 1):
        side_x = (0.155 if is_female else 0.192) * sx
        add_curve_tube(
            f"Wetsuit_Panel_{sx}",
            [(side_x * 0.92, -0.16, 0.0), (side_x * 0.80, 0.02, 0.0), (side_x * 0.98, 0.24, 0.01), (side_x * 0.95, 0.35, 0.02)],
            0.014, mat_accent, parent=spine_parent, bevel_res=4
        )
    return torso


def build_sculpted_head(is_female, mat_skin, mat_hair, mat_suit, mat_glass, mat_black, mat_accent, spine_parent, has_hood=False):
    """Anatomical human head with visible face/eyes behind transparent dual-lens mask + hair/ponytail."""
    head_y = 0.44 if is_female else 0.48
    head_pivot = bpy.data.objects.new("Head", None)
    head_pivot.location = (0, head_y, 0.05)
    # Natural horizontal scuba look-forward angle (head pitched slightly back to look along +Y)
    head_pivot.rotation_euler = (math.radians(-18), 0, 0)
    bpy.context.scene.collection.objects.link(head_pivot)
    head_pivot.parent = spine_parent

    s = 0.92 if is_female else 1.0
    # Anatomical neck
    neck_rings = [
        (0, -0.02, -0.01, 0.056 * s, 0.054 * s, 0.0),
        (0,  0.04,  0.00, 0.052 * s, 0.050 * s, 0.0),
        (0,  0.09,  0.01, 0.055 * s, 0.054 * s, 0.0),
    ]
    create_lofted_tube("Neck", neck_rings, mat_suit if has_hood else mat_skin, parent=head_pivot, subsurf=1)

    # Cranium + Sculpted Face (in head-local coords: +Y is top of head, -Z is face looking forward/down)
    # Wait: in horizontal trim, diver's face looks along +Y (forward) and slightly -Z (down).
    # Let's place cranium center at (0, 0.165, 0.03) with face facing (+Y, -Z):
    cranium = add_ellipsoid("Cranium", (0, 0.165, 0.035), (0.084 * s, 0.104 * s, 0.092 * s), (math.radians(15), 0, 0), mat_skin, head_pivot, 24, 18)

    # Jawline / Chin (softer tapered chin for female, stronger squared jaw for male)
    chin_w = 0.054 * s if is_female else 0.066 * s
    add_ellipsoid("Jaw_Chin", (0, 0.145, -0.035), (chin_w, 0.068 * s, 0.058 * s), (math.radians(22), 0, 0), mat_skin, head_pivot, 16, 12)

    # Cheekbones
    for sx in (-1, 1):
        add_ellipsoid(f"Cheek_{sx}", (sx * 0.046 * s, 0.188, -0.015), (0.032 * s, 0.034 * s, 0.028 * s), (0, 0, 0), mat_skin, head_pivot, 12, 10)
        # Ears
        add_ellipsoid(f"Ear_{sx}", (sx * 0.084 * s, 0.155, 0.022), (0.012 * s, 0.028 * s, 0.022 * s), (0, 0, 0), mat_skin, head_pivot, 10, 8)

    # Nose bridge
    add_ellipsoid("Nose", (0, 0.228, -0.022), (0.016 * s, 0.026 * s, 0.022 * s), (math.radians(-15), 0, 0), mat_skin, head_pivot, 10, 8)

    # Visible Eyes (sclera + dark iris behind transparent mask!)
    mat_sclera = make_mat("EyeSclera", (0.94, 0.95, 0.96, 1.0), roughness=0.12, coat=0.8)
    mat_iris = make_mat("EyeIris", (0.14, 0.09, 0.06, 1.0), roughness=0.08, coat=0.9)
    for sx in (-1, 1):
        add_ellipsoid(f"EyeWhite_{sx}", (sx * 0.031 * s, 0.222, 0.008), (0.013 * s, 0.010 * s, 0.010 * s), (0, 0, 0), mat_sclera, head_pivot, 12, 8)
        add_ellipsoid(f"EyeIris_{sx}", (sx * 0.031 * s, 0.230, 0.006), (0.0065 * s, 0.005 * s, 0.0065 * s), (0, 0, 0), mat_iris, head_pivot, 10, 8)
        # Eyebrow ridge
        add_ellipsoid(f"Eyebrow_{sx}", (sx * 0.032 * s, 0.226, 0.024), (0.020 * s, 0.007 * s, 0.004 * s), (0, 0, sx * -0.12), mat_hair, head_pivot, 10, 6)

    # Hair or Neoprene Hood
    hair_tail_pivot = None
    if has_hood:
        add_ellipsoid("Neoprene_Hood", (0, 0.158, 0.044), (0.091 * s, 0.109 * s, 0.098 * s), (math.radians(15), 0, 0), mat_suit, head_pivot, 22, 16)
    else:
        # Sculpted hair cap
        add_ellipsoid("Hair_Cap", (0, 0.150, 0.056), (0.088 * s, 0.105 * s, 0.088 * s), (math.radians(18), 0, 0), mat_hair, head_pivot, 20, 14)
        if is_female:
            # Flowing underwater ponytail attached to Hair_Tail pivot (animated in Three.js!)
            hair_tail_pivot = bpy.data.objects.new("Hair_Tail", None)
            hair_tail_pivot.location = (0, 0.062, 0.088)
            bpy.context.scene.collection.objects.link(hair_tail_pivot)
            hair_tail_pivot.parent = head_pivot
            # Scrunchie / hair tie
            bpy.ops.mesh.primitive_torus_add(major_radius=0.022, minor_radius=0.007, location=(0, 0, 0))
            tie = bpy.context.active_object
            tie.rotation_euler = (math.radians(90), 0, 0)
            tie.data.materials.append(mat_accent)
            tie.parent = hair_tail_pivot
            # Tapered flowing ponytail strands extending along -Y (trailing behind head)
            tail_rings = [
                (0,  0.00, 0.00, 0.022, 0.020, 0.0),
                (0, -0.06, 0.015, 0.036, 0.026, 0.0),
                (0, -0.14, 0.024, 0.042, 0.028, 0.0),
                (0, -0.22, 0.020, 0.034, 0.022, 0.0),
                (0, -0.30, 0.010, 0.018, 0.012, 0.0),
                (0, -0.35, 0.002, 0.006, 0.005, 0.0),
            ]
            create_lofted_tube("Ponytail_Flow", tail_rings, mat_hair, parent=hair_tail_pivot, subsurf=1)
        else:
            # Male cropped sculpted bangs/top volume
            add_ellipsoid("Hair_Top_Male", (0, 0.180, 0.095), (0.074 * s, 0.072 * s, 0.036 * s), (math.radians(10), 0, 0), mat_hair, head_pivot, 16, 10)

    # Dual-Lens Tempered Glass Scuba Mask (Black silicone skirt + frame + transparent glass)
    # Frame
    bpy.ops.mesh.primitive_torus_add(major_radius=0.056 * s, minor_radius=0.011 * s, major_segments=24, minor_segments=10, location=(0, 0.236, 0.005))
    mask_frame = bpy.context.active_object
    mask_frame.name = "Mask_Frame"
    mask_frame.scale = (1.32, 0.55, 0.78)
    mask_frame.rotation_euler = (math.radians(78), 0, 0)
    bpy.ops.object.shade_smooth()
    mask_frame.data.materials.append(mat_black)
    mask_frame.parent = head_pivot

    # Mask accent trim
    bpy.ops.mesh.primitive_torus_add(major_radius=0.057 * s, minor_radius=0.005 * s, major_segments=24, minor_segments=8, location=(0, 0.242, 0.005))
    mask_trim = bpy.context.active_object
    mask_trim.scale = (1.32, 0.45, 0.78)
    mask_trim.rotation_euler = (math.radians(78), 0, 0)
    mask_trim.data.materials.append(mat_accent)
    mask_trim.parent = head_pivot

    # Transparent Glass Lens (allows eyes & skin to be seen clearly!)
    add_ellipsoid("Mask_Glass", (0, 0.242, 0.005), (0.068 * s, 0.012 * s, 0.038 * s), (math.radians(-12), 0, 0), mat_glass, head_pivot, 18, 12)

    # Silicone Nose Pocket
    add_ellipsoid("Mask_NosePocket", (0, 0.240, -0.022), (0.022 * s, 0.024 * s, 0.022 * s), (0, 0, 0), mat_black, head_pivot, 12, 8)

    # Mask Strap wrapping around back of head
    bpy.ops.mesh.primitive_torus_add(major_radius=0.094 * s, minor_radius=0.009 * s, major_segments=24, minor_segments=8, location=(0, 0.155, 0.022))
    strap = bpy.context.active_object
    strap.scale = (0.96, 1.08, 0.45)
    strap.rotation_euler = (math.radians(15), 0, 0)
    strap.data.materials.append(mat_black)
    strap.parent = head_pivot

    # 2nd Stage Regulator in Mouth (RegulatorMouth pivot for exhale bubbles!)
    reg_pivot = bpy.data.objects.new("RegulatorMouth", None)
    reg_pivot.location = (0, 0.218, -0.056)
    bpy.context.scene.collection.objects.link(reg_pivot)
    reg_pivot.parent = head_pivot

    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.034, depth=0.036, location=(0, 0.018, 0))
    reg_body = bpy.context.active_object
    reg_body.name = "Regulator_2ndStage"
    reg_body.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.shade_smooth()
    reg_body.data.materials.append(mat_black)
    reg_body.parent = reg_pivot

    # Exhaust Tee wings
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0.012, -0.022))
    tee = bpy.context.active_object
    tee.scale = (0.095, 0.022, 0.016)
    tee.data.materials.append(mat_black)
    tee.parent = reg_pivot

    # Purge button accent
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.016, depth=0.008, location=(0, 0.038, 0))
    purge = bpy.context.active_object
    purge.rotation_euler = (math.radians(90), 0, 0)
    purge.data.materials.append(mat_accent)
    purge.parent = reg_pivot

    return head_pivot


def build_sculpted_arm(side_sign, is_female, mat_suit, mat_skin, mat_black, mat_accent, spine_parent):
    """Articulated arm (Arm_L / Arm_R) in relaxed GUE forward trim with sculpted hand + wrist dive computer."""
    name = "Arm_L" if side_sign < 0 else "Arm_R"
    sx = side_sign
    sh_x = sx * (0.188 if is_female else 0.228)
    sh_y = 0.31 if is_female else 0.34
    r_sc = 0.84 if is_female else 1.0

    arm_pivot = bpy.data.objects.new(name, None)
    arm_pivot.location = (sh_x, sh_y, 0.01)
    bpy.context.scene.collection.objects.link(arm_pivot)
    arm_pivot.parent = spine_parent

    # Deltoid cap
    add_ellipsoid(f"{name}_Deltoid", (0, 0, 0), (0.058 * r_sc, 0.068 * r_sc, 0.058 * r_sc), (0, 0, 0), mat_suit, arm_pivot, 14, 10)

    # Upper arm -> elbow -> forearm -> wrist (relaxed bent forward in GUE trim)
    arm_rings = [
        (0.00,  0.00,  0.00, 0.052 * r_sc, 0.052 * r_sc, 0.0),
        (sx * 0.03,  0.08, -0.05, 0.048 * r_sc, 0.046 * r_sc, 0.0),
        (sx * 0.04,  0.17, -0.11, 0.044 * r_sc, 0.043 * r_sc, 0.0),  # elbow
        (sx * 0.01,  0.25, -0.15, 0.041 * r_sc, 0.038 * r_sc, 0.0),  # mid forearm
        (sx * -0.04, 0.34, -0.16, 0.032 * r_sc, 0.028 * r_sc, 0.0),  # wrist cuff
    ]
    create_lofted_tube(f"{name}_Limb", arm_rings, mat_suit, parent=arm_pivot, subsurf=1)

    # Sculpted Hand (palm + thumb + fingers curled naturally)
    hx, hy, hz = sx * -0.055, 0.385, -0.162
    add_ellipsoid(f"{name}_Palm", (hx, hy, hz), (0.036 * r_sc, 0.046 * r_sc, 0.016 * r_sc), (0, sx * 0.25, sx * -0.25), mat_skin, arm_pivot, 12, 8)
    for fi in range(4):
        fx = hx + sx * (-0.022 + fi * 0.014) * r_sc
        fy = hy + 0.048 * r_sc
        fz = hz - 0.006 * r_sc
        add_ellipsoid(f"{name}_Finger_{fi}", (fx, fy, fz), (0.007 * r_sc, 0.028 * r_sc, 0.007 * r_sc), (0.25, 0, sx * -0.2), mat_skin, arm_pivot, 8, 6)
    # Thumb
    add_ellipsoid(f"{name}_Thumb", (hx - sx * 0.028 * r_sc, hy + 0.016 * r_sc, hz - 0.012 * r_sc), (0.009 * r_sc, 0.024 * r_sc, 0.008 * r_sc), (0.3, 0, sx * 0.55), mat_skin, arm_pivot, 8, 6)

    # OLED Dive Computer on Left Wrist (Arm_L)
    if side_sign < 0:
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(sx * -0.035, 0.325, -0.132))
        comp = bpy.context.active_object
        comp.name = "Wrist_Dive_Computer"
        comp.scale = (0.048, 0.062, 0.018)
        comp.data.materials.append(mat_black)
        comp.parent = arm_pivot
        mat_screen = make_mat("ComputerScreen", (0.02, 0.78, 0.98, 1.0), roughness=0.1, emission=(0.04, 0.75, 0.98), emission_strength=1.4)
        bpy.ops.mesh.primitive_plane_add(size=1.0, location=(sx * -0.035, 0.325, -0.122))
        scr = bpy.context.active_object
        scr.scale = (0.036, 0.048, 1.0)
        scr.data.materials.append(mat_screen)
        scr.parent = arm_pivot

    return arm_pivot


def build_biomechanical_leg(side_sign, is_female, mat_suit, mat_fin, mat_black, mat_metal, root_parent):
    """
    Full 4-joint biomechanical leg:
      Hip_L/R -> Thigh -> Knee_L/R -> Calf -> Ankle_L/R -> Bootie & FootPocket -> Fin_L/R (Jet Fin)
    All extending along -Y (backward in Blender = +Z backward in Three.js glTF!).
    """
    sfx = "L" if side_sign < 0 else "R"
    hip_x = side_sign * (0.098 if is_female else 0.106)
    r_sc = 0.90 if is_female else 1.0

    # 1. Hip Joint
    hip = bpy.data.objects.new(f"Hip_{sfx}", None)
    hip.location = (hip_x, -0.22, 0.00)
    bpy.context.scene.collection.objects.link(hip)
    hip.parent = root_parent

    # Anatomical Thigh (quadriceps + hamstring taper) extending from y=0 to y=-0.43
    thigh_rings = [
        (0,  0.02,  0.00, 0.088 * r_sc, 0.088 * r_sc, 0.04),
        (0, -0.10, -0.005, 0.084 * r_sc, 0.082 * r_sc, 0.02),
        (0, -0.24, -0.005, 0.072 * r_sc, 0.070 * r_sc, 0.00),
        (0, -0.36,  0.00, 0.060 * r_sc, 0.060 * r_sc, 0.00),
        (0, -0.43,  0.00, 0.056 * r_sc, 0.058 * r_sc, 0.00),
    ]
    create_lofted_tube(f"Thigh_{sfx}", thigh_rings, mat_suit, parent=hip, subsurf=1)

    # 2. Knee Joint (child of Hip at y = -0.42)
    knee = bpy.data.objects.new(f"Knee_{sfx}", None)
    knee.location = (0, -0.42, 0.00)
    bpy.context.scene.collection.objects.link(knee)
    knee.parent = hip

    # Sculpted Kneecap / Wetsuit Knee Pad
    add_ellipsoid(f"KneePad_{sfx}", (0, 0.0, -0.042 * r_sc), (0.044 * r_sc, 0.055 * r_sc, 0.022 * r_sc), (0, 0, 0), mat_black, knee, 12, 8)

    # Anatomical Calf (gastrocnemius muscle bulge tapering to slim ankle) y=0 to y=-0.41
    calf_rings = [
        (0,  0.02,  0.00, 0.056 * r_sc, 0.058 * r_sc, 0.00),
        (0, -0.11,  0.012, 0.062 * r_sc, 0.066 * r_sc, -0.05), # calf muscle belly
        (0, -0.24,  0.006, 0.050 * r_sc, 0.052 * r_sc, 0.00),
        (0, -0.36,  0.00, 0.039 * r_sc, 0.042 * r_sc, 0.00),
        (0, -0.41,  0.00, 0.038 * r_sc, 0.041 * r_sc, 0.00),
    ]
    create_lofted_tube(f"Calf_{sfx}", calf_rings, mat_suit, parent=knee, subsurf=1)

    # 3. Ankle Joint (child of Knee at y = -0.41)
    ankle = bpy.data.objects.new(f"Ankle_{sfx}", None)
    ankle.location = (0, -0.41, 0.00)
    bpy.context.scene.collection.objects.link(ankle)
    ankle.parent = knee

    # Neoprene Dive Bootie + Foot Pocket
    boot_rings = [
        (0,  0.01,  0.00, 0.044, 0.048, 0.0),
        (0, -0.08, -0.015, 0.052, 0.044, 0.0),
        (0, -0.18, -0.022, 0.058, 0.036, 0.0),
        (0, -0.24, -0.020, 0.052, 0.024, 0.0),
    ]
    create_lofted_tube(f"Bootie_{sfx}", boot_rings, mat_black, parent=ankle, subsurf=1)

    # Stainless Steel Spring Heel Strap
    add_curve_tube(
        f"SpringStrap_{sfx}",
        [(-0.054, -0.10, -0.01), (-0.052, 0.03, 0.02), (0.0, 0.065, 0.035), (0.052, 0.03, 0.02), (0.054, -0.10, -0.01)],
        0.008, mat_metal, parent=ankle, bevel_res=4
    )

    # 4. Fin Joint (child of Ankle at y = -0.18) — High-detail Jet / Hydrofoil Blade Fin
    fin_pivot = bpy.data.objects.new(f"Fin_{sfx}", None)
    fin_pivot.location = (0, -0.18, -0.02)
    bpy.context.scene.collection.objects.link(fin_pivot)
    fin_pivot.parent = ankle

    # Contoured Hydrofoil Blade
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=10, y_subdivisions=14, size=1.0, location=(0, -0.26, 0))
    blade = bpy.context.active_object
    blade.name = f"FinBlade_{sfx}"
    blade.scale = (0.21, 0.54, 1.0)
    bpy.ops.object.transform_apply(scale=True)
    for v in blade.data.vertices:
        # t_y: 0 near foot pocket (y=0.01) -> 1 at tip (y=-0.53)
        t_y = max(0.0, min(1.0, (0.01 - v.co.y) / 0.54))
        # Realistic flared Jet/blade profile
        width_scale = 0.54 + 0.56 * math.sin(t_y * 1.45) + 0.08 * t_y
        v.co.x *= width_scale
        # Raised side rails + central scoop channel
        edge_factor = abs(v.co.x) / max(0.05, 0.105 * width_scale)
        v.co.z += 0.016 * (edge_factor ** 2) - 0.012 * math.sin(t_y * math.pi)
        # Subtle tip notch
        if t_y > 0.88 and edge_factor < 0.35:
            v.co.y += 0.035 * (1.0 - edge_factor / 0.35)
    solid = blade.modifiers.new("Solidify", "SOLIDIFY")
    solid.thickness = 0.014
    sub = blade.modifiers.new("Sub", "SUBSURF")
    sub.levels = 1
    bpy.ops.object.shade_smooth()
    blade.data.materials.append(mat_fin)
    blade.parent = fin_pivot

    # Side Stiffening Ribs
    for rx in (-1, 1):
        add_curve_tube(
            f"FinRail_{sfx}_{rx}",
            [(rx * 0.058, 0.00, 0.005), (rx * 0.095, -0.18, 0.010), (rx * 0.114, -0.38, 0.012), (rx * 0.108, -0.51, 0.006)],
            0.012, mat_black, parent=fin_pivot, bevel_res=5
        )
    return hip


def build_scuba_gear(is_female, mat_tank, mat_black, mat_metal, mat_accent, mat_yellow, spine_parent):
    """High-detail Backplate & Wing BCD, Aluminum/Steel Cylinder, DIN Valve, Routed Hoses, Octo & Weight Belt."""
    z_off = 0.0 if not is_female else -0.012

    # 1. Donut Wing BCD (contoured around back & sides of cylinder)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.175, minor_radius=0.044, major_segments=28, minor_segments=12, location=(0, 0.05, 0.145 + z_off))
    wing = bpy.context.active_object
    wing.name = "BCD_Donut_Wing"
    wing.scale = (1.06, 1.55, 0.62)
    bpy.ops.object.shade_smooth()
    wing.data.materials.append(mat_black)
    wing.parent = spine_parent

    # Wing accent trim
    bpy.ops.mesh.primitive_torus_add(major_radius=0.18, minor_radius=0.012, major_segments=28, minor_segments=8, location=(0, 0.05, 0.165 + z_off))
    wtrim = bpy.context.active_object
    wtrim.scale = (1.05, 1.54, 0.6)
    wtrim.data.materials.append(mat_accent)
    wtrim.parent = spine_parent

    # 2. Stainless Backplate
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0.06, 0.125 + z_off))
    bp = bpy.context.active_object
    bp.name = "Stainless_Backplate"
    bp.scale = (0.24, 0.36, 0.016)
    bp.data.materials.append(mat_metal)
    bp.parent = spine_parent

    # 3. Shoulder Harness Straps + Chest Buckle + Stainless D-Rings
    for sx in (-1, 1):
        sh_x = sx * (0.115 if is_female else 0.135)
        add_curve_tube(
            f"HarnessStrap_{sx}",
            [(sh_x * 0.85, 0.32, 0.11), (sh_x, 0.34, 0.02), (sh_x, 0.24, -0.105), (sh_x * 0.92, 0.05, -0.102), (sh_x * 0.95, -0.06, 0.02), (sh_x * 0.80, -0.08, 0.12)],
            0.018, mat_black, parent=spine_parent, bevel_res=4
        )
        # Stainless Chest D-ring
        bpy.ops.mesh.primitive_torus_add(major_radius=0.024, minor_radius=0.005, location=(sh_x * 1.02, 0.24, -0.118))
        dr = bpy.context.active_object
        dr.rotation_euler = (math.radians(90), 0, 0)
        dr.data.materials.append(mat_metal)
        dr.parent = spine_parent

    # Waist Weight Belt + Lead Pouches
    bpy.ops.mesh.primitive_torus_add(major_radius=0.155 if is_female else 0.172, minor_radius=0.018, major_segments=28, minor_segments=8, location=(0, -0.08, 0.0))
    belt = bpy.context.active_object
    belt.name = "Weight_Belt"
    belt.scale = (1.0, 1.0, 0.72)
    belt.rotation_euler = (math.radians(90), 0, 0)
    belt.data.materials.append(mat_black)
    belt.parent = spine_parent

    for sx in (-1, 1):
        px = sx * (0.155 if is_female else 0.175)
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(px, -0.08, 0.0))
        pouch = bpy.context.active_object
        pouch.scale = (0.042, 0.095, 0.068)
        pouch.data.materials.append(mat_black)
        pouch.parent = spine_parent

    # 4. Domed AL80 / Steel Scuba Cylinder + Tank Boot + Dual Cam Bands
    tank_z = 0.255 + z_off
    bpy.ops.mesh.primitive_uv_sphere_add(segments=26, ring_count=16, radius=0.092, location=(0, 0.03, tank_z))
    tank = bpy.context.active_object
    tank.name = "Scuba_Cylinder"
    for v in tank.data.vertices:
        if abs(v.co.y) > 0.015:
            v.co.y += 0.25 if v.co.y > 0 else -0.25
    bpy.ops.object.shade_smooth()
    tank.data.materials.append(mat_tank)
    tank.parent = spine_parent

    # Rubber Tank Boot (bottom rear at -Y)
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.095, depth=0.09, location=(0, -0.27, tank_z))
    boot = bpy.context.active_object
    boot.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.shade_smooth()
    boot.data.materials.append(mat_black)
    boot.parent = spine_parent

    # Dual Cam Bands
    for by in (-0.08, 0.16):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.096, minor_radius=0.012, major_segments=24, minor_segments=8, location=(0, by, tank_z))
        band = bpy.context.active_object
        band.rotation_euler = (math.radians(90), 0, 0)
        band.data.materials.append(mat_black)
        band.parent = spine_parent

    # 5. DIN Valve + 1st Stage Regulator + Handwheel
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.022, depth=0.095, location=(0, 0.37, tank_z))
    valve = bpy.context.active_object
    valve.rotation_euler = (math.radians(90), 0, 0)
    valve.data.materials.append(mat_metal)
    valve.parent = spine_parent

    # Valve Knob (right side)
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.028, depth=0.024, location=(0.055, 0.39, tank_z))
    knob = bpy.context.active_object
    knob.rotation_euler = (0, math.radians(90), 0)
    knob.data.materials.append(mat_black)
    knob.parent = spine_parent

    # 1st Stage Turret
    bpy.ops.mesh.primitive_cylinder_add(vertices=18, radius=0.032, depth=0.075, location=(0, 0.42, tank_z + 0.01))
    stage1 = bpy.context.active_object
    stage1.data.materials.append(mat_metal)
    stage1.parent = spine_parent

    # 6. Routed Braided Hoses:
    # Primary LP Hose (right side -> regulator mouth)
    add_curve_tube(
        "Primary_LP_Hose",
        [(0.025, 0.42, tank_z + 0.01), (0.14, 0.38, 0.18), (0.19, 0.48, 0.04), (0.14, 0.58, -0.02), (0.04, 0.65, -0.01)],
        0.010, mat_black, parent=spine_parent, bevel_res=5
    )
    # Yellow Octopus Hose + Secondary Regulator clipped on right chest
    add_curve_tube(
        "Octopus_Yellow_Hose",
        [(0.025, 0.41, tank_z), (0.16, 0.32, 0.14), (0.20, 0.20, -0.04), (0.13, 0.16, -0.12)],
        0.010, mat_yellow, parent=spine_parent, bevel_res=5
    )
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.030, depth=0.028, location=(0.12, 0.16, -0.12))
    octo = bpy.context.active_object
    octo.data.materials.append(mat_yellow)
    octo.parent = spine_parent

    # Left Inflator Corrugated Hose + Power Inflator
    add_curve_tube(
        "BCD_Inflator_Hose",
        [(-0.08, 0.34, 0.17), (-0.17, 0.35, 0.06), (-0.15, 0.24, -0.09), (-0.12, 0.14, -0.11)],
        0.017, mat_black, parent=spine_parent, bevel_res=5
    )


DIVER_VARIANTS = [
    # (filename, is_female, suit_rgba, accent_rgba, fin_rgba, tank_rgba, skin_rgba, hair_rgba, has_hood)
    ("diver_01.glb", False, (0.04, 0.06, 0.09, 1.0), (0.02, 0.52, 0.90, 1.0), (0.95, 0.80, 0.08, 1.0), (0.78, 0.82, 0.86, 1.0), (0.76, 0.56, 0.44, 1.0), (0.06, 0.05, 0.04, 1.0), False),
    ("diver_02.glb", True,  (0.05, 0.07, 0.11, 1.0), (0.94, 0.26, 0.46, 1.0), (0.98, 0.45, 0.58, 1.0), (0.80, 0.84, 0.88, 1.0), (0.82, 0.64, 0.52, 1.0), (0.08, 0.05, 0.03, 1.0), False),
    ("diver_03.glb", False, (0.03, 0.11, 0.18, 1.0), (0.06, 0.72, 0.84, 1.0), (0.04, 0.62, 0.94, 1.0), (0.88, 0.74, 0.12, 1.0), (0.68, 0.48, 0.36, 1.0), (0.12, 0.08, 0.05, 1.0), False),
    ("diver_04.glb", True,  (0.04, 0.08, 0.14, 1.0), (0.10, 0.78, 0.68, 1.0), (0.18, 0.84, 0.72, 1.0), (0.76, 0.80, 0.85, 1.0), (0.78, 0.58, 0.46, 1.0), (0.24, 0.14, 0.07, 1.0), False),
    ("diver_05.glb", False, (0.06, 0.06, 0.08, 1.0), (0.95, 0.42, 0.08, 1.0), (0.96, 0.46, 0.10, 1.0), (0.74, 0.78, 0.82, 1.0), (0.74, 0.55, 0.43, 1.0), (0.05, 0.04, 0.04, 1.0), True),
    ("diver_06.glb", True,  (0.08, 0.05, 0.14, 1.0), (0.68, 0.36, 0.96, 1.0), (0.22, 0.74, 0.96, 1.0), (0.82, 0.84, 0.86, 1.0), (0.84, 0.66, 0.55, 1.0), (0.05, 0.04, 0.05, 1.0), False),
    ("diver_07.glb", False, (0.04, 0.12, 0.10, 1.0), (0.16, 0.82, 0.48, 1.0), (0.14, 0.78, 0.44, 1.0), (0.78, 0.80, 0.84, 1.0), (0.58, 0.40, 0.30, 1.0), (0.04, 0.04, 0.04, 1.0), False),
    ("diver_08.glb", True,  (0.05, 0.06, 0.09, 1.0), (0.96, 0.76, 0.12, 1.0), (0.98, 0.82, 0.16, 1.0), (0.86, 0.72, 0.14, 1.0), (0.80, 0.62, 0.50, 1.0), (0.36, 0.24, 0.10, 1.0), False),
    ("diver_09.glb", False, (0.07, 0.05, 0.06, 1.0), (0.88, 0.16, 0.24, 1.0), (0.90, 0.20, 0.26, 1.0), (0.72, 0.76, 0.80, 1.0), (0.78, 0.60, 0.48, 1.0), (0.16, 0.10, 0.06, 1.0), False),
    ("diver_10.glb", True,  (0.03, 0.09, 0.16, 1.0), (0.14, 0.68, 0.98, 1.0), (0.96, 0.96, 0.98, 1.0), (0.78, 0.82, 0.86, 1.0), (0.74, 0.54, 0.42, 1.0), (0.07, 0.05, 0.04, 1.0), False),
    ("diver_11.glb", False, (0.05, 0.06, 0.08, 1.0), (0.75, 0.80, 0.85, 1.0), (0.08, 0.09, 0.11, 1.0), (0.76, 0.80, 0.84, 1.0), (0.82, 0.64, 0.52, 1.0), (0.28, 0.20, 0.12, 1.0), True),
    ("diver_12.glb", True,  (0.10, 0.04, 0.08, 1.0), (0.98, 0.46, 0.28, 1.0), (0.98, 0.54, 0.24, 1.0), (0.80, 0.84, 0.88, 1.0), (0.80, 0.62, 0.51, 1.0), (0.14, 0.07, 0.04, 1.0), False),
]


def build_one_diver(spec, out_path, render_preview_path=None):
    fname, is_female, suit_rgba, accent_rgba, fin_rgba, tank_rgba, skin_rgba, hair_rgba, has_hood = spec
    clear_scene()

    mat_suit = make_mat("WetsuitMat", suit_rgba, roughness=0.58, coat=0.22)
    mat_accent = make_mat("AccentMat", accent_rgba, roughness=0.42, coat=0.35)
    mat_fin = make_mat("FinMat", fin_rgba, roughness=0.32, coat=0.42)
    mat_tank = make_mat("TankMat", tank_rgba, roughness=0.20, metallic=0.90, coat=0.25)
    mat_skin = make_mat("SkinMat", skin_rgba, roughness=0.44, subsurface=0.28, coat=0.12)
    mat_hair = make_mat("HairMat", hair_rgba, roughness=0.52, coat=0.18)
    mat_glass = make_mat("MaskGlassMat", (0.72, 0.92, 0.98, 1.0), roughness=0.05, coat=0.95, alpha=0.28)
    mat_black = make_mat("GearBlackMat", (0.035, 0.04, 0.05, 1.0), roughness=0.62, coat=0.12)
    mat_metal = make_mat("MetalMat", (0.80, 0.84, 0.88, 1.0), roughness=0.18, metallic=0.95)
    mat_yellow = make_mat("OctoYellowMat", (0.96, 0.80, 0.06, 1.0), roughness=0.38, coat=0.25)

    # Root Spine pivot
    spine = bpy.data.objects.new("Spine", None)
    spine.location = (0, 0, 0)
    bpy.context.scene.collection.objects.link(spine)

    build_sculpted_torso(is_female, mat_suit, mat_accent, spine)
    build_sculpted_head(is_female, mat_skin, mat_hair, mat_suit, mat_glass, mat_black, mat_accent, spine, has_hood=has_hood)
    build_sculpted_arm(-1, is_female, mat_suit, mat_skin, mat_black, mat_accent, spine)
    build_sculpted_arm( 1, is_female, mat_suit, mat_skin, mat_black, mat_accent, spine)
    build_biomechanical_leg(-1, is_female, mat_suit, mat_fin, mat_black, mat_metal, spine)
    build_biomechanical_leg( 1, is_female, mat_suit, mat_fin, mat_black, mat_metal, spine)
    build_scuba_gear(is_female, mat_tank, mat_black, mat_metal, mat_accent, mat_yellow, spine)

    # Convert curves to meshes before glTF export so hoses & straps export cleanly
    bpy.ops.object.select_all(action='DESELECT')
    for obj in list(bpy.context.scene.objects):
        if obj.type == 'CURVE':
            bpy.context.view_layer.objects.active = obj
            obj.select_set(True)
            bpy.ops.object.convert(target='MESH')
            obj.select_set(False)

    # Export GLB
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_normals=True,
        export_materials="EXPORT",
        export_yup=True,
    )
    size_kb = os.path.getsize(out_path) / 1024
    print(f"[Diver GLB] {fname} ({'Female' if is_female else 'Male'}) -> {size_kb:.1f} KB")

    # Optional Cycles preview render for direct visual self-inspection!
    if render_preview_path:
        scene = bpy.context.scene
        scene.render.engine = 'CYCLES'
        scene.cycles.device = 'CPU'
        scene.cycles.samples = 16
        scene.cycles.use_denoising = True
        scene.cycles.max_bounces = 4
        scene.render.resolution_x = 960
        scene.render.resolution_y = 640
        scene.render.image_settings.file_format = 'PNG'

        world = bpy.data.worlds.new("UW")
        scene.world = world
        world.use_nodes = True
        bg = world.node_tree.nodes.get("Background")
        bg.inputs["Color"].default_value = (0.02, 0.14, 0.24, 1.0)
        bg.inputs["Strength"].default_value = 0.85

        for name, loc, energy, col in [
            ("Key", (2.2, 1.8, 2.4), 240, (0.95, 0.98, 1.0)),
            ("Fill", (-2.0, 1.2, -1.2), 110, (0.45, 0.82, 1.0)),
            ("Rim", (0.0, -2.5, 1.8), 140, (0.75, 0.95, 1.0)),
        ]:
            ld = bpy.data.lights.new(name, type='AREA')
            ld.energy = energy
            ld.color = col
            ld.size = 2.0
            lo = bpy.data.objects.new(name, ld)
            lo.location = loc
            direction = Vector((0, -0.1, 0.05)) - Vector(loc)
            lo.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
            scene.collection.objects.link(lo)

        cd = bpy.data.cameras.new("Cam")
        cd.lens = 50
        cam = bpy.data.objects.new("Cam", cd)
        cam.location = (1.65, 1.45, 0.65)
        direction = Vector((0.0, -0.18, 0.05)) - cam.location
        cam.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
        scene.collection.objects.link(cam)
        scene.camera = cam

        scene.render.filepath = render_preview_path
        bpy.ops.render.render(write_still=True)
        print(f"[Preview Rendered] {render_preview_path}")


if __name__ == "__main__":
    for idx, spec in enumerate(DIVER_VARIANTS):
        out_p = os.path.join(DIVERS_DIR, spec[0])
        prev_p = None
        if idx == 0:
            prev_p = os.path.join(PREVIEW_DIR, "diver_male_r1.png")
        elif idx == 1:
            prev_p = os.path.join(PREVIEW_DIR, "diver_female_r1.png")
        build_one_diver(spec, out_p, render_preview_path=prev_p)
    # Also copy diver_01.glb as fallback src/assets/diver.glb
    import shutil
    shutil.copyfile(os.path.join(DIVERS_DIR, "diver_01.glb"), MAIN_DIVER_GLB)
    print("[ALL 12 ANATOMICAL MALE & FEMALE DIVER GLBs GENERATED]")
