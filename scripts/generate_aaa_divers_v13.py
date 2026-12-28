"""
PolarBearDiving v12.7.0 — AAA Photorealistic Scuba Diver Generator (Blender 5.3)
================================================================================
Rebuilds all 12 Male & Female diver GLBs (diver_01..12.glb + src/assets/diver.glb)
matching the tactical AAA game-character turnaround & photorealistic reference:
  - 512px/256px embedded procedural PBR textures (two-tone neoprene + flatlock seams,
    1000D Cordura weave, weathered brushed AL80 aluminum tank, pore-textured skin,
    layered wet hair strands, printed analog SPG dial, digital dive computer LCD,
    and analog compass rose).
  - Anatomical face with realistic adult eye proportions + 42 layered sculpted wet
    hair locks (short wet locks on males; parted wet locks + 13-strand ponytail on females).
  - Low-volume angular dual-lens mask frame, silicone skirt & sculpted triangular nose pocket.
  - Contoured Cordura BCD jacket/wing vest, wide flat beveled webbing straps, sternum &
    waist quick-release buckles, side zippered weight pockets, 4 stainless D-rings.
  - Real 28-ridge corrugated BCD inflator hose + LPI head (red/grey buttons), compact
    right-shoulder primary LP routing, bright yellow right-chest Octopus + backup torch,
    left-hip analog SPG dial, left-wrist dual Computer + Compass, right-wrist Watch,
    right-thigh strapped utility holster, left-calf strapped dive knife, black neoprene
    dive gloves with textured grip, sculpted 3D ribbed shoulder & Kevlar knee pads,
    and open-heel vented split-channel fins with yellow accent channels.

Preserves all runtime rig pivots (Spine, Head, Hair_Tail, Arm_L, Arm_R, RegulatorMouth,
Hip_L, Hip_R, Knee_L, Knee_R, Ankle_L, Ankle_R, Fin_L, Fin_R) and adds named runtime
hook nodes (BCD_Donut_Wing, LPI_Head, SPG_Dial, Computer_Screen, Backup_Torch_Lens).
"""
import os
import sys
import math
import shutil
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


def smoothstep(e0, e1, x):
    t = max(0.0, min(1.0, (x - e0) / max(1e-6, e1 - e0)))
    return t * t * (3.0 - 2.0 * t)


def hash2(x, y):
    v = math.sin(x * 127.1 + y * 311.7) * 43758.5453123
    return v - math.floor(v)


def set_bsdf(bsdf, name, val):
    if bsdf and name in bsdf.inputs:
        bsdf.inputs[name].default_value = val


# ---------------------------------------------------------------------------
# Procedural Embedded PBR & Instrument Dial Texture Generators
# ---------------------------------------------------------------------------
def make_procedural_image(name, width, height, mode="neoprene", is_female=False):
    img = bpy.data.images.new(name, width=width, height=height, alpha=False)
    pixels = [0.0] * (width * height * 4)
    idx = 0
    for y in range(height):
        fy = y / height
        for x in range(width):
            fx = x / width
            r = g = b = 0.5
            if mode == "neoprene":
                # Subtle Yamamoto micro-diamond jersey weave + faint flatlock stitch tracks
                d1 = math.sin((fx + fy) * math.pi * 64.0)
                d2 = math.sin((fx - fy) * math.pi * 64.0)
                weave = 0.89 + 0.11 * (0.5 + 0.5 * d1 * d2)
                # Subtle vertical seam stitch hints along side panels
                seam = 1.0
                for sx in (0.18, 0.32, 0.68, 0.82):
                    if abs(fx - sx) < 0.0045:
                        stitch = 0.72 + 0.28 * (1.0 if int(fy * 120) % 2 == 0 else 0.0)
                        seam = min(seam, 1.32 * stitch if int(fy * 120) % 2 == 0 else 0.76)
                val = max(0.0, min(1.0, weave * seam))
                r = g = b = val
            elif mode == "cordura":
                # 1000D ballistic nylon basket weave for BCD vest, straps & thigh holster
                wx = math.sin(fx * math.pi * 90.0)
                wy = math.sin(fy * math.pi * 90.0)
                cell = 0.74 + 0.26 * (0.5 + 0.5 * wx * wy)
                noise = 0.94 + 0.06 * hash2(math.floor(fx * 64), math.floor(fy * 64))
                val = cell * noise
                r = g = b = val
            elif mode == "tank":
                # Weathered brushed AL80 aluminum with horizontal grain, mottling & subtle scuffs
                b1 = math.sin(fy * math.pi * 160.0)
                b2 = math.sin(fy * math.pi * 53.0 + math.sin(fx * math.pi * 8.0) * 0.25)
                mottle = (
                    0.5 + 0.28 * math.sin(fx * math.pi * 6.0 + fy * 3.1)
                    + 0.22 * math.cos(fx * math.pi * 11.0 - fy * 14.0)
                )
                scuff = 1.0 - (0.14 if (hash2(int(fx * 42), int(fy * 18)) > 0.94) else 0.0)
                # Subtle dark grime toward tank bottom (fy < 0.16)
                bottom_wear = smoothstep(0.02, 0.22, fy) * 0.16 + 0.84
                val = (0.76 + 0.10 * (0.5 + 0.5 * b1) + 0.05 * (0.5 + 0.5 * b2) + 0.09 * mottle) * scuff * bottom_wear
                r = min(1.0, val * 0.97)
                g = min(1.0, val * 1.00)
                b = min(1.0, val * 1.03)
            elif mode == "hair":
                s1 = math.sin(fx * math.pi * 150.0 + math.sin(fy * math.pi * 3.0) * 0.45)
                s2 = math.sin(fx * math.pi * 310.0 + 1.1)
                s3 = math.sin(fx * math.pi * 48.0 + math.cos(fy * math.pi * 2.0) * 0.3)
                val = 0.62 + 0.22 * (0.5 + 0.5 * s1) + 0.09 * (0.5 + 0.5 * s2) + 0.07 * (0.5 + 0.5 * s3)
                r = g = b = val
            elif mode == "skin":
                p1 = math.sin(fx * math.pi * 53.0) * math.cos(fy * math.pi * 57.0)
                p2 = math.sin((fx * 29.0 + fy * 31.0) * math.pi)
                tone = 0.93 + 0.07 * (0.5 + 0.5 * (p1 * 0.6 + p2 * 0.4))
                # Slight masculine jaw stubble shading on lower cheek area (fy < 0.28)
                stubble = 1.0
                if not is_female and fy < 0.26:
                    sp = hash2(int(fx * 180), int(fy * 180))
                    stubble = 0.90 + 0.10 * sp
                r = min(1.0, tone * 1.03 * stubble)
                g = tone * 0.97 * stubble
                b = tone * 0.94 * stubble
            elif mode == "spg_dial":
                # Analog 0-300 bar Submersible Pressure Gauge face
                dx = fx - 0.5
                dy = fy - 0.5
                dist = math.hypot(dx, dy)
                ang = math.atan2(dy, dx)  # -pi..pi
                if dist > 0.46:
                    r, g, b = 0.06, 0.07, 0.09
                elif dist > 0.42:
                    r, g, b = 0.62, 0.66, 0.70
                else:
                    r, g, b = 0.92, 0.95, 0.91
                    # Red reserve arc (0-50 bar)
                    if 0.29 < dist < 0.39 and -2.35 < ang < -1.55:
                        r, g, b = 0.86, 0.16, 0.16
                    # Radial tick marks
                    tick = abs(((ang + math.pi) / (math.pi * 2) * 24) % 1.0 - 0.5)
                    if 0.31 < dist < 0.40 and tick < 0.07 and (ang < 1.9 or ang > 2.3):
                        r, g, b = 0.10, 0.12, 0.14
                    # Needle pointing to ~190 bar (upper right)
                    needle_ang = 0.48
                    proj = dx * math.cos(needle_ang) + dy * math.sin(needle_ang)
                    perp = abs(-dx * math.sin(needle_ang) + dy * math.cos(needle_ang))
                    if -0.06 < proj < 0.34 and perp < 0.018:
                        r, g, b = 0.08, 0.09, 0.10
                    if dist < 0.055:
                        r, g, b = 0.12, 0.14, 0.16
            elif mode == "comp_screen":
                # Digital OLED dive computer screen with depth/NDL bars
                r, g, b = 0.03, 0.10, 0.15
                if fx < 0.09 or fx > 0.91 or fy < 0.09 or fy > 0.91:
                    r, g, b = 0.12, 0.42, 0.54
                else:
                    # Top depth bar
                    if 0.62 < fy < 0.82 and 0.16 < fx < 0.72:
                        r, g, b = 0.26, 0.86, 0.96
                    # Secondary NDL bar
                    elif 0.38 < fy < 0.52 and 0.16 < fx < 0.56:
                        r, g, b = 0.24, 0.92, 0.58
                    # Bottom bar graph ticks
                    elif 0.16 < fy < 0.30 and 0.16 < fx < 0.84:
                        bar = int(fx * 18)
                        if bar % 2 == 0 and fy < 0.18 + ((bar % 7) * 0.018):
                            r, g, b = 0.95, 0.82, 0.22 if bar < 12 else 0.95
            elif mode == "compass_dial":
                dx = fx - 0.5
                dy = fy - 0.5
                dist = math.hypot(dx, dy)
                ang = math.atan2(dy, dx)
                if dist > 0.46:
                    r, g, b = 0.06, 0.07, 0.09
                elif dist > 0.41:
                    r, g, b = 0.58, 0.62, 0.66
                else:
                    r, g, b = 0.91, 0.93, 0.91
                    tick = abs(((ang + math.pi) / (math.pi * 2) * 16) % 1.0 - 0.5)
                    if 0.31 < dist < 0.40 and tick < 0.08:
                        r, g, b = 0.12, 0.14, 0.16
                    # Cardinal red North lubber needle
                    if abs(dx) < 0.025 and 0.0 < dy < 0.34:
                        r, g, b = 0.88, 0.16, 0.16
                    elif abs(dx) < 0.025 and -0.30 < dy <= 0.0:
                        r, g, b = 0.14, 0.16, 0.18
                    elif abs(dy) < 0.014 and abs(dx) < 0.28:
                        r, g, b = 0.25, 0.28, 0.30
                    if dist < 0.05:
                        r, g, b = 0.10, 0.12, 0.14

            pixels[idx] = r
            pixels[idx + 1] = g
            pixels[idx + 2] = b
            pixels[idx + 3] = 1.0
            idx += 4
    img.pixels.foreach_set(pixels)
    img.pack()
    return img


