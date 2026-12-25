"""
Blender 5.3 100-Asset Underwater Catalog Generator
Produces 100 distinct smooth-shaded PBR .glb assets in public/models/catalog/:
  - 001-002: Male & Female Divers with articulated Knee_L/R & Fin_L/R Flutter-Kick Armatures
  - 003-005: 3 Dive Boats (Cruiser, Zodiac RIB, Outrigger)
  - 006-020: 15 Terrain, Canyon, Fault Cliff & Underwater Cave formations
  - 021-050: 30 Coral & Marine Flora species (Acropora, Montipora, Porites, Seafans, Sponges, Kelp)
  - 051-100: 50 Marine Fauna species (Tropical, Temperate/Cold-water, Sharks, Rays, Turtles, Macro)
"""

import json
import math
import os
import random
import bpy
import bmesh
from mathutils import Vector, noise

random.seed(2026)

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.dirname(SCRIPT_DIR)
CATALOG_DIR = os.path.join(PROJECT_ROOT, "public", "models", "catalog")
os.makedirs(CATALOG_DIR, exist_ok=True)

MANIFEST = []


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, rgba, roughness=0.65, metallic=0.0, emission=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = rgba
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
        if emission > 0 and "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = rgba
            bsdf.inputs["Emission Strength"].default_value = emission
    return mat


def finalize_mesh(name, bm, mat):
    bm.normal_update()
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    if mat:
        mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def export_glb(objs, idx, slug, category, label):
    fname = f"{idx:03d}_{slug}.glb"
    out_path = os.path.join(CATALOG_DIR, fname)
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        use_selection=True,
        export_format="GLB",
        export_apply=True,
        export_materials="EXPORT",
        export_animations=True,
    )
    MANIFEST.append({"id": idx, "file": fname, "category": category, "label": label})


