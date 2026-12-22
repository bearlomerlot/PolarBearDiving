"""
Blender 4.x Seabed Grounding, Contact AO, PBR Texture Baking & .glb Export Pipeline
===================================================================================
Implements the full mobile/tablet-ready Blender underwater asset workflow:
1. Seabed Grounding & Contact Shadowing:
   - Positions rock/coral/wreck formations -0.05m to -0.20m into the seabed.
   - Uses an Ambient Occlusion node -> ColorRamp multiplied into Base Color
     so crevices and seabed contact seams have natural dark contact shading.
2. UV Unwrapping & Texture Baking (Cycles):
   - Runs Smart UV Project for clean non-overlapping UVs.
   - Creates unconnected 1024x1024 Image Texture bake targets.
   - Bakes DIFFUSE (Color only, no directional lights), ROUGHNESS, and NORMAL.
   - Saves baked .png textures externally into `blender/baked_textures/`.
3. Reconnecting Baked Maps & Exporting `.glb`:
   - Replaces procedural node trees with a lightweight Principled BSDF wired to
     the baked Base Color (sRGB), Roughness (Non-Color), and Normal Map (Non-Color).
   - Exports compact `.glb` files into `public/models/`.

Usage (from project root):
    blender --background --python blender/generate_underwater_assets.py
"""

import os
import bpy

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUTPUT_DIR = os.path.join(ROOT_DIR, "public", "models")
BAKED_DIR = os.path.join(ROOT_DIR, "blender", "baked_textures")
os.makedirs(OUTPUT_DIR, exist_ok=True)
os.makedirs(BAKED_DIR, exist_ok=True)

BAKE_RES = 2048  # Full-HD 2K PBR texture baking


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 16


def create_grounding_seabed_plane():
    """Creates a temporary rippled sandy seabed so AO bakes contact darkening at the base."""
    bpy.ops.mesh.primitive_plane_add(size=24.0, location=(0, 0, 0))
    seabed = bpy.context.active_object
    seabed.name = "Temp_Seabed_AO_Collider"
    return seabed


def ground_object_into_seabed(obj, sink_m=0.14):
    """Seats the object's lowest bounding-box vertex `sink_m` below Z=0."""
    bpy.context.view_layer.update()
    min_z = min((obj.matrix_world @ v.co).z for v in obj.data.vertices)
    obj.location.z -= min_z + sink_m


def smart_uv_unwrap(obj):
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=66.0, island_margin=0.03)
    bpy.ops.object.mode_set(mode="OBJECT")


def apply_smooth_and_weighted_normals(obj):
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.shade_smooth()
    mod = obj.modifiers.new(name="WeightedNormal", type="WEIGHTED_NORMAL")
    mod.keep_sharp = False


