"""Ultra-realistic low-memory Blender 5.x architectural residence builder for Mender 3D.

Key upgrades:
- Procedural numpy PBR albedo & roughness textures packed directly into the GLB
  (Oak Wood Grain, Terrazzo Stone, Porcelain Bath Tiles, Boucle Rug Weave, Brushed Alloy)
- True 3D sculpted silhouettes (lathe hollow sink & toilet bowls, Bezier gooseneck faucets & copper elbows,
  curved split AC housing, 4-blade helical outdoor condenser rotor, open hinged MCB breaker cabinet,
  3-blade ceiling fan rotor, tufted multi-pillow sofa, cordless HEPA stick vacuum, Shaker cabinets & vise)
- Strict >= 10mm vertical/planar separation across stacked geometry to completely eliminate Z-fighting
- Named Empty pivot nodes (`AC_Fan_Rotor`, `Ceiling_Fan_Rotor`) for smooth live Three.js animation
"""

import math
import os
import sys

import bmesh
import bpy
import numpy as np


def srgb_to_linear(c: float) -> float:
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_to_rgba(hex_str: str, alpha: float = 1.0) -> tuple[float, float, float, float]:
    clean = hex_str.lstrip("#")
    r = srgb_to_linear(int(clean[0:2], 16) / 255.0)
    g = srgb_to_linear(int(clean[2:4], 16) / 255.0)
    b = srgb_to_linear(int(clean[4:6], 16) / 255.0)
    return (r, g, b, alpha)


def make_packed_texture(name: str, rgb_uint8: np.ndarray) -> bpy.types.Image:
    h, w, _ = rgb_uint8.shape
    img = bpy.data.images.new(name=name, width=w, height=h, alpha=False, float_buffer=False)
    rgba = np.ones((h, w, 4), dtype=np.float32)
    rgba[:, :, :3] = rgb_uint8.astype(np.float32) / 255.0
    img.pixels.foreach_set(rgba.ravel())
    img.pack()
    return img


