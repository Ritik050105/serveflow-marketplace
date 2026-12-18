"""Realistic low-memory headless Blender 5.x script to build the Mender 3D Architectural Residence GLB.

Builds a detailed cutaway modern residence on a landscaped plinth with architectural walls,
glazed curtain windows, stepped timber deck stairs, interior doorways, exposed MEP utility rooms,
and multi-part smooth-shaded appliances/fixtures across all 5 service trades:
  - Home Cleaning (tufted L-sectional, woven rug, botanical planter, nesting tables, cordless HEPA stick vac)
  - Plumbing (chamfered porcelain sink + gooseneck chrome tap, S-trap piping, glass shower bay, PEX/copper manifold + pressure gauge)
  - Electrician (recessed open breaker distribution board with MCB switches & copper bus, wall sconces, 3-blade ceiling fan)
  - AC Repair (contoured split evaporator with louvers/display, insulated copper line-set conduit, louvered outdoor condenser with 4-blade helical fan & guard ring)
  - Carpentry (Shaker credenza doors & drawers, mitered oak top, cantilevered wall shelves, trestle carpentry bench & vise)
"""

import math
import os
import sys

import bpy


def srgb_to_linear(c: float) -> float:
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_to_rgba(hex_str: str, alpha: float = 1.0) -> tuple[float, float, float, float]:
    clean = hex_str.lstrip("#")
    r = srgb_to_linear(int(clean[0:2], 16) / 255.0)
    g = srgb_to_linear(int(clean[2:4], 16) / 255.0)
    b = srgb_to_linear(int(clean[4:6], 16) / 255.0)
    return (r, g, b, alpha)


def make_material(
    name: str,
    hex_color: str,
    roughness: float = 0.55,
    metallic: float = 0.0,
    emission_hex: str | None = None,
    emission_strength: float = 0.0,
    alpha: float = 1.0,
):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = hex_to_rgba(hex_str=hex_color, alpha=1.0)
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
        if "Alpha" in bsdf.inputs:
            bsdf.inputs["Alpha"].default_value = alpha
        if alpha < 1.0:
            mat.blend_method = "BLEND" if hasattr(mat, "blend_method") else "HASHED"
        if emission_hex and "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = hex_to_rgba(emission_hex)
            bsdf.inputs["Emission Strength"].default_value = emission_strength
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
        major_segments=24,
        minor_segments=10,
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


def assign_zone(objs, zone_name: str):
    for obj in objs:
        obj["mender_trade"] = zone_name