def make_mat(
    name,
    rgba,
    roughness=0.62,
    metallic=0.0,
    coat=0.0,
    alpha=1.0,
    emission=None,
    emission_strength=0.0,
    subsurface=0.0,
    tex_img=None,
    tex_scale=1.0,
    tex_multiply=True,
    bump_strength=0.0,
    bump_dist=0.0025,
):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    set_bsdf(bsdf, "Base Color", rgba)
    set_bsdf(bsdf, "Roughness", roughness)
    set_bsdf(bsdf, "Metallic", metallic)
    if coat > 0:
        set_bsdf(bsdf, "Coat Weight", coat)
        set_bsdf(bsdf, "Coat Roughness", 0.18)
    if subsurface > 0:
        set_bsdf(bsdf, "Subsurface Weight", subsurface)
    if alpha < 1.0:
        set_bsdf(bsdf, "Alpha", alpha)
        if hasattr(m, "blend_method"):
            m.blend_method = "BLEND"
    if emission and emission_strength > 0:
        set_bsdf(bsdf, "Emission Color", (*emission[:3], 1.0))
        set_bsdf(bsdf, "Emission Strength", emission_strength)

    if tex_img is not None:
        tex_node = nt.nodes.new("ShaderNodeTexImage")
        tex_node.image = tex_img
        coord = nt.nodes.new("ShaderNodeTexCoord")
        mapping = nt.nodes.new("ShaderNodeMapping")
        mapping.inputs["Scale"].default_value = (tex_scale, tex_scale, tex_scale)
        nt.links.new(coord.outputs["UV"], mapping.inputs["Vector"])
        nt.links.new(mapping.outputs["Vector"], tex_node.inputs["Vector"])
        if tex_multiply:
            mix = nt.nodes.new("ShaderNodeMix")
            mix.data_type = "RGBA"
            mix.blend_type = "MULTIPLY"
            mix.inputs["Factor"].default_value = 0.88
            mix.inputs[6].default_value = rgba
            nt.links.new(tex_node.outputs["Color"], mix.inputs[7])
            nt.links.new(mix.outputs[2], bsdf.inputs["Base Color"])
        else:
            nt.links.new(tex_node.outputs["Color"], bsdf.inputs["Base Color"])
            if emission and emission_strength > 0 and "Emission Color" in bsdf.inputs:
                nt.links.new(tex_node.outputs["Color"], bsdf.inputs["Emission Color"])
        if bump_strength > 0.0:
            bump = nt.nodes.new("ShaderNodeBump")
            bump.inputs["Strength"].default_value = bump_strength
            bump.inputs["Distance"].default_value = bump_dist
            nt.links.new(tex_node.outputs["Color"], bump.inputs["Height"])
            nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return m


# ---------------------------------------------------------------------------
# Geometry Helpers
# ---------------------------------------------------------------------------
def create_lofted_tube(name, rings, mat, parent=None, closed_caps=True, subsurf=1, segs=20):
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
                pz *= 1.0 + z_bias
            verts.append(bm.verts.new((cx + px, cy, cz + pz)))
        ring_verts.append(verts)

    for r in range(n_rings - 1):
        r0, r1 = ring_verts[r], ring_verts[r + 1]
        v0 = r / max(1, n_rings - 1)
        v1 = (r + 1) / max(1, n_rings - 1)
        for s in range(segs):
            sn = (s + 1) % segs
            f = bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))
            u0, u1 = s / segs, (s + 1) / segs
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


def add_beveled_box(name, loc, scale, rot=(0, 0, 0), bevel_w=0.004, mat=None, parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    obj.rotation_euler = rot
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel_w > 0:
        bev = obj.modifiers.new("Bevel", "BEVEL")
        bev.width = bevel_w
        bev.segments = 2
        bev.limit_method = "NONE"
    bpy.ops.object.shade_smooth()
    if mat:
        obj.data.materials.append(mat)
    if parent:
        obj.parent = parent
    return obj


def add_smooth_nurbs_tube(name, points, radius, mat, parent=None, bevel_res=3, res_u=8, taper_tip=False, taper_both=False):
    curve_data = bpy.data.curves.new(name + "_Curve", type="CURVE")
    curve_data.dimensions = "3D"
    curve_data.bevel_depth = radius
    curve_data.bevel_resolution = bevel_res
    curve_data.resolution_u = res_u
    spline = curve_data.splines.new("NURBS")
    spline.points.add(len(points) - 1)
    n = len(points)
    for i, pt in enumerate(points):
        spline.points[i].co = (pt[0], pt[1], pt[2], 1.0)
        if taper_both:
            spline.points[i].radius = 0.08 if (i == 0 or i == n - 1) else 1.0
        elif taper_tip:
            frac = i / max(1, n - 1)
            rad_mul = 0.85 + 0.20 * math.sin(frac * math.pi) if frac < 0.55 else max(0.06, (1.0 - (frac - 0.55) / 0.45) ** 1.15)
            spline.points[i].radius = rad_mul
    spline.use_endpoint_u = True
    spline.order_u = min(4, n)
    obj = bpy.data.objects.new(name, curve_data)
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(mat)
    if parent:
        obj.parent = parent
    return obj


def eval_catmull_rom(pts, t_total):
    n = len(pts)
    if n < 2:
        return Vector(pts[0])
    scaled = max(0.0, min(n - 1.0001, t_total * (n - 1)))
    i = int(scaled)
    t = scaled - i
    p0 = Vector(pts[max(0, i - 1)])
    p1 = Vector(pts[i])
    p2 = Vector(pts[min(n - 1, i + 1)])
    p3 = Vector(pts[min(n - 1, i + 2)])
    t2 = t * t
    t3 = t2 * t
    return 0.5 * (
        (2.0 * p1)
        + (-p0 + p2) * t
        + (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * t2
        + (-p0 + 3.0 * p1 - 3.0 * p2 + p3) * t3
    )


def create_flat_strap_along_points(name, points, width, thickness, mat, parent=None, samples=28, normal_bias=None):
    """Creates a crisp beveled flat nylon webbing strap hugging body contours."""
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    ring_verts = []
    hw = width * 0.5
    ht = thickness * 0.5
    prev_up = Vector(normal_bias) if normal_bias else Vector((0, 0, -1))
    prev_up.normalize()

    sampled = [eval_catmull_rom(points, i / (samples - 1)) for i in range(samples)]
    for i, p in enumerate(sampled):
        if i == 0:
            tan = (sampled[1] - sampled[0]).normalized()
        elif i == samples - 1:
            tan = (sampled[-1] - sampled[-2]).normalized()
        else:
            tan = (sampled[i + 1] - sampled[i - 1]).normalized()
        # Keep strap flat face oriented outward radially from torso axis (Y) if no explicit bias
        if normal_bias is None:
            radial = Vector((p.x, 0.0, p.z))
            if radial.length > 0.02:
                out_n = radial.normalized()
            else:
                out_n = prev_up
        else:
            out_n = prev_up
        side = tan.cross(out_n)
        if side.length < 1e-4:
            side = tan.cross(Vector((1, 0, 0)))
        side.normalize()
        up = side.cross(tan).normalized()
        prev_up = up

        # Rounded rectangular strap cross-section (8 verts)
        profile = [
            (-hw, -ht * 0.7), (-hw * 0.82, -ht), (hw * 0.82, -ht), (hw, -ht * 0.7),
            (hw, ht * 0.7), (hw * 0.82, ht), (-hw * 0.82, ht), (-hw, ht * 0.7),
        ]
        verts = [bm.verts.new(p + side * px + up * py) for (px, py) in profile]
        ring_verts.append(verts)

    m = len(ring_verts[0])
    for r in range(samples - 1):
        r0, r1 = ring_verts[r], ring_verts[r + 1]
        v0, v1 = r / (samples - 1), (r + 1) / (samples - 1)
        for s in range(m):
            sn = (s + 1) % m
            f = bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))
            for loop, uv in zip(f.loops, [(s / m, v0), ((s + 1) / m, v0), ((s + 1) / m, v1), (s / m, v1)]):
                loop[uv_layer].uv = uv

    bm.faces.new(list(reversed(ring_verts[0])))
    bm.faces.new(ring_verts[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(mat)
    for p in obj.data.polygons:
        p.use_smooth = True
    if parent:
        obj.parent = parent
    return obj


def create_corrugated_hose(name, points, base_r, amp_r, ridges, mat, parent=None, segs=12):
    """Builds a real accordion-corrugated BCD inflator hose mesh along a smooth path."""
    bm = bmesh.new()
    samples = ridges * 4 + 1
    sampled = [eval_catmull_rom(points, i / (samples - 1)) for i in range(samples)]
    ring_verts = []
    prev_up = Vector((0, 0, -1))

    for i, p in enumerate(sampled):
        if i == 0:
            tan = (sampled[1] - sampled[0]).normalized()
        elif i == samples - 1:
            tan = (sampled[-1] - sampled[-2]).normalized()
        else:
            tan = (sampled[i + 1] - sampled[i - 1]).normalized()
        if abs(tan.dot(prev_up)) > 0.92:
            prev_up = Vector((1, 0, 0))
        side = tan.cross(prev_up).normalized()
        up = side.cross(tan).normalized()
        prev_up = up

        # Smooth cuffs at start/end, crisp accordion corrugations along middle
        u = i / (samples - 1)
        fade = smoothstep(0.0, 0.08, u) * smoothstep(1.0, 0.92, u)
        r = base_r + math.sin(u * ridges * math.pi * 2.0) * amp_r * fade
        verts = []
        for s in range(segs):
            ang = (s / segs) * math.pi * 2.0
            verts.append(bm.verts.new(p + side * (math.cos(ang) * r) + up * (math.sin(ang) * r)))
        ring_verts.append(verts)

    for r_i in range(samples - 1):
        r0, r1 = ring_verts[r_i], ring_verts[r_i + 1]
        for s in range(segs):
            sn = (s + 1) % segs
            bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))
    bm.faces.new(list(reversed(ring_verts[0])))
    bm.faces.new(ring_verts[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(mat)
    for p in obj.data.polygons:
        p.use_smooth = True
    if parent:
        obj.parent = parent
    return obj


def create_textured_disc(name, loc, radius, thickness, rot, mat_face, parent=None, segs=22):
    """Creates a thin disc cylinder with clean planar top-cap UV mapping for instrument dials."""
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=radius, radius2=radius, depth=thickness)
    uv_layer = bm.loops.layers.uv.new("UVMap")
    for f in bm.faces:
        for loop in f.loops:
            co = loop.vert.co
            u = 0.5 + (co.x / max(1e-5, radius * 2.0))
            v = 0.5 + (co.y / max(1e-5, radius * 2.0))
            loop[uv_layer].uv = (u, v)
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = loc
    obj.rotation_euler = rot
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(mat_face)
    for p in obj.data.polygons:
        p.use_smooth = True
    if parent:
        obj.parent = parent
    return obj


# ---------------------------------------------------------------------------
# Anatomical Head, Layered Wet Hair, Angular Low-Volume Mask & Regulator
# ---------------------------------------------------------------------------
def build_unified_anatomical_head_mesh(name, center, scale_s, is_female, mat_skin, parent):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=36, v_segments=26, radius=1.0)
    uv_layer = bm.loops.layers.uv.new("UVMap")
    cx, cy, cz = center

    for v in bm.verts:
        nx, ny, nz = v.co.x, v.co.y, v.co.z
        x = nx * 0.076
        y = ny * 0.094
        z = nz * 0.111

        # Distinct masculine square jaw vs softer tapered feminine jaw
        if nz < 0.0:
            jaw_t = min(1.0, -nz)
            jaw_narrow = (0.38 if is_female else 0.15) * (jaw_t ** 1.35)
            x *= (1.0 - jaw_narrow)
            if ny > 0.1:
                chin_bump = math.exp(-((nx * 2.2) ** 2 + ((nz + 0.72) * 2.8) ** 2))
                y += (0.012 if is_female else 0.024) * chin_bump
                z -= 0.008 * chin_bump
            if ny < -0.12:
                z += 0.022 * jaw_t * (-ny)

        if ny > 0.22:
            # Defined brow ridge & realistic orbital eye sockets
            brow = math.exp(-((nx * 1.8) ** 2 + ((nz - 0.23) * 7.8) ** 2))
            y += (0.005 if is_female else 0.0135) * brow

            for sx in (-1.0, 1.0):
                socket = math.exp(-(((nx - sx * 0.36) * 5.6) ** 2 + ((nz - 0.08) * 6.8) ** 2))
                y -= 0.0145 * socket

            for sx in (-1.0, 1.0):
                cheek = math.exp(-(((nx - sx * 0.56) * 3.8) ** 2 + ((nz + 0.14) * 4.5) ** 2))
                x += sx * 0.0055 * cheek
                y += 0.007 * cheek

            nose_bridge = math.exp(-((nx * 8.2) ** 2 + ((nz + 0.03) * 4.0) ** 2))
            nose_tip = math.exp(-((nx * 7.0) ** 2 + ((nz + 0.18) * 7.0) ** 2))
            y += 0.013 * nose_bridge + 0.018 * nose_tip

            mouth = math.exp(-((nx * 4.2) ** 2 + ((nz + 0.44) * 8.2) ** 2))
            y += 0.009 * mouth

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