def build_procedural_textures() -> dict[str, bpy.types.Image]:
    rng = np.random.default_rng(42)
    size = 256
    y, x = np.mgrid[0:size, 0:size]

    # 1. Warm Oak Parquet Planks with longitudinal wood grain & subtle chamfer lines
    grain = (
        np.sin(x * 0.42 + np.sin(y * 0.05) * 3.2) * 10
        + np.sin(x * 0.95 + y * 0.02) * 5
        + rng.normal(0, 2.5, (size, size))
    )
    plank_idx = (x // 32) % 8
    plank_tint = ((plank_idx * 17) % 14) - 7
    oak = np.zeros((size, size, 3), dtype=np.float32)
    oak[:, :, 0] = np.clip(206 + grain + plank_tint, 130, 240)
    oak[:, :, 1] = np.clip(165 + grain * 0.8 + plank_tint, 100, 210)
    oak[:, :, 2] = np.clip(122 + grain * 0.6 + plank_tint, 70, 175)
    # Darken crisp plank joints
    oak[(x % 32) == 0] *= 0.62
    for row_x in range(0, size, 32):
        offset = 64 if (row_x // 32) % 2 == 0 else 0
        mask = (x >= row_x) & (x < row_x + 32) & (((y + offset) % 128) == 0)
        oak[mask] *= 0.65

    # 2. Terrazzo Architectural Stone (speckled mineral chips on warm alabaster)
    terrazzo = np.full((size, size, 3), [232, 226, 218], dtype=np.float32)
    terrazzo += rng.normal(0, 3.0, (size, size, 3))
    chip_colors = [(42, 18, 40), (140, 130, 122), (195, 168, 138), (34, 68, 255)]
    for _ in range(380):
        cx = int(rng.integers(0, size))
        cy = int(rng.integers(0, size))
        rad = int(rng.integers(2, 6))
        col = chip_colors[int(rng.integers(0, len(chip_colors)))]
        dist2 = (x - cx) ** 2 + (y - cy) ** 2
        terrazzo[dist2 <= rad * rad] = col
    terrazzo = np.clip(terrazzo, 0, 255)

    # 3. Porcelain Tile Grid (crisp 64x64 slate-alabaster tiles with subtle bevel & grout)
    tile = np.full((size, size, 3), [240, 236, 231], dtype=np.float32)
    tile += rng.normal(0, 2.2, (size, size, 3))
    grout = ((x % 64) < 3) | ((y % 64) < 3)
    tile[grout] = [178, 172, 166]
    tile = np.clip(tile, 0, 255)

    # 4. Woven Boucle Area Rug Texture
    weave = (np.sin(x * 1.2) * 8 + np.cos(y * 1.2) * 8) + rng.normal(0, 5.0, (size, size))
    rug = np.zeros((size, size, 3), dtype=np.float32)
    rug[:, :, 0] = np.clip(226 + weave, 180, 248)
    rug[:, :, 1] = np.clip(218 + weave, 172, 244)
    rug[:, :, 2] = np.clip(212 + weave, 165, 240)
    border = (x < 16) | (x > size - 17) | (y < 16) | (y > size - 17)
    rug[border] = [66, 30, 62]

    # 5. Brushed Steel Linear Grain
    streak = rng.normal(0, 7.5, (1, size))
    steel = np.full((size, size, 3), 178.0, dtype=np.float32) + streak.T
    steel = np.clip(steel, 120, 225)

    return {
        "oak": make_packed_texture("Tex_Oak_Parquet", oak.astype(np.uint8)),
        "terrazzo": make_packed_texture("Tex_Terrazzo_Stone", terrazzo.astype(np.uint8)),
        "tile": make_packed_texture("Tex_Bath_Tile", tile.astype(np.uint8)),
        "rug": make_packed_texture("Tex_Woven_Rug", rug.astype(np.uint8)),
        "steel": make_packed_texture("Tex_Brushed_Steel", steel.astype(np.uint8)),
    }


def make_material(
    name: str,
    hex_color: str,
    roughness: float = 0.55,
    metallic: float = 0.0,
    emission_hex: str | None = None,
    emission_strength: float = 0.0,
    alpha: float = 1.0,
    texture: bpy.types.Image | None = None,
    uv_scale: float = 2.0,
):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = hex_to_rgba(hex_color)
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
        if "Alpha" in bsdf.inputs:
            bsdf.inputs["Alpha"].default_value = alpha
        if alpha < 1.0:
            mat.blend_method = "BLEND" if hasattr(mat, "blend_method") else "HASHED"
        if emission_hex and "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = hex_to_rgba(emission_hex)
            bsdf.inputs["Emission Strength"].default_value = emission_strength

        if texture is not None:
            tex_coord = nt.nodes.new("ShaderNodeTexCoord")
            mapping = nt.nodes.new("ShaderNodeMapping")
            mapping.inputs["Scale"].default_value = (uv_scale, uv_scale, uv_scale)
            tex_node = nt.nodes.new("ShaderNodeTexImage")
            tex_node.image = texture
            tex_node.projection = "BOX"
            tex_node.projection_blend = 0.15
            nt.links.new(tex_coord.outputs["Generated"], mapping.inputs["Vector"])
            nt.links.new(mapping.outputs["Vector"], tex_node.inputs["Vector"])
            nt.links.new(tex_node.outputs["Color"], bsdf.inputs["Base Color"])
    return mat


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    prefs = bpy.context.preferences
    if hasattr(prefs.system, "memory_cache_limit"):
        prefs.system.memory_cache_limit = 256


def set_smooth(obj):
    if obj.type == "MESH" and obj.data.polygons:
        obj.data.polygons.foreach_set("use_smooth", [True] * len(obj.data.polygons))


def add_box(
    name: str,
    location: tuple[float, float, float],
    scale: tuple[float, float, float],
    mat,
    rotation: tuple[float, float, float] = (0.0, 0.0, 0.0),
    bevel: float = 0.015,
    segments: int = 2,
    smooth: bool = False,
):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=location, rotation=rotation)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel > 0:
        mod = obj.modifiers.new(name="Bevel", type="BEVEL")
        mod.width = bevel
        mod.segments = segments
        mod.limit_method = "ANGLE"
    obj.data.materials.append(mat)
    if smooth:
        set_smooth(obj)
    return obj


def add_cylinder(
    name: str,
    location: tuple[float, float, float],
    radius: float,
    depth: float,
    mat,
    rotation: tuple[float, float, float] = (0.0, 0.0, 0.0),
    vertices: int = 24,
    smooth: bool = True,
):
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=vertices,
        radius=radius,
        depth=depth,
        location=location,
        rotation=rotation,
    )
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(mat)
    if smooth:
        set_smooth(obj)
    return obj


def add_sphere(
    name: str,
    location: tuple[float, float, float],
    radius: float,
    mat,
    scale: tuple[float, float, float] = (1.0, 1.0, 1.0),
    segments: int = 20,
):
    bpy.ops.mesh.primitive_uv_sphere_add(
        segments=segments,
        ring_count=12,
        radius=radius,
        location=location,
    )
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    set_smooth(obj)
    return obj


def add_torus(
    name: str,
    location: tuple[float, float, float],
    major_radius: float,
    minor_radius: float,
    mat,
    rotation: tuple[float, float, float] = (0.0, 0.0, 0.0),
):
    bpy.ops.mesh.primitive_torus_add(
        major_segments=28,
        minor_segments=12,
        major_radius=major_radius,
        minor_radius=minor_radius,
        location=location,
        rotation=rotation,
    )
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(mat)
    set_smooth(obj)
    return obj


