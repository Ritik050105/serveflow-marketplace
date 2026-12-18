"""
Mender Realistic Residential Home & Landscaped Courtyard Generator (Blender 5.2 LTS)
-----------------------------------------------------------------------------------
Builds a photoreal architectural home cutaway embedded into a real-life landscaped
residential courtyard (mown lawn, stone walkway, timber deck, perimeter cedar fence,
trees/shrubs, exterior AC condenser, bathroom shower, smart electrical & ceiling fan,
autonomous robotic vacuum & joinery study) and exports a compact binary .glb with
embedded numpy procedural PBR textures and empty simulation anchors for Three.js.

Run headless in WSL kali-linux:
  blender --python-use-system-env -b --threads 2 --factory-startup \
    --python generate_home_scene.py -- /path/to/mender-home-ecosystem.glb
"""

import math
import os
import sys
import bpy
import bmesh
import numpy as np
from mathutils import Euler, Vector


def parse_output_path() -> str:
    if "--" in sys.argv:
        idx = sys.argv.index("--")
        if idx + 1 < len(sys.argv):
            return sys.argv[idx + 1]
    return os.path.abspath("mender-home-ecosystem.glb")


def reset_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0


def set_bsdf_input(bsdf, names, value) -> None:
    for name in names:
        sock = bsdf.inputs.get(name)
        if sock is not None:
            sock.default_value = value
            return


def create_procedural_image(name: str, width: int, height: int, pixels_rgba: np.ndarray):
    img = bpy.data.images.new(name=name, width=width, height=height, alpha=True)
    flat = np.clip(pixels_rgba, 0.0, 1.0).astype(np.float32).ravel()
    img.pixels.foreach_set(flat)
    img.pack()
    return img


def make_oak_parquet_image():
    w, h = 256, 256
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    plank_h = 32
    plank_id = np.floor(yy / plank_h)
    plank_x_shift = (plank_id % 3) * 85.0
    col_id = np.floor((xx + plank_x_shift) / 128.0)

    seed = np.sin(plank_id * 12.9898 + col_id * 78.233) * 43758.5453
    tile_tone = seed - np.floor(seed)

    grain = (
        np.sin(yy * 0.45 + np.sin(xx * 0.06 + tile_tone * 6.0) * 3.2) * 0.5 + 0.5
    ) * 0.09
    fine_grain = np.sin(xx * 0.9 + yy * 0.14) * 0.02

    r = 0.62 + (tile_tone - 0.5) * 0.08 + grain + fine_grain
    g = 0.45 + (tile_tone - 0.5) * 0.06 + grain * 0.78 + fine_grain * 0.7
    b = 0.29 + (tile_tone - 0.5) * 0.04 + grain * 0.5 + fine_grain * 0.5

    seam_y = ((yy % plank_h) < 1.3) | ((yy % plank_h) > (plank_h - 1.1))
    seam_x = (((xx + plank_x_shift) % 128.0) < 1.3)
    seam = seam_y | seam_x
    r = np.where(seam, r * 0.68, r)
    g = np.where(seam, g * 0.65, g)
    b = np.where(seam, b * 0.62, b)

    rgba = np.stack([r, g, b, np.ones_like(r)], axis=-1)
    return create_procedural_image("OakParquetTex", w, h, rgba)


def make_marble_tile_image():
    w, h = 256, 256
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    vein1 = np.abs(np.sin((xx * 0.035 + yy * 0.022) + np.sin(yy * 0.05) * 1.4))
    vein2 = np.abs(np.sin((xx * 0.018 - yy * 0.031) + np.cos(xx * 0.04) * 1.6))
    vein = np.power(1.0 - np.minimum(vein1, vein2), 4.5)

    r = 0.93 - vein * 0.24
    g = 0.92 - vein * 0.25
    b = 0.90 - vein * 0.21

    tile = 64.0
    grout = (xx % tile < 2.0) | (yy % tile < 2.0)
    r = np.where(grout, 0.74, r)
    g = np.where(grout, 0.73, g)
    b = np.where(grout, 0.71, b)

    rgba = np.stack([r, g, b, np.ones_like(r)], axis=-1)
    return create_procedural_image("MarbleTileTex", w, h, rgba)


def make_lawn_grass_image():
    w, h = 256, 256
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    rng = np.random.default_rng(42)
    blades = rng.normal(0.0, 0.035, size=(h, w)).astype(np.float32)
    mow_stripe = np.sin(xx * (2.0 * np.pi / 64.0)) * 0.028
    clover_patch = (np.sin(xx * 0.06) * np.cos(yy * 0.07)) * 0.035

    r = 0.16 + blades * 0.65 + mow_stripe * 0.5 + clover_patch * 0.4
    g = 0.34 + blades + mow_stripe + clover_patch * 0.9
    b = 0.13 + blades * 0.4 + mow_stripe * 0.35

    rgba = np.stack([r, g, b, np.ones_like(r)], axis=-1)
    return create_procedural_image("MownLawnTex", w, h, rgba)