# ---------------------------------------------------------------------------
# 001-002: Male & Female Divers with Flutter-Kick Armatures
# ---------------------------------------------------------------------------
def build_diver(idx, gender):
    reset_scene()
    is_female = gender == "female"
    suit_mat = make_mat(
        f"Suit_{gender}",
        (0.08, 0.22, 0.36, 1.0) if is_female else (0.07, 0.09, 0.12, 1.0),
        roughness=0.55,
    )
    fin_mat = make_mat(
        f"Fin_{gender}",
        (0.98, 0.38, 0.56, 1.0) if is_female else (0.98, 0.80, 0.12, 1.0),
        roughness=0.4,
    )
    tank_mat = make_mat(f"Tank_{gender}", (0.76, 0.80, 0.85, 1.0), roughness=0.3, metallic=0.8)

    bm = bmesh.new()
    # Horizontal trim torso along +X
    shoulder_w = 0.20 if is_female else 0.24
    waist_w = 0.15 if is_female else 0.20
    m_torso = Vector((1, 0, 0)).to_track_quat("Z", "Y").to_matrix().to_4x4()
    bmesh.ops.create_cone(
        bm, cap_ends=True, cap_tris=False, segments=12,
        radius1=waist_w, radius2=shoulder_w, depth=0.72, matrix=m_torso
    )
    # Head + Mask
    m_head = Vector((1, 0, 0)).to_track_quat("Z", "Y").to_matrix().to_4x4()
    m_head[0][3] = 0.48
    bmesh.ops.create_icosphere(bm, subdivisions=2, radius=0.14, matrix=m_head)

    # Legs (thigh + shin + fin) extending along -X
    for side in (-1, 1):
        y_off = side * (0.10 if is_female else 0.12)
        m_leg = Vector((-1, 0, 0)).to_track_quat("Z", "Y").to_matrix().to_4x4()
        m_leg[0][3], m_leg[1][3] = -0.62, y_off
        bmesh.ops.create_cone(
            bm, cap_ends=True, cap_tris=False, segments=10,
            radius1=0.09, radius2=0.06, depth=0.78, matrix=m_leg
        )
        m_fin = Vector((-1, 0, 0)).to_track_quat("Z", "Y").to_matrix().to_4x4()
        m_fin[0][3], m_fin[1][3] = -1.16, y_off
        bmesh.ops.create_cube(bm, size=1.0, matrix=m_fin)
    for v in bm.verts:
        if v.co.x < -0.96:
            v.co.y *= 0.28
            v.co.z *= 0.08

    diver_obj = finalize_mesh(f"Diver_{gender}", bm, suit_mat)

    # Tank on back
    tbm = bmesh.new()
    m_tank = Vector((1, 0, 0)).to_track_quat("Z", "Y").to_matrix().to_4x4()
    m_tank[2][3] = 0.24
    bmesh.ops.create_cone(tbm, cap_ends=True, cap_tris=False, segments=12, radius1=0.10, radius2=0.10, depth=0.62, matrix=m_tank)
    tank_obj = finalize_mesh(f"Tank_{gender}", tbm, tank_mat)

    # Fin accent tips
    fbm = bmesh.new()
    for side in (-1, 1):
        m_tip = Vector((-1, 0, 0)).to_track_quat("Z", "Y").to_matrix().to_4x4()
        m_tip[0][3], m_tip[1][3] = -1.28, side * (0.10 if is_female else 0.12)
        bmesh.ops.create_cube(fbm, size=0.22, matrix=m_tip)
    for v in fbm.verts:
        v.co.z *= 0.18
    fin_obj = finalize_mesh(f"Fins_{gender}", fbm, fin_mat)

    # Armature with Knee_L / Knee_R / Fin_L / Fin_R for Flutter Kick
    bpy.ops.object.armature_add(location=(0, 0, 0))
    arm = bpy.context.active_object
    arm.name = f"Diver_Armature_{gender}"
    bpy.ops.object.mode_set(mode="EDIT")
    root_b = arm.data.edit_bones[0]
    root_b.name = "Spine"
    root_b.head = (0.3, 0, 0)
    root_b.tail = (-0.25, 0, 0)
    for side_lbl, sgn in [("L", 1), ("R", -1)]:
        y_off = sgn * (0.10 if is_female else 0.12)
        kb = arm.data.edit_bones.new(f"Knee_{side_lbl}")
        kb.head = (-0.30, y_off, 0)
        kb.tail = (-0.75, y_off, 0)
        kb.parent = root_b
        fb = arm.data.edit_bones.new(f"Fin_{side_lbl}")
        fb.head = (-0.75, y_off, 0)
        fb.tail = (-1.35, y_off, 0)
        fb.parent = kb
    bpy.ops.object.mode_set(mode="OBJECT")

    for child in (diver_obj, tank_obj, fin_obj):
        child.parent = arm
    bpy.ops.object.select_all(action="DESELECT")
    diver_obj.select_set(True)
    fin_obj.select_set(True)
    arm.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.parent_set(type="ARMATURE_AUTO")

    # Alternating Flutter Kick keyframes
    bpy.ops.object.mode_set(mode="POSE")
    for f, k_l, k_r in [(1, 0.35, -0.35), (12, -0.35, 0.35), (24, 0.35, -0.35)]:
        for name, ang in [("Knee_L", k_l), ("Knee_R", k_r), ("Fin_L", k_l * 0.6), ("Fin_R", k_r * 0.6)]:
            pb = arm.pose.bones[name]
            pb.rotation_mode = "XYZ"
            pb.rotation_euler = (0, ang, 0)
            pb.keyframe_insert(data_path="rotation_euler", frame=f)
    bpy.ops.object.mode_set(mode="OBJECT")

    export_glb([arm, diver_obj, tank_obj, fin_obj], idx, f"diver_{gender}_flutter", "diver", f"{gender.title()} Diver (Flutter Kick)")


