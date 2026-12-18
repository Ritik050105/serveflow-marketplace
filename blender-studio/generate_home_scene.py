"""Low-memory headless Blender 5.x script to build the Mender 3D Home Ecosystem GLB.

Designed for memory-constrained environments:
- Caps Blender sequencer/system memory cache limit
- Uses procedural bevels and Principled BSDF PBR materials (zero heavy texture buffers)
- Exports a compact single-file binary GLTF (.glb) with named trade zones for interactive raycasting
"""

import math
import os
import sys

import bpy


def srgb_to_linear(c: float) -> float:
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_to_rgba(hex_str: str) -> tuple[float, float, float, float]:
    clean = hex_str.lstrip("#")
    r = srgb_to_linear(int(clean[0:2], 16) / 255.0)
    g = srgb_to_linear(int(clean[2:4], 16) / 255.0)
    b = srgb_to_linear(int(clean[4:6], 16) / 255.0)
    return (r, g, b, 1.0)


def make_material(
    name: str,
    hex_color: str,
    roughness: float = 0.55,
    metallic: float = 0.0,
    emission_hex: str | None = None,
    emission_strength: float = 0.0,
):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = hex_to_rgba(hex_color)
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
        if emission_hex and "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = hex_to_rgba(emission_hex)
            bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    prefs = bpy.context.preferences
    if hasattr(prefs.system, "memory_cache_limit"):
        prefs.system.memory_cache_limit = 256


def add_box(
    name: str,
    location: tuple[float, float, float],
    scale: tuple[float, float, float],
    mat,
    rotation: tuple[float, float, float] = (0.0, 0.0, 0.0),
    bevel: float = 0.02,
):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=location, rotation=rotation)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel > 0:
        mod = obj.modifiers.new(name="Bevel", type="BEVEL")
        mod.width = bevel
        mod.segments = 2
        mod.limit_method = "ANGLE"
    obj.data.materials.append(mat)
    return obj