def make_stone_paver_image():
    w, h = 256, 256
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    rng = np.random.default_rng(7)
    speckle = rng.normal(0.0, 0.028, size=(h, w)).astype(np.float32)
    wave = np.sin(xx * 0.05 + yy * 0.04) * 0.025
    base = 0.58 + speckle + wave

    r = base * 1.02
    g = base * 0.99
    b = base * 0.94

    rgba = np.stack([r, g, b, np.ones_like(r)], axis=-1)
    return create_procedural_image("StonePaverTex", w, h, rgba)


def make_fabric_weave_image():
    w, h = 128, 128
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    weave = (np.sin(xx * 1.55) * np.cos(yy * 1.55)) * 0.045
    r = 0.85 + weave
    g = 0.81 + weave
    b = 0.75 + weave
    rgba = np.stack([r, g, b, np.ones_like(r)], axis=-1)
    return create_procedural_image("LinenWeaveTex", w, h, rgba)


def make_textured_material(
    name: str,
    image,
    roughness: float = 0.45,
    metallic: float = 0.0,
    uv_scale: float = 1.0,
):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    tex = nt.nodes.new("ShaderNodeTexImage")
    coord = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")

    tex.image = image
    mapping.inputs["Scale"].default_value = (uv_scale, uv_scale, uv_scale)

    set_bsdf_input(bsdf, ["Roughness"], roughness)
    set_bsdf_input(bsdf, ["Metallic"], metallic)

    nt.links.new(coord.outputs["Generated"], mapping.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], tex.inputs["Vector"])
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def make_pbr_material(
    name: str,
    base_color,
    roughness: float = 0.5,
    metallic: float = 0.0,
    emission_color=None,
    emission_strength: float = 0.0,
    transmission: float = 0.0,
    alpha: float = 1.0,
):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    if bsdf is None:
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")

    set_bsdf_input(bsdf, ["Base Color"], (*base_color[:3], 1.0))
    set_bsdf_input(bsdf, ["Roughness"], roughness)
    set_bsdf_input(bsdf, ["Metallic"], metallic)
    if transmission > 0:
        set_bsdf_input(bsdf, ["Transmission Weight", "Transmission"], transmission)
    if alpha < 1.0:
        set_bsdf_input(bsdf, ["Alpha"], alpha)
        mat.blend_method = "BLEND" if hasattr(mat, "blend_method") else "OPAQUE"
    if emission_color is not None and emission_strength > 0:
        set_bsdf_input(bsdf, ["Emission Color", "Emission"], (*emission_color[:3], 1.0))
        set_bsdf_input(bsdf, ["Emission Strength"], emission_strength)
    return mat


def add_bevel(obj, width: float = 0.015, segments: int = 2) -> None:
    mod = obj.modifiers.new(name="Bevel", type="BEVEL")
    mod.width = width
    mod.segments = segments
    mod.limit_method = "ANGLE"


def smooth_shade(obj) -> None:
    if obj.type == "MESH" and obj.data and obj.data.polygons:
        for poly in obj.data.polygons:
            poly.use_smooth = True


def add_box(
    name: str,
    size,
    location,
    material,
    bevel: float = 0.012,
    rotation=(0.0, 0.0, 0.0),
    parent=None,
):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(location)
    obj.rotation_euler = Euler(rotation, "XYZ")
    obj.scale = Vector(size)
    obj.data.materials.append(material)
    bpy.context.collection.objects.link(obj)
    if parent is not None:
        obj.parent = parent
    if bevel > 0:
        add_bevel(obj, width=bevel, segments=2)
    return obj


def add_cylinder(
    name: str,
    radius: float,
    depth: float,
    location,
    material,
    vertices: int = 24,
    rotation=(0.0, 0.0, 0.0),
    parent=None,
):
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        cap_tris=False,
        segments=vertices,
        radius1=radius,
        radius2=radius,
        depth=depth,
    )
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(location)
    obj.rotation_euler = Euler(rotation, "XYZ")
    obj.data.materials.append(material)
    smooth_shade(obj)
    bpy.context.collection.objects.link(obj)
    if parent is not None:
        obj.parent = parent
    return obj