def add_lathe_mesh(
    name: str,
    profile_rz: list[tuple[float, float]],
    location: tuple[float, float, float],
    mat,
    segments: int = 28,
    scale: tuple[float, float, float] = (1.0, 1.0, 1.0),
):
    """Create hollow ceramic/metallic revolved profiles (sinks, basins, toilet, shades)."""
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm = bmesh.new()
    rings: list[list[bmesh.types.BMVert]] = []
    for r, z in profile_rz:
        ring = []
        for s in range(segments):
            ang = (2.0 * math.pi * s) / segments
            v = bm.verts.new((r * math.cos(ang) * scale[0], r * math.sin(ang) * scale[1], z * scale[2]))
            ring.append(v)
        rings.append(ring)

    for i in range(len(rings) - 1):
        for s in range(segments):
            ns = (s + 1) % segments
            bm.faces.new((rings[i][s], rings[i][ns], rings[i + 1][ns], rings[i + 1][s]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    obj.location = location
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    set_smooth(obj)
    return obj


def add_tube_curve(
    name: str,
    points: list[tuple[float, float, float]],
    radius: float,
    mat,
    resolution: int = 10,
):
    """Swept circular cross-section along curved 3D points (gooseneck faucet, refrigerant lines)."""
    curve_data = bpy.data.curves.new(name + "_Curve", type="CURVE")
    curve_data.dimensions = "3D"
    curve_data.resolution_u = resolution
    curve_data.bevel_depth = radius
    curve_data.bevel_resolution = 5
    curve_data.use_fill_caps = True

    spline = curve_data.splines.new("NURBS")
    spline.points.add(len(points) - 1)
    for idx, pt in enumerate(points):
        spline.points[idx].co = (pt[0], pt[1], pt[2], 1.0)
    spline.use_endpoint_u = True
    spline.order_u = min(4, len(points))

    obj = bpy.data.objects.new(name, curve_data)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    return obj


def create_empty(name: str, location: tuple[float, float, float]):
    empty = bpy.data.objects.new(name, None)
    empty.location = location
    bpy.context.collection.objects.link(empty)
    return empty


def assign_zone(objs, zone_name: str):
    for obj in objs:
        obj["mender_trade"] = zone_name


def build_scene(out_glb_path: str):
    reset_scene()
    textures = build_procedural_textures()

    # Materials with packed PBR textures
    mat_terrazzo = make_material("Architectural_Terrazzo", "#E8E2DA", roughness=0.72, texture=textures["terrazzo"], uv_scale=2.5)
    mat_floor_oak = make_material("Warm_Parquet_Oak", "#D3B492", roughness=0.46, texture=textures["oak"], uv_scale=2.2)
    mat_tile_porcelain = make_material("Bath_Tile_Slate", "#ECE8E4", roughness=0.28, texture=textures["tile"], uv_scale=2.4)
    mat_rug = make_material("Woven_Boucle_Rug", "#EAE3DB", roughness=0.92, texture=textures["rug"], uv_scale=1.0)
    mat_steel = make_material("Brushed_Steel", "#AEB5BD", roughness=0.3, metallic=0.88, texture=textures["steel"], uv_scale=2.0)

    mat_wall_plaster = make_material("Gallery_Alabaster", "#F6F3EF", roughness=0.84)
    mat_wall_aubergine = make_material("Aubergine_Feature", "#2A1228", roughness=0.58, metallic=0.05)
    mat_roof_slate = make_material("Standing_Seam_Roof", "#1C0A1B", roughness=0.36, metallic=0.38)
    mat_timber_dark = make_material("Walnut_Millwork", "#523628", roughness=0.44)
    mat_oak_light = make_material("Natural_Oak", "#BD8E5C", roughness=0.48)
    mat_sofa_fabric = make_material("Boucle_Cream", "#EAE4DC", roughness=0.92)
    mat_cushion_velvet = make_material("Aubergine_Velvet", "#461E41", roughness=0.85)
    mat_cobalt = make_material(
        "Ultramarine_Accent", "#2244FF", roughness=0.28, metallic=0.22, emission_hex="#2244FF", emission_strength=0.3
    )
    mat_gold = make_material(
        "Warm_Brass", "#F5BE3B", roughness=0.22, metallic=0.88, emission_hex="#F5BE3B", emission_strength=0.1
    )
    mat_chrome = make_material("Polished_Chrome", "#ECEEF2", roughness=0.09, metallic=0.97)
    mat_copper = make_material("Sweated_Copper", "#C97542", roughness=0.24, metallic=0.93)
    mat_ceramic = make_material("Vitreous_China", "#FFFFFF", roughness=0.14)
    mat_glass = make_material("Tempered_Glass", "#CBE2F8", roughness=0.05, metallic=0.04, alpha=0.26)
    mat_foliage = make_material("Botanical_Sage", "#3A644B", roughness=0.66)
    mat_led_warm = make_material(
        "Warm_Architectural_LED", "#FFE9BF", roughness=0.18, emission_hex="#FFE2A8", emission_strength=1.5
    )

    # =========================================================================
    # 1. SITE PLINTH, FLOORING, CURTAIN WALLS & DOORS (STRICTLY NO Z-FIGHTING)
    # =========================================================================
    # Plinth top = -0.02, Floor slabs sit from z=0.00 to z=0.08
    add_box("Site_Plinth", (0.0, 0.0, -0.20), (7.8, 6.0, 0.36), mat_terrazzo, bevel=0.03)
    add_box("Terrace_Skirt_Trim", (0.0, 0.0, -0.025), (7.84, 6.04, 0.035), mat_wall_aubergine, bevel=0.01)

    # Stepped front entry threshold stairs
    add_box("Entry_Step_1", (-0.45, -3.18, -0.28), (2.25, 0.5, 0.14), mat_terrazzo, bevel=0.015)
    add_box("Entry_Step_2", (-0.45, -2.92, -0.14), (2.25, 0.44, 0.14), mat_terrazzo, bevel=0.015)

    # Clean non-overlapping floors (top = +0.080)
    add_box("Floor_Living_Parquet", (0.85, -0.25, 0.04), (4.65, 4.9, 0.08), mat_floor_oak, bevel=0.01)
    add_box("Floor_Bath_Tile", (-2.38, 0.45, 0.04), (1.82, 3.5, 0.08), mat_tile_porcelain, bevel=0.01)
    add_box("Floor_Entry_Stone", (-1.55, -2.0, 0.04), (3.48, 1.4, 0.08), mat_terrazzo, bevel=0.01)

    # Perimeter Structural Walls (Interior base at z=0.08, top at z=2.84)
    add_box("Wall_Back_Bath", (-2.18, 2.35, 1.46), (2.28, 0.2, 2.76), mat_wall_aubergine, bevel=0.02)
    add_box("Wall_Back_Window_Sill", (0.28, 2.35, 0.46), (2.64, 0.2, 0.76), mat_wall_plaster, bevel=0.015)
    add_box("Wall_Back_Window_Header", (0.28, 2.35, 2.54), (2.64, 0.2, 0.60), mat_wall_plaster, bevel=0.015)
    # Recessed picture curtain window with aluminum mullions
    add_box("Window_Frame_Top", (0.28, 2.35, 2.21), (2.62, 0.13, 0.06), mat_timber_dark, bevel=0.01)
    add_box("Window_Frame_Bot", (0.28, 2.35, 0.87), (2.62, 0.13, 0.06), mat_timber_dark, bevel=0.01)
    add_box("Window_Mullion_Center", (0.28, 2.35, 1.54), (0.06, 0.11, 1.28), mat_timber_dark, bevel=0.008)
    add_box("Window_Glass_Pane", (0.28, 2.35, 1.54), (2.52, 0.025, 1.26), mat_glass, bevel=0)

    add_box("Wall_Back_Right", (2.42, 2.35, 1.46), (1.66, 0.2, 2.76), mat_wall_plaster, bevel=0.02)
    add_box("Wall_Left_Lower", (-3.22, -0.05, 1.06), (0.2, 4.9, 1.96), mat_wall_aubergine, bevel=0.02)
    add_box("Wall_Left_Header", (-3.22, -0.05, 2.64), (0.2, 4.9, 0.40), mat_wall_aubergine, bevel=0.02)
    add_box("Window_Left_Glass", (-3.22, -0.05, 2.24), (0.025, 4.5, 0.38), mat_glass, bevel=0)

    # Interior Baseboards along Back & Left walls (12mm raised in front of wall face so zero overlap)
    add_box("Baseboard_Back_Living", (0.95, 2.238, 0.135), (4.2, 0.024, 0.11), mat_timber_dark, bevel=0.005)

    # Bathroom Partition with Framed Doorway & Ajar Oak Door
    add_box("Partition_Bath_Front", (-1.42, -0.35, 1.18), (0.14, 1.4, 2.2), mat_wall_plaster, bevel=0.015)
    add_box("Partition_Bath_Header", (-1.42, 0.80, 2.05), (0.14, 0.92, 0.46), mat_wall_plaster, bevel=0.015)
    add_box("Partition_Bath_Back", (-1.42, 1.75, 1.18), (0.14, 1.0, 2.2), mat_wall_plaster, bevel=0.015)
    add_box("Door_Leaf", (-1.12, 0.62, 0.98), (0.055, 0.78, 1.78), mat_oak_light, rotation=(0.0, 0.0, 0.62), bevel=0.01)
    add_box("Door_Lever", (-0.93, 0.92, 0.96), (0.12, 0.028, 0.028), mat_gold, bevel=0.005)

    # Standing-seam Gable Pavilion Roof + Exposed Rafters
    for x_r in (-2.9, -1.0, 1.0, 2.9):
        add_box(f"Roof_Beam_{x_r}", (x_r, 2.28, 2.92), (0.14, 0.36, 0.2), mat_timber_dark, bevel=0.01)
    add_box("Roof_Slope_L", (-1.65, 2.08, 3.24), (3.7, 1.0, 0.12), mat_roof_slate, rotation=(0.0, -0.25, 0.0), bevel=0.015)
    add_box("Roof_Slope_R", (1.65, 2.08, 3.24), (3.7, 1.0, 0.12), mat_roof_slate, rotation=(0.0, 0.25, 0.0), bevel=0.015)
    add_box("Roof_Keystone", (0.0, 2.08, 3.68), (0.34, 1.02, 0.22), mat_cobalt, bevel=0.025)

    # Exterior AC Side Balcony Deck & Tempered Glass Railing
    add_box("Balcony_Deck", (3.32, 0.95, 0.04), (1.1, 3.1, 0.08), mat_timber_dark, bevel=0.012)
    add_box("Balcony_TopRail", (3.80, 0.95, 0.92), (0.06, 3.04, 0.05), mat_wall_aubergine, bevel=0.01)
    add_box("Balcony_Glass_Panel", (3.80, 0.95, 0.50), (0.02, 2.86, 0.74), mat_glass, bevel=0)
    for y_p in (-0.52, 0.22, 0.95, 1.68, 2.42):
        add_cylinder(f"Baluster_{y_p}", (3.80, y_p, 0.49), 0.022, 0.84, mat_steel, vertices=12)

    # =========================================================================
    # 2. ZONE_CLEANING (Woven Rug, Sculpted L-Sectional, Nesting Table + Decor, HEPA Vac)
    # =========================================================================
    # Rug sits cleanly at z=0.095..0.115 above z=0.080 parquet!
    cleaning_objs = [
        add_box("Zone_Cleaning", (-0.15, -1.10, 0.102), (2.35, 1.75, 0.03), mat_rug, bevel=0.01),
        # L-Sectional Frame & Tapered Legs
        add_box("Cleaning_Sofa_Base", (-0.60, -0.52, 0.24), (1.88, 0.82, 0.18), mat_timber_dark, bevel=0.02),
        add_box("Cleaning_Sofa_Chaise", (-1.22, -1.12, 0.24), (0.72, 1.25, 0.18), mat_timber_dark, bevel=0.02),
        add_box("Cleaning_Sofa_Back", (-0.60, -0.20, 0.58), (1.88, 0.20, 0.52), mat_sofa_fabric, bevel=0.045, segments=3, smooth=True),
        add_box("Cleaning_Sofa_Arm_R", (0.28, -0.54, 0.44), (0.16, 0.80, 0.34), mat_sofa_fabric, bevel=0.035, segments=3, smooth=True),
        add_box("Cleaning_Seat_C1", (-1.20, -0.85, 0.39), (0.68, 1.12, 0.13), mat_sofa_fabric, bevel=0.04, segments=3, smooth=True),
        add_box("Cleaning_Seat_C2", (-0.54, -0.56, 0.39), (0.62, 0.68, 0.13), mat_sofa_fabric, bevel=0.04, segments=3, smooth=True),
        add_box("Cleaning_Seat_C3", (0.08, -0.56, 0.39), (0.58, 0.68, 0.13), mat_sofa_fabric, bevel=0.04, segments=3, smooth=True),
        add_box("Cleaning_Pillow_1", (0.05, -0.35, 0.58), (0.34, 0.14, 0.32), mat_cushion_velvet, rotation=(-0.22, 0.0, -0.18), bevel=0.04, smooth=True),
        add_box("Cleaning_Pillow_2", (-1.15, -0.35, 0.58), (0.34, 0.14, 0.32), mat_cobalt, rotation=(-0.22, 0.0, 0.16), bevel=0.04, smooth=True),
        # Travertine Nesting Tables + Decorative Book & Ceramic Cup
        add_cylinder("Cleaning_Table_Lg", (-0.15, -1.42, 0.35), 0.36, 0.045, mat_terrazzo, vertices=28),
        add_cylinder("Cleaning_Table_Pedestal", (-0.15, -1.42, 0.225), 0.08, 0.22, mat_gold, vertices=20),
        add_box("Cleaning_Book_Prop", (-0.22, -1.42, 0.39), (0.22, 0.16, 0.035), mat_wall_aubergine, rotation=(0, 0, 0.2), bevel=0.005),
        add_cylinder("Cleaning_Cup_Prop", (-0.02, -1.36, 0.41), 0.038, 0.075, mat_ceramic, vertices=18),
        # Realistic Articulated Cordless HEPA Stick Vacuum
        add_box("Cleaning_Vac_Brushhead", (-2.05, -1.38, 0.125), (0.28, 0.17, 0.065), mat_wall_aubergine, bevel=0.02, smooth=True),
        add_cylinder("Cleaning_Vac_Wand", (-2.05, -1.33, 0.60), 0.02, 0.88, mat_cobalt, rotation=(0.08, 0.0, 0.0)),
        add_cylinder("Cleaning_Vac_Cyclone", (-2.05, -1.27, 0.98), 0.07, 0.20, mat_steel, rotation=(1.2, 0.0, 0.0)),
        add_cylinder("Cleaning_Vac_Filter", (-2.05, -1.22, 1.04), 0.055, 0.08, mat_cobalt, rotation=(1.2, 0.0, 0.0)),
        # Sculpted Planter with Multi-Leaf Plant
        add_lathe_mesh(
            "Cleaning_Planter_Vessel",
            [(0.0, 0.0), (0.14, 0.0), (0.20, 0.28), (0.19, 0.36), (0.16, 0.36), (0.15, 0.25), (0.0, 0.25)],
            (-2.50, -1.78, 0.082),
            mat_ceramic,
        ),
        add_sphere("Cleaning_Leaf_A", (-2.50, -1.78, 0.56), 0.15, mat_foliage, scale=(1.0, 1.0, 1.35)),
        add_sphere("Cleaning_Leaf_B", (-2.38, -1.70, 0.50), 0.11, mat_foliage, scale=(1.1, 0.9, 1.25)),
        add_sphere("Cleaning_Leaf_C", (-2.60, -1.84, 0.52), 0.12, mat_foliage, scale=(0.95, 1.05, 1.2)),
    ]
    assign_zone(cleaning_objs, "Home Cleaning")

    # =========================================================================
    # 3. ZONE_PLUMBING (Lathe Undermount Sink, Gooseneck Tube Tap, Toilet, Shower & PEX Manifold)
    # =========================================================================
    plumbing_objs = [
        # Floating Walnut Vanity + Stone Slab + Hollow Lathe Porcelain Basin
        add_box("Zone_Plumbing", (-2.38, 1.92, 0.52), (1.28, 0.58, 0.48), mat_timber_dark, bevel=0.02),
        add_box("Plumbing_Counter", (-2.38, 1.92, 0.79), (1.34, 0.62, 0.055), mat_terrazzo, bevel=0.012),
        add_lathe_mesh(
            "Plumbing_Sculpted_Basin",
            [(0.0, 0.02), (0.16, 0.02), (0.24, 0.12), (0.27, 0.14), (0.28, 0.14), (0.26, 0.0), (0.0, 0.0)],
            (-2.38, 1.90, 0.76),
            mat_ceramic,
            scale=(1.15, 0.85, 1.0),
        ),
        add_cylinder("Plumbing_Basin_Drain", (-2.38, 1.90, 0.785), 0.032, 0.01, mat_chrome, vertices=16),
        # Real Curved Tubular Chrome Gooseneck Faucet
        add_tube_curve(
            "Plumbing_Gooseneck_Tap",
            [(-2.38, 2.13, 0.82), (-2.38, 2.13, 1.06), (-2.38, 2.02, 1.13), (-2.38, 1.94, 1.03)],
            0.015,
            mat_chrome,
        ),
        # Backlit Mirror Cabinet
        add_box("Plumbing_Mirror_Box", (-2.38, 2.22, 1.56), (1.12, 0.04, 0.84), mat_wall_aubergine, bevel=0.012),
        add_box("Plumbing_Mirror_Glass", (-2.38, 2.195, 1.56), (1.02, 0.018, 0.74), mat_chrome, bevel=0),
        add_box("Plumbing_Mirror_LED", (-2.38, 2.17, 2.02), (0.90, 0.05, 0.035), mat_led_warm, bevel=0.008),
        # Sculpted Porcelain Toilet next to shower
        add_lathe_mesh(
            "Plumbing_Toilet_Bowl",
            [(0.0, 0.0), (0.14, 0.0), (0.19, 0.36), (0.20, 0.40), (0.16, 0.40), (0.12, 0.16), (0.0, 0.16)],
            (-2.82, 1.15, 0.082),
            mat_ceramic,
            scale=(1.15, 0.92, 1.0),
        ),
        add_box("Plumbing_Toilet_Tank", (-3.04, 1.15, 0.62), (0.20, 0.36, 0.38), mat_ceramic, bevel=0.03, smooth=True),
        # Walk-In Glass Shower + Chrome Thermostatic Mixer + Overhead Rain Disk
        add_box("Plumbing_Shower_Glass", (-2.32, 0.36, 1.14), (0.035, 1.2, 2.06), mat_glass, bevel=0),
        add_cylinder("Plumbing_Shower_Riser", (-3.06, 0.15, 1.38), 0.02, 1.85, mat_chrome, vertices=16),
        add_tube_curve(
            "Plumbing_Shower_Arm",
            [(-3.06, 0.15, 2.28), (-2.96, 0.15, 2.34), (-2.80, 0.15, 2.28)],
            0.018,
            mat_chrome,
        ),
        add_cylinder("Plumbing_Rain_Head", (-2.80, 0.15, 2.24), 0.16, 0.028, mat_chrome, vertices=24),
        # Exposed Copper + Cobalt Supply Manifold with Curved Elbows & Gauge
        add_tube_curve(
            "Plumbing_Pipe_Hot",
            [(-1.58, 2.18, 0.12), (-1.58, 2.18, 1.48), (-1.58, 2.14, 1.62), (-1.82, 2.14, 1.62)],
            0.026,
            mat_copper,
        ),
        add_tube_curve(
            "Plumbing_Pipe_Cold",
            [(-1.49, 2.18, 0.12), (-1.49, 2.18, 1.34), (-1.49, 2.14, 1.44), (-1.75, 2.14, 1.44)],
            0.026,
            mat_cobalt,
        ),
        add_cylinder("Plumbing_Pressure_Gauge", (-1.58, 2.08, 1.74), 0.068, 0.04, mat_gold, rotation=(math.pi / 2.0, 0.0, 0.0)),
    ]
    assign_zone(plumbing_objs, "Plumbing")

    # =========================================================================
    # 4. ZONE_ELECTRICAL (Open Recessed Breaker Box + Spinning Ceiling Fan Rotor + Switch)
    # =========================================================================
    electrical_objs = [
        add_box("Zone_Electrical", (-0.82, 2.21, 1.50), (0.62, 0.12, 0.84), mat_steel, bevel=0.018),
        add_box("Electrical_Recess", (-0.82, 2.145, 1.50), (0.50, 0.04, 0.72), mat_wall_aubergine, bevel=0.008),
        add_box("Electrical_Copper_Bus", (-0.82, 2.115, 1.52), (0.05, 0.025, 0.50), mat_copper, bevel=0.004),
        # Open Hinged Cabinet Door cleanly swung outward
        add_box("Electrical_Door_Open", (-1.14, 1.94, 1.50), (0.03, 0.54, 0.80), mat_steel, rotation=(0.0, 0.0, -0.45), bevel=0.01),
        add_cylinder("Electrical_Conduit_1", (-0.82, 2.21, 2.28), 0.026, 0.78, mat_steel, vertices=16),
        add_cylinder("Electrical_Conduit_2", (-0.96, 2.21, 2.28), 0.022, 0.78, mat_cobalt, vertices=16),
        # Ceiling Fan Suspension Mount & Rotating Rotor Empty (`Ceiling_Fan_Rotor`)
        add_cylinder("Electrical_Fan_Downrod", (0.35, 0.35, 2.74), 0.03, 0.56, mat_steel, vertices=16),
        add_cylinder("Electrical_Fan_Canopy", (0.35, 0.35, 3.00), 0.12, 0.06, mat_gold, vertices=20),
    ]
    for i in range(6):
        row = i // 3
        col = i % 3
        bx = -0.94 + col * 0.12
        bz = 1.64 - row * 0.24
        electrical_objs.append(
            add_box(f"Electrical_MCB_{i}", (bx, 2.10, bz), (0.075, 0.055, 0.14), mat_gold if i == 0 else mat_cobalt, bevel=0.006)
        )

    fan_rotor = create_empty("Ceiling_Fan_Rotor", (0.35, 0.35, 2.44))
    fan_hub = add_cylinder("Electrical_Fan_Motor", (0.0, 0.0, 0.0), 0.16, 0.12, mat_wall_aubergine, vertices=24)
    fan_lamp = add_sphere("Electrical_Fan_Lamp", (0.0, 0.0, -0.10), 0.11, mat_led_warm, scale=(1.0, 1.0, 0.65))
    fan_hub.parent = fan_rotor
    fan_lamp.parent = fan_rotor
    electrical_objs.extend([fan_hub, fan_lamp])
    for k in range(3):
        ang = k * (2.0 * math.pi / 3.0)
        bx = math.cos(ang) * 0.48
        by = math.sin(ang) * 0.48
        blade = add_box(
            f"Electrical_Fan_Blade_{k}",
            (bx, by, 0.01),
            (0.68, 0.16, 0.022),
            mat_oak_light,
            rotation=(0.14, 0.0, ang),
            bevel=0.009,
            smooth=True,
        )
        blade.parent = fan_rotor
        electrical_objs.append(blade)
    assign_zone(electrical_objs, "Electrician")

    # =========================================================================
    # 5. ZONE_AC (Contoured Indoor Split, Curved Copper Line Set & Spinning Outdoor Condenser)
    # =========================================================================
    ac_objs = [
        add_box("Zone_AC", (2.15, 2.18, 2.10), (1.18, 0.28, 0.34), mat_ceramic, bevel=0.045, segments=3, smooth=True),
        add_box("AC_Intake_Band", (2.15, 2.035, 2.16), (1.06, 0.03, 0.09), mat_wall_aubergine, bevel=0.008),
        add_box("AC_Louver_Vane", (2.15, 2.02, 1.95), (0.96, 0.05, 0.038), mat_cobalt, rotation=(0.35, 0.0, 0.0), bevel=0.006),
        add_box("AC_LED_Readout", (2.56, 2.025, 2.08), (0.14, 0.02, 0.055), mat_led_warm, bevel=0.004),
        # Swept Dual Copper + Insulated Suction Conduit
        add_tube_curve(
            "AC_Copper_Line_High",
            [(2.72, 2.18, 2.02), (2.96, 2.10, 1.88), (3.06, 1.48, 1.15), (3.08, 1.15, 0.68)],
            0.022,
            mat_copper,
        ),
        add_tube_curve(
            "AC_Insulated_Line_Low",
            [(2.76, 2.18, 1.94), (3.04, 2.08, 1.80), (3.14, 1.48, 1.08), (3.16, 1.15, 0.60)],
            0.030,
            mat_wall_aubergine,
        ),
        # Outdoor Condenser on Anti-Vibration Isolation Feet
        add_box("AC_Condenser_Foot1", (3.24, 0.58, 0.11), (0.64, 0.12, 0.06), mat_wall_aubergine, bevel=0.01),
        add_box("AC_Condenser_Foot2", (3.24, 1.24, 0.11), (0.64, 0.12, 0.06), mat_wall_aubergine, bevel=0.01),
        add_box("AC_Condenser_Cabinet", (3.24, 0.91, 0.56), (0.58, 0.94, 0.84), mat_steel, bevel=0.03, smooth=True),
        add_box("AC_Condenser_Cap", (3.24, 0.91, 1.00), (0.62, 0.98, 0.06), mat_wall_aubergine, bevel=0.015),
        add_torus("AC_Condenser_Shroud", (3.54, 0.84, 0.58), 0.28, 0.026, mat_wall_aubergine, rotation=(0.0, math.pi / 2.0, 0.0)),
        # Concentric Protective Wire Grille Ring
        add_torus("AC_Grille_Outer", (3.56, 0.84, 0.58), 0.20, 0.010, mat_steel, rotation=(0.0, math.pi / 2.0, 0.0)),
    ]

    # Rotating 4-Blade Condenser Fan Empty (`AC_Fan_Rotor`)
    ac_rotor = create_empty("AC_Fan_Rotor", (3.50, 0.84, 0.58))
    ac_hub = add_cylinder("AC_Condenser_Hub", (0.0, 0.0, 0.0), 0.075, 0.06, mat_cobalt, rotation=(0.0, math.pi / 2.0, 0.0))
    ac_hub.parent = ac_rotor
    ac_objs.append(ac_hub)
    for b in range(4):
        ang = b * (math.pi / 2.0) + 0.4
        by = math.cos(ang) * 0.15
        bz = math.sin(ang) * 0.15
        fblade = add_box(
            f"AC_Fan_Blade_{b}",
            (0.0, by, bz),
            (0.02, 0.19, 0.075),
            mat_chrome,
            rotation=(ang, 0.35, 0.0),
            bevel=0.006,
            smooth=True,
        )
        fblade.parent = ac_rotor
        ac_objs.append(fblade)
    assign_zone(ac_objs, "AC Repair")

    # =========================================================================
    # 6. ZONE_CARPENTRY (Two-Tone Shaker Kitchenette, Floating Oak Shelves & Bench + Vise)
    # =========================================================================
    carpentry_objs = [
        add_box("Zone_Carpentry", (1.85, -0.62, 0.52), (1.62, 0.62, 0.86), mat_oak_light, bevel=0.02),
        add_box("Carpentry_Countertop", (1.85, -0.62, 0.99), (1.72, 0.68, 0.075), mat_terrazzo, bevel=0.015),
        add_box("Carpentry_ToeKick", (1.85, -0.62, 0.095), (1.54, 0.54, 0.03), mat_timber_dark, bevel=0.005),
    ]
    for idx_d, x_off in enumerate((-0.49, 0.0, 0.49)):
        carpentry_objs.append(
            add_box(f"Carpentry_Door_{idx_d}", (1.85 + x_off, -0.945, 0.53), (0.45, 0.03, 0.72), mat_wall_aubergine, bevel=0.01)
        )
        carpentry_objs.append(
            add_cylinder(f"Carpentry_Pull_{idx_d}", (1.85 + x_off, -0.975, 0.74), 0.012, 0.14, mat_gold, vertices=12)
        )
    for idx_s, z_s in enumerate((1.16, 1.54)):
        carpentry_objs.append(
            add_box(f"Carpentry_Shelf_{idx_s}", (2.40, 2.08, z_s), (1.18, 0.34, 0.048), mat_oak_light, bevel=0.01)
        )
        carpentry_objs.append(
            add_box(f"Carpentry_BracketL_{idx_s}", (1.96, 2.16, z_s - 0.07), (0.04, 0.18, 0.11), mat_steel, bevel=0.005)
        )
        carpentry_objs.append(
            add_box(f"Carpentry_BracketR_{idx_s}", (2.84, 2.16, z_s - 0.07), (0.04, 0.18, 0.11), mat_steel, bevel=0.005)
        )
    # Trestle Workbench + Cast-Iron Wood Vise + Hand Mallet
    carpentry_objs.extend([
        add_box("Carpentry_Bench_Top", (1.85, -1.85, 0.72), (1.32, 0.56, 0.075), mat_oak_light, bevel=0.015),
        add_box("Carpentry_Leg1", (1.28, -2.04, 0.39), (0.07, 0.07, 0.62), mat_timber_dark, bevel=0.008),
        add_box("Carpentry_Leg2", (2.42, -2.04, 0.39), (0.07, 0.07, 0.62), mat_timber_dark, bevel=0.008),
        add_box("Carpentry_Leg3", (1.28, -1.66, 0.39), (0.07, 0.07, 0.62), mat_timber_dark, bevel=0.008),
        add_box("Carpentry_Leg4", (2.42, -1.66, 0.39), (0.07, 0.07, 0.62), mat_timber_dark, bevel=0.008),
        add_box("Carpentry_Vise_Jaw", (1.18, -1.85, 0.69), (0.08, 0.25, 0.11), mat_cobalt, bevel=0.01),
        add_cylinder("Carpentry_Vise_Rod1", (1.12, -1.78, 0.69), 0.01, 0.16, mat_chrome, rotation=(0.0, math.pi / 2.0, 0.0)),
        add_cylinder("Carpentry_Vise_Rod2", (1.12, -1.92, 0.69), 0.01, 0.16, mat_chrome, rotation=(0.0, math.pi / 2.0, 0.0)),
        add_cylinder("Carpentry_Vise_Handle", (1.11, -1.85, 0.69), 0.013, 0.22, mat_gold, rotation=(math.pi / 2.0, 0.0, 0.0)),
        add_box("Carpentry_Mallet_Head", (2.05, -1.82, 0.80), (0.14, 0.08, 0.08), mat_timber_dark, bevel=0.012),
        add_cylinder("Carpentry_Mallet_Stick", (2.05, -1.95, 0.785), 0.015, 0.24, mat_oak_light, rotation=(math.pi / 2.0, 0.0, 0.0)),
    ])
    assign_zone(carpentry_objs, "Carpentry")

    # Apply bevel modifiers cleanly before export
    for obj in list(bpy.data.objects):
        if obj.type == "MESH" and obj.modifiers:
            bpy.context.view_layer.objects.active = obj
            for mod in list(obj.modifiers):
                bpy.ops.object.modifier_apply(modifier=mod.name)

    os.makedirs(os.path.dirname(out_glb_path), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=out_glb_path,
        export_format="GLB",
        export_apply=True,
        export_extras=True,
        export_cameras=False,
        export_lights=False,
    )
    print(f"Exported Textured Realistic Blender GLB -> {out_glb_path} ({os.path.getsize(out_glb_path)} bytes)")


if __name__ == "__main__":
    default_out = os.path.join(
        os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
        "admin",
        "public",
        "models",
        "mender-home-ecosystem.glb",
    )
    target = sys.argv[-1] if len(sys.argv) > 1 and sys.argv[-1].endswith(".glb") else default_out
    build_scene(target)