def build_base_hair_cap(name, center, scale_s, is_female, mat_hair, parent):
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    cx, cy, cz = center
    segs, rings = 38, 11
    ring_verts = []

    for ri in range(rings):
        t = ri / (rings - 1)
        verts = []
        for s in range(segs):
            theta = (s / segs) * math.pi * 2
            cos_t, sin_t = math.cos(theta), math.sin(theta)
            front_w = max(0.0, cos_t) ** 1.7
            back_w = max(0.0, -cos_t) ** 1.25
            temple_dip = (sin_t ** 2) * 0.09
            phi_rim = 0.34 * front_w - (0.38 if is_female else 0.44) * back_w - temple_dip
            phi = phi_rim + (math.pi * 0.49 - phi_rim) * (t ** 0.90)

            nx = math.cos(phi) * sin_t
            ny = math.cos(phi) * cos_t
            nz = math.sin(phi)

            groove = 0.0028 * math.sin(theta * 22.0 + t * 2.5) * math.sin(t * math.pi)
            pad = 0.0022 + 0.0046 * math.sin(t * math.pi * 0.5) + groove
            x = nx * (0.076 + pad)
            y = ny * (0.094 + pad)
            z = nz * (0.111 + pad)
            if nz > 0.35:
                z += (0.006 if is_female else 0.011) * (nz - 0.35)
            verts.append(bm.verts.new((cx + x * scale_s, cy + y * scale_s, cz + z * scale_s)))
        ring_verts.append(verts)

    for r in range(rings - 1):
        r0, r1 = ring_verts[r], ring_verts[r + 1]
        for s in range(segs):
            sn = (s + 1) % segs
            f = bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))
            for loop, uv in zip(f.loops, [(s / segs, r / (rings - 1)), ((s + 1) / segs, r / (rings - 1)), ((s + 1) / segs, (r + 1) / (rings - 1)), (s / segs, (r + 1) / (rings - 1))]):
                loop[uv_layer].uv = uv

    apex = bm.verts.new((cx, cy, cz + (0.111 + 0.010 + (0.004 if is_female else 0.009)) * scale_s))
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
    return obj


