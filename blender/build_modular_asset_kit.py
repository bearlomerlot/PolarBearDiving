"""
Blender 5.3 Modular Underwater Asset Kit & Cycles PBR Baking Pipeline
Generates, Smart-UV unwraps, Cycles-bakes (Base Color + AO, Roughness, Normal),
and exports 12 mobile-optimized .glb assets + a 360° underwater skybox render.

Outputs:
  - public/models/kit/kit_*.glb (12 modular baked PBR assets)
  - blender/kit_showcase.png (Cycles showcase render)
  - src/assets/kenting_hd_360.jpg (Updated Cycles 360° underwater panorama)
"""

import math
import os
import random
import bpy
import bmesh
from mathutils import Vector, noise

random.seed(108)

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.dirname(SCRIPT_DIR)
KIT_DIR = os.path.join(PROJECT_ROOT, "public", "models", "kit")
SHOWCASE_OUT = os.path.join(SCRIPT_DIR, "kit_showcase.png")
PANO_OUT = os.path.join(PROJECT_ROOT, "src", "assets", "kenting_hd_360.jpg")

os.makedirs(KIT_DIR, exist_ok=True)


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 8
    scene.cycles.bake_type = "DIFFUSE"


def make_procedural_bake_mat(name, col_a, col_b, roughness=0.82, bump_strength=0.35, noise_scale=8.0, use_voronoi=False):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tc = nt.nodes.new("ShaderNodeTexCoord")
    tex = nt.nodes.new("ShaderNodeTexVoronoi" if use_voronoi else "ShaderNodeTexNoise")
    tex.inputs["Scale"].default_value = noise_scale
    if not use_voronoi:
        tex.inputs["Detail"].default_value = 8.0
        tex.inputs["Roughness"].default_value = 0.65
    nt.links.new(tc.outputs["Object"], tex.inputs["Vector"])

    fac_out = tex.outputs["Distance"] if use_voronoi else tex.outputs["Fac"]

    # Color + AO crevice darkening
    ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao.samples = 8
    ao.inputs["Distance"].default_value = 1.2

    mix_col = nt.nodes.new("ShaderNodeMix")
    mix_col.data_type = "RGBA"
    mix_col.inputs["A"].default_value = col_a
    mix_col.inputs["B"].default_value = col_b
    nt.links.new(fac_out, mix_col.inputs["Factor"])

    mix_ao = nt.nodes.new("ShaderNodeMix")
    mix_ao.data_type = "RGBA"
    mix_ao.blend_type = "MULTIPLY"
    mix_ao.inputs["Factor"].default_value = 0.58
    nt.links.new(mix_col.outputs["Result"], mix_ao.inputs["A"])
    nt.links.new(ao.outputs["Color"], mix_ao.inputs["B"])
    nt.links.new(mix_ao.outputs["Result"], bsdf.inputs["Base Color"])

    # Roughness variation
    rough_ramp = nt.nodes.new("ShaderNodeMapRange")
    rough_ramp.inputs["To Min"].default_value = max(0.15, roughness - 0.18)
    rough_ramp.inputs["To Max"].default_value = min(0.98, roughness + 0.14)
    nt.links.new(fac_out, rough_ramp.inputs["Value"])
    nt.links.new(rough_ramp.outputs["Result"], bsdf.inputs["Roughness"])

    # Bump for Normal baking
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = bump_strength
    bump.inputs["Distance"].default_value = 0.15
    nt.links.new(fac_out, bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    return mat


def smart_uv_and_bake(obj, mat, tex_size=256):
    """UV unwrap object, bake Base Color (with AO), Roughness, and Normal, and reconnect."""
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)

    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.02)
    bpy.ops.object.mode_set(mode="OBJECT")

    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")

    def create_bake_img(suffix, non_color=False):
        img = bpy.data.images.new(f"{obj.name}_{suffix}", width=tex_size, height=tex_size)
        if non_color:
            img.colorspace_settings.name = "Non-Color"
        tex_node = nt.nodes.new("ShaderNodeTexImage")
        tex_node.image = img
        return img, tex_node

    img_col, node_col = create_bake_img("col", False)
    img_rough, node_rough = create_bake_img("rough", True)
    img_norm, node_norm = create_bake_img("norm", True)

    scene = bpy.context.scene
    scene.render.bake.use_pass_direct = False
    scene.render.bake.use_pass_indirect = False
    scene.render.bake.use_pass_color = True
    scene.render.bake.margin = 4

    # 1. Bake Diffuse Color + AO
    nt.nodes.active = node_col
    bpy.ops.object.bake(type="DIFFUSE")

    # 2. Bake Roughness
    nt.nodes.active = node_rough
    bpy.ops.object.bake(type="ROUGHNESS")

    # 3. Bake Normal
    nt.nodes.active = node_norm
    bpy.ops.object.bake(type="NORMAL")

    # Pack images so glTF embeds them cleanly
    for img in (img_col, img_rough, img_norm):
        img.pack()

    # Reconnect baked maps to Principled BSDF
    nt.links.new(node_col.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(node_rough.outputs["Color"], bsdf.inputs["Roughness"])

    norm_map = nt.nodes.new("ShaderNodeNormalMap")
    norm_map.inputs["Strength"].default_value = 1.0
    nt.links.new(node_norm.outputs["Color"], norm_map.inputs["Color"])
    nt.links.new(norm_map.outputs["Normal"], bsdf.inputs["Normal"])

    obj.select_set(False)


def export_single_asset(objs, filename):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    out_path = os.path.join(KIT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        use_selection=True,
        export_format="GLB",
        export_apply=True,
        export_materials="EXPORT",
        export_animations=True,
    )
    print(f"[Kit] Exported {filename} -> {os.path.getsize(out_path)} bytes")


def build_mesh_obj(name, bm, mat):
    bm.normal_update()
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


# ---------------------------------------------------------------------------
# 1. Geological & Terrain Kit
# ---------------------------------------------------------------------------
def build_bommie():
    reset_scene()
    mat = make_procedural_bake_mat(
        "Limestone_PBR",
        (0.28, 0.36, 0.34, 1.0),
        (0.16, 0.27, 0.22, 1.0),
        roughness=0.86,
        bump_strength=0.45,
        noise_scale=6.5,
        use_voronoi=True,
    )
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1.8)
    for v in bm.verts:
        n1 = noise.noise(Vector((v.co.x * 0.7, v.co.y * 0.7, v.co.z * 0.7)))
        n2 = noise.noise(Vector((v.co.x * 1.9, v.co.y * 1.9, v.co.z * 1.9)))
        v.co += v.normal * (n1 * 0.55 + n2 * 0.22)
        if v.co.z < -0.6:
            v.co.z = -0.6
    obj = build_mesh_obj("Kit_Limestone_Bommie", bm, mat)
    smart_uv_and_bake(obj, mat, tex_size=512)
    export_single_asset([obj], "kit_limestone_bommie.glb")