# ---------------------------------------------------------------------------
# 003-005: 3 Dive Boats
# ---------------------------------------------------------------------------
def build_boats():
    specs = [
        (3, "boat_dive_cruiser", "Dive Cruiser Boat", (0.94, 0.95, 0.97, 1.0), 10.0, 3.6),
        (4, "boat_zodiac_rib", "Zodiac Dive RIB", (0.92, 0.35, 0.14, 1.0), 6.4, 2.5),
        (5, "boat_outrigger", "Tropical Outrigger Boat", (0.58, 0.38, 0.20, 1.0), 8.2, 2.2),
    ]
    for idx, slug, label, col, length, width in specs:
        reset_scene()
        mat = make_mat(slug, col, roughness=0.45)
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0)
        for v in bm.verts:
            v.co.x *= length
            v.co.y *= width * (0.35 if v.co.x > length * 0.25 else 1.0)
            v.co.z *= 1.4
        # Cabin box
        m_cab = Vector((0, 0, 0)).to_track_quat("Z", "Y").to_matrix().to_4x4()
        m_cab[0][3], m_cab[2][3] = -length * 0.12, 1.05
        bmesh.ops.create_cube(bm, size=1.6, matrix=m_cab)
        obj = finalize_mesh(slug, bm, mat)
        export_glb([obj], idx, slug, "boat", label)


# ---------------------------------------------------------------------------
# 006-020: 15 Terrain, Canyon, Fault Cliff & Underwater Cave Formations
# ---------------------------------------------------------------------------
def build_terrain_and_caves():
    terrain_defs = [
        (6, "canyon_wall_tall", "Grand Canyon Cliff Wall", (0.24, 0.30, 0.29, 1.0), "wall", 1.8),
        (7, "fault_cliff_stepped", "Steep Fault Drop-off Ledge", (0.20, 0.26, 0.28, 1.0), "wall", 2.4),
        (8, "cave_grotto_arch", "Limestone Sea Cave Arch", (0.22, 0.29, 0.27, 1.0), "cave", 1.4),
        (9, "cave_tunnel_deep", "Deep Reef Swim-Through Tunnel", (0.18, 0.24, 0.26, 1.0), "cave", 1.9),
        (10, "cave_overhang_ledge", "Porous Reef Overhang Cave", (0.26, 0.33, 0.30, 1.0), "cave", 1.2),
        (11, "basalt_column_cluster", "Silfra Basalt Fissure Columns", (0.14, 0.17, 0.20, 1.0), "pillar", 1.0),
        (12, "lava_pinnacle_green", "Green Island Lava Pinnacle", (0.20, 0.25, 0.24, 1.0), "pillar", 1.5),
        (13, "tetrapod_concrete", "Outlet Tetrapod Breakwater", (0.40, 0.43, 0.43, 1.0), "tetrapod", 1.0),
        (14, "bommie_limestone_lg", "Large Calcified Reef Bommie", (0.28, 0.36, 0.32, 1.0), "rock", 1.6),
        (15, "bommie_porous_sm", "Small Porous Coral Rock", (0.32, 0.38, 0.34, 1.0), "rock", 1.0),
        (16, "yonaguni_monolith", "Yonaguni Stepped Monolith", (0.29, 0.32, 0.35, 1.0), "step", 1.4),
        (17, "wreck_hull_rib", "Corroded Shipwreck Hull Rib", (0.34, 0.24, 0.18, 1.0), "cave", 0.9),
        (18, "sand_dune_rippled", "Rippled Coral Sand Mound", (0.86, 0.80, 0.67, 1.0), "dune", 1.0),
        (19, "thila_pinnacle", "Maldives Thila Reef Tower", (0.26, 0.35, 0.33, 1.0), "pillar", 1.8),
        (20, "abyss_statue_pedestal", "Submerged Sanctuary Pedestal", (0.28, 0.40, 0.36, 1.0), "step", 1.0),
    ]
    for idx, slug, label, col, kind, sc in terrain_defs:
        reset_scene()
        mat = make_mat(slug, col, roughness=0.88)
        bm = bmesh.new()
        if kind == "cave":
            rings = []
            for r in range(7):
                ty = (r / 6.0 - 0.5) * 6.5 * sc
                rv = []
                for a in range(10):
                    th = (a / 9.0) * math.pi
                    crag = noise.noise(Vector((math.cos(th) + idx, ty * 0.3, math.sin(th)))) * 0.9
                    rv.append(bm.verts.new((3.0 * sc * math.cos(th) + crag, ty, 3.2 * sc * math.sin(th) + abs(crag) * 0.5)))
                rings.append(rv)
            for r in range(6):
                for a in range(9):
                    bm.faces.new((rings[r][a], rings[r + 1][a], rings[r + 1][a + 1], rings[r][a + 1]))
            bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=1.1)
        elif kind == "tetrapod":
            bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.6)
            for d in [Vector((0, 0, 1)), Vector((0.94, 0, -0.33)), Vector((-0.47, 0.82, -0.33)), Vector((-0.47, -0.82, -0.33))]:
                m = d.to_track_quat("Z", "Y").to_matrix().to_4x4()
                m[0][3], m[1][3], m[2][3] = d.x * 1.0, d.y * 1.0, d.z * 1.0
                bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=8, radius1=0.45, radius2=0.30, depth=1.8, matrix=m)
        elif kind in ("wall", "pillar", "step"):
            bmesh.ops.create_icosphere(bm, subdivisions=2, radius=2.2 * sc)
            for v in bm.verts:
                v.co.z *= 1.8 if kind != "step" else 1.1
                v.co.x *= 1.8 if kind == "wall" else 0.9
                if kind == "step":
                    v.co.z = round(v.co.z * 1.5) / 1.5
                else:
                    v.co += v.normal * noise.noise(Vector((v.co.x * 0.4 + idx, v.co.y * 0.4, v.co.z * 0.4))) * 0.8
        else:
            bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1.5 * sc)
            for v in bm.verts:
                if kind == "dune":
                    v.co.z *= 0.28
                    v.co.z += 0.1 * math.sin(v.co.x * 3.0)
                else:
                    v.co += v.normal * noise.noise(Vector((v.co.x * 0.6 + idx, v.co.y * 0.6, v.co.z * 0.6))) * 0.5
        obj = finalize_mesh(slug, bm, mat)
        export_glb([obj], idx, slug, "terrain", label)