def build_layered_wet_hair_locks(center, scale_s, is_female, mat_hair, parent):
    """Builds 38 sculpted tapered wet hair locks breaking up the smooth cranium silhouette."""
    cx, cy, cz = center
    locks_bm = bmesh.new()

    def add_lock(pts, base_r, segs=6):
        n = len(pts)
        ring_verts = []
        for i, pt in enumerate(pts):
            p = Vector((cx + pt[0] * scale_s, cy + pt[1] * scale_s, cz + pt[2] * scale_s))
            if i == 0:
                tan = Vector(pts[1]) - Vector(pts[0])
            elif i == n - 1:
                tan = Vector(pts[-1]) - Vector(pts[-2])
            else:
                tan = Vector(pts[i + 1]) - Vector(pts[i - 1])
            tan.normalize()
            up_ref = Vector((p.x - cx, p.y - cy, p.z - cz)).normalized()
            side = tan.cross(up_ref)
            if side.length < 1e-4:
                side = Vector((1, 0, 0))
            side.normalize()
            up = side.cross(tan).normalized()
            frac = i / max(1, n - 1)
            r = base_r * scale_s * (0.28 + 0.92 * math.sin(frac * math.pi))
            if i == n - 1:
                r = 0.0012 * scale_s
            verts = []
            for s in range(segs):
                a = (s / segs) * math.pi * 2.0
                verts.append(locks_bm.verts.new(p + side * (math.cos(a) * r * 1.35) + up * (math.sin(a) * r * 0.58)))
            ring_verts.append(verts)
        for ri in range(n - 1):
            r0, r1 = ring_verts[ri], ring_verts[ri + 1]
            for s in range(segs):
                sn = (s + 1) % segs
                locks_bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))
        locks_bm.faces.new(list(reversed(ring_verts[0])))
        locks_bm.faces.new(ring_verts[-1])

    # Forehead fringe locks (swept naturally over mask brow line — matches wet photo reference!)
    fringe_count = 11 if not is_female else 10
    for i in range(fringe_count):
        u = (i / (fringe_count - 1)) * 2.0 - 1.0  # -1..+1
        jitter = (hash2(i, 7.1) - 0.5) * 0.008
        part_shift = 0.014 if (not is_female and u > -0.15) else (-0.012 if not is_female else (0.018 if u > 0.1 else -0.018))
        x0 = u * 0.056
        y0 = 0.048 - abs(u) * 0.018
        z0 = 0.098 + (1.0 - u * u) * 0.016
        x1 = x0 + part_shift * 0.45 + jitter
        y1 = 0.074 - abs(u) * 0.022
        z1 = 0.078 + (hash2(i, 3.3) - 0.5) * 0.008
        x2 = x1 + part_shift * 0.55
        y2 = 0.088 - abs(u) * 0.024
        z2 = 0.046 + (hash2(i, 9.7) - 0.5) * 0.012
        add_lock([(x0, y0, z0), (x1, y1, z1), (x2, y2, z2)], 0.0085 + 0.002 * hash2(i, 2.2))

    # Crown & sides layered locks wrapping front-to-back
    for row in range(3):
        cnt = 10
        for i in range(cnt):
            ang = (i / cnt) * math.pi * 2.0 + row * 0.28
            sin_a, cos_a = math.sin(ang), math.cos(ang)
            if cos_a > 0.65:
                continue  # covered by forehead fringe
            phi0 = 1.15 - row * 0.26
            phi1 = phi0 - 0.26
            phi2 = phi1 - 0.22
            def sp(phi, off):
                rr = 1.0 + off
                return (
                    math.cos(phi) * sin_a * 0.0775 * rr,
                    math.cos(phi) * cos_a * 0.0955 * rr,
                    math.sin(phi) * 0.1125 * rr + 0.004,
                )
            add_lock([sp(phi0, 0.004), sp(phi1, 0.016), sp(phi2, 0.002)], 0.0072)

    bmesh.ops.recalc_face_normals(locks_bm, faces=locks_bm.faces)
    mesh = bpy.data.meshes.new("WetHairLocks_Mesh")
    locks_bm.to_mesh(mesh)
    locks_bm.free()
    obj = bpy.data.objects.new("WetHairLocks", mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.parent = parent
    obj.data.materials.append(mat_hair)
    for p in obj.data.polygons:
        p.use_smooth = True
    return obj


def build_angular_low_volume_mask(head_pivot, hy, hz, s, mat_black, mat_accent, mat_glass):
    """Builds a realistic angular dual-lens dive mask frame, contoured skirt & crisp nose pocket."""
    def lens_loop(cx, cy, cz, side_sign, scale_xy=1.0):
        # Teardrop / angular sport-mask contour (matches Mares/Scubapro low-volume masks!)
        pts = [
            (0.006, -0.015),  # inner bottom next to nose
            (0.016, -0.022),  # bottom cheek sweep
            (0.036, -0.018),  # outer lower corner
            (0.046,  0.002),  # outer edge
            (0.044,  0.019),  # outer upper corner
            (0.028,  0.024),  # brow peak
            (0.010,  0.021),  # inner brow
            (0.005,  0.004),  # nose bridge edge
        ]
        out = []
        for px, pz in pts:
            ang_y = side_sign * 0.16
            lx = px * scale_xy
            lz = pz * scale_xy
            # slight wrap-around curve around face
            ly = -abs(lx) * 0.18
            out.append((cx + side_sign * lx * s, cy + ly * s, cz + lz * s))
        return out

    # Matte silicone skirt backing frame + outer black sport frame (pulled +0.008 forward to prevent skin clipping!)
    for side in (-1, 1):
        loop_skirt = lens_loop(0.0, hy + 0.095 * s, hz + 0.009 * s, side, 1.12)
        loop_skirt.append(loop_skirt[0])
        add_smooth_nurbs_tube(f"MaskSkirt_{side}", loop_skirt, 0.0092 * s, mat_black, parent=head_pivot, bevel_res=2, res_u=5)

        loop_frame = lens_loop(0.0, hy + 0.104 * s, hz + 0.009 * s, side, 1.07)
        loop_frame.append(loop_frame[0])
        add_smooth_nurbs_tube(f"MaskFrame_{side}", loop_frame, 0.0056 * s, mat_black, parent=head_pivot, bevel_res=2, res_u=5)

        # Thin accent bezel strip on outer rim
        loop_accent = lens_loop(0.0, hy + 0.107 * s, hz + 0.009 * s, side, 1.09)
        loop_accent.append(loop_accent[0])
        add_smooth_nurbs_tube(f"MaskTrim_{side}", loop_accent, 0.0020 * s, mat_accent, parent=head_pivot, bevel_res=2, res_u=5)

        # Flush clear angular glass pane
        pane_bm = bmesh.new()
        pane_pts = lens_loop(0.0, hy + 0.1055 * s, hz + 0.009 * s, side, 1.02)
        vs = [pane_bm.verts.new(p) for p in pane_pts]
        pane_bm.faces.new(vs if side > 0 else list(reversed(vs)))
        pm = bpy.data.meshes.new(f"Mask_Glass_{'L' if side < 0 else 'R'}_Mesh")
        pane_bm.to_mesh(pm)
        pane_bm.free()
        pobj = bpy.data.objects.new(f"Mask_Glass_{'L' if side < 0 else 'R'}", pm)
        bpy.context.scene.collection.objects.link(pobj)
        pobj.data.materials.append(mat_glass)
        pobj.parent = head_pivot

    # Sculpted nose bridge bar + silicone brow backing connecting twin lenses cleanly (zero skin peek!)
    add_beveled_box("Mask_Bridge", (0, hy + 0.106 * s, hz + 0.018 * s), (0.022 * s, 0.018 * s, 0.022 * s), (0, 0, 0), 0.003, mat_black, head_pivot)

    # Larger forward-cleared triangular silicone nose pocket fully enclosing sculpted nose tip
    np_bm = bmesh.new()
    verts = [
        np_bm.verts.new((-0.020 * s, hy + 0.088 * s, hz - 0.013 * s)),
        np_bm.verts.new(( 0.020 * s, hy + 0.088 * s, hz - 0.013 * s)),
        np_bm.verts.new(( 0.000 * s, hy + 0.088 * s, hz + 0.025 * s)),
        np_bm.verts.new((-0.014 * s, hy + 0.122 * s, hz - 0.018 * s)),
        np_bm.verts.new(( 0.014 * s, hy + 0.122 * s, hz - 0.018 * s)),
        np_bm.verts.new(( 0.000 * s, hy + 0.118 * s, hz + 0.016 * s)),
    ]
    np_bm.faces.new((verts[0], verts[1], verts[2]))
    np_bm.faces.new((verts[3], verts[5], verts[4]))
    np_bm.faces.new((verts[0], verts[3], verts[4], verts[1]))
    np_bm.faces.new((verts[1], verts[4], verts[5], verts[2]))
    np_bm.faces.new((verts[2], verts[5], verts[3], verts[0]))
    bmesh.ops.recalc_face_normals(np_bm, faces=np_bm.faces)
    npm = bpy.data.meshes.new("Mask_NosePocket_Mesh")
    np_bm.to_mesh(npm)
    np_bm.free()
    np_obj = bpy.data.objects.new("Mask_NosePocket", npm)
    bpy.context.scene.collection.objects.link(np_obj)
    np_obj.data.materials.append(mat_black)
    sub = np_obj.modifiers.new("Sub", "SUBSURF")
    sub.levels = 1
    for p in np_obj.data.polygons:
        p.use_smooth = True
    np_obj.parent = head_pivot

    # Side buckles + wide split silicone rear strap
    for sx in (-1, 1):
        add_beveled_box(f"MaskBuckle_{sx}", (sx * 0.068 * s, hy + 0.072 * s, hz + 0.009 * s), (0.010 * s, 0.022 * s, 0.020 * s), (0, 0, sx * -0.22), 0.002, mat_black, head_pivot)
    for sz in (-0.011, 0.011):
        strap_pts = [
            (-0.070 * s, hy + 0.068 * s, hz + 0.009 * s + sz * 0.4),
            (-0.085 * s, hy + 0.010 * s, hz + 0.010 * s + sz),
            (-0.068 * s, hy - 0.068 * s, hz + 0.008 * s + sz),
            ( 0.000 * s, hy - 0.098 * s, hz + 0.006 * s + sz),
            ( 0.068 * s, hy - 0.068 * s, hz + 0.008 * s + sz),
            ( 0.085 * s, hy + 0.010 * s, hz + 0.010 * s + sz),
            ( 0.070 * s, hy + 0.068 * s, hz + 0.009 * s + sz * 0.4),
        ]
        create_flat_strap_along_points(f"MaskStrap_{sz:+.3f}", strap_pts, 0.011 * s, 0.004 * s, mat_black, head_pivot, samples=22, normal_bias=(0, 0, 1))


def build_sculpted_torso(is_female, mat_suit, mat_panel, mat_armor, mat_black, spine_parent):
    if is_female:
        rings = [
            (0, -0.30, -0.005, 0.146, 0.098, 0.04),
            (0, -0.22,  0.020, 0.178, 0.116, -0.12),
            (0, -0.14,  0.014, 0.164, 0.105, -0.08),
            (0, -0.06,  0.002, 0.132, 0.089, 0.00),
            (0,  0.03,  0.000, 0.116, 0.083, -0.03),
            (0,  0.13,  0.000, 0.140, 0.099, 0.06),
            (0,  0.23, -0.008, 0.160, 0.118, 0.22),
            (0,  0.32,  0.008, 0.176, 0.104, 0.02),
            (0,  0.39,  0.018, 0.138, 0.080, -0.03),
            (0,  0.44,  0.030, 0.056, 0.054, 0.00),
        ]
    else:
        rings = [
            (0, -0.30, -0.005, 0.152, 0.100, 0.03),
            (0, -0.21,  0.012, 0.168, 0.108, -0.06),
            (0, -0.12,  0.005, 0.158, 0.104, -0.03),
            (0, -0.02,  0.000, 0.154, 0.105, 0.00),
            (0,  0.08,  0.000, 0.174, 0.116, 0.04),
            (0,  0.19,  0.000, 0.200, 0.128, 0.08),
            (0,  0.29,  0.000, 0.222, 0.134, 0.09),
            (0,  0.37,  0.018, 0.224, 0.114, 0.00),
            (0,  0.43,  0.028, 0.156, 0.087, -0.03),
            (0,  0.47,  0.038, 0.063, 0.061, 0.00),
        ]
    torso = create_lofted_tube("Torso_Wetsuit", rings, mat_suit, parent=spine_parent, subsurf=1, segs=24)

    # Navy-slate anatomical torso collar & back-zipper flap
    col_y = 0.435 if is_female else 0.465
    col_z = 0.030 if is_female else 0.038
    col_r = 0.052 if is_female else 0.059
    collar_rings = [
        (0, col_y - 0.018, col_z - 0.004, col_r + 0.014, col_r + 0.012, 0.0),
        (0, col_y + 0.012, col_z + 0.004, col_r + 0.005, col_r + 0.005, 0.0),
        (0, col_y + 0.034, col_z + 0.010, col_r + 0.002, col_r + 0.002, 0.0),
    ]
    create_lofted_tube("Wetsuit_Collar", collar_rings, mat_black, parent=spine_parent, closed_caps=False, subsurf=1, segs=20)

    add_beveled_box("Wetsuit_BackZipper", (0, 0.16, 0.120), (0.026, 0.42, 0.010), (0, 0, 0), 0.003, mat_black, spine_parent)

    if is_female:
        for sx in (-1, 1):
            add_ellipsoid(f"Bust_{sx}", (sx * 0.065, 0.225, -0.084), (0.064, 0.072, 0.055), (0.14, 0, 0), mat_suit, spine_parent, 14, 10)
    else:
        for sx in (-1, 1):
            add_ellipsoid(f"Pec_{sx}", (sx * 0.088, 0.268, -0.088), (0.088, 0.090, 0.044), (0.06, 0, 0), mat_suit, spine_parent, 14, 10)

    # Subtle flush navy-slate side athletic paneling + contoured low-profile shoulder grip pads
    for sx in (-1, 1):
        sh_x = sx * (0.146 if is_female else 0.186)
        sh_y = 0.342 if is_female else 0.365
        # Low-profile molded wetsuit shoulder armor hugging deltoid slope (zero protruding gills!)
        for ri in range(3):
            off = ri * 0.024
            add_ellipsoid(
                f"ShoulderPad_{sx}_{ri}",
                (sh_x - sx * ri * 0.006, sh_y - 0.036 - off, 0.014),
                (0.022, 0.010, 0.038 - ri * 0.004),
                (0.18, sx * 0.55, sx * -0.32),
                mat_armor,
                spine_parent,
                10, 8
            )
        # Subtle deep-navy side gusset strips flush on torso flank
        w_hip = 0.160 if is_female else 0.156
        w_waist = 0.112 if is_female else 0.150
        w_chest = 0.154 if is_female else 0.202
        create_flat_strap_along_points(
            f"SuitNavyPanel_{sx}",
            [(sx * w_hip, -0.18, -0.008), (sx * w_waist, 0.03, -0.012), (sx * w_chest, 0.24, -0.006), (sx * (w_chest * 0.88), 0.35, 0.010)],
            0.036, 0.004, mat_panel, spine_parent, samples=16
        )
    return torso


def build_sculpted_head(is_female, mat_skin, mat_hair, mat_suit, mat_glass, mat_black, mat_metal, mat_accent, spine_parent, has_hood=False):
    head_y = 0.455 if is_female else 0.485
    head_z = 0.038 if is_female else 0.046
    head_pivot = bpy.data.objects.new("Head", None)
    head_pivot.location = (0, head_y, head_z)
    head_pivot.rotation_euler = (math.radians(-10), 0, 0)
    bpy.context.scene.collection.objects.link(head_pivot)
    head_pivot.parent = spine_parent

    s = 0.93 if is_female else 1.0
    neck_rings = [
        (0, -0.025, -0.010, 0.050 * s, 0.049 * s, 0.0),
        (0,  0.032,  0.008, 0.046 * s, 0.046 * s, 0.0),
        (0,  0.092,  0.028, 0.052 * s, 0.052 * s, 0.0),
    ]
    create_lofted_tube("Neck", neck_rings, mat_suit if has_hood else mat_skin, parent=head_pivot, subsurf=1, segs=18)

    hy, hz = 0.135, 0.072
    build_unified_anatomical_head_mesh("Unified_Head", (0, hy, hz), s, is_female, mat_skin, head_pivot)

    for sx in (-1, 1):
        add_ellipsoid(f"Ear_{sx}", (sx * 0.076 * s, hy - 0.008 * s, hz - 0.005 * s), (0.009 * s, 0.018 * s, 0.026 * s), (0, 0, sx * -0.14), mat_skin, head_pivot, 10, 8)

    # Refined realistic adult eye proportions (eliminating oversized cartoon eyes!)
    mat_sclera = make_mat("EyeSclera", (0.94, 0.94, 0.92, 1.0), roughness=0.06, coat=1.0)
    iris_col = (0.14, 0.22, 0.26, 1.0) if not is_female else (0.18, 0.12, 0.07, 1.0)
    mat_iris = make_mat("EyeIris", iris_col, roughness=0.05, coat=1.0)
    mat_pupil = make_mat("EyePupil", (0.015, 0.015, 0.015, 1.0), roughness=0.02, coat=1.0)
    mat_catch = make_mat("EyeCatchlight", (1.0, 1.0, 1.0, 1.0), roughness=0.02, emission=(1.0, 1.0, 1.0), emission_strength=1.2)
    mat_lash = make_mat("Eyelash", (0.03, 0.02, 0.018, 1.0), roughness=0.65)
    for sx in (-1, 1):
        ex = sx * 0.028 * s
        add_ellipsoid(f"EyeWhite_{sx}", (ex, hy + 0.083 * s, hz + 0.009 * s), (0.0112 * s, 0.007 * s, 0.0068 * s), (0, 0, 0), mat_sclera, head_pivot, 12, 8)
        add_ellipsoid(f"EyeIris_{sx}", (ex, hy + 0.089 * s, hz + 0.009 * s), (0.0056 * s, 0.003 * s, 0.0056 * s), (0, 0, 0), mat_iris, head_pivot, 10, 8)
        add_ellipsoid(f"EyePupil_{sx}", (ex, hy + 0.0915 * s, hz + 0.009 * s), (0.0026 * s, 0.0018 * s, 0.0026 * s), (0, 0, 0), mat_pupil, head_pivot, 8, 6)
        add_ellipsoid(f"EyeCatch_{sx}", (ex + 0.0020 * s, hy + 0.0928 * s, hz + 0.0108 * s), (0.0010 * s, 0.0008 * s, 0.0010 * s), (0, 0, 0), mat_catch, head_pivot, 6, 6)
        add_ellipsoid(f"UpperLid_{sx}", (ex, hy + 0.087 * s, hz + 0.0150 * s), (0.0132 * s, 0.006 * s, (0.0034 if is_female else 0.0030) * s), (0, 0, sx * -0.05), mat_lash, head_pivot, 10, 6)
        add_ellipsoid(f"LowerLid_{sx}", (ex, hy + 0.085 * s, hz + 0.0030 * s), (0.0115 * s, 0.0045 * s, 0.0020 * s), (0, 0, sx * 0.04), mat_skin, head_pivot, 10, 6)
        brow_z = hz + (0.028 * s if is_female else 0.026 * s)
        brow_thick = (0.0028 if is_female else 0.0046) * s
        brow_rot = sx * (-0.12 if is_female else -0.04)
        add_ellipsoid(f"Eyebrow_{sx}", (sx * 0.029 * s, hy + 0.090 * s, brow_z), (0.020 * s, 0.005 * s, brow_thick), (0, 0, brow_rot), mat_hair, head_pivot, 10, 6)

    if has_hood:
        build_base_hair_cap("Neoprene_Hood", (0, hy, hz), s * 1.03, is_female, mat_suit, head_pivot)
    else:
        build_base_hair_cap("Hair_Shell", (0, hy, hz), s, is_female, mat_hair, head_pivot)
        build_layered_wet_hair_locks((0, hy, hz), s, is_female, mat_hair, head_pivot)
        if is_female:
            hair_tail_pivot = bpy.data.objects.new("Hair_Tail", None)
            hair_tail_pivot.location = (0, hy - 0.102 * s, hz + 0.044 * s)
            bpy.context.scene.collection.objects.link(hair_tail_pivot)
            hair_tail_pivot.parent = head_pivot

            bpy.ops.mesh.primitive_torus_add(major_radius=0.022, minor_radius=0.007, location=(0, 0, 0))
            tie = bpy.context.active_object
            tie.rotation_euler = (math.radians(90), 0, 0)
            bpy.ops.object.shade_smooth()
            tie.data.materials.append(mat_black)
            tie.parent = hair_tail_pivot

            # Arc ponytail cleanly outward (+Z) & gently right above tank valve so it shines in rear 3P view!
            strand_offsets = [
                (0.000,  0.000, 0.38, 0.020),
                (-0.018, 0.014, 0.34, 0.014),
                ( 0.018, 0.014, 0.34, 0.014),
                (-0.028,-0.006, 0.31, 0.013),
                ( 0.028,-0.006, 0.31, 0.013),
                (-0.012, 0.024, 0.28, 0.012),
                ( 0.012, 0.024, 0.28, 0.012),
                (-0.016,-0.016, 0.30, 0.012),
                ( 0.016,-0.016, 0.30, 0.012),
            ]
            for si, (ox, oz, length, rad) in enumerate(strand_offsets):
                add_smooth_nurbs_tube(
                    f"Ponytail_Strand_{si}",
                    [
                        (ox * 0.25, 0.0, oz * 0.25),
                        (ox * 0.90 + 0.028, -length * 0.24, oz + 0.145),
                        (ox * 1.35 + 0.056, -length * 0.58, oz + 0.225),
                        (ox * 1.15 + 0.068, -length * 0.96, oz + 0.240),
                    ],
                    rad, mat_hair, parent=hair_tail_pivot, bevel_res=2, res_u=6, taper_tip=True
                )

    build_angular_low_volume_mask(head_pivot, hy, hz, s, mat_black, mat_accent, mat_glass)

    # Compact realistic 2nd-Stage Regulator (Apeks/Scubapro matte housing + silver purge ring)
    reg_pivot = bpy.data.objects.new("RegulatorMouth", None)
    reg_pivot.location = (0, hy + 0.092 * s, hz - 0.050 * s)
    bpy.context.scene.collection.objects.link(reg_pivot)
    reg_pivot.parent = head_pivot

    bpy.ops.mesh.primitive_cylinder_add(vertices=22, radius=0.029, depth=0.028, location=(0, 0.014, 0))
    reg_body = bpy.context.active_object
    reg_body.name = "Regulator_2ndStage"
    reg_body.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.shade_smooth()
    reg_body.data.materials.append(mat_black)
    reg_body.parent = reg_pivot

    bpy.ops.mesh.primitive_torus_add(major_radius=0.024, minor_radius=0.0028, major_segments=22, minor_segments=8, location=(0, 0.028, 0))
    bezel = bpy.context.active_object
    bezel.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.shade_smooth()
    bezel.data.materials.append(mat_metal)
    bezel.parent = reg_pivot

    bpy.ops.mesh.primitive_cylinder_add(vertices=18, radius=0.014, depth=0.006, location=(0, 0.029, 0))
    purge = bpy.context.active_object
    purge.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.shade_smooth()
    purge.data.materials.append(mat_black)
    purge.parent = reg_pivot

    bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.011, depth=0.026, location=(0.032, 0.013, 0))
    swivel = bpy.context.active_object
    swivel.rotation_euler = (0, math.radians(90), 0)
    bpy.ops.object.shade_smooth()
    swivel.data.materials.append(mat_metal)
    swivel.parent = reg_pivot

    add_smooth_nurbs_tube(
        "Regulator_ExhaustTee",
        [(-0.044, -0.002, -0.016), (-0.024, 0.010, -0.020), (0.0, 0.014, -0.021), (0.024, 0.010, -0.020), (0.044, -0.002, -0.016)],
        0.0078, mat_black, parent=reg_pivot, bevel_res=2, res_u=6
    )

    return head_pivot