def build_sea_cave():
    reset_scene()
    mat = make_procedural_bake_mat(
        "Cave_Rock_PBR",
        (0.22, 0.28, 0.30, 1.0),
        (0.11, 0.17, 0.18, 1.0),
        roughness=0.90,
        bump_strength=0.50,
        noise_scale=5.0,
        use_voronoi=True,
    )
    bm = bmesh.new()
    arc_steps, rings_n = 14, 9
    rings = []
    for r in range(rings_n):
        ty = (r / (rings_n - 1) - 0.5) * 8.0
        rv = []
        for a in range(arc_steps):
            th = (a / (arc_steps - 1)) * math.pi
            rx = 3.6 * math.cos(th)
            rz = 4.2 * math.sin(th)
            crag = noise.noise(Vector((rx * 0.3, ty * 0.3, rz * 0.3))) * 1.4
            rv.append(bm.verts.new((rx + math.cos(th) * crag, ty, rz + abs(crag) * 0.6)))
        rings.append(rv)
    for r in range(rings_n - 1):
        for a in range(arc_steps - 1):
            bm.faces.new((rings[r][a], rings[r + 1][a], rings[r + 1][a + 1], rings[r][a + 1]))
    bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=1.8)
    obj = build_mesh_obj("Kit_Sea_Cave_Arch", bm, mat)
    smart_uv_and_bake(obj, mat, tex_size=512)
    export_single_asset([obj], "kit_sea_cave_arch.glb")


