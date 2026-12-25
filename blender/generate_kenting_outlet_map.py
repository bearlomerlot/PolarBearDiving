"""
Blender 5.3 Expanded Underwater Map Generator: Kenting Outlet (墾丁出水口)
Based on real-world Kenting Nuclear Power Plant Outlet dive topography:
  1. Expanded 140m x 140m seabed with coastal slope, canyon corridor & outer drop-off
  2. Tetrapod breakwater blocks (消波塊) stacked at the shore entry creating swim-through gaps
  3. 3 hollow 3D underwater caves / limestone reef arches (山洞與穿洞拱門)
  4. Twin rugged coral reef ridges with 5 coral types (staghorn, rose plate, brain, soft, seafan)
  5. Cycles PBR underwater render (kenting_outlet_preview.png) + .blend + mobile .glb

Outputs:
  - blender/kenting_outlet_map.blend
  - public/models/kenting_outlet_map.glb
  - blender/kenting_outlet_preview.png
"""

import math
import os
import random
import bpy
import bmesh
from mathutils import Vector, noise

random.seed(42)

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.dirname(SCRIPT_DIR)
BLEND_OUT = os.path.join(SCRIPT_DIR, "kenting_outlet_map.blend")
GLB_OUT = os.path.join(PROJECT_ROOT, "public", "models", "kenting_outlet_map.glb")
PREVIEW_OUT = os.path.join(SCRIPT_DIR, "kenting_outlet_preview.png")