# ---------------------------------------------------------------------------
# Arms, Neoprene Dive Gloves & Dual Left-Wrist Instruments + Right Watch
# ---------------------------------------------------------------------------
def build_sculpted_arm(side_sign, is_female, mat_suit, mat_panel, mat_armor, mat_glove, mat_black, mat_metal, mat_comp, mat_compass, spine_parent):
    name = "Arm_L" if side_sign < 0 else "Arm_R"
    sx = side_sign
    sh_x = sx * (0.156 if is_female else 0.196)
    sh_y = 0.318 if is_female else 0.348
    r_sc = 0.84 if is_female else 1.0

    arm_pivot = bpy.data.objects.new(name, None)
    arm_pivot.location = (sh_x, sh_y, 0.01)
    bpy.context.scene.collection.objects.link(arm_pivot)
    arm_pivot.parent = spine_parent

    arm_rings = [
        (sx * -0.056, -0.032,  0.010, 0.068 * r_sc, 0.060 * r_sc, 0.0),
        (sx * -0.010,  0.006, -0.002, 0.062 * r_sc, 0.057 * r_sc, 0.0),
        (sx *  0.028,  0.090, -0.048, 0.053 * r_sc, 0.050 * r_sc, 0.0),
        (sx *  0.048,  0.174, -0.106, 0.044 * r_sc, 0.042 * r_sc, 0.0),
        (sx *  0.018,  0.254, -0.144, 0.043 * r_sc, 0.041 * r_sc, 0.0),
        (sx * -0.016,  0.315, -0.156, 0.035 * r_sc, 0.031 * r_sc, 0.0),
        (sx * -0.040,  0.358, -0.158, 0.029 * r_sc, 0.025 * r_sc, 0.0),
    ]
    create_lofted_tube(f"{name}_Limb", arm_rings, mat_suit, parent=arm_pivot, subsurf=1, segs=18)

    # Sleek flush elbow pad hugging dorsal elbow (removed protruding bicep bubbles!)
    add_ellipsoid(f"{name}_ElbowPad", (sx * 0.048, 0.174, -0.094), (0.016 * r_sc, 0.036 * r_sc, 0.010 * r_sc), (0.28, sx * 0.25, 0), mat_armor, arm_pivot, 10, 8)

    # Wide wrist cuff strap + Black Neoprene Dive Gloves with textured grip fingers!
    wx, wy, wz = sx * -0.041, 0.358, -0.158
    bpy.ops.mesh.primitive_torus_add(major_radius=0.026 * r_sc, minor_radius=0.0068 * r_sc, major_segments=16, minor_segments=6, location=(wx, wy, wz))
    cuff = bpy.context.active_object
    cuff.rotation_euler = (math.radians(88), 0, sx * 0.25)
    bpy.ops.object.shade_smooth()
    cuff.data.materials.append(mat_black)
    cuff.parent = arm_pivot

    hx, hy, hz = sx * -0.050, 0.386, -0.160
    add_ellipsoid(f"{name}_WristBridge", (sx * -0.045, 0.366, -0.159), (0.025 * r_sc, 0.023 * r_sc, 0.017 * r_sc), (0, 0, 0), mat_glove, arm_pivot, 10, 8)
    add_ellipsoid(f"{name}_Palm", (hx, hy, hz), (0.033 * r_sc, 0.044 * r_sc, 0.014 * r_sc), (0, sx * 0.22, sx * -0.22), mat_glove, arm_pivot, 12, 8)
    for fi, flen in enumerate([0.025, 0.030, 0.028, 0.022]):
        fx = hx + sx * (-0.018 + fi * 0.012) * r_sc
        fy1 = hy + (0.034 + flen * 0.30) * r_sc
        fz1 = hz - 0.003 * r_sc
        add_ellipsoid(f"{name}_FingerP_{fi}", (fx, fy1, fz1), (0.0074 * r_sc, flen * 1.15 * r_sc, 0.0070 * r_sc), (0.16, 0, sx * -0.18), mat_glove, arm_pivot, 8, 6)
        fy2 = fy1 + flen * 0.92 * r_sc
        fz2 = fz1 - 0.005 * r_sc
        add_ellipsoid(f"{name}_FingerD_{fi}", (fx - sx * 0.002 * r_sc, fy2, fz2), (0.0064 * r_sc, flen * 0.95 * r_sc, 0.0060 * r_sc), (0.38, 0, sx * -0.18), mat_glove, arm_pivot, 8, 6)
    add_ellipsoid(f"{name}_Thumb", (hx - sx * 0.025 * r_sc, hy + 0.015 * r_sc, hz - 0.010 * r_sc), (0.0086 * r_sc, 0.025 * r_sc, 0.0076 * r_sc), (0.28, 0, sx * 0.52), mat_glove, arm_pivot, 8, 6)

    if side_sign < 0:
        # Dual Left-Wrist Stack matching Reference Image 1 & 2:
        # 1) Digital Dive Computer on lower forearm
        bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.028 * r_sc, depth=0.016, location=(sx * -0.004, 0.286, -0.125))
        comp_case = bpy.context.active_object
        comp_case.name = "Wrist_Dive_Computer"
        bpy.ops.object.shade_smooth()
        comp_case.data.materials.append(mat_black)
        comp_case.parent = arm_pivot
        create_textured_disc("Computer_Screen", (sx * -0.004, 0.286, -0.116), 0.023 * r_sc, 0.003, (0, 0, 0), mat_comp, arm_pivot)

        # 2) Analog Compass right below closer to wrist cuff
        bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.024 * r_sc, depth=0.016, location=(sx * -0.024, 0.334, -0.134))
        compass_case = bpy.context.active_object
        compass_case.name = "Wrist_Compass"
        bpy.ops.object.shade_smooth()
        compass_case.data.materials.append(mat_metal)
        compass_case.parent = arm_pivot
        create_textured_disc("Compass_Dial", (sx * -0.024, 0.334, -0.125), 0.020 * r_sc, 0.003, (0, 0, 0), mat_compass, arm_pivot)
    else:
        # Sleek Dive Watch on Right Wrist
        bpy.ops.mesh.primitive_cylinder_add(vertices=18, radius=0.020 * r_sc, depth=0.013, location=(sx * -0.024, 0.332, -0.134))
        watch = bpy.context.active_object
        watch.name = "Wrist_Watch"
        bpy.ops.object.shade_smooth()
        watch.data.materials.append(mat_black)
        watch.parent = arm_pivot
        bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.015 * r_sc, depth=0.003, location=(sx * -0.024, 0.332, -0.126))
        wdial = bpy.context.active_object
        bpy.ops.object.shade_smooth()
        wdial.data.materials.append(mat_metal)
        wdial.parent = arm_pivot

    return arm_pivot


