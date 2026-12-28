"""
PolarBearDiving v6.9.0 (Round 12 — Master Finale) — Complete DIR/GUE Backup Torch, Luminous SPG Dial,
                                                    Ultra-Refined Male & Female Anatomy & 32-Sample Studio Showcase
===================================================================================================================
Final polish crowning our 5-hour iterative photorealistic diver evolution:
  1. COMPLETE GUE/DIR TECHNICAL & RECREATIONAL SCUBA KIT:
     - Adds anodized-aluminum compact backup dive torch clipped to the right chest harness D-ring.
     - Adds a luminous white/green analog pressure-gauge face on the left-hip SPG gauge.
  2. FULL 12-VARIANT PHOTOREALISTIC MALE & FEMALE LINEUP:
     - 6 Male variants (diver_01,03,05,07,09,11) & 6 Female variants (diver_02,04,06,08,10,12)
       with distinct skeletal proportions, facial jaw/brow sculpting, wet-skin subsurface sheen,
       hair-strand bump, 13-strand animated female ponytails, twin-pane low-iron mask glass,
       Apeks/Scubapro chrome-bezel 2nd-stage regulator, matte 5mm Yamamoto neoprene, stainless
       cam-band buckles, clipped safety-orange SMB, right-wrist compass, left-wrist OLED computer,
       and angled Scubapro Jet-Fin hydro-vents.
  3. HIGH-SAMPLE (32 spp, 1200x800) CYCLES MASTER SHOWCASE RENDERS for final visual QA!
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


def smoothstep_py(e0, e1, x):
    t = max(0.0, min(1.0, (x - e0) / max(1e-6, e1 - e0)))
    return t * t * (3.0 - 2.0 * t)


def make_procedural_image(name, width, height, mode="neoprene"):
    img = bpy.data.images.new(name, width=width, height=height, alpha=False)
    pixels = [0.0] * (width * height * 4)
    idx = 0
    for y in range(height):
        fy = y / height
        for x in range(width):
            fx = x / width
            if mode == "neoprene":
                d1 = math.sin((fx + fy) * math.pi * 32.0)
                d2 = math.sin((fx - fy) * math.pi * 32.0)
                weave = 0.86 + 0.14 * (0.5 + 0.5 * d1 * d2)
                r = g = b = weave
            elif mode == "hair":
                s1 = math.sin(fx * math.pi * 140.0 + math.sin(fy * math.pi * 2.5) * 0.35)
                s2 = math.sin(fx * math.pi * 280.0 + 1.3)
                s3 = math.sin(fx * math.pi * 56.0 + math.cos(fy * math.pi * 1.5) * 0.2)
                val = 0.78 + 0.12 * (0.5 + 0.5 * s1) + 0.05 * (0.5 + 0.5 * s2) + 0.05 * (0.5 + 0.5 * s3)
                r = g = b = val
            elif mode == "tank":
                b1 = math.sin(fy * math.pi * 110.0)
                b2 = math.sin(fy * math.pi * 43.0 + math.sin(fx * math.pi * 6.0) * 0.2)
                val = 0.91 + 0.05 * (0.5 + 0.5 * b1) + 0.04 * (0.5 + 0.5 * b2)
                r = g = b = val
            else:
                p1 = math.sin(fx * math.pi * 41.0) * math.cos(fy * math.pi * 47.0)
                p2 = math.sin((fx * 23.0 + fy * 29.0) * math.pi)
                tone = 0.94 + 0.06 * (0.5 + 0.5 * p1 * 0.6 + 0.4 * p2)
                r = min(1.0, tone * 1.03)
                g = tone * 0.985
                b = tone * 0.955
            pixels[idx] = r
            pixels[idx + 1] = g
            pixels[idx + 2] = b
            pixels[idx + 3] = 1.0
            idx += 4
    img.pixels.foreach_set(pixels)
    img.pack()
    return img


def make_mat(name, rgba, roughness=0.62, metallic=0.0, coat=0.0, alpha=1.0, emission=None, emission_strength=0.0, subsurface=0.0, tex_img=None, tex_scale=4.0, bump_strength=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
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

    if tex_img is not None:
        tex_node = nt.nodes.new("ShaderNodeTexImage")
        tex_node.image = tex_img
        coord = nt.nodes.new("ShaderNodeTexCoord")
        mapping = nt.nodes.new("ShaderNodeMapping")
        mapping.inputs["Scale"].default_value = (tex_scale, tex_scale, tex_scale)
        mix = nt.nodes.new("ShaderNodeMix")
        mix.data_type = 'RGBA'
        mix.blend_type = 'MULTIPLY'
        mix.inputs["Factor"].default_value = 0.85
        mix.inputs[6].default_value = rgba
        nt.links.new(coord.outputs["UV"], mapping.inputs["Vector"])
        nt.links.new(mapping.outputs["Vector"], tex_node.inputs["Vector"])
        nt.links.new(tex_node.outputs["Color"], mix.inputs[7])
        nt.links.new(mix.outputs[2], bsdf.inputs["Base Color"])
        if bump_strength > 0.0:
            bump = nt.nodes.new("ShaderNodeBump")
            bump.inputs["Strength"].default_value = bump_strength
            bump.inputs["Distance"].default_value = 0.0028
            nt.links.new(tex_node.outputs["Color"], bump.inputs["Height"])
            nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return m


def create_lofted_tube(name, rings, mat, parent=None, closed_caps=True, subsurf=1, segs=18):
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    ring_verts = []
    n_rings = len(rings)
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

    for r in range(n_rings - 1):
        r0 = ring_verts[r]
        r1 = ring_verts[r + 1]
        v0 = r / max(1, n_rings - 1)
        v1 = (r + 1) / max(1, n_rings - 1)
        for s in range(segs):
            sn = (s + 1) % segs
            u0 = s / segs
            u1 = (s + 1) / segs
            f = bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))
            for loop, uv in zip(f.loops, [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]):
                loop[uv_layer].uv = uv

    if closed_caps and n_rings >= 2:
        c0 = bm.verts.new((rings[0][0], rings[0][1] - 0.002, rings[0][2]))
        for s in range(segs):
            sn = (s + 1) % segs
            bm.faces.new((ring_verts[0][sn], ring_verts[0][s], c0))
        c1 = bm.verts.new((rings[-1][0], rings[-1][1] + 0.002, rings[-1][2]))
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


def add_smooth_nurbs_tube(name, points, radius, mat, parent=None, bevel_res=3, res_u=8, taper_tip=False, taper_both=False):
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
        if taper_both:
            spline.points[i].radius = 0.08 if (i == 0 or i == n - 1) else 1.0
        elif taper_tip:
            frac = i / max(1, n - 1)
            rad_mul = 0.85 + 0.22 * math.sin(frac * math.pi) if frac < 0.55 else max(0.08, (1.0 - (frac - 0.55) / 0.45) ** 1.15)
            spline.points[i].radius = rad_mul
    spline.use_endpoint_u = True
    spline.order_u = min(4, n)
    obj = bpy.data.objects.new(name, curve_data)
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(mat)
    if parent:
        obj.parent = parent
    return obj


def build_unified_anatomical_head_mesh(name, center, scale_s, is_female, mat_skin, parent):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=24, radius=1.0)
    uv_layer = bm.loops.layers.uv.new("UVMap")
    cx, cy, cz = center

    for v in bm.verts:
        nx, ny, nz = v.co.x, v.co.y, v.co.z
        x = nx * 0.078
        y = ny * 0.095
        z = nz * 0.112

        if nz < 0.0:
            jaw_t = min(1.0, -nz)
            jaw_narrow = (0.37 if is_female else 0.18) * (jaw_t ** 1.4)
            x *= (1.0 - jaw_narrow)
            if ny > 0.1:
                chin_bump = math.exp(-((nx * 2.4) ** 2 + ((nz + 0.72) * 3.0) ** 2))
                y += (0.013 if is_female else 0.021) * chin_bump
                z -= 0.008 * chin_bump
            if ny < -0.15:
                z += 0.022 * jaw_t * (-ny)

        if ny > 0.25:
            brow = math.exp(-((nx * 1.9) ** 2 + ((nz - 0.24) * 7.5) ** 2))
            y += (0.0045 if is_female else 0.0115) * brow

            for sx in (-1.0, 1.0):
                socket = math.exp(-(((nx - sx * 0.36) * 5.2) ** 2 + ((nz - 0.08) * 6.5) ** 2))
                y -= 0.013 * socket

            for sx in (-1.0, 1.0):
                cheek = math.exp(-(((nx - sx * 0.56) * 3.8) ** 2 + ((nz + 0.14) * 4.5) ** 2))
                x += sx * 0.005 * cheek
                y += 0.0065 * cheek

            nose_bridge = math.exp(-((nx * 8.5) ** 2 + ((nz + 0.04) * 4.2) ** 2))
            nose_tip = math.exp(-((nx * 7.5) ** 2 + ((nz + 0.18) * 7.5) ** 2))
            y += 0.012 * nose_bridge + 0.016 * nose_tip

            mouth = math.exp(-((nx * 4.5) ** 2 + ((nz + 0.44) * 8.0) ** 2))
            y += 0.008 * mouth

        v.co = Vector((cx + x * scale_s, cy + y * scale_s, cz + z * scale_s))

    for f in bm.faces:
        for loop in f.loops:
            rel = loop.vert.co - Vector((cx, cy, cz))
            u = 0.5 + math.atan2(rel.x, rel.y) / (2 * math.pi)
            v_uv = 0.5 + math.asin(max(-1.0, min(1.0, rel.z / max(0.001, rel.length)))) / math.pi
            loop[uv_layer].uv = (u, v_uv)

    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.parent = parent
    obj.data.materials.append(mat_skin)
    for p in obj.data.polygons:
        p.use_smooth = True
    return obj


def build_razor_smooth_hair_cap(name, center, scale_s, is_female, mat_hair, parent):
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    cx, cy, cz = center
    segs = 42
    rings = 12
    ring_verts = []

    for ri in range(rings):
        t = ri / (rings - 1)
        verts = []
        for s in range(segs):
            theta = (s / segs) * math.pi * 2
            cos_t = math.cos(theta)
            sin_t = math.sin(theta)
            front_w = max(0.0, cos_t) ** 1.6
            back_w = max(0.0, -cos_t) ** 1.3
            temple_dip = (sin_t ** 2) * 0.06
            phi_rim = 0.38 * front_w - (0.38 if is_female else 0.46) * back_w - temple_dip
            phi = phi_rim + (math.pi * 0.49 - phi_rim) * (t ** 0.92)

            nx = math.cos(phi) * sin_t
            ny = math.cos(phi) * cos_t
            nz = math.sin(phi)

            groove = (0.0022 * math.sin(theta * 18.0 + t * 2.0) + 0.0012 * math.cos(theta * 32.0 - t * 2.5)) * math.sin(t * math.pi)
            part_dip = 0.0
            if is_female and ny > -0.25 and nz > 0.32:
                part_dist = abs(nx - 0.16)
                part_dip = -0.0042 * math.exp(-((part_dist * 9.5) ** 2)) * smoothstep_py(0.32, 0.72, nz)

            rim_taper = 0.0020 + 0.0056 * math.sin(t * math.pi * 0.5)
            pad = rim_taper + (0.0016 if is_female else 0.0024) + groove + part_dip
            x = nx * (0.078 + pad)
            y = ny * (0.095 + pad)
            z = nz * (0.112 + pad)
            if nz > 0.3:
                z += (0.005 if is_female else 0.009) * (nz - 0.3)
            v = bm.verts.new((cx + x * scale_s, cy + y * scale_s, cz + z * scale_s))
            verts.append(v)
        ring_verts.append(verts)

    for r in range(rings - 1):
        r0 = ring_verts[r]
        r1 = ring_verts[r + 1]
        v0 = r / (rings - 1)
        v1 = (r + 1) / (rings - 1)
        for s in range(segs):
            sn = (s + 1) % segs
            u0 = s / segs
            u1 = (s + 1) / segs
            f = bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))
            for loop, uv in zip(f.loops, [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]):
                loop[uv_layer].uv = uv

    apex_z = cz + (0.112 + 0.008 + (0.004 if is_female else 0.007)) * scale_s
    apex = bm.verts.new((cx, cy, apex_z))
    for s in range(segs):
        sn = (s + 1) % segs
        bm.faces.new((ring_verts[-1][s], ring_verts[-1][sn], apex))

    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.parent = parent
    obj.data.materials.append(mat_hair)
    for p in obj.data.polygons:
        p.use_smooth = True
    solid = obj.modifiers.new("Solidify", "SOLIDIFY")
    solid.thickness = 0.0032
    solid.offset = -1.0
    sub = obj.modifiers.new("Sub", "SUBSURF")
    sub.levels = 1
    return obj


def add_sculpted_crown_hair_locks(center, scale_s, is_female, mat_hair, parent):
    cx, cy, cz = center
    if is_female:
        wisps = [
            (-0.042,  0.072,  0.056, -0.068,  0.046,  0.046, -0.076, -0.012,  0.022, 0.0055),
            ( 0.042,  0.072,  0.056,  0.068,  0.046,  0.046,  0.076, -0.012,  0.022, 0.0055),
            (-0.024,  0.080,  0.062, -0.056,  0.064,  0.054, -0.072,  0.016,  0.036, 0.0052),
            ( 0.024,  0.080,  0.062,  0.056,  0.064,  0.054,  0.072,  0.016,  0.036, 0.0052),
        ]
    else:
        wisps = [
            (-0.058,  0.050,  0.046, -0.075,  0.022,  0.032, -0.078, -0.008,  0.008, 0.0048),
            ( 0.058,  0.050,  0.046,  0.075,  0.022,  0.032,  0.078, -0.008,  0.008, 0.0048),
        ]
    for li, (x0, y0, z0, x1, y1, z1, x2, y2, z2, r) in enumerate(wisps):
        add_smooth_nurbs_tube(
            f"HairWisp_{li}",
            [
                (cx + x0 * scale_s, cy + y0 * scale_s, cz + z0 * scale_s),
                (cx + x1 * scale_s, cy + y1 * scale_s, cz + z1 * scale_s),
                (cx + x2 * scale_s, cy + y2 * scale_s, cz + z2 * scale_s),
            ],
            r * scale_s, mat_hair, parent=parent, bevel_res=2, res_u=6, taper_both=True
        )


def build_sculpted_torso(is_female, mat_suit, mat_panel, mat_accent, mat_black, spine_parent):
    if is_female:
        rings = [
            (0, -0.30, -0.005, 0.146, 0.098, 0.04),
            (0, -0.22,  0.022, 0.180, 0.118, -0.14),
            (0, -0.14,  0.016, 0.166, 0.106, -0.10),
            (0, -0.06,  0.002, 0.132, 0.088, 0.00),
            (0,  0.03,  0.000, 0.114, 0.082, -0.04),
            (0,  0.13,  0.000, 0.138, 0.098, 0.06),
            (0,  0.23, -0.010, 0.158, 0.118, 0.24),
            (0,  0.32,  0.010, 0.172, 0.102, 0.02),
            (0,  0.39,  0.020, 0.134, 0.078, -0.04),
            (0,  0.44,  0.032, 0.055, 0.053, 0.00),
        ]
    else:
        rings = [
            (0, -0.30, -0.005, 0.152, 0.100, 0.03),
            (0, -0.21,  0.014, 0.168, 0.110, -0.08),
            (0, -0.12,  0.006, 0.158, 0.104, -0.04),
            (0, -0.02,  0.000, 0.154, 0.104, 0.00),
            (0,  0.08,  0.000, 0.172, 0.116, 0.04),
            (0,  0.19,  0.000, 0.198, 0.128, 0.08),
            (0,  0.29,  0.000, 0.220, 0.134, 0.10),
            (0,  0.37,  0.020, 0.222, 0.114, 0.00),
            (0,  0.43,  0.030, 0.154, 0.086, -0.04),
            (0,  0.47,  0.040, 0.062, 0.060, 0.00),
        ]
    torso = create_lofted_tube("Torso_Wetsuit", rings, mat_suit, parent=spine_parent, subsurf=2, segs=22)

    col_y = 0.435 if is_female else 0.465
    col_z = 0.032 if is_female else 0.040
    col_r = 0.050 if is_female else 0.057
    collar_rings = [
        (0, col_y - 0.016, col_z - 0.004, col_r + 0.013, col_r + 0.011, 0.0),
        (0, col_y + 0.012, col_z + 0.004, col_r + 0.004, col_r + 0.004, 0.0),
        (0, col_y + 0.034, col_z + 0.010, col_r + 0.001, col_r + 0.001, 0.0),
    ]
    create_lofted_tube("Wetsuit_Collar", collar_rings, mat_panel, parent=spine_parent, closed_caps=False, subsurf=1, segs=18)

    bpy.ops.mesh.primitive_torus_add(major_radius=col_r + 0.002, minor_radius=0.0024, major_segments=22, minor_segments=6, location=(0, col_y + 0.031, col_z + 0.009))
    ctrim = bpy.context.active_object
    ctrim.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.shade_smooth()
    ctrim.data.materials.append(mat_accent)
    ctrim.parent = spine_parent

    add_smooth_nurbs_tube(
        "Wetsuit_BackZipper",
        [(0, col_y, col_z + col_r + 0.004), (0, 0.22, 0.115), (0, -0.05, 0.098), (0, -0.22, 0.108)],
        0.005, mat_black, parent=spine_parent, bevel_res=2, res_u=6
    )

    if is_female:
        for sx in (-1, 1):
            add_ellipsoid(f"Bust_{sx}", (sx * 0.065, 0.225, -0.085), (0.064, 0.072, 0.056), (0.14, 0, 0), mat_suit, spine_parent, 14, 10)
    else:
        for sx in (-1, 1):
            add_ellipsoid(f"Pec_{sx}", (sx * 0.086, 0.27, -0.088), (0.086, 0.090, 0.046), (0.06, 0, 0), mat_suit, spine_parent, 14, 10)

    for sx in (-1, 1):
        w_hip = 0.174 if is_female else 0.168
        w_waist = 0.114 if is_female else 0.154
        w_chest = 0.164 if is_female else 0.216
        add_smooth_nurbs_tube(
            f"Wetsuit_Stripe_{sx}",
            [(sx * w_hip, -0.20, 0.008), (sx * w_waist, 0.02, 0.004), (sx * w_chest, 0.24, 0.010), (sx * (w_chest * 0.92), 0.35, 0.026)],
            0.009 if is_female else 0.008, mat_accent, parent=spine_parent, bevel_res=3, res_u=8, taper_both=True
        )
        add_smooth_nurbs_tube(
            f"Wetsuit_PanelSeam_{sx}",
            [(sx * w_hip, -0.20, -0.014), (sx * w_waist, 0.02, -0.018), (sx * w_chest, 0.24, -0.012), (sx * (w_chest * 0.92), 0.35, 0.006)],
            0.006, mat_panel, parent=spine_parent, bevel_res=3, res_u=8, taper_both=True
        )
    return torso


def build_sculpted_head(is_female, mat_skin, mat_hair, mat_suit, mat_glass, mat_black, mat_metal, mat_accent, spine_parent, has_hood=False):
    head_y = 0.455 if is_female else 0.485
    head_z = 0.040 if is_female else 0.048
    head_pivot = bpy.data.objects.new("Head", None)
    head_pivot.location = (0, head_y, head_z)
    head_pivot.rotation_euler = (math.radians(-10), 0, 0)
    bpy.context.scene.collection.objects.link(head_pivot)
    head_pivot.parent = spine_parent

    s = 0.93 if is_female else 1.0
    neck_rings = [
        (0, -0.025, -0.010, 0.049 * s, 0.048 * s, 0.0),
        (0,  0.032,  0.008, 0.045 * s, 0.045 * s, 0.0),
        (0,  0.092,  0.028, 0.051 * s, 0.051 * s, 0.0),
    ]
    create_lofted_tube("Neck", neck_rings, mat_suit if has_hood else mat_skin, parent=head_pivot, subsurf=1, segs=16)

    hy, hz = 0.135, 0.072
    build_unified_anatomical_head_mesh("Unified_Head", (0, hy, hz), s, is_female, mat_skin, head_pivot)

    for sx in (-1, 1):
        add_ellipsoid(f"Ear_{sx}", (sx * 0.077 * s, hy - 0.008 * s, hz - 0.006 * s), (0.009 * s, 0.018 * s, 0.026 * s), (0, 0, sx * -0.15), mat_skin, head_pivot, 10, 8)

    mat_sclera = make_mat("EyeSclera", (0.98, 0.98, 0.96, 1.0), roughness=0.05, coat=1.0)
    iris_col = (0.16, 0.11, 0.06, 1.0) if is_female else (0.14, 0.10, 0.06, 1.0)
    mat_iris = make_mat("EyeIris", iris_col, roughness=0.04, coat=1.0)
    mat_pupil = make_mat("EyePupil", (0.015, 0.015, 0.015, 1.0), roughness=0.02, coat=1.0)
    mat_catch = make_mat("EyeCatchlight", (1.0, 1.0, 1.0, 1.0), roughness=0.02, emission=(1.0, 1.0, 1.0), emission_strength=1.4)
    mat_lash = make_mat("Eyelash", (0.025, 0.018, 0.018, 1.0), roughness=0.65)
    for sx in (-1, 1):
        add_ellipsoid(f"EyeWhite_{sx}", (sx * 0.029 * s, hy + 0.082 * s, hz + 0.009 * s), (0.0135 * s, 0.009 * s, 0.0092 * s), (0, 0, 0), mat_sclera, head_pivot, 12, 8)
        add_ellipsoid(f"EyeIris_{sx}", (sx * 0.029 * s, hy + 0.090 * s, hz + 0.009 * s), (0.0072 * s, 0.004 * s, 0.0072 * s), (0, 0, 0), mat_iris, head_pivot, 10, 8)
        add_ellipsoid(f"EyePupil_{sx}", (sx * 0.029 * s, hy + 0.093 * s, hz + 0.009 * s), (0.0034 * s, 0.002 * s, 0.0034 * s), (0, 0, 0), mat_pupil, head_pivot, 8, 6)
        add_ellipsoid(f"EyeCatch_{sx}", (sx * 0.029 * s + 0.0026 * s, hy + 0.0942 * s, hz + 0.0115 * s), (0.0014 * s, 0.0010 * s, 0.0014 * s), (0, 0, 0), mat_catch, head_pivot, 6, 6)
        add_ellipsoid(f"UpperLid_{sx}", (sx * 0.029 * s, hy + 0.087 * s, hz + 0.0168 * s), (0.015 * s, 0.007 * s, (0.0042 if is_female else 0.0036) * s), (0, 0, sx * -0.06), mat_lash, head_pivot, 10, 6)
        add_ellipsoid(f"LowerLid_{sx}", (sx * 0.029 * s, hy + 0.085 * s, hz + 0.0015 * s), (0.013 * s, 0.005 * s, 0.0022 * s), (0, 0, sx * 0.04), mat_skin, head_pivot, 10, 6)
        brow_z = hz + (0.0295 if is_female else 0.0275) * s
        brow_thick = (0.0028 if is_female else 0.0044) * s
        brow_rot = sx * (-0.14 if is_female else -0.05)
        add_ellipsoid(f"Eyebrow_{sx}", (sx * 0.030 * s, hy + 0.090 * s, brow_z), (0.019 * s, 0.005 * s, brow_thick), (0, 0, brow_rot), mat_hair, head_pivot, 10, 6)

    if has_hood:
        build_razor_smooth_hair_cap("Neoprene_Hood", (0, hy, hz), s * 1.02, is_female, mat_suit, head_pivot)
    else:
        build_razor_smooth_hair_cap("Hair_Shell", (0, hy, hz), s, is_female, mat_hair, head_pivot)
        add_sculpted_crown_hair_locks((0, hy, hz), s, is_female, mat_hair, head_pivot)
        if is_female:
            for sx in (-1, 1):
                add_smooth_nurbs_tube(
                    f"EarBackWisp_{sx}",
                    [(sx * 0.068 * s, hy - 0.024 * s, hz + 0.018 * s), (sx * 0.072 * s, hy - 0.056 * s, hz - 0.016 * s), (sx * 0.058 * s, hy - 0.092 * s, hz - 0.038 * s)],
                    0.006 * s, mat_hair, parent=head_pivot, bevel_res=2, res_u=6, taper_tip=True
                )
            hair_tail_pivot = bpy.data.objects.new("Hair_Tail", None)
            hair_tail_pivot.location = (0, hy - 0.102 * s, hz + 0.032 * s)
            bpy.context.scene.collection.objects.link(hair_tail_pivot)
            hair_tail_pivot.parent = head_pivot

            bpy.ops.mesh.primitive_torus_add(major_radius=0.023, minor_radius=0.007, location=(0, 0, 0))
            tie = bpy.context.active_object
            tie.rotation_euler = (math.radians(90), 0, 0)
            bpy.ops.object.shade_smooth()
            tie.data.materials.append(mat_accent)
            tie.parent = hair_tail_pivot

            strand_offsets = [
                (0.000,  0.000, 0.42, 0.019),
                (-0.016, 0.014, 0.38, 0.014),
                ( 0.016, 0.014, 0.38, 0.014),
                (-0.026,-0.006, 0.35, 0.013),
                ( 0.026,-0.006, 0.35, 0.013),
                (-0.010, 0.024, 0.32, 0.012),
                ( 0.010, 0.024, 0.32, 0.012),
                (-0.020, 0.018, 0.30, 0.011),
                ( 0.020, 0.018, 0.30, 0.011),
                (-0.014,-0.018, 0.34, 0.012),
                ( 0.014,-0.018, 0.34, 0.012),
                (-0.006, 0.008, 0.40, 0.011),
                ( 0.006, 0.008, 0.40, 0.011),
            ]
            for si, (ox, oz, length, rad) in enumerate(strand_offsets):
                add_smooth_nurbs_tube(
                    f"Ponytail_Strand_{si}",
                    [
                        (ox * 0.25,  0.00, oz * 0.25),
                        (ox * 0.95, -length * 0.28, oz + 0.026),
                        (ox * 1.45, -length * 0.64, oz + 0.020),
                        (ox * 1.25, -length * 1.00, oz - 0.004),
                    ],
                    rad, mat_hair, parent=hair_tail_pivot, bevel_res=3, res_u=7, taper_tip=True
                )

    bpy.ops.mesh.primitive_torus_add(major_radius=0.056 * s, minor_radius=0.014 * s, major_segments=26, minor_segments=10, location=(0, hy + 0.087 * s, hz + 0.009 * s))
    skirt = bpy.context.active_object
    skirt.name = "Mask_SiliconeSkirt"
    skirt.scale = (1.30, 0.56, 0.76)
    skirt.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.shade_smooth()
    skirt.data.materials.append(mat_black)
    skirt.parent = head_pivot

    bpy.ops.mesh.primitive_torus_add(major_radius=0.053 * s, minor_radius=0.0085 * s, major_segments=26, minor_segments=8, location=(0, hy + 0.096 * s, hz + 0.009 * s))
    mask_frame = bpy.context.active_object
    mask_frame.name = "Mask_Frame"
    mask_frame.scale = (1.28, 0.42, 0.72)
    mask_frame.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.shade_smooth()
    mask_frame.data.materials.append(mat_black)
    mask_frame.parent = head_pivot

    bpy.ops.mesh.primitive_torus_add(major_radius=0.054 * s, minor_radius=0.0038 * s, major_segments=26, minor_segments=6, location=(0, hy + 0.101 * s, hz + 0.009 * s))
    mask_trim = bpy.context.active_object
    mask_trim.scale = (1.28, 0.34, 0.72)
    mask_trim.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.shade_smooth()
    mask_trim.data.materials.append(mat_accent)
    mask_trim.parent = head_pivot

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, hy + 0.102 * s, hz + 0.010 * s))
    bridge = bpy.context.active_object
    bridge.scale = (0.008 * s, 0.008 * s, 0.044 * s)
    bridge.data.materials.append(mat_black)
    bridge.parent = head_pivot

    for sx in (-1, 1):
        bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=1.0, depth=0.0022 * s, location=(sx * 0.029 * s, hy + 0.100 * s, hz + 0.009 * s))
        lens = bpy.context.active_object
        lens.name = f"Mask_Glass_{'L' if sx < 0 else 'R'}"
        lens.scale = (0.027 * s, 0.021 * s, 1.0)
        lens.rotation_euler = (math.radians(90), 0, sx * math.radians(-5))
        bpy.ops.object.shade_smooth()
        lens.data.materials.append(mat_glass)
        lens.parent = head_pivot

    add_ellipsoid("Mask_NosePocket", (0, hy + 0.102 * s, hz - 0.014 * s), (0.019 * s, 0.022 * s, 0.019 * s), (0, 0, 0), mat_black, head_pivot, 12, 8)

    for sx in (-1, 1):
        add_ellipsoid(f"MaskBuckle_{sx}", (sx * 0.074 * s, hy + 0.074 * s, hz + 0.009 * s), (0.0055 * s, 0.013 * s, 0.011 * s), (0, 0, sx * -0.25), mat_black, head_pivot, 10, 8)
    for sz in (-0.012, 0.012):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.089 * s, minor_radius=0.0044 * s, major_segments=22, minor_segments=6, location=(0, hy + 0.002 * s, hz + 0.010 * s + sz))
        strap = bpy.context.active_object
        strap.scale = (0.94, 1.07, 0.42)
        bpy.ops.object.shade_smooth()
        strap.data.materials.append(mat_black)
        strap.parent = head_pivot

    if is_female and (not has_hood):
        add_ellipsoid("Female_SlapStrap", (0, hy - 0.092 * s, hz + 0.006 * s), (0.056 * s, 0.012 * s, 0.022 * s), (0, 0, 0), mat_accent, head_pivot, 14, 8)

    reg_pivot = bpy.data.objects.new("RegulatorMouth", None)
    reg_pivot.location = (0, hy + 0.094 * s, hz - 0.052 * s)
    bpy.context.scene.collection.objects.link(reg_pivot)
    reg_pivot.parent = head_pivot

    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.031, depth=0.030, location=(0, 0.016, 0))
    reg_body = bpy.context.active_object
    reg_body.name = "Regulator_2ndStage"
    reg_body.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.shade_smooth()
    reg_body.data.materials.append(mat_black)
    reg_body.parent = reg_pivot

    bpy.ops.mesh.primitive_torus_add(major_radius=0.029, minor_radius=0.0032, major_segments=24, minor_segments=8, location=(0, 0.031, 0))
    bezel = bpy.context.active_object
    bezel.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.shade_smooth()
    bezel.data.materials.append(mat_metal)
    bezel.parent = reg_pivot

    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.012, depth=0.030, location=(0.034, 0.014, 0))
    swivel = bpy.context.active_object
    swivel.rotation_euler = (0, math.radians(90), 0)
    bpy.ops.object.shade_smooth()
    swivel.data.materials.append(mat_metal)
    swivel.parent = reg_pivot

    add_smooth_nurbs_tube(
        "Regulator_ExhaustTee",
        [
            (-0.048, -0.004, -0.018),
            (-0.026,  0.011, -0.022),
            ( 0.000,  0.016, -0.023),
            ( 0.026,  0.011, -0.022),
            ( 0.048, -0.004, -0.018),
        ],
        0.0085, mat_black, parent=reg_pivot, bevel_res=3, res_u=8
    )

    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.016, depth=0.007, location=(0, 0.033, 0))
    purge = bpy.context.active_object
    purge.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.shade_smooth()
    purge.data.materials.append(mat_accent)
    purge.parent = reg_pivot

    return head_pivot


def build_sculpted_arm(side_sign, is_female, mat_suit, mat_accent, mat_skin, mat_black, mat_metal, spine_parent):
    name = "Arm_L" if side_sign < 0 else "Arm_R"
    sx = side_sign
    sh_x = sx * (0.156 if is_female else 0.196)
    sh_y = 0.318 if is_female else 0.348
    r_sc = 0.82 if is_female else 1.0

    arm_pivot = bpy.data.objects.new(name, None)
    arm_pivot.location = (sh_x, sh_y, 0.01)
    bpy.context.scene.collection.objects.link(arm_pivot)
    arm_pivot.parent = spine_parent

    arm_rings = [
        (sx * -0.056, -0.032,  0.010, 0.068 * r_sc, 0.060 * r_sc, 0.0),
        (sx * -0.010,  0.006, -0.002, 0.061 * r_sc, 0.056 * r_sc, 0.0),
        (sx *  0.028,  0.090, -0.048, 0.052 * r_sc, 0.049 * r_sc, 0.0),
        (sx *  0.048,  0.174, -0.106, 0.043 * r_sc, 0.041 * r_sc, 0.0),
        (sx *  0.018,  0.254, -0.144, 0.043 * r_sc, 0.040 * r_sc, 0.0),
        (sx * -0.016,  0.315, -0.156, 0.035 * r_sc, 0.031 * r_sc, 0.0),
        (sx * -0.040,  0.358, -0.158, 0.028 * r_sc, 0.024 * r_sc, 0.0),
    ]
    create_lofted_tube(f"{name}_Limb", arm_rings, mat_suit, parent=arm_pivot, subsurf=1, segs=18)

    wx, wy, wz = sx * -0.041, 0.358, -0.158
    bpy.ops.mesh.primitive_torus_add(major_radius=0.025 * r_sc, minor_radius=0.0055 * r_sc, major_segments=16, minor_segments=6, location=(wx, wy, wz))
    cuff = bpy.context.active_object
    cuff.rotation_euler = (math.radians(88), 0, sx * 0.25)
    bpy.ops.object.shade_smooth()
    cuff.data.materials.append(mat_black)
    cuff.parent = arm_pivot

    bpy.ops.mesh.primitive_torus_add(major_radius=0.026 * r_sc, minor_radius=0.0022 * r_sc, major_segments=16, minor_segments=6, location=(wx + sx * 0.002, wy - 0.005, wz))
    cuff_trim = bpy.context.active_object
    cuff_trim.rotation_euler = (math.radians(88), 0, sx * 0.25)
    bpy.ops.object.shade_smooth()
    cuff_trim.data.materials.append(mat_accent)
    cuff_trim.parent = arm_pivot

    hx, hy, hz = sx * -0.050, 0.384, -0.160
    add_ellipsoid(f"{name}_WristBridge", (sx * -0.045, 0.366, -0.159), (0.024 * r_sc, 0.022 * r_sc, 0.016 * r_sc), (0, 0, 0), mat_skin, arm_pivot, 10, 8)
    add_ellipsoid(f"{name}_Palm", (hx, hy, hz), (0.032 * r_sc, 0.043 * r_sc, 0.013 * r_sc), (0, sx * 0.22, sx * -0.22), mat_skin, arm_pivot, 12, 8)
    finger_lens = [0.020, 0.024, 0.022, 0.017]
    for fi, flen in enumerate(finger_lens):
        fx = hx + sx * (-0.018 + fi * 0.012) * r_sc
        fy1 = hy + (0.040 + flen * 0.35) * r_sc
        fz1 = hz - 0.004 * r_sc
        add_ellipsoid(f"{name}_FingerP_{fi}", (fx, fy1, fz1), (0.0062 * r_sc, flen * r_sc, 0.0062 * r_sc), (0.18, 0, sx * -0.18), mat_skin, arm_pivot, 8, 6)
        fy2 = fy1 + flen * 1.15 * r_sc
        fz2 = fz1 - 0.006 * r_sc
        add_ellipsoid(f"{name}_FingerD_{fi}", (fx - sx * 0.003 * r_sc, fy2, fz2), (0.0052 * r_sc, flen * 0.85 * r_sc, 0.0052 * r_sc), (0.42, 0, sx * -0.18), mat_skin, arm_pivot, 8, 6)
    add_ellipsoid(f"{name}_Thumb", (hx - sx * 0.024 * r_sc, hy + 0.015 * r_sc, hz - 0.010 * r_sc), (0.0080 * r_sc, 0.024 * r_sc, 0.0072 * r_sc), (0.28, 0, sx * 0.52), mat_skin, arm_pivot, 8, 6)

    if side_sign < 0:
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(sx * -0.028, 0.330, -0.132))
        comp = bpy.context.active_object
        comp.name = "Wrist_Dive_Computer"
        comp.scale = (0.045, 0.058, 0.016)
        comp.data.materials.append(mat_black)
        comp.parent = arm_pivot
        mat_screen = make_mat("ComputerScreen", (0.02, 0.80, 0.98, 1.0), roughness=0.08, emission=(0.04, 0.78, 0.98), emission_strength=1.6)
        bpy.ops.mesh.primitive_plane_add(size=1.0, location=(sx * -0.028, 0.330, -0.123))
        scr = bpy.context.active_object
        scr.scale = (0.033, 0.045, 1.0)
        scr.data.materials.append(mat_screen)
        scr.parent = arm_pivot
    else:
        bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.022, depth=0.016, location=(sx * -0.028, 0.330, -0.132))
        compass = bpy.context.active_object
        compass.name = "Wrist_Compass"
        bpy.ops.object.shade_smooth()
        compass.data.materials.append(mat_black)
        compass.parent = arm_pivot
        mat_dial = make_mat("CompassDial", (0.85, 0.96, 0.82, 1.0), roughness=0.12, emission=(0.35, 0.78, 0.45), emission_strength=0.6)
        bpy.ops.mesh.primitive_cylinder_add(vertices=18, radius=0.017, depth=0.003, location=(sx * -0.028, 0.330, -0.123))
        dial = bpy.context.active_object
        bpy.ops.object.shade_smooth()
        dial.data.materials.append(mat_dial)
        dial.parent = arm_pivot

    return arm_pivot


def build_biomechanical_leg(side_sign, is_female, mat_suit, mat_panel, mat_fin, mat_black, mat_metal, root_parent):
    sfx = "L" if side_sign < 0 else "R"
    hip_x = side_sign * (0.092 if is_female else 0.100)
    r_sc = 0.88 if is_female else 1.0

    hip = bpy.data.objects.new(f"Hip_{sfx}", None)
    hip.location = (hip_x, -0.22, 0.00)
    bpy.context.scene.collection.objects.link(hip)
    hip.parent = root_parent

    add_ellipsoid(f"HipSocket_{sfx}", (0, 0.015, 0.0), (0.086 * r_sc, 0.092 * r_sc, 0.086 * r_sc), (0, 0, 0), mat_suit, hip, 14, 10)
    thigh_rings = [
        (0,  0.035,  0.000, 0.086 * r_sc, 0.086 * r_sc,  0.04),
        (0, -0.11,  -0.006, 0.084 * r_sc, 0.084 * r_sc,  0.08),
        (0, -0.25,  -0.005, 0.070 * r_sc, 0.070 * r_sc,  0.05),
        (0, -0.37,   0.000, 0.058 * r_sc, 0.058 * r_sc,  0.00),
        (0, -0.43,   0.000, 0.056 * r_sc, 0.056 * r_sc,  0.00),
    ]
    create_lofted_tube(f"Thigh_{sfx}", thigh_rings, mat_suit, parent=hip, subsurf=1, segs=18)

    knee = bpy.data.objects.new(f"Knee_{sfx}", None)
    knee.location = (0, -0.42, 0.00)
    bpy.context.scene.collection.objects.link(knee)
    knee.parent = hip

    add_ellipsoid(f"KneeSocket_{sfx}", (0, 0.0, 0.0), (0.056 * r_sc, 0.062 * r_sc, 0.056 * r_sc), (0, 0, 0), mat_suit, knee, 14, 10)
    add_ellipsoid(f"KneePad_{sfx}", (0, -0.01, -0.043 * r_sc), (0.047 * r_sc, 0.066 * r_sc, 0.022 * r_sc), (0, 0, 0), mat_panel, knee, 12, 8)
    calf_rings = [
        (0,  0.025,  0.000, 0.056 * r_sc, 0.056 * r_sc,  0.00),
        (0, -0.11,   0.014, 0.063 * r_sc, 0.068 * r_sc, -0.10),
        (0, -0.23,   0.008, 0.050 * r_sc, 0.053 * r_sc, -0.06),
        (0, -0.35,   0.001, 0.038 * r_sc, 0.041 * r_sc,  0.00),
        (0, -0.42,   0.000, 0.039 * r_sc, 0.042 * r_sc,  0.00),
    ]
    create_lofted_tube(f"Calf_{sfx}", calf_rings, mat_suit, parent=knee, subsurf=1, segs=18)

    if (not is_female) and side_sign > 0:
        for sy in (-0.12, -0.26):
            bpy.ops.mesh.primitive_torus_add(major_radius=0.058, minor_radius=0.0055, major_segments=18, minor_segments=6, location=(0, sy, 0.008))
            ks = bpy.context.active_object
            ks.rotation_euler = (math.radians(90), 0, 0)
            bpy.ops.object.shade_smooth()
            ks.data.materials.append(mat_black)
            ks.parent = knee
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(-0.056, -0.19, 0.005))
        sheath = bpy.context.active_object
        sheath.name = "Calf_DiveKnife"
        sheath.scale = (0.014, 0.165, 0.026)
        sheath.data.materials.append(mat_black)
        sheath.parent = knee
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(-0.056, -0.095, 0.005))
        hilt = bpy.context.active_object
        hilt.scale = (0.016, 0.042, 0.022)
        hilt.data.materials.append(mat_metal)
        hilt.parent = knee

    ankle = bpy.data.objects.new(f"Ankle_{sfx}", None)
    ankle.location = (0, -0.41, 0.00)
    bpy.context.scene.collection.objects.link(ankle)
    ankle.parent = knee

    add_ellipsoid(f"AnkleSocket_{sfx}", (0, 0.0, 0.0), (0.042, 0.046, 0.044), (0, 0, 0), mat_black, ankle, 12, 8)
    boot_rings = [
        (0,  0.02,  0.00, 0.044, 0.046, 0.0),
        (0, -0.08, -0.015, 0.051, 0.043, 0.0),
        (0, -0.18, -0.022, 0.057, 0.035, 0.0),
        (0, -0.25, -0.020, 0.051, 0.024, 0.0),
    ]
    create_lofted_tube(f"Bootie_{sfx}", boot_rings, mat_black, parent=ankle, subsurf=1, segs=16)
    add_ellipsoid(f"BootSole_{sfx}", (0, -0.12, 0.024), (0.048, 0.115, 0.012), (0.08, 0, 0), mat_panel, ankle, 12, 8)

    add_smooth_nurbs_tube(
        f"SpringStrap_{sfx}",
        [(-0.054, -0.10, -0.01), (-0.054, 0.025, 0.020), (0.0, 0.068, 0.036), (0.054, 0.025, 0.020), (0.054, -0.10, -0.01)],
        0.0075, mat_metal, parent=ankle, bevel_res=3, res_u=8
    )
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.072, 0.038))
    tab = bpy.context.active_object
    tab.scale = (0.038, 0.016, 0.026)
    tab.data.materials.append(mat_black)
    tab.parent = ankle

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

    for vy in (-0.11, -0.17, -0.23):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, vy, 0.002))
        vb = bpy.context.active_object
        vb.scale = (0.088, 0.015, 0.016)
        vb.rotation_euler = (math.radians(22), 0, 0)
        vb.data.materials.append(mat_black)
        vb.parent = fin_pivot
    for rx in (-0.044, 0.044):
        add_smooth_nurbs_tube(
            f"FinThrustRib_{sfx}_{rx:.2f}",
            [(rx, -0.06, 0.006), (rx * 1.15, -0.24, 0.008), (rx * 1.25, -0.44, 0.004)],
            0.0052, mat_black, parent=fin_pivot, bevel_res=2, res_u=6, taper_both=True
        )

    for rx in (-1, 1):
        add_smooth_nurbs_tube(
            f"FinRail_{sfx}_{rx}",
            [(rx * 0.058, 0.00, 0.005), (rx * 0.096, -0.18, 0.010), (rx * 0.114, -0.38, 0.012), (rx * 0.108, -0.51, 0.006)],
            0.011, mat_black, parent=fin_pivot, bevel_res=3, res_u=8
        )
        add_smooth_nurbs_tube(
            f"FinRailTrim_{sfx}_{rx}",
            [(rx * 0.086, -0.12, 0.014), (rx * 0.110, -0.32, 0.016), (rx * 0.111, -0.45, 0.014)],
            0.0035, mat_metal, parent=fin_pivot, bevel_res=2, res_u=6
        )
    return hip, knee, ankle, fin_pivot


def build_scuba_gear(is_female, mat_tank, mat_black, mat_metal, mat_accent, mat_yellow, mat_smb, spine_parent):
    z_off = 0.0 if not is_female else -0.008

    bpy.ops.mesh.primitive_torus_add(major_radius=0.168, minor_radius=0.032, major_segments=26, minor_segments=10, location=(0, 0.05, 0.132 + z_off))
    wing = bpy.context.active_object
    wing.name = "BCD_Donut_Wing"
    wing.scale = (1.02, 1.56, 0.56)
    bpy.ops.object.shade_smooth()
    wing.data.materials.append(mat_black)
    wing.parent = spine_parent

    bpy.ops.mesh.primitive_torus_add(major_radius=0.172, minor_radius=0.008, major_segments=26, minor_segments=6, location=(0, 0.05, 0.146 + z_off))
    wtrim = bpy.context.active_object
    wtrim.scale = (1.02, 1.55, 0.54)
    bpy.ops.object.shade_smooth()
    wtrim.data.materials.append(mat_accent)
    wtrim.parent = spine_parent

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0.06, 0.118 + z_off))
    bp = bpy.context.active_object
    bp.name = "Stainless_Backplate"
    bp.scale = (0.23, 0.35, 0.014)
    bp.data.materials.append(mat_metal)
    bp.parent = spine_parent

    for sx in (-1, 1):
        sh_x = sx * (0.112 if is_female else 0.132)
        add_smooth_nurbs_tube(
            f"HarnessStrap_{sx}",
            [(sh_x * 0.85, 0.32, 0.11), (sh_x, 0.34, 0.02), (sh_x, 0.24, -0.105), (sh_x * 0.92, 0.05, -0.102), (sh_x * 0.95, -0.06, 0.02), (sh_x * 0.80, -0.08, 0.12)],
            0.015, mat_black, parent=spine_parent, bevel_res=3, res_u=8
        )
        bpy.ops.mesh.primitive_torus_add(major_radius=0.020, minor_radius=0.0042, location=(sh_x * 1.02, 0.24, -0.118))
        dr = bpy.context.active_object
        dr.rotation_euler = (math.radians(90), 0, 0)
        bpy.ops.object.shade_smooth()
        dr.data.materials.append(mat_metal)
        dr.parent = spine_parent

    # Compact anodized-aluminum DIR Backup Dive Torch clipped to right chest harness strap
    rt_x = (0.112 if is_female else 0.132) * 0.96
    bpy.ops.mesh.primitive_cylinder_add(vertices=18, radius=0.012, depth=0.115, location=(rt_x, 0.18, -0.118))
    btorch = bpy.context.active_object
    btorch.name = "Backup_Dive_Torch"
    btorch.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.shade_smooth()
    btorch.data.materials.append(mat_black)
    btorch.parent = spine_parent
    bpy.ops.mesh.primitive_cylinder_add(vertices=18, radius=0.015, depth=0.022, location=(rt_x, 0.242, -0.118))
    bhead = bpy.context.active_object
    bhead.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.shade_smooth()
    bhead.data.materials.append(mat_metal)
    bhead.parent = spine_parent

    wb_rx = 0.142 if is_female else 0.158
    wb_rz = 0.098 if is_female else 0.108
    bpy.ops.mesh.primitive_torus_add(major_radius=1.0, minor_radius=0.10, major_segments=26, minor_segments=8, location=(0, -0.08, 0.0))
    belt = bpy.context.active_object
    belt.name = "Weight_Belt"
    belt.scale = (wb_rx, wb_rz, 0.18)
    belt.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.shade_smooth()
    belt.data.materials.append(mat_black)
    belt.parent = spine_parent

    for sx in (-1, 1):
        px = sx * (wb_rx + 0.005)
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(px, -0.08, 0.0))
        pouch = bpy.context.active_object
        pouch.scale = (0.034, 0.084, 0.058)
        pouch.data.materials.append(mat_black)
        pouch.parent = spine_parent

    bpy.ops.mesh.primitive_cylinder_add(vertices=18, radius=0.020, depth=0.145, location=(-wb_rx - 0.004, -0.175, 0.048))
    smb = bpy.context.active_object
    smb.name = "Clipped_SMB_Roll"
    smb.rotation_euler = (math.radians(90), 0, math.radians(-10))
    bpy.ops.object.shade_smooth()
    smb.data.materials.append(mat_smb)
    smb.parent = spine_parent
    for by_s in (-0.14, -0.21):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.021, minor_radius=0.0032, major_segments=16, minor_segments=6, location=(-wb_rx - 0.004, by_s, 0.048))
        sb = bpy.context.active_object
        sb.rotation_euler = (math.radians(90), 0, math.radians(-10))
        bpy.ops.object.shade_smooth()
        sb.data.materials.append(mat_black)
        sb.parent = spine_parent

    tank_z = 0.218 + z_off
    bpy.ops.mesh.primitive_uv_sphere_add(segments=26, ring_count=16, radius=0.084, location=(0, 0.03, tank_z))
    tank = bpy.context.active_object
    tank.name = "Scuba_Cylinder"
    for v in tank.data.vertices:
        if abs(v.co.y) > 0.015:
            v.co.y += 0.24 if v.co.y > 0 else -0.24
    bpy.ops.object.shade_smooth()
    tank.data.materials.append(mat_tank)
    tank.parent = spine_parent

    bpy.ops.mesh.primitive_cylinder_add(vertices=26, radius=0.0855, depth=0.042, location=(0, 0.22, tank_z))
    tband = bpy.context.active_object
    tband.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.shade_smooth()
    tband.data.materials.append(mat_accent)
    tband.parent = spine_parent

    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.087, depth=0.085, location=(0, -0.255, tank_z))
    boot = bpy.context.active_object
    boot.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.shade_smooth()
    boot.data.materials.append(mat_black)
    boot.parent = spine_parent

    for by in (-0.08, 0.13):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.088, minor_radius=0.010, major_segments=24, minor_segments=6, location=(0, by, tank_z))
        band = bpy.context.active_object
        band.rotation_euler = (math.radians(90), 0, 0)
        bpy.ops.object.shade_smooth()
        band.data.materials.append(mat_black)
        band.parent = spine_parent
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.068, by, tank_z + 0.056))
        cb = bpy.context.active_object
        cb.scale = (0.016, 0.038, 0.026)
        cb.rotation_euler = (0, math.radians(-38), 0)
        cb.data.materials.append(mat_metal)
        cb.parent = spine_parent

    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.019, depth=0.088, location=(0, 0.35, tank_z))
    valve = bpy.context.active_object
    valve.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.shade_smooth()
    valve.data.materials.append(mat_metal)
    valve.parent = spine_parent

    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.024, depth=0.020, location=(0.048, 0.37, tank_z))
    knob = bpy.context.active_object
    knob.rotation_euler = (0, math.radians(90), 0)
    bpy.ops.object.shade_smooth()
    knob.data.materials.append(mat_black)
    knob.parent = spine_parent

    bpy.ops.mesh.primitive_cylinder_add(vertices=22, radius=0.028, depth=0.068, location=(0, 0.398, tank_z + 0.006))
    stage1 = bpy.context.active_object
    bpy.ops.object.shade_smooth()
    stage1.data.materials.append(mat_metal)
    stage1.parent = spine_parent

    reg_y = 0.692 if is_female else 0.728
    reg_z = 0.026 if is_female else 0.030
    add_smooth_nurbs_tube(
        "Primary_LP_Hose",
        [(0.022, 0.398, tank_z + 0.006), (0.16, 0.39, 0.20), (0.21, 0.49, 0.075), (0.14, 0.64, 0.028), (0.036, reg_y, reg_z)],
        0.0088, mat_black, parent=spine_parent, bevel_res=3, res_u=9
    )
    octo_x = 0.182 if is_female else 0.236
    add_smooth_nurbs_tube(
        "Octopus_Yellow_Hose",
        [(0.022, 0.390, tank_z), (octo_x * 0.94, 0.33, 0.16), (octo_x, 0.22, 0.03), (octo_x * 0.88, 0.16, -0.08), (0.12, 0.15, -0.11)],
        0.0084, mat_yellow, parent=spine_parent, bevel_res=3, res_u=9
    )
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.025, depth=0.022, location=(0.12, 0.15, -0.11))
    octo = bpy.context.active_object
    bpy.ops.object.shade_smooth()
    octo.data.materials.append(mat_yellow)
    octo.parent = spine_parent

    add_smooth_nurbs_tube(
        "SPG_HP_Hose",
        [(-0.022, 0.390, tank_z), (-0.19, 0.27, 0.14), (-0.20, 0.06, 0.00), (-0.155, -0.10, -0.06)],
        0.0078, mat_black, parent=spine_parent, bevel_res=3, res_u=8
    )
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.028, depth=0.017, location=(-0.155, -0.11, -0.06))
    spg = bpy.context.active_object
    spg.name = "SPG_Gauge"
    spg.rotation_euler = (0, math.radians(90), 0)
    bpy.ops.object.shade_smooth()
    spg.data.materials.append(mat_metal)
    spg.parent = spine_parent
    # Luminous analog SPG pressure dial face
    mat_spg_face = make_mat("SPGDialFace", (0.92, 0.98, 0.88, 1.0), roughness=0.10, emission=(0.45, 0.85, 0.55), emission_strength=0.45)
    bpy.ops.mesh.primitive_cylinder_add(vertices=18, radius=0.022, depth=0.003, location=(-0.164, -0.11, -0.06))
    spg_face = bpy.context.active_object
    spg_face.rotation_euler = (0, math.radians(90), 0)
    bpy.ops.object.shade_smooth()
    spg_face.data.materials.append(mat_spg_face)
    spg_face.parent = spine_parent

    add_smooth_nurbs_tube(
        "BCD_Inflator_Hose",
        [(-0.08, 0.33, 0.15), (-0.175, 0.35, 0.07), (-0.15, 0.24, -0.09), (-0.12, 0.14, -0.11)],
        0.014, mat_black, parent=spine_parent, bevel_res=3, res_u=8
    )
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.017, depth=0.064, location=(-0.115, 0.12, -0.115))
    inf_unit = bpy.context.active_object
    inf_unit.rotation_euler = (math.radians(82), 0, math.radians(-18))
    bpy.ops.object.shade_smooth()
    inf_unit.data.materials.append(mat_black)
    inf_unit.parent = spine_parent

    for by_off, mat_b in ((0.012, mat_metal), (-0.012, mat_accent)):
        bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.0085, depth=0.014, location=(-0.122, 0.12 + by_off, -0.131))
        btn = bpy.context.active_object
        bpy.ops.object.shade_smooth()
        btn.data.materials.append(mat_b)
        btn.parent = spine_parent


DIVER_VARIANTS = [
    ("diver_01.glb", False, (0.04, 0.06, 0.09, 1.0), (0.02, 0.54, 0.92, 1.0), (0.95, 0.80, 0.08, 1.0), (0.78, 0.82, 0.86, 1.0), (0.74, 0.50, 0.38, 1.0), (0.05, 0.04, 0.03, 1.0), False),
    ("diver_02.glb", True,  (0.05, 0.07, 0.11, 1.0), (0.94, 0.26, 0.46, 1.0), (0.98, 0.45, 0.58, 1.0), (0.80, 0.84, 0.88, 1.0), (0.80, 0.57, 0.45, 1.0), (0.08, 0.045, 0.03, 1.0), False),
    ("diver_03.glb", False, (0.03, 0.11, 0.18, 1.0), (0.06, 0.72, 0.84, 1.0), (0.04, 0.62, 0.94, 1.0), (0.88, 0.74, 0.12, 1.0), (0.64, 0.42, 0.30, 1.0), (0.11, 0.065, 0.04, 1.0), False),
    ("diver_04.glb", True,  (0.04, 0.08, 0.14, 1.0), (0.10, 0.78, 0.68, 1.0), (0.18, 0.84, 0.72, 1.0), (0.76, 0.80, 0.85, 1.0), (0.76, 0.54, 0.42, 1.0), (0.22, 0.11, 0.05, 1.0), False),
    ("diver_05.glb", False, (0.06, 0.06, 0.08, 1.0), (0.95, 0.42, 0.08, 1.0), (0.96, 0.46, 0.10, 1.0), (0.74, 0.78, 0.82, 1.0), (0.72, 0.49, 0.37, 1.0), (0.05, 0.04, 0.04, 1.0), True),
    ("diver_06.glb", True,  (0.08, 0.05, 0.14, 1.0), (0.68, 0.36, 0.96, 1.0), (0.22, 0.74, 0.96, 1.0), (0.82, 0.84, 0.86, 1.0), (0.82, 0.60, 0.48, 1.0), (0.04, 0.03, 0.04, 1.0), False),
    ("diver_07.glb", False, (0.04, 0.12, 0.10, 1.0), (0.16, 0.82, 0.48, 1.0), (0.14, 0.78, 0.44, 1.0), (0.78, 0.80, 0.84, 1.0), (0.54, 0.35, 0.25, 1.0), (0.04, 0.04, 0.04, 1.0), False),
    ("diver_08.glb", True,  (0.05, 0.06, 0.09, 1.0), (0.96, 0.76, 0.12, 1.0), (0.98, 0.82, 0.16, 1.0), (0.86, 0.72, 0.14, 1.0), (0.79, 0.57, 0.45, 1.0), (0.44, 0.30, 0.11, 1.0), False),
    ("diver_09.glb", False, (0.07, 0.05, 0.06, 1.0), (0.88, 0.16, 0.24, 1.0), (0.90, 0.20, 0.26, 1.0), (0.72, 0.76, 0.80, 1.0), (0.74, 0.52, 0.40, 1.0), (0.15, 0.085, 0.05, 1.0), False),
    ("diver_10.glb", True,  (0.03, 0.09, 0.16, 1.0), (0.14, 0.68, 0.98, 1.0), (0.96, 0.96, 0.98, 1.0), (0.78, 0.82, 0.86, 1.0), (0.72, 0.50, 0.38, 1.0), (0.06, 0.04, 0.03, 1.0), False),
    ("diver_11.glb", False, (0.05, 0.06, 0.08, 1.0), (0.75, 0.80, 0.85, 1.0), (0.08, 0.09, 0.11, 1.0), (0.76, 0.80, 0.84, 1.0), (0.78, 0.56, 0.44, 1.0), (0.26, 0.17, 0.09, 1.0), True),
    ("diver_12.glb", True,  (0.10, 0.04, 0.08, 1.0), (0.98, 0.46, 0.28, 1.0), (0.98, 0.54, 0.24, 1.0), (0.80, 0.84, 0.88, 1.0), (0.78, 0.55, 0.43, 1.0), (0.14, 0.065, 0.03, 1.0), False),
]


def render_preview(cam_loc, target_loc, out_png, samples=28, res_x=1200, res_y=800):
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 4
    scene.render.resolution_x = res_x
    scene.render.resolution_y = res_y
    scene.render.image_settings.file_format = 'PNG'

    if not scene.world:
        world = bpy.data.worlds.new("UW")
        scene.world = world
        world.use_nodes = True
        bg = world.node_tree.nodes.get("Background")
        bg.inputs["Color"].default_value = (0.02, 0.14, 0.24, 1.0)
        bg.inputs["Strength"].default_value = 0.85

        for name, loc, energy, col in [
            ("Key", (2.0, 2.4, 2.2), 230, (0.96, 0.98, 1.0)),
            ("Fill", (-1.8, 2.0, -0.5), 130, (0.50, 0.86, 1.0)),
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
    print(f"[Master Showcase Rendered] {out_png}")


def build_one_diver(spec, out_path, render_tag=None):
    fname, is_female, suit_rgba, accent_rgba, fin_rgba, tank_rgba, skin_rgba, hair_rgba, has_hood = spec
    clear_scene()

    tex_neoprene = make_procedural_image("NeopreneTex", 128, 128, "neoprene")
    tex_hair = make_procedural_image("HairTex", 128, 128, "hair")
    tex_skin = make_procedural_image("SkinTex", 128, 128, "skin")
    tex_tank = make_procedural_image("TankTex", 128, 128, "tank")

    mat_suit = make_mat("WetsuitMat", suit_rgba, roughness=0.82, coat=0.01, tex_img=tex_neoprene, tex_scale=4.5, bump_strength=0.22)
    mat_panel = make_mat("SuitPanelMat", (0.022, 0.026, 0.034, 1.0), roughness=0.84, coat=0.01)
    mat_accent = make_mat("AccentMat", accent_rgba, roughness=0.46, coat=0.20)
    mat_fin = make_mat("FinMat", fin_rgba, roughness=0.35, coat=0.36)
    mat_tank = make_mat("TankMat", tank_rgba, roughness=0.20, metallic=0.90, coat=0.22, tex_img=tex_tank, tex_scale=2.0)
    mat_skin = make_mat("SkinMat", skin_rgba, roughness=0.40, subsurface=0.42, coat=0.14, tex_img=tex_skin, tex_scale=2.5)
    mat_hair = make_mat("HairMat", hair_rgba, roughness=0.82, coat=0.02, tex_img=tex_hair, tex_scale=2.8, bump_strength=0.24)
    mat_glass = make_mat("MaskGlassMat", (0.94, 0.99, 1.0, 1.0), roughness=0.02, coat=1.0, alpha=0.08)
    mat_black = make_mat("GearBlackMat", (0.035, 0.04, 0.05, 1.0), roughness=0.76, coat=0.03)
    mat_metal = make_mat("MetalMat", (0.80, 0.84, 0.88, 1.0), roughness=0.16, metallic=0.95)
    mat_yellow = make_mat("OctoYellowMat", (0.96, 0.80, 0.06, 1.0), roughness=0.40, coat=0.16)
    mat_smb = make_mat("SMBOrangeMat", (0.98, 0.28, 0.04, 1.0), roughness=0.45, coat=0.12)

    spine = bpy.data.objects.new("Spine", None)
    spine.location = (0, 0, 0)
    bpy.context.scene.collection.objects.link(spine)

    build_sculpted_torso(is_female, mat_suit, mat_panel, mat_accent, mat_black, spine)
    build_sculpted_head(is_female, mat_skin, mat_hair, mat_suit, mat_glass, mat_black, mat_metal, mat_accent, spine, has_hood=has_hood)
    build_sculpted_arm(-1, is_female, mat_suit, mat_accent, mat_skin, mat_black, mat_metal, spine)
    build_sculpted_arm( 1, is_female, mat_suit, mat_accent, mat_skin, mat_black, mat_metal, spine)
    legL = build_biomechanical_leg(-1, is_female, mat_suit, mat_panel, mat_fin, mat_black, mat_metal, spine)
    legR = build_biomechanical_leg( 1, is_female, mat_suit, mat_panel, mat_fin, mat_black, mat_metal, spine)
    build_scuba_gear(is_female, mat_tank, mat_black, mat_metal, mat_accent, mat_yellow, mat_smb, spine)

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
        export_image_format="JPEG",
        export_yup=True,
        export_draco_mesh_compression_enable=False,
    )
    size_kb = os.path.getsize(out_path) / 1024
    print(f"[Diver GLB R12 FINAL] {fname} ({'Female' if is_female else 'Male'}) -> {size_kb:.1f} KB")

    if render_tag == "male":
        render_preview((1.55, 1.55, 0.58), (0.0, -0.10, 0.06), os.path.join(PREVIEW_DIR, "diver_male_final_r12.png"))
        render_preview((0.24, 1.28, 0.16), (0.0, 0.64, 0.11), os.path.join(PREVIEW_DIR, "diver_male_front_final_r12.png"))
    elif render_tag == "female":
        render_preview((1.55, 1.55, 0.58), (0.0, -0.10, 0.06), os.path.join(PREVIEW_DIR, "diver_female_final_r12.png"))
        render_preview((0.22, 1.24, 0.14), (0.0, 0.60, 0.10), os.path.join(PREVIEW_DIR, "diver_female_front_final_r12.png"))
        hipL, kneeL, ankleL, finL = legL
        hipR, kneeR, ankleR, finR = legR
        hipL.rotation_euler = (0.04, 0.0, -0.34)
        hipR.rotation_euler = (0.04, 0.0,  0.34)
        kneeL.rotation_euler = (-1.15, 0.0, 0.0)
        kneeR.rotation_euler = (-1.15, 0.0, 0.0)
        ankleL.rotation_euler = (0.48, -0.35, -0.25)
        ankleR.rotation_euler = (0.48,  0.35,  0.25)
        finL.rotation_euler = (0.28, 0.0, 0.0)
        finR.rotation_euler = (0.28, 0.0, 0.0)
        render_preview((1.35, -1.55, 0.78), (0.0, -0.35, 0.14), os.path.join(PREVIEW_DIR, "diver_female_frogkick_final_r12.png"))


if __name__ == "__main__":
    for idx, spec in enumerate(DIVER_VARIANTS):
        out_p = os.path.join(DIVERS_DIR, spec[0])
        tag = "male" if idx == 0 else ("female" if idx == 1 else None)
        build_one_diver(spec, out_p, render_tag=tag)
    shutil.copyfile(os.path.join(DIVERS_DIR, "diver_01.glb"), MAIN_DIVER_GLB)
    print("[ALL 12 ROUND-12 MASTER-FINALE PHOTOREALISTIC DIVER GLBs & 1200x800 SHOWCASE GENERATED]")