def build_tetrapod():
    reset_scene()
    mat = make_procedural_bake_mat(
        "Tetrapod_PBR",
        (0.38, 0.42, 0.42, 1.0),
        (0.20, 0.31, 0.23, 1.0),
        roughness=0.88,
        bump_strength=0.35,
        noise_scale=9.0,
    )
    bm = bmesh.new()
    dirs = [
        Vector((0.0, 0.0, 1.0)),
        Vector((0.9428, 0.0, -0.3333)),
        Vector((-0.4714, 0.8165, -0.3333)),
        Vector((-0.4714, -0.8165, -0.3333)),
    ]
    bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.65)
    for d in dirs:
        m = d.to_track_quat("Z", "Y").to_matrix().to_4x4()
        m[0][3], m[1][3], m[2][3] = d.x * 1.1, d.y * 1.1, d.z * 1.1
        bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=10, radius1=0.55, radius2=0.36, depth=2.0, matrix=m)
    obj = build_mesh_obj("Kit_Tetrapod_Block", bm, mat)
    smart_uv_and_bake(obj, mat, tex_size=512)
    export_single_asset([obj], "kit_tetrapod_block.glb")


# ---------------------------------------------------------------------------
# 2. Coral & Flora Kit
# ---------------------------------------------------------------------------
def build_corals_and_flora():
    # Staghorn Coral
    reset_scene()
    mat = make_procedural_bake_mat("Staghorn_PBR", (0.96, 0.42, 0.14, 1.0), (0.98, 0.78, 0.42, 1.0), 0.65, 0.28, 16.0)
    bm = bmesh.new()
    for i in range(7):
        ang = (i / 7.0) * math.pi * 2
        tilt = Vector((math.cos(ang) * 0.55, math.sin(ang) * 0.55, 0.85)).normalized()
        m = tilt.to_track_quat("Z", "Y").to_matrix().to_4x4()
        m[0][3], m[1][3], m[2][3] = tilt.x * 0.5, tilt.y * 0.5, tilt.z * 0.5
        bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=7, radius1=0.14, radius2=0.05, depth=1.1, matrix=m)
    obj = build_mesh_obj("Kit_Coral_Staghorn", bm, mat)
    smart_uv_and_bake(obj, mat, tex_size=256)
    export_single_asset([obj], "kit_coral_staghorn.glb")

    # Rose Plate Coral
    reset_scene()
    mat = make_procedural_bake_mat("Plate_Rose_PBR", (0.94, 0.30, 0.56, 1.0), (0.72, 0.18, 0.42, 1.0), 0.68, 0.30, 14.0)
    bm = bmesh.new()
    for tier in range(4):
        m = Vector((0, 0, 1)).to_track_quat("Z", "Y").to_matrix().to_4x4()
        m[0][3] = (tier % 2 - 0.5) * 0.25
        m[2][3] = tier * 0.22
        bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=12, radius1=0.75 - tier * 0.12, radius2=0.82 - tier * 0.13, depth=0.10, matrix=m)
    obj = build_mesh_obj("Kit_Coral_Plate_Rose", bm, mat)
    smart_uv_and_bake(obj, mat, tex_size=256)
    export_single_asset([obj], "kit_coral_plate_rose.glb")

    # Brain Coral
    reset_scene()
    mat = make_procedural_bake_mat("Brain_Coral_PBR", (0.95, 0.78, 0.18, 1.0), (0.68, 0.50, 0.12, 1.0), 0.70, 0.45, 18.0, use_voronoi=True)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=3, radius=0.72)
    for v in bm.verts:
        v.co.z = max(-0.1, v.co.z * 0.78)
        v.co += v.normal * (math.sin(v.co.x * 10.0) * math.cos(v.co.y * 10.0) * 0.04)
    obj = build_mesh_obj("Kit_Coral_Brain", bm, mat)
    smart_uv_and_bake(obj, mat, tex_size=256)
    export_single_asset([obj], "kit_coral_brain.glb")

    # Sea Fan
    reset_scene()
    mat = make_procedural_bake_mat("Seafan_PBR", (0.85, 0.28, 0.72, 1.0), (0.55, 0.14, 0.50, 1.0), 0.65, 0.28, 16.0)
    bm = bmesh.new()
    for i in range(9):
        spread = (i - 4) * 0.18
        tilt = Vector((spread, 0.0, 1.0)).normalized()
        m = tilt.to_track_quat("Z", "Y").to_matrix().to_4x4()
        m[0][3], m[2][3] = tilt.x * 0.6, tilt.z * 0.6
        bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=6, radius1=0.06, radius2=0.02, depth=1.25, matrix=m)
    obj = build_mesh_obj("Kit_Coral_Seafan", bm, mat)
    smart_uv_and_bake(obj, mat, tex_size=256)
    export_single_asset([obj], "kit_coral_seafan.glb")

    # Anemone Cluster
    reset_scene()
    mat = make_procedural_bake_mat("Anemone_PBR", (0.68, 0.34, 0.92, 1.0), (0.98, 0.68, 0.85, 1.0), 0.55, 0.22, 12.0)
    bm = bmesh.new()
    for i in range(14):
        ang = (i / 14.0) * math.pi * 2
        r_off = 0.15 if i % 2 == 0 else 0.32
        tilt = Vector((math.cos(ang) * 0.45, math.sin(ang) * 0.45, 0.9)).normalized()
        m = tilt.to_track_quat("Z", "Y").to_matrix().to_4x4()
        m[0][3], m[1][3], m[2][3] = math.cos(ang) * r_off, math.sin(ang) * r_off, 0.35
        bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=6, radius1=0.07, radius2=0.03, depth=0.72, matrix=m)
    obj = build_mesh_obj("Kit_Anemone_Cluster", bm, mat)
    smart_uv_and_bake(obj, mat, tex_size=256)
    export_single_asset([obj], "kit_anemone_cluster.glb")

    # Seagrass / Kelp Cluster
    reset_scene()
    mat = make_procedural_bake_mat("Kelp_PBR", (0.16, 0.58, 0.34, 1.0), (0.34, 0.72, 0.24, 1.0), 0.62, 0.22, 10.0)
    bm = bmesh.new()
    for i in range(6):
        ang = (i / 6.0) * math.pi * 2
        ox, oy = math.cos(ang) * 0.22, math.sin(ang) * 0.22
        verts_l = []
        verts_r = []
        for s in range(6):
            z = s * 0.38
            wave = math.sin(s * 0.9 + i) * 0.16
            w = 0.12 * (1.0 - s * 0.13)
            verts_l.append(bm.verts.new((ox + wave - w, oy, z)))
            verts_r.append(bm.verts.new((ox + wave + w, oy, z)))
        for s in range(5):
            bm.faces.new((verts_l[s], verts_r[s], verts_r[s + 1], verts_l[s + 1]))
    obj = build_mesh_obj("Kit_Seagrass_Kelp", bm, mat)
    smart_uv_and_bake(obj, mat, tex_size=256)
    export_single_asset([obj], "kit_seagrass_kelp.glb")


