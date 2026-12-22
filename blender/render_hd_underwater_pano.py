"""
Blender 5.3 Cycles — High-Definition, High-Color 360° Equirectangular Underwater Panorama
========================================================================================
Renders a vivid, sunlit tropical coral reef 360° equirectangular environment
(2048x1024 JPEG) with sculpted coral reef formations, rippled white coral sand,
volumetric turquoise water, and dappled caustics.

Usage:
    blender --background --python blender/render_hd_underwater_pano.py
"""

import os
import math
import random
import bpy

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
ASSETS_DIR = os.path.join(ROOT_DIR, "src", "assets")
os.makedirs(ASSETS_DIR, exist_ok=True)
OUT_PATH = os.path.join(ASSETS_DIR, "kenting_hd_360.jpg")


def setup_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 2048
    scene.render.resolution_y = 1024
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 90

    # Color management: vivid, high-color underwater look
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.view_settings.exposure = 0.35

    # World shader: bright turquoise zenith -> deep cobalt abyss
    world = bpy.data.worlds.new("UnderwaterWorld")
    scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.inputs["Strength"].default_value = 1.6

    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tex_coord.outputs["Generated"], sep.inputs["Vector"])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    e0 = ramp.color_ramp.elements[0]
    e0.position = 0.0
    e0.color = (0.01, 0.10, 0.24, 1.0)  # deep cobalt
    e1 = ramp.color_ramp.elements[1]
    e1.position = 0.85
    e1.color = (0.04, 0.68, 0.88, 1.0)  # bright sunlit turquoise
    e_mid = ramp.color_ramp.elements.new(0.48)
    e_mid.color = (0.02, 0.36, 0.62, 1.0)  # midwater blue

    # Map Z (-1..1) -> (0..1)
    map_r = nt.nodes.new("ShaderNodeMapRange")
    map_r.inputs["From Min"].default_value = -1.0
    map_r.inputs["From Max"].default_value = 1.0
    nt.links.new(sep.outputs["Z"], map_r.inputs["Value"])
    nt.links.new(map_r.outputs["Result"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bg.inputs["Color"])
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])


def create_camera_360():
    cam_data = bpy.data.cameras.new("PanoCam")
    cam_data.type = "PANO"
    cam_data.panorama_type = "EQUIRECTANGULAR"
    cam_obj = bpy.data.objects.new("PanoCam", cam_data)
    bpy.context.scene.collection.objects.link(cam_obj)
    cam_obj.location = (0, 0, 2.6)
    cam_obj.rotation_euler = (math.pi / 2, 0, 0)
    bpy.context.scene.camera = cam_obj


def build_seabed_with_caustics():
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=90, y_subdivisions=90, size=80.0, location=(0, 0, 0))
    seabed = bpy.context.active_object
    seabed.name = "HD_Sand_Seabed"

    tex = bpy.data.textures.new("SandRipple", type="WOOD")
    tex.wood_type = "BANDNOISE"
    tex.noise_scale = 2.2
    disp = seabed.modifiers.new("Displace", "DISPLACE")
    disp.texture = tex
    disp.strength = 0.35
    bpy.ops.object.shade_smooth()

    mat = bpy.data.materials.new("SandCausticMat")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    tc = nt.nodes.new("ShaderNodeTexCoord")
    vor = nt.nodes.new("ShaderNodeTexVoronoi")
    vor.feature = "DISTANCE_TO_EDGE"
    vor.inputs["Scale"].default_value = 0.85
    nt.links.new(tc.outputs["Object"], vor.inputs["Vector"])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = (0.72, 0.96, 1.0, 1.0)  # bright caustic lines
    ramp.color_ramp.elements[1].position = 0.14
    ramp.color_ramp.elements[1].color = (0.68, 0.72, 0.64, 1.0)  # pale coral sand
    nt.links.new(vor.outputs["Distance"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.85
    seabed.data.materials.append(mat)


def build_vivid_coral_ring():
    random.seed(42)
    palette = [
        (0.95, 0.30, 0.38),  # vivid coral pink-red
        (0.98, 0.56, 0.16),  # bright orange
        (0.68, 0.28, 0.88),  # reef purple
        (0.14, 0.78, 0.66),  # turquoise staghorn
        (0.95, 0.82, 0.22),  # golden brain coral
    ]
    mats = []
    for idx, rgb in enumerate(palette):
        m = bpy.data.materials.new(f"VividCoral_{idx}")
        m.use_nodes = True
        bsdf = m.node_tree.nodes.get("Principled BSDF")
        bsdf.inputs["Base Color"].default_value = (*rgb, 1.0)
        bsdf.inputs["Roughness"].default_value = 0.58
        if "Subsurface Weight" in bsdf.inputs:
            bsdf.inputs["Subsurface Weight"].default_value = 0.25
        mats.append(m)

    for i in range(44):
        ang = (i / 44) * math.pi * 2 + random.uniform(-0.08, 0.08)
        dist = 7.5 + (i % 5) * 4.2 + random.uniform(0, 2.0)
        x = math.cos(ang) * dist
        y = math.sin(ang) * dist
        r = random.uniform(0.85, 2.1)

        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=r, location=(x, y, r * 0.35))
        obj = bpy.context.active_object
        tex = bpy.data.textures.new(f"CDisp_{i}", type="CLOUDS")
        tex.noise_scale = 0.7
        d = obj.modifiers.new("Disp", "DISPLACE")
        d.texture = tex
        d.strength = 0.38
        bpy.ops.object.shade_smooth()
        obj.data.materials.append(mats[i % len(mats)])


def add_sunlight():
    light_data = bpy.data.lights.new("Sun", type="SUN")
    light_data.energy = 4.5
    light_data.color = (0.78, 0.96, 1.0)
    light_obj = bpy.data.objects.new("Sun", light_data)
    bpy.context.scene.collection.objects.link(light_obj)
    light_obj.rotation_euler = (0.32, 0.18, 0.0)


if __name__ == "__main__":
    setup_scene()
    create_camera_360()
    build_seabed_with_caustics()
    build_vivid_coral_ring()
    add_sunlight()
    bpy.context.scene.render.filepath = OUT_PATH
    bpy.ops.render.render(write_still=True)
    print(f"[Rendered HD 360° Underwater Panorama] {OUT_PATH}")