os.makedirs(os.path.dirname(GLB_OUT), exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_pbr_material(name, base_rgba, color2_rgba, roughness=0.82, bump_scale=0.18, noise_scale=6.0, subsurface=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = roughness
    if subsurface > 0 and "Subsurface Weight" in bsdf.inputs:
        bsdf.inputs["Subsurface Weight"].default_value = subsurface
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    noise_node = nt.nodes.new("ShaderNodeTexNoise")
    noise_node.inputs["Scale"].default_value = noise_scale
    noise_node.inputs["Detail"].default_value = 8.0
    noise_node.inputs["Roughness"].default_value = 0.65
    nt.links.new(tex_coord.outputs["Object"], noise_node.inputs["Vector"])

    ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao.samples = 8
    ao.inputs["Distance"].default_value = 2.0

    mix_col = nt.nodes.new("ShaderNodeMix")
    mix_col.data_type = "RGBA"
    mix_col.inputs["A"].default_value = base_rgba
    mix_col.inputs["B"].default_value = color2_rgba
    nt.links.new(noise_node.outputs["Fac"], mix_col.inputs["Factor"])

    mix_ao = nt.nodes.new("ShaderNodeMix")
    mix_ao.data_type = "RGBA"
    mix_ao.blend_type = "MULTIPLY"
    mix_ao.inputs["Factor"].default_value = 0.52
    nt.links.new(mix_col.outputs["Result"], mix_ao.inputs["A"])
    nt.links.new(ao.outputs["Color"], mix_ao.inputs["B"])
    nt.links.new(mix_ao.outputs["Result"], bsdf.inputs["Base Color"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = bump_scale
    bump.inputs["Distance"].default_value = 0.25
    nt.links.new(noise_node.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    return mat


def outlet_terrain_height(x, y):
    """
    Expanded 140m x 140m Kenting Outlet heightfield:
    - +Y (y > 26): shallow shore entry slope
    - Center meandering canyon channel (|x - sin(y*0.07)*6| < 10): rippled coral sand
    - Flanks: twin porous limestone reef ridges (+3.5m..+8.0m)
    - Outer seaward side (y < -28): steep 18m->30m drop-off fault
    """
    meander_x = x - math.sin(y * 0.065) * 6.5
    ridge_mask = 1.0 - math.exp(-(meander_x * meander_x) / 115.0)
    ridge_height = ridge_mask * (
        5.2
        + 2.4 * noise.noise(Vector((x * 0.065, y * 0.065, 1.3)))
        + 1.1 * noise.noise(Vector((x * 0.18, y * 0.18, 4.7)))
    )

    sand_ripples = (1.0 - ridge_mask) * 0.16 * math.sin(y * 1.25 + meander_x * 0.3)
    shore_slope = max(0.0, (y - 26.0) * 0.32)
    drop_off = -10.5 * (0.5 * (1.0 + math.tanh((-y - 28.0) * 0.20)))
    micro = 0.55 * noise.noise(Vector((x * 0.14, y * 0.14, 8.2)))
    return ridge_height + sand_ripples + shore_slope + drop_off + micro


def make_blended_seabed_material():
    """Smoothly blends rippled coral sand in the channel into porous limestone reef on ridges (zero jagged edges)."""
    mat = bpy.data.materials.new(name="Kenting_Blended_Seabed")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.88
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    sep_xyz = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tex_coord.outputs["Object"], sep_xyz.inputs["Vector"])

    noise_node = nt.nodes.new("ShaderNodeTexNoise")
    noise_node.inputs["Scale"].default_value = 0.14
    noise_node.inputs["Detail"].default_value = 8.0
    nt.links.new(tex_coord.outputs["Object"], noise_node.inputs["Vector"])

    fine_noise = nt.nodes.new("ShaderNodeTexNoise")
    fine_noise.inputs["Scale"].default_value = 9.0
    fine_noise.inputs["Detail"].default_value = 10.0
    nt.links.new(tex_coord.outputs["Object"], fine_noise.inputs["Vector"])

    # Combine height (Z) + macro noise for organic sand-to-reef transition
    math_add = nt.nodes.new("ShaderNodeMath")
    math_add.operation = "ADD"
    nt.links.new(sep_xyz.outputs["Z"], math_add.inputs[0])

    math_mul = nt.nodes.new("ShaderNodeMath")
    math_mul.operation = "MULTIPLY"
    math_mul.inputs[1].default_value = 2.4
    nt.links.new(noise_node.outputs["Fac"], math_mul.inputs[0])
    nt.links.new(math_mul.outputs["Value"], math_add.inputs[1])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.25
    ramp.color_ramp.elements[0].color = (0.86, 0.80, 0.66, 1.0)  # Pale coral sand
    ramp.color_ramp.elements[1].position = 0.68
    ramp.color_ramp.elements[1].color = (0.24, 0.33, 0.30, 1.0)  # Porous reef rock

    map_range = nt.nodes.new("ShaderNodeMapRange")
    map_range.inputs["From Min"].default_value = 1.2
    map_range.inputs["From Max"].default_value = 4.2
    nt.links.new(math_add.outputs["Value"], map_range.inputs["Value"])
    nt.links.new(map_range.outputs["Result"], ramp.inputs["Fac"])

    ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao.samples = 8
    ao.inputs["Distance"].default_value = 2.4

    mix_ao = nt.nodes.new("ShaderNodeMix")
    mix_ao.data_type = "RGBA"
    mix_ao.blend_type = "MULTIPLY"
    mix_ao.inputs["Factor"].default_value = 0.5
    nt.links.new(ramp.outputs["Color"], mix_ao.inputs["A"])
    nt.links.new(ao.outputs["Color"], mix_ao.inputs["B"])
    nt.links.new(mix_ao.outputs["Result"], bsdf.inputs["Base Color"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.28
    bump.inputs["Distance"].default_value = 0.25
    nt.links.new(fine_noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    return mat


def build_seabed_terrain(seabed_mat):
    bm = bmesh.new()
    size = 140.0
    segs = 112
    bmesh.ops.create_grid(bm, x_segments=segs, y_segments=segs, size=size * 0.5)

    for v in bm.verts:
        v.co.z = outlet_terrain_height(v.co.x, v.co.y)

    bm.normal_update()
    mesh = bpy.data.meshes.new("KentingOutlet_Seabed_140m")
    bm.to_mesh(mesh)
    bm.free()

    mesh.materials.append(seabed_mat)
    for poly in mesh.polygons:
        poly.material_index = 0
        poly.use_smooth = True

    obj = bpy.data.objects.new("KentingOutlet_Seabed_140m", mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def create_tetrapod_mesh(name, arm_len=2.1, arm_radius=0.58):
    """Build a realistic 4-legged concrete tetrapod breakwater block (消波塊)."""
    bm = bmesh.new()
    dirs = [
        Vector((0.0, 0.0, 1.0)),
        Vector((0.9428, 0.0, -0.3333)),
        Vector((-0.4714, 0.8165, -0.3333)),
        Vector((-0.4714, -0.8165, -0.3333)),
    ]
    bmesh.ops.create_icosphere(bm, subdivisions=1, radius=arm_radius * 1.15)
    for d in dirs:
        mat_rot = d.to_track_quat("Z", "Y").to_matrix().to_4x4()
        mat_trans = mat_rot.copy()
        mat_trans[0][3] = d.x * arm_len * 0.55
        mat_trans[1][3] = d.y * arm_len * 0.55
        mat_trans[2][3] = d.z * arm_len * 0.55
        bmesh.ops.create_cone(
            bm,
            cap_ends=True,
            cap_tris=False,
            segments=10,
            radius1=arm_radius * 0.95,
            radius2=arm_radius * 0.62,
            depth=arm_len,
            matrix=mat_trans,
        )
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    return mesh


def add_tetrapod_breakwater(concrete_mat):
    """Place stacked tetrapod breakwater blocks along the +Y shore entry of Kenting Outlet."""
    base_mesh = create_tetrapod_mesh("Tetrapod_Breakwater")
    base_mesh.materials.append(concrete_mat)

    placements = [
        (-12.0, 34.0, 0.0, 1.25, 0.2),
        (-7.5, 36.5, 0.2, 1.30, 1.1),
        (-3.5, 39.0, 0.4, 1.15, 2.3),
        (5.5, 37.5, 0.1, 1.35, 0.7),
        (10.0, 35.0, 0.0, 1.25, 1.8),
        (14.5, 33.0, 0.3, 1.20, 2.9),
        (-9.0, 31.0, -0.2, 1.15, 0.9),
        (8.5, 30.5, -0.2, 1.18, 2.1),
        (-5.5, 27.5, -0.3, 1.05, 1.4),
        (6.0, 26.8, -0.3, 1.08, 0.4),
    ]
    for idx, (tx, ty, z_off, sc, rot_z) in enumerate(placements):
        obj = bpy.data.objects.new(f"Tetrapod_{idx}", base_mesh)
        gz = outlet_terrain_height(tx, ty)
        obj.location = (tx, ty, gz + 0.65 + z_off)
        obj.rotation_euler = (random.uniform(-0.35, 0.35), random.uniform(-0.35, 0.35), rot_z)
        obj.scale = (sc, sc, sc)
        bpy.context.collection.objects.link(obj)


def add_underwater_caves_and_arches(reef_mat):
    """Build 3 hollow 3D swim-through underwater caves/arches (山洞與穿洞拱門)."""
    caves = [
        {"name": "Cave_Left_Grotto", "pos": (-16.0, 6.0), "span": 7.5, "height": 5.2, "depth": 9.0, "rot_z": 0.45},
        {"name": "Cave_Right_Arch", "pos": (17.5, -6.0), "span": 6.8, "height": 4.8, "depth": 7.5, "rot_z": -0.55},
        {"name": "Cave_Deep_Dropoff_Tunnel", "pos": (-9.5, -24.0), "span": 8.2, "height": 5.6, "depth": 10.5, "rot_z": 0.15},
    ]

    for c_idx, cfg in enumerate(caves):
        bm = bmesh.new()
        arc_steps = 14
        tunnel_rings = 9
        half_span = cfg["span"] * 0.5
        height = cfg["height"]
        depth = cfg["depth"]

        rings = []
        for r in range(tunnel_rings):
            t_y = (r / (tunnel_rings - 1) - 0.5) * depth
            ring_verts = []
            for a in range(arc_steps):
                theta = (a / (arc_steps - 1)) * math.pi  # 0 .. PI arch
                rad_x = half_span * math.cos(theta)
                rad_z = height * math.sin(theta)
                # Strong organic limestone crag displacement so caves don't look like smooth pipes
                n1 = noise.noise(Vector((rad_x * 0.28 + c_idx * 3.1, t_y * 0.28, rad_z * 0.28)))
                n2 = noise.noise(Vector((rad_x * 0.75 + c_idx, t_y * 0.75, rad_z * 0.75)))
                crag = n1 * 1.65 + n2 * 0.65
                v = bm.verts.new((rad_x + math.cos(theta) * crag, t_y + n2 * 0.5, rad_z + abs(crag) * 0.75))
                ring_verts.append(v)
            rings.append(ring_verts)

        for r in range(tunnel_rings - 1):
            for a in range(arc_steps - 1):
                v1 = rings[r][a]
                v2 = rings[r + 1][a]
                v3 = rings[r + 1][a + 1]
                v4 = rings[r][a + 1]
                bm.faces.new((v1, v2, v3, v4))

        # Solidify arch so cave roof & walls have real geological thickness
        bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=2.2)
        bm.normal_update()

        mesh = bpy.data.meshes.new(cfg["name"])
        bm.to_mesh(mesh)
        bm.free()
        for p in mesh.polygons:
            p.use_smooth = True
        mesh.materials.append(reef_mat)

        obj = bpy.data.objects.new(cfg["name"], mesh)
        cx, cy = cfg["pos"]
        gz = outlet_terrain_height(cx, cy)
        obj.location = (cx, cy, gz - 0.65)
        obj.rotation_euler = (0.0, 0.0, cfg["rot_z"])
        bpy.context.collection.objects.link(obj)


def add_reef_bommies_and_corals(reef_mat, coral_mats):
    """Add 48 grounded limestone bommies & 5 vibrant coral species across the 140m map."""
    for i in range(48):
        side = -1 if i % 2 == 0 else 1
        rx = side * (9.5 + random.uniform(0.0, 42.0))
        ry = random.uniform(-44.0, 28.0)
        rz = outlet_terrain_height(rx, ry)

        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=2, radius=random.uniform(1.3, 2.8))
        for v in bm.verts:
            n = noise.noise(Vector((v.co.x * 0.65 + i, v.co.y * 0.65, v.co.z * 0.65)))
            v.co += v.normal * (n * 0.55)
        mesh = bpy.data.meshes.new(f"Reef_Bommie_{i}")
        bm.to_mesh(mesh)
        bm.free()
        for p in mesh.polygons:
            p.use_smooth = True
        mesh.materials.append(reef_mat)

        b_obj = bpy.data.objects.new(f"Reef_Bommie_{i}", mesh)
        b_obj.location = (rx, ry, rz - 0.45)
        b_obj.scale = (1.15, 1.05, random.uniform(0.75, 1.65))
        bpy.context.collection.objects.link(b_obj)

        for c_idx in range(3):
            cx = rx + random.uniform(-1.8, 1.8)
            cy = ry + random.uniform(-1.8, 1.8)
            cz = outlet_terrain_height(cx, cy) + 0.05
            cbm = bmesh.new()
            # Build branching staghorn / layered plate coral instead of plain spheres
            if c_idx % 2 == 0:
                for br in range(5):
                    ang = (br / 5.0) * math.pi * 2 + random.uniform(-0.2, 0.2)
                    tilt = Vector((math.cos(ang) * 0.55, math.sin(ang) * 0.55, 0.85)).normalized()
                    m_rot = tilt.to_track_quat("Z", "Y").to_matrix().to_4x4()
                    m_rot[0][3] = tilt.x * 0.45
                    m_rot[1][3] = tilt.y * 0.45
                    m_rot[2][3] = tilt.z * 0.45
                    bmesh.ops.create_cone(
                        cbm, cap_ends=True, cap_tris=False, segments=7,
                        radius1=0.14, radius2=0.05, depth=0.95, matrix=m_rot
                    )
            else:
                for tier in range(3):
                    m_plate = Vector((0, 0, 1)).to_track_quat("Z", "Y").to_matrix().to_4x4()
                    m_plate[2][3] = tier * 0.24
                    bmesh.ops.create_cone(
                        cbm, cap_ends=True, cap_tris=False, segments=10,
                        radius1=0.68 - tier * 0.16, radius2=0.72 - tier * 0.18, depth=0.12, matrix=m_plate
                    )
            cmesh = bpy.data.meshes.new(f"Coral_{i}_{c_idx}")
            cbm.to_mesh(cmesh)
            cbm.free()
            for p in cmesh.polygons:
                p.use_smooth = True
            cmesh.materials.append(coral_mats[(i + c_idx) % len(coral_mats)])

            c_obj = bpy.data.objects.new(f"Coral_{i}_{c_idx}", cmesh)
            c_obj.location = (cx, cy, cz)
            c_obj.scale = (1.1, 1.1, random.uniform(0.85, 1.45))
            bpy.context.collection.objects.link(c_obj)


def setup_underwater_lighting_and_camera():
    sun_data = bpy.data.lights.new(name="Underwater_Sun", type="SUN")
    sun_data.energy = 4.0
    sun_data.color = (0.72, 0.94, 1.0)
    sun_data.angle = math.radians(6.0)
    sun_obj = bpy.data.objects.new(name="Underwater_Sun", object_data=sun_data)
    sun_obj.rotation_euler = (math.radians(26), math.radians(15), math.radians(-22))
    bpy.context.collection.objects.link(sun_obj)

    # Warm caustic accent fill from above
    fill_data = bpy.data.lights.new(name="Caustic_Accent", type="AREA")
    fill_data.energy = 12000.0
    fill_data.size = 24.0
    fill_data.color = (0.55, 0.90, 1.0)
    fill_obj = bpy.data.objects.new(name="Caustic_Accent", object_data=fill_data)
    fill_obj.location = (0.0, 8.0, 26.0)
    bpy.context.collection.objects.link(fill_obj)

    world = bpy.data.worlds.new("Underwater_World")
    bpy.context.scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    bg = nt.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.015, 0.16, 0.30, 1.0)
        bg.inputs["Strength"].default_value = 0.9

    cam_data = bpy.data.cameras.new("PreviewCam")
    cam_data.lens = 20
    cam_obj = bpy.data.objects.new("PreviewCam", cam_data)
    cam_obj.location = (0.0, 44.0, 16.5)
    direction = Vector((0.0, -10.0, -1.0)) - cam_obj.location
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(cam_obj)
    bpy.context.scene.camera = cam_obj


def main():
    clear_scene()

    sand_mat = make_pbr_material(
        "Kenting_Coral_Sand",
        (0.86, 0.81, 0.68, 1.0),
        (0.70, 0.64, 0.52, 1.0),
        roughness=0.92,
        bump_scale=0.14,
        noise_scale=12.0,
    )
    reef_mat = make_pbr_material(
        "Kenting_Limestone_Reef",
        (0.27, 0.35, 0.33, 1.0),
        (0.16, 0.28, 0.22, 1.0),
        roughness=0.86,
        bump_scale=0.35,
        noise_scale=7.5,
    )
    concrete_mat = make_pbr_material(
        "Outlet_Tetrapod_Concrete",
        (0.39, 0.42, 0.43, 1.0),
        (0.20, 0.30, 0.24, 1.0),
        roughness=0.88,
        bump_scale=0.25,
        noise_scale=9.0,
    )
    coral_mats = [
        make_pbr_material("Coral_Staghorn_Orange", (0.96, 0.44, 0.14, 1.0), (0.74, 0.25, 0.08, 1.0), 0.65, 0.22, 14.0, 0.15),
        make_pbr_material("Coral_Rose_Pink", (0.93, 0.32, 0.58, 1.0), (0.68, 0.18, 0.42, 1.0), 0.65, 0.22, 14.0, 0.15),
        make_pbr_material("Coral_Brain_Yellow", (0.95, 0.78, 0.18, 1.0), (0.72, 0.54, 0.10, 1.0), 0.68, 0.24, 14.0, 0.1),
        make_pbr_material("Coral_Table_Teal", (0.14, 0.76, 0.70, 1.0), (0.08, 0.48, 0.46, 1.0), 0.68, 0.22, 14.0, 0.1),
        make_pbr_material("Coral_Soft_Purple", (0.68, 0.32, 0.88, 1.0), (0.45, 0.18, 0.62, 1.0), 0.62, 0.20, 16.0, 0.2),
    ]

    seabed_mat = make_blended_seabed_material()
    build_seabed_terrain(seabed_mat)
    add_tetrapod_breakwater(concrete_mat)
    add_underwater_caves_and_arches(reef_mat)
    add_reef_bommies_and_corals(reef_mat, coral_mats)
    setup_underwater_lighting_and_camera()

    bpy.ops.wm.save_as_mainfile(filepath=BLEND_OUT)
    print(f"[Blender] Saved .blend -> {BLEND_OUT}")

    bpy.ops.export_scene.gltf(
        filepath=GLB_OUT,
        export_format="GLB",
        export_apply=True,
        export_materials="EXPORT",
    )
    print(f"[Blender] Exported .glb -> {GLB_OUT}")

    # Reliable headless Cycles CPU render for preview image
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 32
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 800
    scene.render.resolution_y = 450
    scene.render.filepath = PREVIEW_OUT
    bpy.ops.render.render(write_still=True)
    print(f"[Blender] Rendered preview -> {PREVIEW_OUT}")


if __name__ == "__main__":
    main()