# ---------------------------------------------------------------------------
# 3. Animated Marine Fauna Kit (with Armatures & Baked PBR)
# ---------------------------------------------------------------------------
def build_animated_fish():
    reset_scene()
    mat = make_procedural_bake_mat("ReefFish_PBR", (0.98, 0.78, 0.15, 1.0), (0.12, 0.45, 0.85, 1.0), 0.38, 0.15, 14.0)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=10, radius=0.35)
    for v in bm.verts:
        v.co.x *= 1.85
        v.co.y *= 0.42
        v.co.z *= 0.78
        if v.co.x < -0.35:
            v.co.z *= 1.35
            v.co.y *= 0.25
    fish_obj = build_mesh_obj("Kit_Fish_Reef", bm, mat)
    smart_uv_and_bake(fish_obj, mat, tex_size=256)

    bpy.ops.object.armature_add(location=(0, 0, 0))
    arm = bpy.context.active_object
    arm.name = "Fish_Armature"
    bpy.ops.object.mode_set(mode="EDIT")
    b1 = arm.data.edit_bones[0]
    b1.name = "Body"
    b1.head = (0.35, 0, 0)
    b1.tail = (-0.15, 0, 0)
    b2 = arm.data.edit_bones.new("Tail")
    b2.head = (-0.15, 0, 0)
    b2.tail = (-0.65, 0, 0)
    b2.parent = b1
    bpy.ops.object.mode_set(mode="OBJECT")

    fish_obj.parent = arm
    mod = fish_obj.modifiers.new(name="Armature", type="ARMATURE")
    mod.object = arm
    bpy.context.view_layer.objects.active = fish_obj
    bpy.ops.object.select_all(action="DESELECT")
    fish_obj.select_set(True)
    arm.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.parent_set(type="ARMATURE_AUTO")

    bpy.ops.object.mode_set(mode="POSE")
    tail_pb = arm.pose.bones["Tail"]
    for f, rot in [(1, 0.0), (10, 0.45), (20, 0.0), (30, -0.45), (40, 0.0)]:
        tail_pb.rotation_mode = "XYZ"
        tail_pb.rotation_euler = (0, 0, rot)
        tail_pb.keyframe_insert(data_path="rotation_euler", frame=f)
    bpy.ops.object.mode_set(mode="OBJECT")

    export_single_asset([arm, fish_obj], "kit_fish_reef.glb")