# ---------------------------------------------------------------------------
# 021-050: 30 Coral & Marine Flora Species
# ---------------------------------------------------------------------------
def build_corals_and_flora():
    palette = [
        ("staghorn_orange", "Acropora Staghorn (Orange)", (0.96, 0.42, 0.14, 1.0), "branch"),
        ("staghorn_blue", "Acropora Staghorn (Blue Tip)", (0.22, 0.65, 0.95, 1.0), "branch"),
        ("staghorn_lime", "Acropora Staghorn (Lime)", (0.58, 0.88, 0.22, 1.0), "branch"),
        ("staghorn_pink", "Pocillopora Bush (Pink)", (0.95, 0.36, 0.62, 1.0), "branch"),
        ("staghorn_gold", "Seriatopora Birdsnest (Gold)", (0.96, 0.78, 0.20, 1.0), "branch"),
        ("staghorn_purple", "Stylophora (Violet)", (0.68, 0.32, 0.90, 1.0), "branch"),
        ("elkhorn_amber", "Acropora Elkhorn (Amber)", (0.88, 0.56, 0.18, 1.0), "branch"),
        ("fire_coral", "Millepora Fire Coral", (0.92, 0.62, 0.12, 1.0), "branch"),
        ("plate_rose", "Montipora Rose Plate Coral", (0.92, 0.28, 0.54, 1.0), "plate"),
        ("plate_teal", "Acropora Table Coral (Teal)", (0.14, 0.78, 0.72, 1.0), "plate"),
        ("plate_emerald", "Turbinaria Cup Coral", (0.24, 0.76, 0.44, 1.0), "plate"),
        ("plate_rust", "Pachyseris Plate Coral", (0.76, 0.38, 0.22, 1.0), "plate"),
        ("plate_violet", "Echinopora Chalice Coral", (0.62, 0.28, 0.78, 1.0), "plate"),
        ("plate_cream", "Pavona Lettuce Coral", (0.88, 0.82, 0.54, 1.0), "plate"),
        ("brain_yellow", "Diploria Brain Coral", (0.92, 0.76, 0.18, 1.0), "dome"),
        ("brain_green", "Favites Honeycomb Coral", (0.28, 0.74, 0.42, 1.0), "dome"),
        ("porites_giant", "Porites Giant Mushroom Coral", (0.74, 0.62, 0.38, 1.0), "dome"),
        ("porites_blue", "Heliopora Blue Ridge Coral", (0.24, 0.48, 0.76, 1.0), "dome"),
        ("mushroom_coral", "Fungia Plate Mushroom", (0.86, 0.48, 0.28, 1.0), "dome"),
        ("seafan_crimson", "Gorgonian Sea Fan (Crimson)", (0.88, 0.18, 0.36, 1.0), "fan"),
        ("seafan_orange", "Melithaea Sea Fan (Orange)", (0.96, 0.48, 0.14, 1.0), "fan"),
        ("seafan_purple", "Subergorgia Sea Fan (Purple)", (0.66, 0.24, 0.84, 1.0), "fan"),
        ("whip_coral", "Cirrhipathes Whip Coral", (0.94, 0.84, 0.28, 1.0), "fan"),
        ("sponge_tube", "Aplysina Tube Sponge", (0.92, 0.76, 0.22, 1.0), "tube"),
        ("sponge_barrel", "Xestospongia Barrel Sponge", (0.68, 0.28, 0.42, 1.0), "tube"),
        ("sponge_azure", "Callyspongia Azure Vase Sponge", (0.22, 0.58, 0.94, 1.0), "tube"),
        ("anemone_bubble", "Entacmaea Bubble Anemone", (0.94, 0.42, 0.74, 1.0), "anemone"),
        ("anemone_mag", "Heteractis Magnificent Anemone", (0.62, 0.32, 0.88, 1.0), "anemone"),
        ("kelp_giant", "Macrocystis Giant Kelp", (0.18, 0.54, 0.28, 1.0), "kelp"),
        ("seagrass_meadow", "Thalassia Tropical Seagrass", (0.26, 0.68, 0.34, 1.0), "kelp"),
    ]
    for offset, (slug, label, col, shape) in enumerate(palette):
        idx = 21 + offset
        reset_scene()
        mat = make_mat(slug, col, roughness=0.62)
        bm = bmesh.new()
        if shape == "branch":
            for b in range(6):
                ang = (b / 6.0) * math.pi * 2 + (offset % 3) * 0.2
                tilt = Vector((math.cos(ang) * 0.55, math.sin(ang) * 0.55, 0.85)).normalized()
                m = tilt.to_track_quat("Z", "Y").to_matrix().to_4x4()
                m[0][3], m[1][3], m[2][3] = tilt.x * 0.45, tilt.y * 0.45, tilt.z * 0.45
                bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=7, radius1=0.13, radius2=0.04, depth=0.95, matrix=m)
        elif shape == "plate":
            for t in range(3):
                m = Vector((0, 0, 1)).to_track_quat("Z", "Y").to_matrix().to_4x4()
                m[0][3], m[2][3] = (t - 1) * 0.22, t * 0.24
                bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=12, radius1=0.72 - t * 0.14, radius2=0.78 - t * 0.14, depth=0.10, matrix=m)
        elif shape == "dome":
            bmesh.ops.create_icosphere(bm, subdivisions=2, radius=0.75)
            for v in bm.verts:
                v.co.z = max(-0.08, v.co.z * 0.72)
                v.co += v.normal * (math.sin(v.co.x * 9.0) * math.cos(v.co.y * 9.0) * 0.04)
        elif shape == "fan":
            for f in range(7):
                tilt = Vector(((f - 3) * 0.22, 0.0, 1.0)).normalized()
                m = tilt.to_track_quat("Z", "Y").to_matrix().to_4x4()
                m[0][3], m[2][3] = tilt.x * 0.55, tilt.z * 0.55
                bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=6, radius1=0.05, radius2=0.02, depth=1.15, matrix=m)
        elif shape == "tube":
            for t in range(3):
                m = Vector((0, 0, 1)).to_track_quat("Z", "Y").to_matrix().to_4x4()
                m[0][3], m[1][3], m[2][3] = (t - 1) * 0.24, (t % 2) * 0.15, 0.45
                bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=10, radius1=0.18, radius2=0.22, depth=0.9, matrix=m)
        elif shape == "anemone":
            for a in range(12):
                ang = (a / 12.0) * math.pi * 2
                tilt = Vector((math.cos(ang) * 0.45, math.sin(ang) * 0.45, 0.9)).normalized()
                m = tilt.to_track_quat("Z", "Y").to_matrix().to_4x4()
                m[0][3], m[1][3], m[2][3] = math.cos(ang) * 0.22, math.sin(ang) * 0.22, 0.3
                bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=6, radius1=0.06, radius2=0.03, depth=0.62, matrix=m)
        else:
            for k in range(5):
                ang = (k / 5.0) * math.pi * 2
                ox, oy = math.cos(ang) * 0.18, math.sin(ang) * 0.18
                vl, vr = [], []
                for s in range(5):
                    w = 0.11 * (1 - s * 0.15)
                    wv = math.sin(s + k) * 0.14
                    vl.append(bm.verts.new((ox + wv - w, oy, s * 0.42)))
                    vr.append(bm.verts.new((ox + wv + w, oy, s * 0.42)))
                for s in range(4):
                    bm.faces.new((vl[s], vr[s], vr[s + 1], vl[s + 1]))
        obj = finalize_mesh(slug, bm, mat)
        export_glb([obj], idx, slug, "coral_flora", label)