# ---------------------------------------------------------------------------
# Legs, Segmented Kevlar Knee Pads, Right Thigh Holster, Left Calf Knife & Fins
# ---------------------------------------------------------------------------
def build_biomechanical_leg(side_sign, is_female, mat_suit, mat_panel, mat_armor, mat_cordura, mat_fin, mat_fin_accent, mat_black, mat_metal, root_parent):
    sfx = "L" if side_sign < 0 else "R"
    hip_x = side_sign * (0.092 if is_female else 0.100)
    r_sc = 0.88 if is_female else 1.0

    hip = bpy.data.objects.new(f"Hip_{sfx}", None)
    hip.location = (hip_x, -0.22, 0.00)
    bpy.context.scene.collection.objects.link(hip)
    hip.parent = root_parent

    add_ellipsoid(f"HipSocket_{sfx}", (0, 0.020, 0.0), (0.088 * r_sc, 0.098 * r_sc, 0.088 * r_sc), (0, 0, 0), mat_suit, hip, 16, 12)
    thigh_rings = [
        (0,  0.055,  0.000, 0.092 * r_sc, 0.090 * r_sc,  0.04),
        (0, -0.10,  -0.005, 0.082 * r_sc, 0.082 * r_sc,  0.05),
        (0, -0.25,  -0.004, 0.068 * r_sc, 0.068 * r_sc,  0.03),
        (0, -0.37,   0.000, 0.058 * r_sc, 0.058 * r_sc,  0.00),
        (0, -0.43,   0.000, 0.056 * r_sc, 0.056 * r_sc,  0.00),
    ]
    create_lofted_tube(f"Thigh_{sfx}", thigh_rings, mat_suit, parent=hip, subsurf=1, segs=20)

    # Outer thigh deep-navy panel
    add_ellipsoid(f"ThighPanel_{sfx}", (side_sign * 0.060 * r_sc, -0.19, 0.0), (0.016 * r_sc, 0.145, 0.044 * r_sc), (0, 0, 0), mat_panel, hip, 10, 8)

    # Right Thigh Strapped Utility Pouch / Holster (snug flat bands hugging thigh!)
    if side_sign > 0:
        for sy, sr in ((-0.15, 0.075), (-0.25, 0.068)):
            bpy.ops.mesh.primitive_cylinder_add(vertices=22, radius=sr * r_sc, depth=0.018, location=(0, sy, 0.0))
            ts = bpy.context.active_object
            ts.rotation_euler = (math.radians(90), 0, 0)
            bpy.ops.object.shade_smooth()
            ts.data.materials.append(mat_black)
            ts.parent = hip
            add_beveled_box(f"ThighBuckle_{sy:.2f}", (0.008, sy, -sr * r_sc - 0.002), (0.026, 0.020, 0.008), (0, 0, 0), 0.002, mat_black, hip)
        add_beveled_box("Thigh_Holster", (0.080 * r_sc, -0.20, 0.0), (0.032, 0.140, 0.072), (0, 0, 0), 0.008, mat_cordura, hip)
        add_beveled_box("Thigh_Holster_Flap", (0.088 * r_sc, -0.14, 0.0), (0.024, 0.040, 0.074), (0, 0, 0), 0.005, mat_black, hip)

    knee = bpy.data.objects.new(f"Knee_{sfx}", None)
    knee.location = (0, -0.42, 0.00)
    bpy.context.scene.collection.objects.link(knee)
    knee.parent = hip

    add_ellipsoid(f"KneeSocket_{sfx}", (0, 0.0, 0.0), (0.056 * r_sc, 0.062 * r_sc, 0.056 * r_sc), (0, 0, 0), mat_suit, knee, 14, 10)
    # Sculpted 3-segment Kevlar knee pad armor (matching Reference Image 1 & 2!)
    add_ellipsoid(f"KneePadBase_{sfx}", (0, -0.008, -0.041 * r_sc), (0.046 * r_sc, 0.072 * r_sc, 0.020 * r_sc), (0, 0, 0), mat_black, knee, 12, 8)
    for ki, (ky, kw, kh) in enumerate([(0.030, 0.036, 0.022), (-0.006, 0.042, 0.026), (-0.044, 0.032, 0.020)]):
        add_ellipsoid(f"KneeArmor_{sfx}_{ki}", (0, ky, -0.052 * r_sc), (kw * r_sc, kh * r_sc, 0.011 * r_sc), (0, 0, 0), mat_armor, knee, 10, 6)

    calf_rings = [
        (0,  0.025,  0.000, 0.056 * r_sc, 0.056 * r_sc,  0.00),
        (0, -0.11,   0.014, 0.063 * r_sc, 0.068 * r_sc, -0.09),
        (0, -0.23,   0.008, 0.050 * r_sc, 0.053 * r_sc, -0.05),
        (0, -0.35,   0.001, 0.038 * r_sc, 0.041 * r_sc,  0.00),
        (0, -0.42,   0.000, 0.039 * r_sc, 0.042 * r_sc,  0.00),
    ]
    create_lofted_tube(f"Calf_{sfx}", calf_rings, mat_suit, parent=knee, subsurf=1, segs=20)

    # Left Calf Dive Knife & Strapped Sheath (snug flat bands hugging calf!)
    if side_sign < 0:
        for sy, sr in ((-0.13, 0.060), (-0.26, 0.049)):
            bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=sr * r_sc, depth=0.015, location=(0, sy, 0.006))
            ks = bpy.context.active_object
            ks.rotation_euler = (math.radians(90), 0, 0)
            bpy.ops.object.shade_smooth()
            ks.data.materials.append(mat_black)
            ks.parent = knee
        add_beveled_box("Calf_DiveKnife", (-0.056 * r_sc, -0.19, 0.006), (0.016, 0.160, 0.028), (0, 0, 0), 0.004, mat_black, knee)
        add_beveled_box("Calf_KnifeHilt", (-0.056 * r_sc, -0.092, 0.006), (0.018, 0.048, 0.024), (0, 0, 0), 0.004, mat_armor, knee)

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
    add_ellipsoid(f"BootSole_{sfx}", (0, -0.12, 0.024), (0.048, 0.115, 0.012), (0.08, 0, 0), mat_black, ankle, 12, 8)

    add_smooth_nurbs_tube(
        f"SpringStrap_{sfx}",
        [(-0.054, -0.10, -0.01), (-0.054, 0.025, 0.020), (0.0, 0.068, 0.036), (0.054, 0.025, 0.020), (0.054, -0.10, -0.01)],
        0.0068, mat_metal, parent=ankle, bevel_res=2, res_u=6
    )
    add_beveled_box(f"HeelTab_{sfx}", (0.0, 0.072, 0.038), (0.036, 0.018, 0.024), (0, 0, 0), 0.004, mat_black, ankle)

    fin_pivot = bpy.data.objects.new(f"Fin_{sfx}", None)
    fin_pivot.location = (0, -0.18, -0.02)
    bpy.context.scene.collection.objects.link(fin_pivot)
    fin_pivot.parent = ankle

    # Sculpted vented split-channel fin blade (matte dark navy/charcoal + yellow channel stripes!)
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=10, y_subdivisions=14, size=1.0, location=(0, -0.27, 0))
    blade = bpy.context.active_object
    blade.name = f"FinBlade_{sfx}"
    blade.scale = (0.215, 0.56, 1.0)
    bpy.ops.object.transform_apply(scale=True)
    for v in blade.data.vertices:
        t_y = max(0.0, min(1.0, (0.01 - v.co.y) / 0.56))
        width_scale = 0.54 + 0.58 * math.sin(t_y * 1.42) + 0.06 * t_y
        v.co.x *= width_scale
        ef = abs(v.co.x) / max(0.05, 0.108 * width_scale)
        # Molded double hydro-channels down blade center
        channel = -0.009 * math.exp(-((abs(ef) - 0.36) * 5.2) ** 2) * math.sin(t_y * math.pi)
        v.co.z += 0.018 * (ef ** 2) + channel - 0.008 * math.sin(t_y * math.pi)
        # Scalloped trailing edge notch
        if t_y > 0.88 and ef < 0.32:
            v.co.y += 0.032 * (1.0 - ef / 0.32)
    solid = blade.modifiers.new("Solidify", "SOLIDIFY")
    solid.thickness = 0.012
    sub = blade.modifiers.new("Sub", "SUBSURF")
    sub.levels = 1
    bpy.ops.object.shade_smooth()
    blade.data.materials.append(mat_fin)
    blade.parent = fin_pivot

    # Curved molded outer side ribs + yellow thrust-channel accent strips (flush inside blade!)
    for rx in (-1, 1):
        add_smooth_nurbs_tube(
            f"FinRail_{sfx}_{rx}",
            [(rx * 0.056, 0.00, 0.004), (rx * 0.096, -0.18, 0.010), (rx * 0.114, -0.39, 0.012), (rx * 0.108, -0.53, 0.006)],
            0.011, mat_black, parent=fin_pivot, bevel_res=2, res_u=6
        )
        add_smooth_nurbs_tube(
            f"FinChannelStripe_{sfx}_{rx}",
            [(rx * 0.038, -0.09, -0.002), (rx * 0.062, -0.26, -0.001), (rx * 0.072, -0.46, 0.001)],
            0.0065, mat_fin_accent, parent=fin_pivot, bevel_res=2, res_u=6, taper_both=True
        )
    return hip, knee, ankle, fin_pivot