def build_pbr_coral_material(name="Coral_PBR", base_rgb=(0.76, 0.28, 0.24), tip_rgb=(0.94, 0.62, 0.44)):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    # 1. Contact & Crevice Ambient Occlusion -> ColorRamp
    ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao.samples = 16
    ao.inputs["Distance"].default_value = 0.75

    ao_ramp = nt.nodes.new("ShaderNodeValToRGB")
    ao_ramp.color_ramp.elements[0].position = 0.15
    ao_ramp.color_ramp.elements[0].color = (0.18, 0.22, 0.20, 1.0)  # dark algae/grime in contact seams
    ao_ramp.color_ramp.elements[1].position = 0.75
    ao_ramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
    nt.links.new(ao.outputs["AO"], ao_ramp.inputs["Fac"])

    # 2. Procedural porous coral texture
    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    voronoi = nt.nodes.new("ShaderNodeTexVoronoi")
    voronoi.inputs["Scale"].default_value = 26.0
    nt.links.new(tex_coord.outputs["Object"], voronoi.inputs["Vector"])

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 8.5
    noise.inputs["Detail"].default_value = 8.0
    noise.inputs["Roughness"].default_value = 0.65
    nt.links.new(tex_coord.outputs["Object"], noise.inputs["Vector"])

    mix_col = nt.nodes.new("ShaderNodeMix")
    mix_col.data_type = "RGBA"
    mix_col.inputs["A"].default_value = (*base_rgb, 1.0)
    mix_col.inputs["B"].default_value = (*tip_rgb, 1.0)
    nt.links.new(noise.outputs["Fac"], mix_col.inputs["Factor"])

    mix_ao = nt.nodes.new("ShaderNodeMix")
    mix_ao.data_type = "RGBA"
    mix_ao.blend_type = "MULTIPLY"
    mix_ao.inputs["Factor"].default_value = 0.65
    nt.links.new(mix_col.outputs["Result"], mix_ao.inputs["A"])
    nt.links.new(ao_ramp.outputs["Color"], mix_ao.inputs["B"])
    nt.links.new(mix_ao.outputs["Result"], bsdf.inputs["Base Color"])

    # 3. Roughness variation
    ramp_r = nt.nodes.new("ShaderNodeValToRGB")
    ramp_r.color_ramp.elements[0].position = 0.25
    ramp_r.color_ramp.elements[0].color = (0.50, 0.50, 0.50, 1.0)
    ramp_r.color_ramp.elements[1].position = 0.85
    ramp_r.color_ramp.elements[1].color = (0.92, 0.92, 0.92, 1.0)
    nt.links.new(noise.outputs["Fac"], ramp_r.inputs["Fac"])
    nt.links.new(ramp_r.outputs["Color"], bsdf.inputs["Roughness"])

    # 4. Micro-relief bump
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.48
    bump.inputs["Distance"].default_value = 0.04
    nt.links.new(voronoi.outputs["Distance"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    return mat


def build_pbr_rusted_hull_material(name="Shipwreck_Steel_PBR"):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao.samples = 16
    ao.inputs["Distance"].default_value = 0.8

    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 4.5
    noise.inputs["Detail"].default_value = 10.0
    noise.inputs["Roughness"].default_value = 0.72
    nt.links.new(tex_coord.outputs["Object"], noise.inputs["Vector"])

    mix_col = nt.nodes.new("ShaderNodeMix")
    mix_col.data_type = "RGBA"
    mix_col.inputs["A"].default_value = (0.14, 0.17, 0.19, 1.0)
    mix_col.inputs["B"].default_value = (0.36, 0.16, 0.08, 1.0)
    nt.links.new(noise.outputs["Fac"], mix_col.inputs["Factor"])

    mix_ao = nt.nodes.new("ShaderNodeMix")
    mix_ao.data_type = "RGBA"
    mix_ao.blend_type = "MULTIPLY"
    mix_ao.inputs["Factor"].default_value = 0.55
    nt.links.new(mix_col.outputs["Result"], mix_ao.inputs["A"])
    nt.links.new(ao.outputs["Color"], mix_ao.inputs["B"])
    nt.links.new(mix_ao.outputs["Result"], bsdf.inputs["Base Color"])

    bsdf.inputs["Metallic"].default_value = 0.45
    ramp_r = nt.nodes.new("ShaderNodeValToRGB")
    ramp_r.color_ramp.elements[0].color = (0.35, 0.35, 0.35, 1.0)
    ramp_r.color_ramp.elements[1].color = (0.94, 0.94, 0.94, 1.0)
    nt.links.new(noise.outputs["Fac"], ramp_r.inputs["Fac"])
    nt.links.new(ramp_r.outputs["Color"], bsdf.inputs["Roughness"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.55
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    return mat


def bake_and_reconnect_pbr(obj, asset_key):
    """
    Bakes Diffuse (Color only), Roughness, and Normal maps to external PNGs,
    then reconnects a clean Principled BSDF for lightweight .glb export.
    """
    mat = obj.data.materials[0]
    nt = mat.node_tree
    nodes = nt.nodes

    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

    def bake_channel(suffix, bake_type, colorspace):
        img_name = f"{asset_key}_{suffix}"
        img = bpy.data.images.new(img_name, width=BAKE_RES, height=BAKE_RES)
        img.colorspace_settings.name = colorspace

        tex_node = nodes.new("ShaderNodeTexImage")
        tex_node.image = img
        nodes.active = tex_node

        if bake_type == "DIFFUSE":
            bpy.context.scene.render.bake.use_pass_direct = False
            bpy.context.scene.render.bake.use_pass_indirect = False
            bpy.context.scene.render.bake.use_pass_color = True

        bpy.ops.object.bake(type=bake_type, margin=8)

        out_path = os.path.join(BAKED_DIR, f"{img_name}.png")
        img.filepath_raw = out_path
        img.file_format = "PNG"
        img.save()
        return img

    img_albedo = bake_channel("albedo", "DIFFUSE", "sRGB")
    img_rough = bake_channel("roughness", "ROUGHNESS", "Non-Color")
    img_normal = bake_channel("normal", "NORMAL", "Non-Color")

    # Rebuild lightweight Principled BSDF connected to baked textures
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    n_alb = nt.nodes.new("ShaderNodeTexImage")
    n_alb.image = img_albedo
    nt.links.new(n_alb.outputs["Color"], bsdf.inputs["Base Color"])

    n_rgh = nt.nodes.new("ShaderNodeTexImage")
    n_rgh.image = img_rough
    nt.links.new(n_rgh.outputs["Color"], bsdf.inputs["Roughness"])

    n_nrm = nt.nodes.new("ShaderNodeTexImage")
    n_nrm.image = img_normal
    nrm_map = nt.nodes.new("ShaderNodeNormalMap")
    nt.links.new(n_nrm.outputs["Color"], nrm_map.inputs["Color"])
    nt.links.new(nrm_map.outputs["Normal"], bsdf.inputs["Normal"])


def export_glb(obj, filename):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

    filepath = os.path.join(OUTPUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=filepath,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_normals=True,
        export_tangents=True,
        export_materials="EXPORT",
        export_yup=True,
    )
    print(f"[Exported Baked PBR GLB] {filepath}")


def generate_coral_arch():
    clear_scene()
    create_grounding_seabed_plane()

    bpy.ops.mesh.primitive_torus_add(
        major_radius=4.2, minor_radius=1.05, major_segments=48, minor_segments=24
    )
    arch = bpy.context.active_object
    arch.name = "Coral_Arch"
    arch.rotation_euler.x = 1.5708  # upright arch

    sub = arch.modifiers.new("Subsurf", "SUBSURF")
    sub.levels = 1
    sub.render_levels = 2

    tex = bpy.data.textures.new("CoralDisp", type="CLOUDS")
    tex.noise_scale = 0.85
    disp = arch.modifiers.new("Displace", "DISPLACE")
    disp.texture = tex
    disp.strength = 0.35

    bpy.ops.object.convert(target="MESH")
    ground_object_into_seabed(arch, sink_m=0.18)
    apply_smooth_and_weighted_normals(arch)
    smart_uv_unwrap(arch)

    arch.data.materials.append(build_pbr_coral_material())
    bake_and_reconnect_pbr(arch, "coral_arch")
    export_glb(arch, "coral_arch.glb")


def generate_shipwreck_hull():
    clear_scene()
    create_grounding_seabed_plane()

    bpy.ops.mesh.primitive_cube_add(size=1.0)
    hull = bpy.context.active_object
    hull.name = "Shipwreck_Hull"
    hull.scale = (8.5, 3.6, 3.2)
    bpy.ops.object.transform_apply(scale=True)

    bevel = hull.modifiers.new("Bevel", "BEVEL")
    bevel.width = 0.14
    bevel.segments = 3

    bpy.ops.object.convert(target="MESH")
    ground_object_into_seabed(hull, sink_m=0.15)
    apply_smooth_and_weighted_normals(hull)
    smart_uv_unwrap(hull)

    hull.data.materials.append(build_pbr_rusted_hull_material())
    bake_and_reconnect_pbr(hull, "shipwreck_hull")
    export_glb(hull, "shipwreck_hull.glb")


def generate_reef_bommie():
    clear_scene()
    create_grounding_seabed_plane()

    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4, radius=2.6, location=(0, 0, 1.4))
    bommie = bpy.context.active_object
    bommie.name = "Kenting_Reef_Bommie"

    tex = bpy.data.textures.new("BommieDisp", type="VORONOI")
    tex.noise_scale = 1.15
    disp = bommie.modifiers.new("Displace", "DISPLACE")
    disp.texture = tex
    disp.strength = 0.65

    bpy.ops.object.convert(target="MESH")
    ground_object_into_seabed(bommie, sink_m=0.18)
    apply_smooth_and_weighted_normals(bommie)
    smart_uv_unwrap(bommie)

    bommie.data.materials.append(
        build_pbr_coral_material(
            "Bommie_Coral_PBR",
            base_rgb=(0.52, 0.36, 0.28),
            tip_rgb=(0.86, 0.56, 0.38),
        )
    )
    bake_and_reconnect_pbr(bommie, "reef_bommie")
    export_glb(bommie, "reef_bommie.glb")


def generate_steep_wall():
    clear_scene()
    create_grounding_seabed_plane()

    bpy.ops.mesh.primitive_grid_add(x_subdivisions=36, y_subdivisions=24, size=10.0)
    wall = bpy.context.active_object
    wall.name = "Kenting_Steep_Wall"
    wall.rotation_euler.x = 1.5708
    wall.location.z = 3.8

    tex = bpy.data.textures.new("WallDisp", type="MUSGRAVE")
    tex.noise_scale = 1.4
    disp = wall.modifiers.new("Displace", "DISPLACE")
    disp.texture = tex
    disp.strength = 1.25

    bpy.ops.object.convert(target="MESH")
    ground_object_into_seabed(wall, sink_m=0.2)
    apply_smooth_and_weighted_normals(wall)
    smart_uv_unwrap(wall)

    wall.data.materials.append(
        build_pbr_coral_material(
            "Wall_Limestone_PBR",
            base_rgb=(0.34, 0.42, 0.44),
            tip_rgb=(0.24, 0.52, 0.46),
        )
    )
    bake_and_reconnect_pbr(wall, "steep_wall")
    export_glb(wall, "steep_wall.glb")


if __name__ == "__main__":
    generate_coral_arch()
    generate_reef_bommie()
    generate_steep_wall()
    generate_shipwreck_hull()
    print("All Full-HD 2048px grounded, AO-baked PBR .glb assets exported to:", OUTPUT_DIR)