def build_animated_turtle():
    reset_scene()
    mat = make_procedural_bake_mat("Turtle_Shell_PBR", (0.28, 0.42, 0.14, 1.0), (0.68, 0.45, 0.16, 1.0), 0.48, 0.35, 10.0, use_voronoi=True)
    bm = bmesh.new()
    # Carapace
    bmesh.ops.create_icosphere(bm, subdivisions=3, radius=0.65)
    for v in bm.verts:
        taper = 0.65 if v.co.x < 0 else 1.0
        v.co.x *= 1.35
        v.co.y *= 0.92 * taper
        v.co.z *= 0.38
    # Head
    m_head = Vector((1, 0, 0)).to_track_quat("X", "Z").to_matrix().to_4x4()
    m_head[0][3], m_head[2][3] = 0.95, 0.04
    bmesh.ops.create_icosphere(bm, subdivisions=2, radius=0.18, matrix=m_head)
    # Front flippers
    for side in (-1, 1):
        m_fl = Vector((0.3, side, -0.1)).to_track_quat("Y", "Z").to_matrix().to_4x4()
        m_fl[0][3], m_fl[1][3], m_fl[2][3] = 0.35, side * 0.72, -0.05
        bmesh.ops.create_cube(bm, size=1.0, matrix=m_fl)
    for v in bm.verts:
        if abs(v.co.y) > 0.58:
            v.co.x *= 0.72
            v.co.z *= 0.18
    obj = build_mesh_obj("Kit_Turtle_HD", bm, mat)
    smart_uv_and_bake(obj, mat, tex_size=512)

    bpy.ops.object.armature_add(location=(0, 0, 0))
    arm = bpy.context.active_object
    arm.name = "Turtle_Armature"
    bpy.ops.object.mode_set(mode="EDIT")
    root_b = arm.data.edit_bones[0]
    root_b.name = "Shell"
    root_b.head = (0, 0, 0)
    root_b.tail = (0.5, 0, 0)
    for name, sgn in [("Flipper_L", 1), ("Flipper_R", -1)]:
        fb = arm.data.edit_bones.new(name)
        fb.head = (0.35, sgn * 0.45, 0)
        fb.tail = (0.15, sgn * 1.15, 0)
        fb.parent = root_b
    bpy.ops.object.mode_set(mode="OBJECT")

    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    arm.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.parent_set(type="ARMATURE_AUTO")

    bpy.ops.object.mode_set(mode="POSE")
    for f, rot in [(1, 0.0), (18, 0.55), (36, 0.0), (54, -0.45), (72, 0.0)]:
        for name, sgn in [("Flipper_L", 1), ("Flipper_R", -1)]:
            pb = arm.pose.bones[name]
            pb.rotation_mode = "XYZ"
            pb.rotation_euler = (rot * sgn, 0, 0)
            pb.keyframe_insert(data_path="rotation_euler", frame=f)
    bpy.ops.object.mode_set(mode="OBJECT")

    export_single_asset([arm, obj], "kit_turtle_hd.glb")