def add_cylinder(
    name: str,
    location: tuple[float, float, float],
    radius: float,
    depth: float,
    mat,
    rotation: tuple[float, float, float] = (0.0, 0.0, 0.0),
    vertices: int = 20,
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
    return obj


def assign_zone(obj, zone_name: str):
    obj["mender_trade"] = zone_name


def build_scene(out_glb_path: str):
    reset_scene()

    # Palette-aligned materials (Chalk Alabaster / Deep Aubergine / Electric Ultramarine / Solar Gold)
    mat_plinth = make_material("Plinth_Stone", "#EAE0E9", roughness=0.75)
    mat_floor = make_material("Chalk_Floor", "#F9F8F6", roughness=0.8)
    mat_wall = make_material("Aubergine_Wall", "#2A1228", roughness=0.58, metallic=0.05)
    mat_roof = make_material("Aubergine_Roof", "#1F0C1E", roughness=0.45, metallic=0.12)
    mat_cobalt = make_material(
        "Ultramarine_Accent", "#2244FF", roughness=0.35, metallic=0.15, emission_hex="#2244FF", emission_strength=0.25
    )
    mat_gold = make_material(
        "Solar_Gold", "#F5BE3B", roughness=0.3, metallic=0.7, emission_hex="#F5BE3B", emission_strength=0.2
    )
    mat_fabric = make_material("Trust_Fabric", "#D8C7D6", roughness=0.85)
    mat_oak = make_material("Warm_Oak", "#B88655", roughness=0.6)
    mat_metal = make_material("Brushed_Alloy", "#C5BFC6", roughness=0.3, metallic=0.8)
    mat_copper = make_material("Copper_Pipe", "#B86B35", roughness=0.32, metallic=0.85)
    mat_ceramic = make_material("Ceramic_White", "#FFFFFF", roughness=0.22)

    # 1. Architectural Base Plinth & Cutaway Shell
    add_box("Base_Plinth", (0.0, 0.0, -0.18), (6.8, 5.4, 0.36), mat_plinth, bevel=0.04)
    add_box("Floor_Slab", (0.0, 0.0, 0.04), (6.2, 4.8, 0.08), mat_floor, bevel=0.02)

    # Back wall & Left partial cutaway wall (Deep Aubergine shell)
    add_box("Wall_Back", (0.0, 2.3, 1.38), (6.2, 0.18, 2.6), mat_wall, bevel=0.02)
    add_box("Wall_Left", (-3.01, 0.0, 1.38), (0.18, 4.6, 2.6), mat_wall, bevel=0.02)
    add_box("Partition_Center", (-0.1, 1.05, 1.15), (0.12, 2.35, 2.15), mat_wall, bevel=0.015)
    add_box("Partition_Right_Lower", (1.65, 0.45, 0.85), (0.12, 1.9, 1.55), mat_wall, bevel=0.015)

    # Architectural Gable Cutaway Beam echoing Mender Logo
    add_box(
        "Gable_Beam_Left",
        (-1.55, 2.3, 3.05),
        (3.45, 0.24, 0.18),
        mat_roof,
        rotation=(0.0, -0.26, 0.0),
        bevel=0.02,
    )
    add_box(
        "Gable_Beam_Right",
        (1.55, 2.3, 3.05),
        (3.45, 0.24, 0.18),
        mat_roof,
        rotation=(0.0, 0.26, 0.0),
        bevel=0.02,
    )
    add_box("Gable_Keystone", (0.0, 2.3, 3.45), (0.36, 0.3, 0.36), mat_cobalt, bevel=0.03)

    # 2. Zone_Cleaning (Front-Left Living Lounge)
    cleaning_parts = [
        add_box("Zone_Cleaning", (-1.55, -0.95, 0.11), (1.9, 1.45, 0.04), mat_fabric, bevel=0.01),
        add_box("Cleaning_Sofa_Base", (-1.9, -0.7, 0.31), (1.35, 0.72, 0.32), mat_wall, bevel=0.03),
        add_box("Cleaning_Sofa_Back", (-1.9, -0.38, 0.56), (1.35, 0.16, 0.42), mat_wall, bevel=0.03),
        add_box("Cleaning_Sofa_Cushion_L", (-2.22, -0.72, 0.49), (0.6, 0.58, 0.12), mat_fabric, bevel=0.03),
        add_box("Cleaning_Sofa_Cushion_R", (-1.58, -0.72, 0.49), (0.6, 0.58, 0.12), mat_fabric, bevel=0.03),
        add_box("Cleaning_Table_Top", (-1.3, -1.55, 0.36), (0.76, 0.46, 0.06), mat_oak, bevel=0.02),
        add_cylinder("Cleaning_Beacon", (-1.3, -1.55, 0.43), 0.11, 0.06, mat_cobalt),
    ]
    for p in cleaning_parts:
        assign_zone(p, "Home Cleaning")

    # 3. Zone_Plumbing (Back-Left Utility & Bath Manifold)
    plumbing_parts = [
        add_box("Zone_Plumbing", (-1.85, 1.45, 0.11), (1.85, 1.35, 0.05), mat_ceramic, bevel=0.01),
        add_box("Plumbing_Vanity", (-2.15, 1.8, 0.48), (1.05, 0.58, 0.72), mat_oak, bevel=0.02),
        add_box("Plumbing_Basin", (-2.15, 1.8, 0.88), (0.68, 0.42, 0.14), mat_ceramic, bevel=0.02),
        add_cylinder("Plumbing_Faucet_Stem", (-2.15, 1.98, 1.02), 0.03, 0.22, mat_metal),
        add_cylinder("Plumbing_Pipe_Main", (-1.15, 2.08, 1.15), 0.045, 1.9, mat_copper),
        add_cylinder("Plumbing_Pipe_Cold", (-0.92, 2.08, 1.05), 0.04, 1.7, mat_cobalt),
        add_cylinder(
            "Plumbing_Crossbar",
            (-1.03, 2.08, 1.45),
            0.035,
            0.65,
            mat_copper,
            rotation=(0.0, math.pi / 2.0, 0.0),
        ),
        add_cylinder("Plumbing_Valve", (-1.03, 1.98, 1.45), 0.09, 0.05, mat_cobalt, rotation=(math.pi / 2.0, 0.0, 0.0)),
    ]
    for p in plumbing_parts:
        assign_zone(p, "Plumbing")

    # 4. Zone_Electrical (Center-Back Breaker Panel & Living Hub)
    electrical_parts = [
        add_box("Zone_Electrical", (0.78, 2.15, 1.42), (0.66, 0.14, 0.82), mat_metal, bevel=0.02),
        add_box("Electrical_Inner_Bus", (0.78, 2.07, 1.42), (0.48, 0.05, 0.64), mat_wall, bevel=0.01),
        add_box("Electrical_Breaker_Row1", (0.78, 2.03, 1.56), (0.36, 0.04, 0.1), mat_gold, bevel=0.008),
        add_box("Electrical_Breaker_Row2", (0.78, 2.03, 1.38), (0.36, 0.04, 0.1), mat_cobalt, bevel=0.008),
        add_cylinder("Electrical_Conduit", (0.78, 2.16, 2.12), 0.03, 0.72, mat_metal),
        add_cylinder("Electrical_Pendant_Hub", (0.72, 0.95, 2.38), 0.24, 0.1, mat_gold),
    ]
    for p in electrical_parts:
        assign_zone(p, "Electrician")

    # 5. Zone_AC (Right-Back Split Indoor & Exterior Condenser Terrace)
    ac_parts = [
        add_box("Zone_AC", (2.18, 2.05, 1.92), (1.05, 0.28, 0.34), mat_ceramic, bevel=0.03),
        add_box("AC_Louver_Vane", (2.18, 1.9, 1.82), (0.86, 0.04, 0.06), mat_cobalt, bevel=0.008),
        add_box("AC_Condenser_Body", (2.48, 0.55, 0.54), (0.62, 0.88, 0.82), mat_metal, bevel=0.03),
        add_cylinder(
            "AC_Condenser_FanRing",
            (2.81, 0.55, 0.56),
            0.27,
            0.06,
            mat_wall,
            rotation=(0.0, math.pi / 2.0, 0.0),
        ),
        add_cylinder(
            "AC_Condenser_Core",
            (2.83, 0.55, 0.56),
            0.09,
            0.06,
            mat_cobalt,
            rotation=(0.0, math.pi / 2.0, 0.0),
        ),
        add_cylinder("AC_LineSet", (2.52, 1.38, 1.25), 0.032, 1.4, mat_copper, rotation=(math.pi / 3.2, 0.0, 0.0)),
    ]
    for p in ac_parts:
        assign_zone(p, "AC Repair")

    # 6. Zone_Carpentry (Front-Right Custom Joinery & Cabinet Studio)
    carpentry_parts = [
        add_box("Zone_Carpentry", (1.25, -1.05, 0.62), (1.45, 0.62, 0.98), mat_oak, bevel=0.025),
        add_box("Carpentry_Top", (1.25, -1.05, 1.14), (1.56, 0.72, 0.08), mat_wall, bevel=0.02),
        add_box("Carpentry_Drawer_1", (0.92, -1.38, 0.88), (0.62, 0.04, 0.24), mat_fabric, bevel=0.01),
        add_box("Carpentry_Drawer_2", (0.92, -1.38, 0.56), (0.62, 0.04, 0.28), mat_fabric, bevel=0.01),
        add_box("Carpentry_Door_Right", (1.58, -1.38, 0.72), (0.62, 0.04, 0.58), mat_fabric, bevel=0.01),
        add_cylinder(
            "Carpentry_Pull_1",
            (0.92, -1.42, 0.88),
            0.025,
            0.16,
            mat_gold,
            rotation=(0.0, math.pi / 2.0, 0.0),
        ),
        add_cylinder(
            "Carpentry_Pull_2",
            (0.92, -1.42, 0.56),
            0.025,
            0.16,
            mat_gold,
            rotation=(0.0, math.pi / 2.0, 0.0),
        ),
        add_box("Carpentry_Sawhorse_Trim", (2.35, -1.25, 0.45), (0.48, 0.48, 0.72), mat_oak, bevel=0.02),
    ]
    for p in carpentry_parts:
        assign_zone(p, "Carpentry")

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
    print(f"Exported Mender 3D Home Ecosystem GLB -> {out_glb_path} ({os.path.getsize(out_glb_path)} bytes)")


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