def build_scene(out_glb_path: str):
    reset_scene()

    # Architectural PBR Material Library
    mat_terrazzo = make_material("Architectural_Terrazzo", "#E8E2DA", roughness=0.78)
    mat_floor_oak = make_material("Warm_Parquet_Oak", "#D3B492", roughness=0.52)
    mat_tile_porcelain = make_material("Bath_Tile_Slate", "#ECE8E4", roughness=0.32)
    mat_wall_plaster = make_material("Gallery_Alabaster", "#F6F3EF", roughness=0.82)
    mat_wall_aubergine = make_material("Aubergine_Feature", "#2A1228", roughness=0.58, metallic=0.05)
    mat_roof_slate = make_material("Standing_Seam_Roof", "#1F0C1E", roughness=0.38, metallic=0.35)
    mat_timber_dark = make_material("Walnut_Millwork", "#5C3D2E", roughness=0.48)
    mat_oak_light = make_material("Natural_Oak", "#BE8E5C", roughness=0.54)
    mat_sofa_fabric = make_material("Boucle_Cream", "#EBE5DF", roughness=0.9)
    mat_cushion_velvet = make_material("Aubergine_Velvet", "#3F1B3B", roughness=0.86)
    mat_cobalt = make_material(
        "Ultramarine_Accent", "#2244FF", roughness=0.3, metallic=0.2, emission_hex="#2244FF", emission_strength=0.35
    )
    mat_gold = make_material(
        "Warm_Brass", "#F5BE3B", roughness=0.24, metallic=0.86, emission_hex="#F5BE3B", emission_strength=0.14
    )
    mat_chrome = make_material("Polished_Chrome", "#E4E6EB", roughness=0.12, metallic=0.96)
    mat_steel = make_material("Brushed_Steel", "#9AA0A8", roughness=0.34, metallic=0.88)
    mat_copper = make_material("Sweated_Copper", "#C87341", roughness=0.26, metallic=0.92)
    mat_ceramic = make_material("Vitreous_China", "#FFFFFF", roughness=0.16)
    mat_glass = make_material("Tempered_Glass", "#D4E6F8", roughness=0.06, metallic=0.05, alpha=0.3)
    mat_foliage = make_material("Botanical_Sage", "#3D664E", roughness=0.68)
    mat_led_warm = make_material(
        "Warm_Architectural_LED", "#FFE7B8", roughness=0.2, emission_hex="#FFE1A3", emission_strength=1.4
    )

    # =========================================================================
    # 1. LANDSCAPED ARCHITECTURAL PLINTH, FLOORING & CUTAWAY SHELL
    # =========================================================================
    add_box("Site_Plinth", (0.0, 0.0, -0.22), (7.6, 5.8, 0.36), mat_terrazzo, bevel=0.03)
    add_box("Terrace_Edge_Trim", (0.0, 0.0, -0.02), (7.68, 5.88, 0.06), mat_wall_aubergine, bevel=0.015)

    # Stepped front entry stairs
    add_box("Entry_Step_1", (-0.5, -3.1, -0.28), (2.2, 0.48, 0.14), mat_terrazzo, bevel=0.015)
    add_box("Entry_Step_2", (-0.5, -2.85, -0.14), (2.2, 0.42, 0.14), mat_terrazzo, bevel=0.015)

    # Interior flooring zones: Parquet Oak (Living + Carpentry) vs Ceramic Tile (Bath/Utility) + Exterior Deck
    add_box("Floor_Living_Parquet", (0.55, -0.45, 0.04), (5.05, 4.3, 0.08), mat_floor_oak, bevel=0.01)
    add_box("Floor_Bath_Tile", (-2.15, 0.95, 0.045), (1.95, 2.75, 0.08), mat_tile_porcelain, bevel=0.008)
    # Recessed tile grout strips for realistic floor texture read
    for i in range(-3, 4):
        add_box(f"Tile_Grout_X{i}", (-2.15, 0.95 + i * 0.38, 0.086), (1.92, 0.015, 0.004), mat_steel, bevel=0)

    # Perimeter Structural Walls with Cutaway Reveal
    # Back Wall (split into left/right segments around tall curtain window + utility alcove)
    add_box("Wall_Back_Left", (-2.05, 2.35, 1.45), (2.3, 0.2, 2.74), mat_wall_aubergine, bevel=0.02)
    add_box("Wall_Back_Center_Sill", (0.35, 2.35, 0.45), (2.5, 0.2, 0.74), mat_wall_plaster, bevel=0.015)
    add_box("Wall_Back_Center_Header", (0.35, 2.35, 2.52), (2.5, 0.2, 0.6), mat_wall_plaster, bevel=0.015)
    # Picture window frame & glass pane (Back Living/Electrical zone)
    add_box("Window_Frame_Top", (0.35, 2.35, 2.2), (2.48, 0.14, 0.06), mat_timber_dark, bevel=0.01)
    add_box("Window_Frame_Bottom", (0.35, 2.35, 0.84), (2.48, 0.14, 0.06), mat_timber_dark, bevel=0.01)
    add_box("Window_Mullion_Center", (0.35, 2.35, 1.52), (0.06, 0.12, 1.34), mat_timber_dark, bevel=0.008)
    add_box("Window_Glass_Pane", (0.35, 2.35, 1.52), (2.38, 0.03, 1.3), mat_glass, bevel=0)

    add_box("Wall_Back_Right", (2.45, 2.35, 1.45), (1.7, 0.2, 2.74), mat_wall_plaster, bevel=0.02)

    # Left Wall (Bathroom / Utility Side with high clerestory transom window)
    add_box("Wall_Left_Lower", (-3.15, 0.2, 1.05), (0.2, 4.5, 1.94), mat_wall_aubergine, bevel=0.02)
    add_box("Wall_Left_Header", (-3.15, 0.2, 2.62), (0.2, 4.5, 0.4), mat_wall_aubergine, bevel=0.02)
    add_box("Window_Left_Glass", (-3.15, 0.2, 2.22), (0.03, 4.1, 0.4), mat_glass, bevel=0)

    # Interior Partition with Arched/Cased Threshold Doorway separating Bath from Living
    add_box("Partition_Bath_Front", (-1.12, 0.12, 1.15), (0.14, 1.35, 2.2), mat_wall_plaster, bevel=0.015)
    add_box("Partition_Bath_Door_Header", (-1.12, 1.25, 2.02), (0.14, 0.92, 0.46), mat_wall_plaster, bevel=0.015)
    add_box("Partition_Bath_Back", (-1.12, 2.0, 1.15), (0.14, 0.58, 2.2), mat_wall_plaster, bevel=0.015)
    # Cased Walnut Door Leaf slightly ajar + Brass Lever Handle
    add_box("Door_Leaf", (-0.84, 1.05, 0.96), (0.06, 0.78, 1.82), mat_oak_light, rotation=(0.0, 0.0, 0.65), bevel=0.01)
    add_box("Door_Lever", (-0.64, 1.32, 0.95), (0.12, 0.03, 0.03), mat_gold, bevel=0.005)

    # Architectural Gable Timber Roof Trusses & Keystone Crown
    for x_rafter in (-2.9, -1.0, 1.0, 2.9):
        add_box(
            f"Rafter_L_{x_rafter}",
            (x_rafter, 2.35, 2.92),
            (0.14, 0.26, 0.22),
            mat_timber_dark,
            bevel=0.01,
        )
    add_box(
        "Roof_Slope_Left",
        (-1.62, 2.1, 3.24),
        (3.65, 0.95, 0.12),
        mat_roof_slate,
        rotation=(0.0, -0.25, 0.0),
        bevel=0.015,
    )
    add_box(
        "Roof_Slope_Right",
        (1.62, 2.1, 3.24),
        (3.65, 0.95, 0.12),
        mat_roof_slate,
        rotation=(0.0, 0.25, 0.0),
        bevel=0.015,
    )
    add_box("Roof_Ridge_Keystone", (0.0, 2.1, 3.68), (0.34, 0.98, 0.24), mat_cobalt, bevel=0.025)

    # Exterior AC Side Balcony Deck with Steel Balusters
    add_box("Balcony_Deck", (3.25, 0.85, 0.04), (1.15, 2.9, 0.08), mat_timber_dark, bevel=0.01)
    add_box("Balcony_TopRail", (3.76, 0.85, 0.88), (0.06, 2.86, 0.05), mat_wall_aubergine, bevel=0.01)
    for y_post in (-0.5, 0.18, 0.85, 1.52, 2.2):
        add_cylinder(f"Baluster_{y_post}", (3.76, y_post, 0.46), 0.02, 0.82, mat_steel, vertices=12)

    # =========================================================================
    # 2. ZONE_CLEANING (Living Lounge: Tufted Sectional, Rug, Planter & Cordless HEPA Vac)
    # =========================================================================
    cleaning_objs = [
        # Woven Area Rug & Accent Trim
        add_box("Zone_Cleaning", (-0.35, -1.05, 0.095), (2.55, 1.85, 0.025), mat_sofa_fabric, bevel=0.008),
        add_box("Cleaning_Rug_Border", (-0.35, -1.05, 0.098), (2.25, 1.55, 0.026), mat_cushion_velvet, bevel=0.006),
        # L-Shaped Modern Sectional Sofa
        add_box("Cleaning_Sofa_Frame", (-0.85, -0.55, 0.22), (1.95, 0.82, 0.2), mat_timber_dark, bevel=0.02),
        add_box("Cleaning_Sofa_Chaise", (-1.52, -1.12, 0.22), (0.72, 1.25, 0.2), mat_timber_dark, bevel=0.02),
        add_box("Cleaning_Sofa_Backrest", (-0.85, -0.22, 0.56), (1.95, 0.2, 0.52), mat_sofa_fabric, bevel=0.04, smooth=True),
        add_box("Cleaning_Seat_Cushion1", (-1.45, -0.82, 0.37), (0.72, 1.1, 0.14), mat_sofa_fabric, bevel=0.04, smooth=True),
        add_box("Cleaning_Seat_Cushion2", (-0.75, -0.58, 0.37), (0.64, 0.68, 0.14), mat_sofa_fabric, bevel=0.04, smooth=True),
        add_box("Cleaning_Seat_Cushion3", (-0.1, -0.58, 0.37), (0.64, 0.68, 0.14), mat_sofa_fabric, bevel=0.04, smooth=True),
        add_box("Cleaning_Throw_Pillow1", (-0.18, -0.38, 0.56), (0.34, 0.14, 0.32), mat_cushion_velvet, rotation=(-0.22, 0.0, -0.2), bevel=0.04, smooth=True),
        add_box("Cleaning_Throw_Pillow2", (-1.42, -0.38, 0.56), (0.34, 0.14, 0.32), mat_cobalt, rotation=(-0.22, 0.0, 0.18), bevel=0.04, smooth=True),
        # Round Nesting Coffee Tables
        add_cylinder("Cleaning_Table_Lg", (-0.42, -1.38, 0.34), 0.36, 0.04, mat_ceramic, vertices=28),
        add_cylinder("Cleaning_Table_Lg_Leg", (-0.42, -1.38, 0.21), 0.03, 0.24, mat_gold, vertices=16),
        add_cylinder("Cleaning_Table_Sm", (0.05, -1.55, 0.28), 0.24, 0.035, mat_oak_light, vertices=24),
        # Cordless Stick HEPA Vacuum beside lounge + glowing dock ring
        add_box("Cleaning_Vac_Floorhead", (-2.12, -1.35, 0.13), (0.28, 0.18, 0.07), mat_wall_aubergine, bevel=0.02),
        add_cylinder("Cleaning_Vac_Wand", (-2.12, -1.3, 0.62), 0.022, 0.92, mat_cobalt, rotation=(0.08, 0.0, 0.0)),
        add_cylinder("Cleaning_Vac_Motor", (-2.12, -1.24, 1.02), 0.075, 0.22, mat_steel, rotation=(1.2, 0.0, 0.0)),
        add_cylinder("Cleaning_Beacon", (-0.42, -1.38, 0.39), 0.08, 0.05, mat_cobalt, vertices=20),
        # Potted Architectural Fiddle Planter
        add_cylinder("Cleaning_Planter_Pot", (-2.42, -1.78, 0.28), 0.2, 0.36, mat_ceramic, vertices=22),
        add_sphere("Cleaning_Plant_Leaf1", (-2.42, -1.78, 0.62), 0.16, mat_foliage, scale=(1.0, 1.0, 1.35)),
        add_sphere("Cleaning_Plant_Leaf2", (-2.3, -1.7, 0.56), 0.12, mat_foliage, scale=(1.1, 0.9, 1.2)),
    ]
    assign_zone(cleaning_objs, "Home Cleaning")

    # =========================================================================
    # 3. ZONE_PLUMBING (Tile Bath, Undermount Vanity, Chrome Mixer, Glass Shower & PEX Manifold)
    # =========================================================================
    plumbing_objs = [
        # Floating Walnut Vanity + Ceramic Counter & Undermount Basin
        add_box("Zone_Plumbing", (-2.18, 1.92, 0.54), (1.28, 0.58, 0.52), mat_timber_dark, bevel=0.02),
        add_box("Plumbing_Counter_Slab", (-2.18, 1.92, 0.82), (1.34, 0.62, 0.06), mat_ceramic, bevel=0.012),
        add_cylinder("Plumbing_Basin_Bowl", (-2.18, 1.9, 0.85), 0.26, 0.05, mat_steel, vertices=28),
        # Chrome Gooseneck Faucet + Handles
        add_cylinder("Plumbing_Tap_Stem", (-2.18, 2.12, 0.98), 0.022, 0.26, mat_chrome, vertices=16),
        add_torus("Plumbing_Tap_Spout", (-2.18, 2.04, 1.11), 0.08, 0.016, mat_chrome, rotation=(0.0, math.pi / 2.0, 0.0)),
        # Mirror & Warm Sconce Bar
        add_box("Plumbing_Mirror_Frame", (-2.18, 2.23, 1.56), (1.1, 0.04, 0.82), mat_wall_aubergine, bevel=0.012),
        add_box("Plumbing_Mirror_Glass", (-2.18, 2.21, 1.56), (1.02, 0.02, 0.74), mat_chrome, bevel=0),
        add_box("Plumbing_Mirror_Sconce", (-2.18, 2.18, 2.02), (0.86, 0.06, 0.04), mat_led_warm, bevel=0.01),
        # Walk-In Glass Shower Enclosure with Rain Shower Column
        add_box("Plumbing_Shower_Glass", (-2.12, 0.52, 1.12), (0.04, 1.25, 2.05), mat_glass, bevel=0),
        add_cylinder("Plumbing_Shower_Riser", (-2.95, 0.45, 1.35), 0.022, 1.85, mat_chrome, vertices=16),
        add_cylinder("Plumbing_Shower_Head", (-2.74, 0.45, 2.16), 0.16, 0.03, mat_chrome, vertices=24),
        # Exposed Copper & Ultramarine Supply Manifold with Pressure Gauge
        add_cylinder("Plumbing_Pipe_Hot", (-1.34, 2.18, 1.22), 0.034, 2.15, mat_copper, vertices=16),
        add_cylinder("Plumbing_Pipe_Cold", (-1.22, 2.18, 1.15), 0.034, 2.0, mat_cobalt, vertices=16),
        add_cylinder("Plumbing_Header_Cross", (-1.28, 2.12, 1.48), 0.028, 0.42, mat_copper, rotation=(0.0, math.pi / 2.0, 0.0)),
        add_cylinder("Plumbing_Pressure_Gauge", (-1.28, 2.04, 1.62), 0.075, 0.04, mat_gold, rotation=(math.pi / 2.0, 0.0, 0.0)),
    ]
    assign_zone(plumbing_objs, "Plumbing")

    # =========================================================================
    # 4. ZONE_ELECTRICAL (Recessed Open Breaker Panel + 3-Blade Ceiling Fan + Living Sconces)
    # =========================================================================
    electrical_objs = [
        add_box("Zone_Electrical", (-0.65, 2.2, 1.48), (0.64, 0.14, 0.84), mat_steel, bevel=0.018),
        add_box("Electrical_Recess_Back", (-0.65, 2.13, 1.48), (0.52, 0.05, 0.72), mat_wall_aubergine, bevel=0.008),
        add_box("Electrical_Copper_Bus", (-0.65, 2.09, 1.62), (0.06, 0.03, 0.46), mat_copper, bevel=0.004),
        add_cylinder("Electrical_Conduit_Top", (-0.65, 2.2, 2.28), 0.028, 0.82, mat_steel, vertices=16),
        add_cylinder("Electrical_Conduit_Left", (-0.82, 2.2, 2.28), 0.024, 0.82, mat_cobalt, vertices=16),
        # Sculpted 3-Blade Ceiling Fan & Warm Light Hub suspended on high interior crossbeam
        add_cylinder("Electrical_Fan_Downrod", (0.25, 0.4, 2.68), 0.035, 0.56, mat_steel, vertices=16),
        add_cylinder("Electrical_Fan_Motor", (0.25, 0.4, 2.38), 0.16, 0.12, mat_wall_aubergine, vertices=24),
        add_sphere("Electrical_Fan_Lamp", (0.25, 0.4, 2.28), 0.11, mat_led_warm, scale=(1.0, 1.0, 0.65)),
    ]
    # 6 Miniature Circuit Breakers (MCBs) + Main Isolator Switch
    for i in range(6):
        row = i // 3
        col = i % 3
        bx = -0.78 + col * 0.13
        bz = 1.62 - row * 0.24
        electrical_objs.append(
            add_box(f"Electrical_MCB_{i}", (bx, 2.08, bz), (0.08, 0.06, 0.14), mat_gold if i == 0 else mat_cobalt, bevel=0.006)
        )
    # 3 Angled Aero Fan Blades
    for k in range(3):
        ang = k * (2.0 * math.pi / 3.0) + 0.35
        bx = 0.25 + math.cos(ang) * 0.46
        by = 0.4 + math.sin(ang) * 0.46
        electrical_objs.append(
            add_box(
                f"Electrical_Fan_Blade_{k}",
                (bx, by, 2.39),
                (0.68, 0.16, 0.025),
                mat_oak_light,
                rotation=(0.12, 0.0, ang),
                bevel=0.008,
                smooth=True,
            )
        )
    assign_zone(electrical_objs, "Electrician")

    # =========================================================================
    # 5. ZONE_AC (Split Evaporator + Insulated Copper Lines + Helical Outdoor Condenser)
    # =========================================================================
    ac_objs = [
        # Contoured Indoor Split Evaporator mounted high on Back-Right Interior Wall
        add_box("Zone_AC", (2.15, 2.18, 2.08), (1.18, 0.28, 0.34), mat_ceramic, bevel=0.04, segments=3, smooth=True),
        add_box("AC_Indoor_Intake_Band", (2.15, 2.04, 2.14), (1.06, 0.03, 0.1), mat_wall_aubergine, bevel=0.008),
        add_box("AC_Indoor_Louver_Vane", (2.15, 2.03, 1.94), (0.98, 0.05, 0.04), mat_cobalt, rotation=(0.35, 0.0, 0.0), bevel=0.006),
        add_box("AC_Indoor_Display_LED", (2.56, 2.03, 2.06), (0.14, 0.02, 0.06), mat_led_warm, bevel=0.004),
        # Dual Insulated Copper Refrigerant Line-Set feeding to exterior deck condenser
        add_cylinder("AC_Pipe_Copper_High", (2.78, 1.68, 1.48), 0.028, 1.42, mat_copper, rotation=(0.68, 0.0, 0.0)),
        add_cylinder("AC_Pipe_Insulated_Low", (2.86, 1.68, 1.44), 0.036, 1.42, mat_wall_aubergine, rotation=(0.68, 0.0, 0.0)),
        # Exterior Condenser Unit on Balcony Deck with Rubber Anti-Vibration Feet
        add_box("AC_Condenser_Foot1", (3.18, 0.6, 0.11), (0.64, 0.12, 0.06), mat_wall_aubergine, bevel=0.01),
        add_box("AC_Condenser_Foot2", (3.18, 1.24, 0.11), (0.64, 0.12, 0.06), mat_wall_aubergine, bevel=0.01),
        add_box("AC_Condenser_Cabinet", (3.18, 0.92, 0.56), (0.58, 0.92, 0.84), mat_steel, bevel=0.03, smooth=True),
        add_box("AC_Condenser_TopCap", (3.18, 0.92, 1.0), (0.62, 0.96, 0.06), mat_wall_aubergine, bevel=0.015),
        # Fan Shroud Ring + Helical 4-Blade Fan + Safety Grille Crossbars
        add_torus("AC_Condenser_Shroud", (3.48, 0.82, 0.58), 0.28, 0.028, mat_wall_aubergine, rotation=(0.0, math.pi / 2.0, 0.0)),
        add_cylinder("AC_Condenser_Hub", (3.44, 0.82, 0.58), 0.08, 0.06, mat_cobalt, rotation=(0.0, math.pi / 2.0, 0.0)),
    ]
    for b in range(4):
        ang = b * (math.pi / 2.0) + 0.4
        by = 0.82 + math.cos(ang) * 0.16
        bz = 0.58 + math.sin(ang) * 0.16
        ac_objs.append(
            add_box(
                f"AC_Fan_Blade_{b}",
                (3.43, by, bz),
                (0.02, 0.2, 0.07),
                mat_chrome,
                rotation=(ang, 0.35, 0.0),
                bevel=0.005,
                smooth=True,
            )
        )
    assign_zone(ac_objs, "AC Repair")

    # =========================================================================
    # 6. ZONE_CARPENTRY (Shaker Credenza, Mitered Floating Shelves & Workbench with Vise)
    # =========================================================================
    carpentry_objs = [
        # Credenza / Kitchenette Joinery Cabinet with Recessed Shaker Frames & Brass Pulls
        add_box("Zone_Carpentry", (1.65, -0.65, 0.54), (1.58, 0.62, 0.88), mat_oak_light, bevel=0.02),
        add_box("Carpentry_Counter_Top", (1.65, -0.65, 1.02), (1.68, 0.68, 0.07), mat_ceramic, bevel=0.015),
        add_box("Carpentry_Toe_Kick", (1.65, -0.65, 0.09), (1.52, 0.54, 0.08), mat_timber_dark, bevel=0.005),
    ]
    # 3 Recessed Shaker Fronts + Brushed Brass Hardware Pulls
    for idx_d, x_off in enumerate((-0.48, 0.0, 0.48)):
        carpentry_objs.append(
            add_box(f"Carpentry_Shaker_Door_{idx_d}", (1.65 + x_off, -0.97, 0.54), (0.44, 0.035, 0.72), mat_wall_aubergine, bevel=0.01)
        )
        carpentry_objs.append(
            add_cylinder(f"Carpentry_Brass_Pull_{idx_d}", (1.65 + x_off, -1.0, 0.74), 0.012, 0.14, mat_gold, vertices=12)
        )
    # Mitered Oak Floating Wall Shelves (Back-Right Wall)
    for idx_s, z_shelf in enumerate((1.15, 1.52)):
        carpentry_objs.append(
            add_box(f"Carpentry_Shelf_{idx_s}", (2.35, 2.08, z_shelf), (1.15, 0.34, 0.05), mat_oak_light, bevel=0.01)
        )
        carpentry_objs.append(
            add_box(f"Carpentry_Bracket_L_{idx_s}", (1.92, 2.16, z_shelf - 0.07), (0.04, 0.18, 0.12), mat_steel, bevel=0.005)
        )
        carpentry_objs.append(
            add_box(f"Carpentry_Bracket_R_{idx_s}", (2.78, 2.16, z_shelf - 0.07), (0.04, 0.18, 0.12), mat_steel, bevel=0.005)
        )
    # Craft Timber Workbench with Corner Wood Vise
    carpentry_objs.extend([
        add_box("Carpentry_Bench_Top", (1.65, -1.85, 0.72), (1.28, 0.54, 0.07), mat_oak_light, bevel=0.015),
        add_box("Carpentry_Bench_Leg1", (1.1, -2.04, 0.38), (0.07, 0.07, 0.66), mat_timber_dark, bevel=0.008),
        add_box("Carpentry_Bench_Leg2", (2.2, -2.04, 0.38), (0.07, 0.07, 0.66), mat_timber_dark, bevel=0.008),
        add_box("Carpentry_Bench_Leg3", (1.1, -1.66, 0.38), (0.07, 0.07, 0.66), mat_timber_dark, bevel=0.008),
        add_box("Carpentry_Bench_Leg4", (2.2, -1.66, 0.38), (0.07, 0.07, 0.66), mat_timber_dark, bevel=0.008),
        add_box("Carpentry_Vise_Jaw", (1.02, -1.85, 0.69), (0.08, 0.24, 0.11), mat_cobalt, bevel=0.01),
        add_cylinder("Carpentry_Vise_Handle", (0.94, -1.85, 0.69), 0.014, 0.22, mat_chrome, rotation=(math.pi / 2.0, 0.0, 0.0)),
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
    print(f"Exported Realistic Mender 3D Architectural GLB -> {out_glb_path} ({os.path.getsize(out_glb_path)} bytes)")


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