def build_animated_manta():
    reset_scene()
    mat = make_procedural_bake_mat("Manta_PBR", (0.09, 0.14, 0.22, 1.0), (0.86, 0.90, 0.95, 1.0), 0.35, 0.12, 8.0, use_voronoi=True)
    bm = bmesh.new()
    # Wide diamond wing body
    bmesh.ops.create_grid(bm, x_segments=14, y_segments=14, size=1.4)
    for v in bm.verts:
        nx = v.co.x / 1.4
        ny = v.co.y / 1.4
        wing_span = max(0.05, 1.0 - abs(nx))
        if abs(ny) > wing_span * 1.1:
            v.co.y = math.copysign(wing_span * 1.1, ny)
        v.co.z = (1.0 - abs(ny)) * 0.16 * math.cos(nx * 1.4)
    # Tail
    m_tail = Vector((-1, 0, 0)).to_track_quat("Z", "Y").to_matrix().to_4x4()
    m_tail[0][3] = -1.8
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=6, radius1=0.05, radius2=0.01, depth=1.6, matrix=m_tail)
    obj = build_mesh_obj("Kit_Manta_HD", bm, mat)
    smart_uv_and_bake(obj, mat, tex_size=512)

    bpy.ops.object.armature_add(location=(0, 0, 0))
    arm = bpy.context.active_object
    arm.name = "Manta_Armature"
    bpy.ops.object.mode_set(mode="EDIT")
    root_b = arm.data.edit_bones[0]
    root_b.name = "Body"
    root_b.head = (0.4, 0, 0)
    root_b.tail = (-0.4, 0, 0)
    for name, sgn in [("Wing_L", 1), ("Wing_R", -1)]:
        wb = arm.data.edit_bones.new(name)
        wb.head = (0, sgn * 0.3, 0)
        wb.tail = (0, sgn * 1.35, 0)
        wb.parent = root_b
    bpy.ops.object.mode_set(mode="OBJECT")

    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    arm.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.parent_set(type="ARMATURE_AUTO")

    bpy.ops.object.mode_set(mode="POSE")
    for f, rot in [(1, 0.0), (20, 0.38), (40, 0.0), (60, -0.35), (80, 0.0)]:
        for name, sgn in [("Wing_L", 1), ("Wing_R", -1)]:
            pb = arm.pose.bones[name]
            pb.rotation_mode = "XYZ"
            pb.rotation_euler = (rot * sgn, 0, 0)
            pb.keyframe_insert(data_path="rotation_euler", frame=f)
    bpy.ops.object.mode_set(mode="OBJECT")

    export_single_asset([arm, obj], "kit_manta_hd.glb")