def add_cone(
    name: str,
    r1: float,
    r2: float,
    depth: float,
    location,
    material,
    vertices: int = 16,
    parent=None,
):
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        cap_tris=False,
        segments=vertices,
        radius1=r1,
        radius2=r2,
        depth=depth,
    )
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(location)
    obj.data.materials.append(material)
    smooth_shade(obj)
    bpy.context.collection.objects.link(obj)
    if parent is not None:
        obj.parent = parent
    return obj


def add_sphere(
    name: str,
    radius: float,
    location,
    material,
    scale=(1.0, 1.0, 1.0),
    subdivisions: int = 2,
    parent=None,
):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdivisions, radius=radius)
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(location)
    obj.scale = Vector(scale)
    obj.data.materials.append(material)
    smooth_shade(obj)
    bpy.context.collection.objects.link(obj)
    if parent is not None:
        obj.parent = parent
    return obj


def add_empty(name: str, location):
    empty = bpy.data.objects.new(name, None)
    empty.empty_display_type = "PLAIN_AXES"
    empty.empty_display_size = 0.25
    empty.location = Vector(location)
    bpy.context.collection.objects.link(empty)
    return empty


def build_courtyard_tree(name_prefix: str, x: float, y: float, scale_factor: float, mats):
    """Builds a sculpted neighborhood tree with natural bark trunk & layered canopy."""
    s = scale_factor
    add_cone(
        f"{name_prefix}_Trunk",
        0.13 * s,
        0.065 * s,
        1.55 * s,
        (x, y, -0.22 + 0.77 * s),
        mats["bark"],
        vertices=12,
    )
    canopy_offsets = [
        (0.0, 0.0, 1.75, 0.85, (1.05, 1.05, 0.82), "leaf_dark"),
        (-0.35, 0.22, 1.52, 0.62, (1.0, 0.96, 0.84), "leaf_bright"),
        (0.38, -0.18, 1.62, 0.58, (0.98, 1.04, 0.86), "leaf_bright"),
        (0.06, 0.10, 2.22, 0.64, (1.0, 1.0, 0.88), "leaf_bright"),
    ]
    for idx, (ox, oy, oz, rad, sc, mat_key) in enumerate(canopy_offsets):
        add_sphere(
            f"{name_prefix}_Canopy_{idx}",
            rad * s,
            (x + ox * s, y + oy * s, -0.22 + oz * s),
            mats[mat_key],
            scale=sc,
            subdivisions=2,
        )


def build_shrub(name: str, x: float, y: float, r: float, mats, bright: bool = False):
    mat = mats["leaf_bright"] if bright else mats["leaf_dark"]
    add_sphere(
        name,
        r,
        (x, y, -0.22 + r * 0.62),
        mat,
        scale=(1.15, 1.05, 0.72),
        subdivisions=2,
    )