# ---------------------------------------------------------------------------
# Contoured Cordura BCD Jacket/Wing Vest, Flat Webbing, Corrugated LPI & AL80 Tank
# ---------------------------------------------------------------------------
def build_scuba_gear(is_female, mat_tank, mat_cordura, mat_black, mat_metal, mat_yellow, mat_spg_face, spine_parent):
    z_off = 0.0 if not is_female else -0.008
    w_sc = 0.90 if is_female else 1.0

    # Contoured wrap-around Cordura Jacket/Wing BCD Vest (replaces skinny torus!)
    bcd_grp = bpy.data.objects.new("BCD_Donut_Wing", None)
    bcd_grp.location = (0, 0.05, 0.11 + z_off)
    bpy.context.scene.collection.objects.link(bcd_grp)
    bcd_grp.parent = spine_parent

    # Sculpted rear buoyancy air cell hugging upper back and lumbar
    back_rings = [
        (0, -0.18, 0.018, 0.168 * w_sc, 0.044, 0.0),
        (0, -0.05, 0.032, 0.192 * w_sc, 0.052, 0.0),
        (0,  0.10, 0.032, 0.198 * w_sc, 0.050, 0.0),
        (0,  0.22, 0.024, 0.178 * w_sc, 0.042, 0.0),
        (0,  0.29, 0.010, 0.138 * w_sc, 0.032, 0.0),
    ]
    create_lofted_tube("BCD_RearBladder", back_rings, mat_cordura, parent=bcd_grp, subsurf=1, segs=22)

    # Snug wrap-around jacket lobes hugging ribs & hips (no floating egg gap!)
    for sx in (-1, 1):
        add_ellipsoid(
            f"BCD_SideLobe_{sx}",
            (sx * 0.148 * w_sc, -0.05, -0.052),
            (0.044 * w_sc, 0.135, 0.080),
            (0.08, 0, sx * -0.14),
            mat_cordura,
            bcd_grp,
            14, 10
        )
        # Side zippered utility/weight pocket shell tucked flush on outer hip lobe
        add_beveled_box(
            f"BCD_Pocket_{sx}",
            (sx * 0.168 * w_sc, -0.105, -0.095),
            (0.046 * w_sc, 0.112, 0.086),
            (0.04, 0, sx * -0.16),
            0.010,
            mat_cordura,
            bcd_grp,
        )

    # Wide flat nylon webbing shoulder harness straps hugged FLUSH onto chest & ribs!
    for sx in (-1, 1):
        sh_x = sx * (0.112 if is_female else 0.130)
        strap_pts = [
            (sh_x * 0.85,  0.30,  0.112),
            (sh_x,         0.36,  0.028),
            (sh_x * 1.00,  0.30, -0.086),
            (sh_x * 0.94,  0.14, -0.108),
            (sh_x * 0.96, -0.04, -0.100),
            (sh_x * 0.92, -0.09,  0.004),
            (sh_x * 0.82, -0.09,  0.110),
        ]
        create_flat_strap_along_points(f"HarnessStrap_{sx}", strap_pts, 0.044, 0.009, mat_black, spine_parent, samples=26)

        # Upper chest stainless D-ring + waist D-ring
        bpy.ops.mesh.primitive_torus_add(major_radius=0.019, minor_radius=0.0038, location=(sh_x * 0.98, 0.225, -0.112))
        dr_u = bpy.context.active_object
        dr_u.rotation_euler = (math.radians(90), 0, 0)
        bpy.ops.object.shade_smooth()
        dr_u.data.materials.append(mat_metal)
        dr_u.parent = spine_parent

        bpy.ops.mesh.primitive_torus_add(major_radius=0.019, minor_radius=0.0038, location=(sh_x * 1.04, -0.120, -0.098))
        dr_l = bpy.context.active_object
        dr_l.rotation_euler = (math.radians(82), 0, 0)
        bpy.ops.object.shade_smooth()
        dr_l.data.materials.append(mat_metal)
        dr_l.parent = spine_parent

    # Horizontal Chest Sternum Strap + Quick-Release Buckle (flush on sternum)
    chest_w = 0.114 if is_female else 0.130
    create_flat_strap_along_points(
        "ChestStrap",
        [(-chest_w, 0.180, -0.110), (0.0, 0.180, -0.122), (chest_w, 0.180, -0.110)],
        0.022, 0.008, mat_black, spine_parent, samples=12, normal_bias=(0, 0, -1)
    )
    add_beveled_box("ChestBuckle", (0.0, 0.180, -0.124), (0.040, 0.028, 0.011), (0, 0, 0), 0.003, mat_black, spine_parent)

    # Wide Waist Cummerbund + Heavy Quick-Release Buckle (flush on abdomen)
    wb_rx = 0.146 if is_female else 0.162
    wb_rz = 0.100 if is_female else 0.108
    waist_pts = [
        (-wb_rx, -0.08,  0.00),
        (-wb_rx * 0.72, -0.08, -wb_rz * 0.90),
        (0.0, -0.08, -wb_rz - 0.006),
        (wb_rx * 0.72, -0.08, -wb_rz * 0.90),
        (wb_rx, -0.08, 0.00),
    ]
    create_flat_strap_along_points("WaistBelt", waist_pts, 0.056, 0.011, mat_cordura, spine_parent, samples=22)
    add_beveled_box("WaistBuckle", (0.0, -0.08, -wb_rz - 0.011), (0.066, 0.044, 0.015), (0, 0, 0), 0.004, mat_black, spine_parent)

    # Weathered Brushed Aluminum AL80 Tank (flush against rear bladder)
    tank_z = 0.228 + z_off
    bm_t = bmesh.new()
    bmesh.ops.create_uvsphere(bm_t, u_segments=28, v_segments=18, radius=0.086)
    uv_t = bm_t.loops.layers.uv.new("UVMap")
    for v in bm_t.verts:
        if abs(v.co.y) > 0.012:
            v.co.y += 0.25 if v.co.y > 0 else -0.25
    for f in bm_t.faces:
        for loop in f.loops:
            co = loop.vert.co
            u = 0.5 + math.atan2(co.x, co.z) / (2 * math.pi)
            vv = (co.y + 0.34) / 0.68
            loop[uv_t].uv = (u, vv)
    tm = bpy.data.meshes.new("Scuba_Cylinder_Mesh")
    bm_t.to_mesh(tm)
    bm_t.free()
    tank = bpy.data.objects.new("Scuba_Cylinder", tm)
    tank.location = (0, 0.03, tank_z)
    bpy.context.scene.collection.objects.link(tank)
    tank.data.materials.append(mat_tank)
    for p in tank.data.polygons:
        p.use_smooth = True
    tank.parent = spine_parent

    # Ribbed black rubber tank boot
    bpy.ops.mesh.primitive_cylinder_add(vertices=26, radius=0.089, depth=0.092, location=(0, -0.265, tank_z))
    boot = bpy.context.active_object
    boot.name = "Tank_Boot"
    boot.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.shade_smooth()
    boot.data.materials.append(mat_black)
    boot.parent = spine_parent

    # Two wide flat black cam-bands + steel cam buckles
    for by in (-0.09, 0.14):
        band_pts = [
            (0.089 * math.cos(a), by, tank_z + 0.089 * math.sin(a))
            for a in [i / 20 * math.pi * 2 for i in range(21)]
        ]
        create_flat_strap_along_points(f"CamBand_{by:+.2f}", band_pts, 0.042, 0.008, mat_black, spine_parent, samples=26)
        add_beveled_box(f"CamBuckle_{by:+.2f}", (0.068, by, tank_z + 0.066), (0.020, 0.044, 0.030), (0, math.radians(-42), 0), 0.003, mat_metal, spine_parent)

    # K-Valve, DIN 1st-Stage Turret & Rubber Handwheel
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.019, depth=0.088, location=(0, 0.36, tank_z))
    valve = bpy.context.active_object
    valve.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.shade_smooth()
    valve.data.materials.append(mat_metal)
    valve.parent = spine_parent

    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.025, depth=0.022, location=(0.048, 0.38, tank_z))
    knob = bpy.context.active_object
    knob.rotation_euler = (0, math.radians(90), 0)
    bpy.ops.object.shade_smooth()
    knob.data.materials.append(mat_black)
    knob.parent = spine_parent

    bpy.ops.mesh.primitive_cylinder_add(vertices=22, radius=0.028, depth=0.072, location=(0, 0.408, tank_z + 0.006))
    stage1 = bpy.context.active_object
    bpy.ops.object.shade_smooth()
    stage1.data.materials.append(mat_metal)
    stage1.parent = spine_parent

    # Tight Right-Shoulder Primary LP Hose (snug against neck/shoulder — zero wide loop!)
    reg_y = 0.692 if is_female else 0.728
    reg_z = 0.026 if is_female else 0.030
    add_smooth_nurbs_tube(
        "Primary_LP_Hose",
        [(0.024, 0.408, tank_z + 0.006), (0.145, 0.39, 0.18), (0.185, 0.47, 0.055), (0.125, 0.62, 0.024), (0.034, reg_y, reg_z)],
        0.0082, mat_black, parent=spine_parent, bevel_res=3, res_u=9
    )

    # Bright Yellow Octopus clipped neatly FLAT on RIGHT chest harness D-ring
    oct_x = 0.126 if is_female else 0.140
    add_smooth_nurbs_tube(
        "Octopus_Yellow_Hose",
        [(0.024, 0.400, tank_z), (oct_x * 1.12, 0.36, 0.12), (oct_x * 1.08, 0.26, -0.06), (oct_x * 0.98, 0.16, -0.114)],
        0.0076, mat_yellow, parent=spine_parent, bevel_res=3, res_u=8
    )
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.026, depth=0.022, location=(oct_x * 0.98, 0.142, -0.120))
    octo = bpy.context.active_object
    octo.name = "Octo_2ndStage"
    octo.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.shade_smooth()
    octo.data.materials.append(mat_yellow)
    octo.parent = spine_parent
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.014, depth=0.009, location=(oct_x * 0.98, 0.142, -0.132))
    octo_cap = bpy.context.active_object
    octo_cap.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.shade_smooth()
    octo_cap.data.materials.append(mat_black)
    octo_cap.parent = spine_parent

    # Compact Anodized Backup Dive Torch clipped vertically flush below Octo on RIGHT strap
    bpy.ops.mesh.primitive_cylinder_add(vertices=18, radius=0.012, depth=0.118, location=(oct_x * 0.96, 0.018, -0.116))
    btorch = bpy.context.active_object
    btorch.name = "Backup_Dive_Torch"
    btorch.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.shade_smooth()
    btorch.data.materials.append(mat_black)
    btorch.parent = spine_parent
    bpy.ops.mesh.primitive_cylinder_add(vertices=18, radius=0.016, depth=0.024, location=(oct_x * 0.96, -0.044, -0.116))
    bhead = bpy.context.active_object
    bhead.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.shade_smooth()
    bhead.data.materials.append(mat_metal)
    bhead.parent = spine_parent
    mat_lens = make_mat("TorchLensMat", (0.98, 0.94, 0.65, 1.0), roughness=0.08, emission=(1.0, 0.92, 0.55), emission_strength=0.18)
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.013, depth=0.004, location=(oct_x * 0.96, -0.056, -0.116))
    blens = bpy.context.active_object
    blens.name = "Backup_Torch_Lens"
    blens.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.shade_smooth()
    blens.data.materials.append(mat_lens)
    blens.parent = spine_parent

    # Analog SPG Gauge tucked flush onto LEFT hip BCD pocket facing forward-outward!
    spg_x = -0.162 if is_female else -0.178
    add_smooth_nurbs_tube(
        "SPG_HP_Hose",
        [(-0.024, 0.400, tank_z), (-0.17, 0.28, 0.12), (-0.18, 0.08, -0.02), (spg_x, -0.03, -0.105)],
        0.0068, mat_black, parent=spine_parent, bevel_res=3, res_u=8
    )
    bpy.ops.mesh.primitive_cylinder_add(vertices=22, radius=0.028, depth=0.016, location=(spg_x, -0.058, -0.108))
    spg_body = bpy.context.active_object
    spg_body.name = "SPG_Gauge"
    spg_body.rotation_euler = (math.radians(10), math.radians(-22), 0)
    bpy.ops.object.shade_smooth()
    spg_body.data.materials.append(mat_black)
    spg_body.parent = spine_parent
    create_textured_disc(
        "SPG_Dial",
        (spg_x - 0.003, -0.060, -0.117),
        0.023, 0.004,
        (math.radians(10), math.radians(-22), 0),
        mat_spg_face,
        spine_parent,
    )

    # Real 22-ridge Corrugated BCD Inflator Hose running snugly down LEFT shoulder strap into LPI_Head!
    inf_x = -0.114 if is_female else -0.130
    create_corrugated_hose(
        "BCD_Inflator_Hose",
        [(-0.08, 0.33, 0.14), (inf_x * 1.10, 0.36, 0.04), (inf_x * 1.04, 0.29, -0.092), (inf_x * 0.98, 0.14, -0.122)],
        0.014, 0.0026, 22, mat_black, parent=spine_parent, segs=12
    )
    lpi_head = bpy.data.objects.new("LPI_Head", None)
    lpi_head.location = (inf_x * 0.98, 0.110, -0.124)
    bpy.context.scene.collection.objects.link(lpi_head)
    lpi_head.parent = spine_parent

    add_beveled_box("LPI_Body", (0, 0, 0), (0.028, 0.066, 0.026), (math.radians(12), 0, math.radians(10)), 0.004, mat_black, lpi_head)
    mat_red = make_mat("LPIRedBtn", (0.86, 0.14, 0.14, 1.0), roughness=0.35)
    bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.0085, depth=0.014, location=(-0.004, 0.012, -0.016))
    btn_red = bpy.context.active_object
    btn_red.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.shade_smooth()
    btn_red.data.materials.append(mat_red)
    btn_red.parent = lpi_head
    bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.0085, depth=0.014, location=(-0.004, -0.012, -0.016))
    btn_gry = bpy.context.active_object
    btn_gry.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.shade_smooth()
    btn_gry.data.materials.append(mat_metal)
    btn_gry.parent = lpi_head