# ---------------------------------------------------------------------------
# 051-100: 50 Marine Fauna Species (Tropical, Cold-Water, Sharks, Rays, Turtles, Macro)
# ---------------------------------------------------------------------------
def build_marine_fauna():
    fauna = [
        # 24 Tropical / Subtropical Reef Fish
        ("fish_clownfish", "Ocellaris Clownfish", (0.98, 0.42, 0.08, 1.0), "fish", 0.35),
        ("fish_blue_chromis", "Blue-Green Chromis", (0.14, 0.72, 0.96, 1.0), "fish", 0.28),
        ("fish_butterfly", "Threadfin Butterflyfish", (0.98, 0.86, 0.22, 1.0), "disc", 0.42),
        ("fish_emperor_angel", "Emperor Angelfish", (0.12, 0.36, 0.88, 1.0), "disc", 0.55),
        ("fish_regal_tang", "Regal Blue Tang", (0.10, 0.42, 0.96, 1.0), "disc", 0.40),
        ("fish_moorish_idol", "Moorish Idol", (0.96, 0.88, 0.24, 1.0), "disc", 0.45),
        ("fish_lionfish", "Red Lionfish", (0.88, 0.22, 0.16, 1.0), "lion", 0.52),
        ("fish_anthias", "Lyretail Anthias", (0.98, 0.38, 0.28, 1.0), "fish", 0.26),
        ("fish_fusilier", "Yellowback Fusilier", (0.24, 0.58, 0.86, 1.0), "fish", 0.38),
        ("fish_bannerfish", "Schooling Bannerfish", (0.95, 0.95, 0.95, 1.0), "disc", 0.40),
        ("fish_parrotfish", "Bicolor Parrotfish", (0.16, 0.76, 0.62, 1.0), "fish", 0.68),
        ("fish_napoleon", "Napoleon Wrasse", (0.14, 0.56, 0.48, 1.0), "fish", 1.35),
        ("fish_giant_trevally", "Giant Trevally (GT)", (0.74, 0.80, 0.86, 1.0), "fish", 1.10),
        ("fish_barracuda", "Chevron Barracuda", (0.68, 0.76, 0.84, 1.0), "eel", 1.25),
        ("fish_jackfish", "Bigeye Jackfish", (0.82, 0.86, 0.90, 1.0), "fish", 0.62),
        ("fish_snapper_yellow", "Bluestripe Snapper", (0.96, 0.84, 0.18, 1.0), "fish", 0.45),
        ("fish_grouper", "Coral Grouper", (0.88, 0.24, 0.18, 1.0), "fish", 0.85),
        ("fish_trigger_clown", "Clown Triggerfish", (0.14, 0.16, 0.20, 1.0), "disc", 0.48),
        ("fish_boxfish", "Yellow Boxfish", (0.98, 0.82, 0.14, 1.0), "disc", 0.35),
        ("fish_puffer", "Porcupine Pufferfish", (0.78, 0.68, 0.46, 1.0), "disc", 0.48),
        ("fish_batfish", "Longfin Batfish", (0.64, 0.68, 0.72, 1.0), "disc", 0.65),
        ("fish_cardinal", "Pajama Cardinalfish", (0.86, 0.42, 0.32, 1.0), "fish", 0.25),
        ("fish_sweetlips", "Oriental Sweetlips", (0.94, 0.86, 0.36, 1.0), "fish", 0.58),
        ("fish_mandarin", "Mandarinfish", (0.18, 0.78, 0.88, 1.0), "fish", 0.24),
        # 6 Temperate / Cold-Water Fish
        ("fish_garibaldi", "Garibaldi Damselfish", (0.98, 0.44, 0.08, 1.0), "disc", 0.42),
        ("fish_kelp_bass", "Monterey Kelp Bass", (0.34, 0.46, 0.28, 1.0), "fish", 0.58),
        ("fish_black_rockfish", "Black Rockfish", (0.28, 0.32, 0.36, 1.0), "fish", 0.52),
        ("fish_arctic_char", "Arctic Fjord Char", (0.42, 0.56, 0.64, 1.0), "fish", 0.60),
        ("fish_atlantic_cod", "Cold-Water Cod", (0.52, 0.54, 0.46, 1.0), "fish", 0.82),
        ("fish_herring_silver", "Nordic Silver Herring", (0.78, 0.84, 0.90, 1.0), "fish", 0.34),
        # 5 Sharks
        ("shark_hammerhead", "Scalloped Hammerhead Shark", (0.46, 0.54, 0.62, 1.0), "shark", 2.8),
        ("shark_gray_reef", "Gray Reef Shark", (0.48, 0.54, 0.58, 1.0), "shark", 2.1),
        ("shark_whale", "Whale Shark", (0.22, 0.36, 0.52, 1.0), "shark", 5.5),
        ("shark_nurse", "Tawny Nurse Shark", (0.62, 0.52, 0.38, 1.0), "shark", 2.4),
        ("shark_houndshark", "Tateyama Banded Houndshark", (0.44, 0.42, 0.36, 1.0), "shark", 1.7),
        # 4 Rays
        ("ray_manta", "Oceanic Manta Ray", (0.10, 0.14, 0.22, 1.0), "ray", 3.4),
        ("ray_eagle", "Spotted Eagle Ray", (0.16, 0.24, 0.38, 1.0), "ray", 2.0),
        ("ray_bluespotted", "Bluespotted Ribbontail Ray", (0.72, 0.58, 0.26, 1.0), "ray", 1.1),
        ("ray_stingray", "Short-tail Stingray", (0.32, 0.36, 0.40, 1.0), "ray", 1.8),
        # 3 Sea Turtles
        ("turtle_green", "Green Sea Turtle", (0.28, 0.44, 0.16, 1.0), "turtle", 1.3),
        ("turtle_hawksbill", "Hawksbill Sea Turtle", (0.58, 0.36, 0.14, 1.0), "turtle", 1.1),
        ("turtle_loggerhead", "Loggerhead Sea Turtle", (0.52, 0.38, 0.24, 1.0), "turtle", 1.4),
        # 4 Cephalopods / Eels / Seahorse
        ("eel_giant_moray", "Giant Moray Eel", (0.36, 0.42, 0.22, 1.0), "eel", 1.6),
        ("eel_garden", "Spotted Garden Eel", (0.78, 0.74, 0.64, 1.0), "eel", 0.55),
        ("ceph_octopus", "Reef Octopus", (0.68, 0.32, 0.24, 1.0), "jelly", 0.75),
        ("seahorse_pygmy", "Bargibanti Pygmy Seahorse", (0.94, 0.36, 0.58, 1.0), "disc", 0.18),
        # 4 Macro / Pelagic Invertebrates
        ("jelly_moon", "Moon Jellyfish", (0.62, 0.86, 0.98, 1.0), "jelly", 0.52),
        ("nudi_pikachu", "Pikachu Nudibranch", (0.98, 0.82, 0.12, 1.0), "fish", 0.20),
        ("clam_giant", "Tridacna Giant Clam", (0.18, 0.56, 0.88, 1.0), "disc", 0.85),
        ("lobster_spiny", "Spiny Reef Lobster", (0.78, 0.26, 0.18, 1.0), "fish", 0.55),
    ]
    for offset, (slug, label, col, shape, size) in enumerate(fauna):
        idx = 51 + offset
        reset_scene()
        mat = make_mat(slug, col, roughness=0.40, emission=0.18 if "jelly" in slug or "nudi" in slug else 0.0)
        bm = bmesh.new()
        if shape in ("fish", "disc", "lion"):
            bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=8, radius=size * 0.42)
            for v in bm.verts:
                v.co.x *= 1.75 if shape == "fish" else 1.25
                v.co.y *= 0.36
                v.co.z *= 0.72 if shape == "fish" else 1.08
                if v.co.x < -size * 0.35:
                    v.co.z *= 1.4
                    v.co.y *= 0.2
        elif shape == "shark":
            bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=10, radius=size * 0.35)
            for v in bm.verts:
                v.co.x *= 2.4
                v.co.y *= 0.48
                v.co.z *= 0.52
            if "hammerhead" in slug:
                m_h = Vector((0, 1, 0)).to_track_quat("Z", "Y").to_matrix().to_4x4()
                m_h[0][3] = size * 0.65
                bmesh.ops.create_cube(bm, size=1.0, matrix=m_h)
                for v in bm.verts:
                    if v.co.x > size * 0.52:
                        v.co.y *= 0.95
                        v.co.z *= 0.16
            # Dorsal fin
            m_d = Vector((0, 0, 1)).to_track_quat("Z", "Y").to_matrix().to_4x4()
            m_d[2][3] = size * 0.28
            bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=4, radius1=size * 0.18, radius2=0.02, depth=size * 0.42, matrix=m_d)
        elif shape == "ray":
            bmesh.ops.create_grid(bm, x_segments=10, y_segments=10, size=size * 0.5)
            for v in bm.verts:
                nx = v.co.x / (size * 0.5)
                ny = v.co.y / (size * 0.5)
                span = max(0.05, 1.0 - abs(nx))
                if abs(ny) > span * 1.1:
                    v.co.y = math.copysign(span * 1.1, ny)
                v.co.z = (1.0 - abs(ny)) * size * 0.08
        elif shape == "turtle":
            bmesh.ops.create_icosphere(bm, subdivisions=2, radius=size * 0.48)
            for v in bm.verts:
                v.co.x *= 1.3
                v.co.y *= 0.9
                v.co.z *= 0.38
            m_hd = Vector((1, 0, 0)).to_track_quat("Z", "Y").to_matrix().to_4x4()
            m_hd[0][3] = size * 0.68
            bmesh.ops.create_icosphere(bm, subdivisions=1, radius=size * 0.14, matrix=m_hd)
        elif shape == "eel":
            for seg in range(7):
                m_s = Vector((1, 0, 0)).to_track_quat("Z", "Y").to_matrix().to_4x4()
                m_s[0][3] = (seg - 3) * size * 0.22
                m_s[1][3] = math.sin(seg * 0.9) * size * 0.08
                bmesh.ops.create_icosphere(bm, subdivisions=1, radius=size * 0.09, matrix=m_s)
        else:
            bmesh.ops.create_icosphere(bm, subdivisions=2, radius=size * 0.45)
            for v in bm.verts:
                if v.co.z < 0:
                    v.co.z *= 0.2
        obj = finalize_mesh(slug, bm, mat)
        export_glb([obj], idx, slug, "fauna", label)


def main():
    build_diver(1, "male")
    build_diver(2, "female")
    build_boats()
    build_terrain_and_caves()
    build_corals_and_flora()
    build_marine_fauna()

    manifest_path = os.path.join(CATALOG_DIR, "catalog.json")
    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(MANIFEST, f, indent=2, ensure_ascii=False)
    print(f"[Catalog] Generated {len(MANIFEST)} GLB assets -> {manifest_path}")


if __name__ == "__main__":
    main()