def build_scene(out_path: str) -> None:
    reset_scene()

    # Procedural textures
    oak_img = make_oak_parquet_image()
    marble_img = make_marble_tile_image()
    lawn_img = make_lawn_grass_image()
    paver_img = make_stone_paver_image()
    linen_img = make_fabric_weave_image()

    # Materials
    mats = {
        "lawn": make_textured_material("Lawn_Grass", lawn_img, roughness=0.92, uv_scale=6.5),
        "paver": make_textured_material("Stone_Paver", paver_img, roughness=0.78, uv_scale=2.2),
        "gravel": make_pbr_material("Drainage_Gravel", (0.48, 0.46, 0.43), roughness=0.94),
        "plinth": make_pbr_material("Plaster_Foundation", (0.31, 0.29, 0.28), roughness=0.82),
        "wall_warm": make_pbr_material("Wall_WarmAlabaster", (0.91, 0.88, 0.83), roughness=0.80),
        "wall_sage": make_pbr_material("Wall_DeepOliveSage", (0.21, 0.28, 0.24), roughness=0.76),
        "oak": make_textured_material("Oak_Parquet", oak_img, roughness=0.40, uv_scale=3.4),
        "cedar": make_pbr_material("Cedar_Slats", (0.50, 0.31, 0.17), roughness=0.58),
        "walnut": make_pbr_material("Walnut_Joinery", (0.23, 0.14, 0.09), roughness=0.38),
        "marble": make_textured_material("Marble_Tile", marble_img, roughness=0.22, uv_scale=2.6),
        "sofa_linen": make_textured_material("Sofa_Linen", linen_img, roughness=0.86, uv_scale=4.0),
        "cushion_cobalt": make_pbr_material("Accent_Cobalt", (0.14, 0.26, 0.72), roughness=0.80),
        "rug": make_pbr_material("Woven_Rug", (0.76, 0.71, 0.64), roughness=0.95),
        "copper": make_pbr_material("Copper_Hardware", (0.76, 0.43, 0.24), roughness=0.28, metallic=0.88),
        "chrome": make_pbr_material("Chrome_Steel", (0.86, 0.88, 0.90), roughness=0.14, metallic=0.96),
        "dark_bronze": make_pbr_material("Bronze_Metal", (0.13, 0.11, 0.12), roughness=0.36, metallic=0.78),
        "glass": make_pbr_material("Architectural_Glass", (0.82, 0.91, 0.96), roughness=0.06, transmission=0.88, alpha=0.42),
        "appliance_white": make_pbr_material("Matte_Enamel", (0.95, 0.95, 0.96), roughness=0.30),
        "appliance_slate": make_pbr_material("Anodized_Slate", (0.19, 0.21, 0.24), roughness=0.34, metallic=0.55),
        "lamp_glow": make_pbr_material(
            "Warm_Lamp_Glow",
            (1.0, 0.88, 0.66),
            roughness=0.25,
            emission_color=(1.0, 0.80, 0.44),
            emission_strength=1.15,
        ),
        "led_cool": make_pbr_material(
            "AC_Status_LED",
            (0.24, 0.64, 1.0),
            roughness=0.2,
            emission_color=(0.24, 0.64, 1.0),
            emission_strength=1.4,
        ),
        "bark": make_pbr_material("Tree_Bark", (0.26, 0.19, 0.14), roughness=0.90),
        "leaf_dark": make_pbr_material("Foliage_Pine", (0.13, 0.28, 0.16), roughness=0.78),
        "leaf_bright": make_pbr_material("Foliage_Boxwood", (0.21, 0.39, 0.20), roughness=0.74),
        "cushion_patio": make_pbr_material("Patio_Taupe", (0.78, 0.74, 0.68), roughness=0.85),
    }

    # =========================================================================
    # 1. REAL-LIFE LANDSCAPED COURTYARD & SITE WORK
    # =========================================================================
    # Rich mown lawn surround (sits at z=-0.24 top surface, safely below home slab top z=0)
    add_box("Yard_Lawn_Ground", (19.0, 15.5, 0.16), (0.2, 0.2, -0.32), mats["lawn"], bevel=0.0)

    # Drainage gravel trench framing home base
    add_box("Foundation_Gravel_Bed", (8.1, 5.9, 0.05), (-0.1, 0.15, -0.225), mats["gravel"], bevel=0.01)

    # Home concrete plinth & architectural stone steps up to living porch
    add_box("Home_Concrete_Plinth", (7.4, 5.2, 0.22), (0.0, 0.0, -0.11), mats["plinth"], bevel=0.02)

    # Front walkway pavers leading from street front (y=-6.4) up two stone steps to entry
    step_ys = [-2.95, -3.55, -4.15, -4.75, -5.35, -5.95]
    for i, sy in enumerate(step_ys):
        add_box(f"Walkway_Paver_{i}", (1.35, 0.48, 0.05), (-1.45, sy, -0.215), mats["paver"], bevel=0.012)
    add_box("Entry_Porch_Step_Low", (1.65, 0.44, 0.10), (-1.45, -2.72, -0.19), mats["paver"], bevel=0.012)
    add_box("Entry_Porch_Step_High", (1.65, 0.40, 0.18), (-1.45, -2.52, -0.11), mats["paver"], bevel=0.012)

    # Exterior AC concrete/stone service pad on east side (x=4.25, y=-0.35)
    add_box("Exterior_AC_Service_Pad", (1.55, 2.35, 0.06), (4.25, -0.35, -0.21), mats["paver"], bevel=0.015)

    # Right courtyard timber deck patio + lounge chairs
    add_box("Patio_Timber_Deck", (3.1, 2.9, 0.08), (5.5, 1.5, -0.20), mats["cedar"], bevel=0.01)
    # Minimalist outdoor lounge chairs & stone table on deck
    for idx, (cx, cy, rot_z) in enumerate([(4.9, 2.1, -0.45), (6.05, 1.9, 0.42)]):
        add_box(f"Patio_Chair_Base_{idx}", (0.68, 0.68, 0.22), (cx, cy, -0.05), mats["dark_bronze"], bevel=0.01, rotation=(0, 0, rot_z))
        add_box(f"Patio_Chair_Cushion_{idx}", (0.62, 0.62, 0.11), (cx, cy, 0.10), mats["cushion_patio"], bevel=0.02, rotation=(0, 0, rot_z))
        add_box(f"Patio_Chair_Back_{idx}", (0.62, 0.11, 0.42), (cx - math.sin(rot_z) * 0.26, cy + math.cos(rot_z) * 0.26, 0.30), mats["cushion_patio"], bevel=0.02, rotation=(0.14, 0, rot_z))
    add_cylinder("Patio_Side_Table_Top", 0.32, 0.04, (5.48, 1.35, 0.16), mats["marble"], vertices=24)
    add_cylinder("Patio_Side_Table_Leg", 0.05, 0.30, (5.48, 1.35, -0.01), mats["dark_bronze"], vertices=16)

    # Perimeter architectural cedar privacy fence (rear y=6.2 and west x=-7.4) so cutaway stays open
    for px in [-7.4, -5.0, -2.5, 0.0, 2.5, 5.0, 7.6]:
        add_box(f"Fence_Post_Rear_{px}", (0.09, 0.09, 1.55), (px, 6.15, 0.55), mats["dark_bronze"], bevel=0.008)
    for py in [3.8, 1.4, -1.0, -3.4]:
        add_box(f"Fence_Post_West_{py}", (0.09, 0.09, 1.55), (-7.4, py, 0.55), mats["dark_bronze"], bevel=0.008)
    for z_slat in [0.10, 0.34, 0.58, 0.82, 1.06, 1.28]:
        add_box(f"Fence_Rail_Rear_{z_slat:.2f}", (15.0, 0.045, 0.16), (0.1, 6.15, z_slat), mats["cedar"], bevel=0.006)
        add_box(f"Fence_Rail_West_{z_slat:.2f}", (0.045, 9.6, 0.16), (-7.4, 1.35, z_slat), mats["cedar"], bevel=0.006)

    # Architectural courtyard trees & foundation shrubs
    build_courtyard_tree("Tree_RearWest", -5.8, 4.3, 1.25, mats)
    build_courtyard_tree("Tree_RearEast", 6.2, 4.5, 1.15, mats)
    build_courtyard_tree("Tree_WestSide", -5.9, -1.8, 0.92, mats)
    for idx, (sx, sy, sr, br) in enumerate([
        (-3.2, -3.05, 0.36, True),
        (-2.5, -3.0, 0.28, False),
        (-0.3, -3.02, 0.34, True),
        (0.55, -3.05, 0.30, False),
        (2.4, -3.0, 0.38, True),
        (-4.3, 1.5, 0.42, False),
        (-4.4, 2.35, 0.34, True),
        (7.1, 0.2, 0.38, True),
        (7.0, 2.7, 0.42, False),
    ]):
        build_shrub(f"Garden_Shrub_{idx}", sx, sy, sr, mats, bright=br)

    # Illuminated outdoor pathway bollard fixtures
    for idx, (bx, by) in enumerate([(-2.32, -3.45), (-2.32, -5.25), (3.85, 0.4)]):
        add_cylinder(f"Garden_Bollard_Post_{idx}", 0.045, 0.56, (bx, by, 0.04), mats["dark_bronze"], vertices=16)
        add_cylinder(f"Garden_Bollard_Glow_{idx}", 0.042, 0.12, (bx, by, 0.36), mats["lamp_glow"], vertices=16)

    # =========================================================================
    # 2. FLOOR SLABS & INTERIOR PARTITIONS (TOP OF FLOOR = z=0.04)
    # =========================================================================
    # Living & Kitchen oak parquet floor (left & center x=-3.6 to +0.8)
    add_box("Floor_Living_Oak", (4.4, 5.0, 0.04), (-1.4, 0.0, 0.02), mats["oak"], bevel=0.005)
    # Bathroom & Utility marble tile floor (right x=+0.8 to +3.6)
    add_box("Floor_Bath_Marble", (2.8, 5.0, 0.04), (2.2, 0.0, 0.02), mats["marble"], bevel=0.005)

    # Cutaway exterior shell walls (rear y=+2.42, west x=-3.52, east wall with sliding glass/AC pass-through)
    add_box("Wall_Rear_Main", (7.2, 0.16, 2.75), (0.0, 2.42, 1.375), mats["wall_warm"], bevel=0.015)
    add_box("Wall_West_Main", (0.16, 5.0, 2.75), (-3.52, 0.0, 1.375), mats["wall_warm"], bevel=0.015)
    # East wall up to sliding patio door opening (rear half + front wall segment)
    add_box("Wall_East_SouthSeg", (0.16, 2.5, 2.75), (3.52, -1.25, 1.375), mats["wall_warm"], bevel=0.015)
    add_box("Wall_East_NorthSeg", (0.16, 1.1, 2.75), (3.52, 1.95, 1.375), mats["wall_warm"], bevel=0.015)
    # Living/Bathroom interior partition wall (leaves doorway passage near y=-1.6)
    add_box("Wall_Divider_Interior", (0.14, 3.0, 2.70), (0.8, 0.9, 1.35), mats["wall_sage"], bevel=0.012)

    # Architectural cutaway roof cornice crown (open overhead for clear inspection)
    add_box("Cornice_Trim_Rear", (7.36, 0.24, 0.10), (0.0, 2.44, 2.78), mats["walnut"], bevel=0.01)
    add_box("Cornice_Trim_West", (0.24, 5.16, 0.10), (-3.54, 0.0, 2.78), mats["walnut"], bevel=0.01)

    # Picture window in west wall letting real-time sunlight stream across oak floor
    add_box("West_Window_Frame", (0.22, 1.65, 1.35), (-3.52, -0.35, 1.48), mats["dark_bronze"], bevel=0.01)
    add_box("West_Window_Glass", (0.03, 1.52, 1.22), (-3.52, -0.35, 1.48), mats["glass"], bevel=0.0)

    # =========================================================================
    # 3. ZONE_CARPENTRY & ZONE_CLEANING: LIVING LOUNGE + KITCHENETTE + ROBOVAC
    # =========================================================================
    # Woven area rug
    add_box("Living_Rug", (2.5, 1.9, 0.015), (-1.45, -0.55, 0.048), mats["rug"], bevel=0.008)

    # Designer linen sectional sofa
    add_box("Sofa_Frame_Base", (2.05, 0.82, 0.22), (-1.55, 0.55, 0.15), mats["walnut"], bevel=0.015)
    add_box("Sofa_Seat_L", (0.96, 0.74, 0.16), (-2.04, 0.52, 0.34), mats["sofa_linen"], bevel=0.03)
    add_box("Sofa_Seat_R", (0.96, 0.74, 0.16), (-1.06, 0.52, 0.34), mats["sofa_linen"], bevel=0.03)
    add_box("Sofa_Backrest", (2.02, 0.18, 0.54), (-1.55, 0.88, 0.56), mats["sofa_linen"], bevel=0.03)
    add_box("Sofa_Arm_L", (0.16, 0.82, 0.44), (-2.52, 0.55, 0.44), mats["sofa_linen"], bevel=0.025)
    add_box("Sofa_Arm_R", (0.16, 0.82, 0.44), (-0.58, 0.55, 0.44), mats["sofa_linen"], bevel=0.025)
    add_box("Sofa_Pillow_1", (0.34, 0.14, 0.34), (-2.12, 0.70, 0.56), mats["cushion_cobalt"], bevel=0.03, rotation=(0.18, 0.0, 0.16))
    add_box("Sofa_Pillow_2", (0.34, 0.14, 0.34), (-0.98, 0.70, 0.56), mats["cushion_cobalt"], bevel=0.03, rotation=(0.18, 0.0, -0.16))

    # Crafted walnut coffee table + decor bowl
    add_cylinder("Coffee_Table_Top", 0.46, 0.045, (-1.55, -0.52, 0.38), mats["walnut"], vertices=32)
    for lx, ly in [(-1.74, -0.68), (-1.36, -0.68), (-1.55, -0.32)]:
        add_cylinder(f"Coffee_Leg_{lx:.2f}", 0.026, 0.34, (lx, ly, 0.21), mats["dark_bronze"], vertices=14)
    add_cylinder("Coffee_Ceramic_Bowl", 0.13, 0.055, (-1.55, -0.52, 0.43), mats["wall_sage"], vertices=24)

    # Custom walnut bookshelf & joinery desk against West Wall (Carpentry anchor)
    add_box("Joinery_Bookshelf_Carcass", (0.36, 1.35, 1.95), (-3.22, 1.45, 1.02), mats["walnut"], bevel=0.012)
    for sz in [0.45, 0.92, 1.38, 1.84]:
        add_box(f"Joinery_Shelf_{sz:.2f}", (0.34, 1.28, 0.032), (-3.21, 1.45, sz), mats["cedar"], bevel=0.008)
    add_box("Carpentry_Sideboard", (0.48, 1.45, 0.72), (-3.15, -1.55, 0.40), mats["walnut"], bevel=0.015)

    # Rear compact kitchenette counter + backsplash
    add_box("Kitchen_Cabinet_Run", (2.6, 0.62, 0.86), (-1.5, 2.04, 0.47), mats["wall_sage"], bevel=0.012)
    add_box("Kitchen_Marble_Counter", (2.64, 0.66, 0.05), (-1.5, 2.04, 0.92), mats["marble"], bevel=0.01)
    add_cylinder("Kitchen_Faucet_Stem", 0.018, 0.28, (-0.95, 2.15, 1.08), mats["chrome"], vertices=16)

    # Upright HEPA floor vacuum beside cabinet + Autonomous Robotic Vacuum on living floor!
    add_cylinder("Home_Vacuum_Base", 0.14, 0.09, (-0.32, 1.75, 0.09), mats["dark_bronze"], vertices=24)
    add_cylinder("Home_Vacuum_Wand", 0.024, 0.95, (-0.32, 1.75, 0.58), mats["chrome"], vertices=16)
    add_cylinder("Home_Vacuum_Canister", 0.075, 0.34, (-0.32, 1.71, 0.62), mats["copper"], vertices=20)

    # Autonomous Robotic Vacuum empty + body (Three.js drives Robovac_Unit cleanly!)
    robovac_anchor = add_empty("Robovac_Unit", (-1.45, -1.25, 0.045))
    add_cylinder("Robovac_Chassis", 0.175, 0.075, (0.0, 0.0, 0.038), mats["appliance_slate"], vertices=28, parent=robovac_anchor)
    add_cylinder("Robovac_Copper_Trim", 0.18, 0.016, (0.0, 0.0, 0.072), mats["copper"], vertices=28, parent=robovac_anchor)
    add_cylinder("Robovac_Lidar_Turret", 0.042, 0.026, (0.0, 0.03, 0.088), mats["led_cool"], vertices=18, parent=robovac_anchor)

    # =========================================================================
    # 4. ZONE_AC: SPLIT INDOOR UNIT + EXTERIOR CONDENSER + SPINNING FAN ROTOR
    # =========================================================================
    # Indoor sleek wall-mounted split AC over lounge rear wall
    add_box("AC_Indoor_Unit", (1.12, 0.24, 0.31), (-1.55, 2.20, 2.15), mats["appliance_white"], bevel=0.025)
    add_box("AC_Indoor_Vent", (1.02, 0.05, 0.07), (-1.55, 2.09, 2.04), mats["dark_bronze"], bevel=0.008)
    add_box("AC_Indoor_LED_Bar", (0.14, 0.015, 0.018), (-1.12, 2.08, 2.20), mats["led_cool"], bevel=0.003)

    # Exterior AC Condenser unit sitting cleanly on stone service pad (east yard)
    add_box("AC_Outdoor_Condenser", (0.44, 0.92, 0.72), (4.22, -0.35, 0.18), mats["appliance_slate"], bevel=0.02)
    add_cylinder(
        "AC_Outdoor_Grille_Ring",
        0.27,
        0.04,
        (4.45, -0.35, 0.20),
        mats["dark_bronze"],
        vertices=28,
        rotation=(0.0, math.pi / 2.0, 0.0),
    )
    ac_rotor = add_empty("AC_Fan_Rotor", (4.42, -0.35, 0.20))
    for i in range(3):
        ang = i * (2.0 * math.pi / 3.0)
        add_box(
            f"AC_Blade_{i}",
            (0.012, 0.21, 0.06),
            (0.0, math.cos(ang) * 0.11, math.sin(ang) * 0.11),
            mats["copper"],
            bevel=0.004,
            rotation=(ang, 0.24, 0.0),
            parent=ac_rotor,
        )

    # =========================================================================
    # 5. ZONE_ELECTRICAL: BREAKER PANEL, CONDUIT, SMART THERMOSTAT & CEILING FAN
    # =========================================================================
    # Smart electrical distribution panel + copper conduit along divider wall
    add_box("Electrical_Breaker_Panel", (0.08, 0.52, 0.74), (0.71, -0.05, 1.46), mats["appliance_slate"], bevel=0.012)
    add_box("Electrical_Breaker_Door", (0.02, 0.44, 0.64), (0.66, -0.05, 1.46), mats["copper"], bevel=0.008)
    add_cylinder("Electrical_Conduit_Main", 0.018, 1.15, (0.71, -0.05, 2.28), mats["copper"], vertices=14)
    add_cylinder("Smart_Thermostat_Dial", 0.065, 0.035, (0.70, -0.58, 1.46), mats["dark_bronze"], vertices=24, rotation=(0.0, math.pi / 2.0, 0.0))
    add_cylinder("Smart_Thermostat_Screen", 0.052, 0.012, (0.68, -0.58, 1.46), mats["led_cool"], vertices=24, rotation=(0.0, math.pi / 2.0, 0.0))

    # Architectural ceiling beam + rotating ceiling fan + warm luminaire above living lounge
    add_box("Living_Ceiling_Beam", (3.8, 0.22, 0.14), (-1.55, -0.10, 2.68), mats["walnut"], bevel=0.01)
    add_cylinder("Ceiling_Fan_Downrod", 0.028, 0.36, (-1.55, -0.10, 2.45), mats["dark_bronze"], vertices=16)

    fan_rotor = add_empty("Ceiling_Fan_Rotor", (-1.55, -0.10, 2.26))
    add_cylinder("Ceiling_Fan_Hub", 0.11, 0.09, (0.0, 0.0, 0.0), mats["dark_bronze"], vertices=24, parent=fan_rotor)
    add_cylinder("Ceiling_Fan_LightGlow", 0.082, 0.04, (0.0, 0.0, -0.055), mats["lamp_glow"], vertices=24, parent=fan_rotor)
    for i in range(3):
        ang = i * (2.0 * math.pi / 3.0)
        add_box(
            f"Ceiling_Fan_Blade_{i}",
            (0.62, 0.15, 0.016),
            (math.cos(ang) * 0.38, math.sin(ang) * 0.38, 0.015),
            mats["walnut"],
            bevel=0.005,
            rotation=(0.14, 0.0, ang),
            parent=fan_rotor,
        )

    # =========================================================================
    # 6. ZONE_PLUMBING: BATHROOM VANITY, RAIN SHOWER ENCLOSURE & CHROME PIPING
    # =========================================================================
    # Floating oak/walnut vanity + marble sink basin + glowing mirror bar
    add_box("Bath_Vanity_Cabinet", (0.52, 1.05, 0.56), (1.14, 1.55, 0.56), mats["walnut"], bevel=0.015)
    add_box("Bath_Vanity_Counter", (0.56, 1.09, 0.045), (1.14, 1.55, 0.86), mats["marble"], bevel=0.01)
    add_cylinder("Bath_Vessel_Basin", 0.19, 0.11, (1.16, 1.55, 0.94), mats["appliance_white"], vertices=28)
    add_cylinder("Bath_Faucet_Chrome", 0.016, 0.22, (1.00, 1.55, 0.99), mats["chrome"], vertices=16)
    add_box("Bath_Mirror_Frame", (0.03, 0.86, 0.94), (0.89, 1.55, 1.56), mats["lamp_glow"], bevel=0.01)
    add_box("Bath_Mirror_Face", (0.035, 0.78, 0.86), (0.90, 1.55, 1.56), mats["chrome"], bevel=0.005)

    # Walk-in glass shower enclosure + copper exposed riser + rain showerhead
    add_box("Shower_Stone_Tray", (1.25, 1.25, 0.06), (2.78, 1.65, 0.07), mats["marble"], bevel=0.01)
    add_box("Shower_Glass_Screen", (0.03, 1.20, 2.05), (2.15, 1.65, 1.12), mats["glass"], bevel=0.005)
    add_cylinder("Shower_Copper_Riser", 0.018, 1.85, (2.82, 2.24, 1.18), mats["copper"], vertices=16)
    add_cylinder("Shower_Arm_Horiz", 0.015, 0.36, (2.82, 2.06, 2.10), mats["chrome"], vertices=14, rotation=(math.pi / 2.0, 0.0, 0.0))
    add_cylinder("Shower_Rain_Head", 0.14, 0.025, (2.82, 1.86, 2.08), mats["chrome"], vertices=24)

    # Copper cold/hot supply lines visible along bathroom wall
    add_cylinder("Plumbing_Supply_Pipe_A", 0.016, 1.6, (2.10, 2.30, 0.85), mats["copper"], vertices=14)
    add_cylinder("Plumbing_Supply_Pipe_B", 0.016, 1.6, (2.22, 2.30, 0.85), mats["copper"], vertices=14)

    # =========================================================================
    # 7. INTERACTIVE ZONE & PARTICLE EMITTER ANCHORS (For Real-Time Three.js)
    # =========================================================================
    add_empty("Zone_AC", (-1.55, 2.05, 1.95))
    add_empty("Zone_Plumbing", (2.60, 1.62, 1.20))
    add_empty("Zone_Electrical", (-1.20, -0.08, 1.75))
    add_empty("Zone_Cleaning", (-1.35, -0.95, 0.36))
    add_empty("Zone_Carpentry", (-3.00, 0.45, 1.05))
    add_empty("AC_Vent_Emitter", (-1.55, 1.98, 2.00))
    add_empty("Shower_Emitter", (2.82, 1.86, 2.02))


def export_glb(filepath: str) -> None:
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=filepath,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_materials="EXPORT",
        export_extras=True,
        export_draco_mesh_compression_enable=False,
    )


def main() -> None:
    out_path = parse_output_path()
    build_scene(out_path)
    export_glb(out_path)
    size_bytes = os.path.getsize(out_path) if os.path.exists(out_path) else 0
    print(f"[Mender Blender] Exported realistic courtyard residence GLB -> {out_path} ({size_bytes} bytes)")


if __name__ == "__main__":
    main()