# ---------------------------------------------------------------------------
# 12 Realistic Male & Female Diver Variants
# ---------------------------------------------------------------------------
DIVER_VARIANTS = [
    ("diver_01.glb", False, (0.045, 0.055, 0.072, 1.0), (0.08, 0.14, 0.24, 1.0), (0.95, 0.80, 0.10, 1.0), (0.76, 0.79, 0.82, 1.0), (0.74, 0.52, 0.40, 1.0), (0.08, 0.055, 0.04, 1.0), False),
    ("diver_02.glb", True,  (0.050, 0.060, 0.082, 1.0), (0.10, 0.18, 0.30, 1.0), (0.96, 0.46, 0.58, 1.0), (0.78, 0.81, 0.84, 1.0), (0.80, 0.58, 0.46, 1.0), (0.09, 0.055, 0.035, 1.0), False),
    ("diver_03.glb", False, (0.038, 0.065, 0.092, 1.0), (0.06, 0.26, 0.34, 1.0), (0.20, 0.70, 0.90, 1.0), (0.80, 0.72, 0.22, 1.0), (0.64, 0.43, 0.32, 1.0), (0.12, 0.07, 0.045, 1.0), False),
    ("diver_04.glb", True,  (0.042, 0.068, 0.090, 1.0), (0.08, 0.30, 0.28, 1.0), (0.22, 0.82, 0.68, 1.0), (0.76, 0.80, 0.84, 1.0), (0.76, 0.54, 0.42, 1.0), (0.22, 0.12, 0.06, 1.0), False),
    ("diver_05.glb", False, (0.050, 0.052, 0.060, 1.0), (0.24, 0.16, 0.08, 1.0), (0.94, 0.46, 0.12, 1.0), (0.72, 0.75, 0.79, 1.0), (0.72, 0.49, 0.37, 1.0), (0.06, 0.045, 0.04, 1.0), True),
    ("diver_06.glb", True,  (0.060, 0.050, 0.088, 1.0), (0.24, 0.14, 0.38, 1.0), (0.62, 0.38, 0.92, 1.0), (0.78, 0.81, 0.84, 1.0), (0.82, 0.60, 0.48, 1.0), (0.05, 0.035, 0.04, 1.0), False),
    ("diver_07.glb", False, (0.042, 0.075, 0.068, 1.0), (0.08, 0.24, 0.16, 1.0), (0.24, 0.78, 0.48, 1.0), (0.76, 0.78, 0.82, 1.0), (0.56, 0.37, 0.26, 1.0), (0.05, 0.04, 0.04, 1.0), False),
    ("diver_08.glb", True,  (0.048, 0.056, 0.072, 1.0), (0.14, 0.18, 0.28, 1.0), (0.96, 0.78, 0.16, 1.0), (0.82, 0.72, 0.20, 1.0), (0.79, 0.57, 0.45, 1.0), (0.42, 0.28, 0.12, 1.0), False),
    ("diver_09.glb", False, (0.058, 0.048, 0.054, 1.0), (0.28, 0.10, 0.12, 1.0), (0.88, 0.22, 0.24, 1.0), (0.72, 0.75, 0.79, 1.0), (0.74, 0.52, 0.40, 1.0), (0.16, 0.09, 0.05, 1.0), False),
    ("diver_10.glb", True,  (0.038, 0.068, 0.100, 1.0), (0.10, 0.24, 0.38, 1.0), (0.20, 0.68, 0.96, 1.0), (0.78, 0.81, 0.85, 1.0), (0.72, 0.50, 0.38, 1.0), (0.07, 0.045, 0.035, 1.0), False),
    ("diver_11.glb", False, (0.046, 0.052, 0.062, 1.0), (0.18, 0.20, 0.24, 1.0), (0.86, 0.80, 0.18, 1.0), (0.74, 0.77, 0.81, 1.0), (0.78, 0.56, 0.44, 1.0), (0.24, 0.16, 0.09, 1.0), True),
    ("diver_12.glb", True,  (0.070, 0.048, 0.064, 1.0), (0.30, 0.14, 0.18, 1.0), (0.96, 0.50, 0.28, 1.0), (0.78, 0.81, 0.84, 1.0), (0.78, 0.55, 0.43, 1.0), (0.14, 0.07, 0.035, 1.0), False),
]


def setup_studio_scene():
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 4
    scene.render.image_settings.file_format = "PNG"

    world = bpy.data.worlds.new("StudioUW")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.09, 0.16, 0.24, 1.0)
    bg.inputs["Strength"].default_value = 0.75

    for name, loc, energy, col in [
        ("Key", (2.0, 2.2, -2.2), 260, (1.0, 0.98, 0.96)),
        ("Fill", (-2.0, 1.8, -0.8), 160, (0.76, 0.88, 1.0)),
        ("Rim", (0.2, -2.0, 2.2), 220, (0.85, 0.95, 1.0)),
    ]:
        ld = bpy.data.lights.new(name, type="AREA")
        ld.energy = energy
        ld.color = col
        ld.size = 2.4
        lo = bpy.data.objects.new(name, ld)
        lo.location = loc
        lo.rotation_euler = (Vector((0, -0.1, 0.0)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        scene.collection.objects.link(lo)

    cd = bpy.data.cameras.new("Cam")
    cd.lens = 50
    cam = bpy.data.objects.new("Cam", cd)
    scene.collection.objects.link(cam)
    scene.camera = cam


def render_view(cam_loc, target_loc, out_png, res_x=960, res_y=720, up_axis="Z"):
    scene = bpy.context.scene
    scene.render.resolution_x = res_x
    scene.render.resolution_y = res_y
    cam = scene.camera
    cam.location = cam_loc
    cam.rotation_euler = (Vector(target_loc) - Vector(cam_loc)).to_track_quat("-Z", up_axis).to_euler()
    scene.render.filepath = out_png
    bpy.ops.render.render(write_still=True)
    print(f"[QA Render] {out_png}")


def build_one_diver(spec, out_path, render_qa=False):
    fname, is_female, suit_rgba, panel_rgba, fin_accent_rgba, tank_rgba, skin_rgba, hair_rgba, has_hood = spec
    clear_scene()

    tex_neoprene = make_procedural_image("NeopreneTex", 256, 256, "neoprene", is_female)
    tex_cordura = make_procedural_image("CorduraTex", 256, 256, "cordura", is_female)
    tex_hair = make_procedural_image("HairTex", 256, 256, "hair", is_female)
    tex_skin = make_procedural_image("SkinTex", 256, 256, "skin", is_female)
    tex_tank = make_procedural_image("TankTex", 256, 256, "tank", is_female)
    tex_spg = make_procedural_image("SPGDialTex", 256, 256, "spg_dial", is_female)
    tex_comp = make_procedural_image("CompScreenTex", 256, 256, "comp_screen", is_female)
    tex_compass = make_procedural_image("CompassDialTex", 256, 256, "compass_dial", is_female)

    mat_suit = make_mat("WetsuitMat", suit_rgba, roughness=0.72, coat=0.04, tex_img=tex_neoprene, tex_scale=3.2, bump_strength=0.18)
    mat_panel = make_mat("SuitPanelMat", panel_rgba, roughness=0.68, coat=0.05, tex_img=tex_neoprene, tex_scale=3.0, bump_strength=0.14)
    mat_armor = make_mat("ArmorPadMat", (0.065, 0.072, 0.084, 1.0), roughness=0.58, coat=0.08, tex_img=tex_cordura, tex_scale=4.5, bump_strength=0.28)
    mat_cordura = make_mat("CorduraMat", (0.032, 0.036, 0.044, 1.0), roughness=0.80, coat=0.02, tex_img=tex_cordura, tex_scale=5.0, bump_strength=0.30)
    mat_glove = make_mat("GloveMat", (0.036, 0.042, 0.050, 1.0), roughness=0.74, coat=0.04, tex_img=tex_cordura, tex_scale=6.0, bump_strength=0.22)
    mat_accent = make_mat("AccentMat", panel_rgba, roughness=0.45, coat=0.18)
    mat_fin = make_mat("FinMat", (0.06, 0.11, 0.18, 1.0), roughness=0.38, coat=0.28)
    mat_fin_accent = make_mat("FinAccentMat", fin_accent_rgba, roughness=0.36, coat=0.28)
    mat_tank = make_mat("TankMat", tank_rgba, roughness=0.36, metallic=0.82, coat=0.12, tex_img=tex_tank, tex_scale=1.0, bump_strength=0.08)
    mat_skin = make_mat("SkinMat", skin_rgba, roughness=0.44, subsurface=0.38, coat=0.12, tex_img=tex_skin, tex_scale=2.0)
    mat_hair = make_mat("HairMat", hair_rgba, roughness=0.76, coat=0.06, tex_img=tex_hair, tex_scale=2.5, bump_strength=0.32)
    mat_glass = make_mat("MaskGlassMat", (0.86, 0.96, 1.0, 1.0), roughness=0.02, coat=1.0, alpha=0.12)
    mat_black = make_mat("GearBlackMat", (0.030, 0.034, 0.042, 1.0), roughness=0.68, coat=0.06)
    mat_metal = make_mat("MetalMat", (0.76, 0.80, 0.84, 1.0), roughness=0.22, metallic=0.92)
    mat_yellow = make_mat("OctoYellowMat", (0.95, 0.80, 0.06, 1.0), roughness=0.38, coat=0.18)
    mat_spg_face = make_mat("SPGDialFace", (1, 1, 1, 1), roughness=0.14, emission=(0.55, 0.82, 0.65), emission_strength=0.25, tex_img=tex_spg, tex_multiply=False)
    mat_comp_face = make_mat("ComputerScreen", (1, 1, 1, 1), roughness=0.10, emission=(0.15, 0.85, 0.95), emission_strength=0.75, tex_img=tex_comp, tex_multiply=False)
    mat_compass_face = make_mat("CompassDial", (1, 1, 1, 1), roughness=0.14, emission=(0.75, 0.92, 0.80), emission_strength=0.22, tex_img=tex_compass, tex_multiply=False)

    spine = bpy.data.objects.new("Spine", None)
    spine.location = (0, 0, 0)
    bpy.context.scene.collection.objects.link(spine)

    build_sculpted_torso(is_female, mat_suit, mat_panel, mat_armor, mat_black, spine)
    build_sculpted_head(is_female, mat_skin, mat_hair, mat_suit, mat_glass, mat_black, mat_metal, mat_accent, spine, has_hood=has_hood)
    build_sculpted_arm(-1, is_female, mat_suit, mat_panel, mat_armor, mat_glove, mat_black, mat_metal, mat_comp_face, mat_compass_face, spine)
    build_sculpted_arm( 1, is_female, mat_suit, mat_panel, mat_armor, mat_glove, mat_black, mat_metal, mat_comp_face, mat_compass_face, spine)
    build_biomechanical_leg(-1, is_female, mat_suit, mat_panel, mat_armor, mat_cordura, mat_fin, mat_fin_accent, mat_black, mat_metal, spine)
    build_biomechanical_leg( 1, is_female, mat_suit, mat_panel, mat_armor, mat_cordura, mat_fin, mat_fin_accent, mat_black, mat_metal, spine)
    build_scuba_gear(is_female, mat_tank, mat_cordura, mat_black, mat_metal, mat_yellow, mat_spg_face, spine)

    # Convert curves to meshes before exporting glTF
    bpy.ops.object.select_all(action="DESELECT")
    for obj in list(bpy.context.scene.objects):
        if obj.type == "CURVE":
            bpy.context.view_layer.objects.active = obj
            obj.select_set(True)
            bpy.ops.object.convert(target="MESH")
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
    print(f"[AAA Diver GLB v13] {fname} ({'Female' if is_female else 'Male'}) -> {size_kb:.1f} KB")

    if render_qa:
        setup_studio_scene()
        tag = "male" if not is_female else "female"
        # Note: in Blender, +Y is headward, -Z is chest/front, +Z is back/tank
        if not is_female:
            render_view((0.0, -0.35, -3.15), (0.0, -0.35, 0.0), os.path.join(PREVIEW_DIR, f"diver_aaa_v13_{tag}_front.png"), 720, 960, up_axis="Y")
            render_view((3.0, -0.35, 0.0), (0.0, -0.35, 0.05), os.path.join(PREVIEW_DIR, f"diver_aaa_v13_{tag}_side.png"), 720, 960, up_axis="Y")
            render_view((0.0, -0.35, 3.15), (0.0, -0.35, 0.0), os.path.join(PREVIEW_DIR, f"diver_aaa_v13_{tag}_back.png"), 720, 960, up_axis="Y")
            render_view((0.18, 1.48, 0.18), (0.0, 0.62, 0.10), os.path.join(PREVIEW_DIR, f"diver_aaa_v13_{tag}_face.png"), 800, 800, up_axis="Z")
        else:
            render_view((0.0, -0.35, 3.15), (0.0, -0.35, 0.0), os.path.join(PREVIEW_DIR, f"diver_aaa_v13_{tag}_back.png"), 720, 960, up_axis="Y")
        render_view((1.85, 0.85, -1.95), (0.0, -0.25, 0.0), os.path.join(PREVIEW_DIR, f"diver_aaa_v13_{tag}_3q.png"), 960, 780, up_axis="Y")


if __name__ == "__main__":
    preview_only = "--preview-only" in sys.argv
    for idx, spec in enumerate(DIVER_VARIANTS):
        if preview_only and idx >= 2:
            break
        out_p = os.path.join(DIVERS_DIR, spec[0])
        build_one_diver(spec, out_p, render_qa=(idx in (0, 1)))
    shutil.copyfile(os.path.join(DIVERS_DIR, "diver_01.glb"), MAIN_DIVER_GLB)
    print(f"[DONE] Generated {'2 QA preview' if preview_only else 'all 12 AAA v13'} diver GLBs!")