# ---------------------------------------------------------------------------
# 4. Kit Showcase Render + 360° Underwater Skybox
# ---------------------------------------------------------------------------
def render_showcase_and_360():
    reset_scene()
    assets = [
        ("kit_limestone_bommie.glb", (-4.5, 2.0, 0.0), 1.1),
        ("kit_sea_cave_arch.glb", (3.5, 4.5, 0.0), 0.75),
        ("kit_tetrapod_block.glb", (-7.5, -1.5, 0.6), 0.8),
        ("kit_coral_staghorn.glb", (-2.0, -2.0, 0.2), 1.2),
        ("kit_coral_plate_rose.glb", (0.2, -2.2, 0.2), 1.2),
        ("kit_coral_brain.glb", (2.2, -2.0, 0.2), 1.1),
        ("kit_coral_seafan.glb", (-4.0, -2.5, 0.2), 1.2),
        ("kit_anemone_cluster.glb", (4.0, -2.2, 0.2), 1.2),
        ("kit_seagrass_kelp.glb", (-0.5, 0.5, 0.0), 1.0),
        ("kit_fish_reef.glb", (0.8, -0.8, 2.2), 1.0),
        ("kit_turtle_hd.glb", (-1.8, 0.0, 2.5), 1.1),
        ("kit_manta_hd.glb", (2.4, 0.5, 3.2), 1.1),
    ]
    for fname, pos, sc in assets:
        path = os.path.join(KIT_DIR, fname)
        bpy.ops.import_scene.gltf(filepath=path)
        for o in bpy.context.selected_objects:
            if o.parent is None:
                o.location = pos
                o.scale = (sc, sc, sc)

    # Underwater sandy stage
    bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 0, 0))
    sand = bpy.context.active_object
    sand.data.materials.append(
        make_procedural_bake_mat("Stage_Sand", (0.84, 0.79, 0.66, 1.0), (0.68, 0.62, 0.50, 1.0), 0.9, 0.15, 10.0)
    )

    sun = bpy.data.lights.new("Sun", type="SUN")
    sun.energy = 4.2
    sun.color = (0.72, 0.95, 1.0)
    sun_o = bpy.data.objects.new("Sun", sun)
    sun_o.rotation_euler = (math.radians(24), math.radians(15), math.radians(-18))
    bpy.context.collection.objects.link(sun_o)

    world = bpy.data.worlds.new("Underwater_World")
    bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.015, 0.18, 0.34, 1.0)
        bg.inputs["Strength"].default_value = 0.95

    cam_data = bpy.data.cameras.new("ShowcaseCam")
    cam_data.lens = 24
    cam = bpy.data.objects.new("ShowcaseCam", cam_data)
    cam.location = (0.0, -11.5, 4.2)
    cam.rotation_euler = (Vector((0, 0, 1.2)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(cam)
    bpy.context.scene.camera = cam

    scene = bpy.context.scene
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 960
    scene.render.resolution_y = 540
    scene.render.filepath = SHOWCASE_OUT
    bpy.ops.render.render(write_still=True)
    print(f"[Kit] Rendered showcase -> {SHOWCASE_OUT}")

    # Render 360° Equirectangular Underwater Panorama
    cam_data.type = "PANO"
    cam_data.panorama_type = "EQUIRECTANGULAR"
    cam.location = (0.0, -2.0, 2.2)
    cam.rotation_euler = (math.radians(90), 0.0, 0.0)
    scene.cycles.samples = 16
    scene.render.resolution_x = 1024
    scene.render.resolution_y = 512
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 88
    scene.render.filepath = PANO_OUT
    bpy.ops.render.render(write_still=True)
    print(f"[Kit] Rendered 360° panorama -> {PANO_OUT}")


def main():
    build_bommie()
    build_sea_cave()
    build_tetrapod()
    build_corals_and_flora()
    build_animated_fish()
    build_animated_turtle()
    build_animated_manta()
    render_showcase_and_360()


if __name__ == "__main__":
    main()
