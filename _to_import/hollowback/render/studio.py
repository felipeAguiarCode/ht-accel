"""Render a Hollowback GLB in a Cycles studio.

From the project root, run e.g.
    blender -b -P render/studio.py -- normal 1440 32
Arguments: normal|pulse|rally [width [samples [front|rear]]]
"""

import math
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector


if not bpy.app.background:
    raise RuntimeError("Run in Blender background mode. See README.md.")

args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
folder = Path(__file__).resolve().parent
mode = args[0] if args else "normal"
if mode not in {"normal", "pulse", "rally"}:
    raise ValueError("Choose normal, pulse or rally")
w = int(args[1]) if len(args) > 1 else 1440
samples = int(args[2]) if len(args) > 2 else 48
view = args[3] if len(args) > 3 else "front"
if view not in {"front", "rear"}:
    raise ValueError("Choose front or rear")
if w < 16 or samples < 1:
    raise ValueError("Supply a positive sample count and a width of at least 16 pixels")

# glTF +Z (driver side) becomes Blender -Y. The car's nose remains at -X.
side = -1 if mode == "pulse" else 1
direction = -1 if view == "rear" else 1
suf = "" if mode == "normal" else "-" + mode
source = folder.parent / "dist" / ("hollowback" + suf + ".glb")
if not source.exists():
    raise FileNotFoundError(f"Extract the Hollowback models first. Expected {source}")

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.name = "Hollowback"
scene.render.engine = "CYCLES"
scene.cycles.samples = samples
try:
    import _cycles

    scene.cycles.use_denoising = bool(_cycles.with_openimagedenoise)
except (AttributeError, ImportError):
    scene.cycles.use_denoising = False
scene.cycles.max_bounces = 5
scene.cycles.transparent_max_bounces = 10
scene.cycles.diffuse_bounces = 2
scene.cycles.glossy_bounces = 3
scene.cycles.use_adaptive_sampling = True
scene.cycles.sample_clamp_indirect = 4.0
scene.render.resolution_x = w
scene.render.resolution_y = round(w * 9 / 16)
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_depth = "16"
angle = "-rear" if view == "rear" else ""
scene.render.filepath = str(folder / f"{source.stem}{angle}-{w}.png")
scene.world = bpy.data.worlds.new("Gallery")
scene.world.use_nodes = True
bg = scene.world.node_tree.nodes.get("Background")
bg.inputs[0].default_value = (0.56, 0.58, 0.61, 1)
bg.inputs[1].default_value = 0.34

bpy.ops.import_scene.gltf(filepath=str(source))
vehicle = [obj for obj in scene.objects if obj.type == "MESH"]
print("Hollowback", source.name, len(vehicle), "meshes")


def linear_rgb(rgb):
    def convert(x):
        x /= 255
        return x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4

    return tuple(convert((rgb >> shift) & 255) for shift in (16, 8, 0))


def glazing(material, surface):
    # Treat the thin glazing as a coated, coloured sheet. Keep the seats legible under studio light.
    tint, transmission = {
        "normal": (0x332829, 0.50),
        "pulse": (0x540E88, 0.47),
        "rally": (0x172330, 0.49),
    }[mode]
    rgb = linear_rgb(tint)
    tree = material.node_tree
    for key, value in {
        "Alpha": 1.0,
        "Base Color": (*rgb, 1.0),
        "Roughness": 0.105,
        "Metallic": 0.54,
        "Coat Weight": 0.39,
        "Coat Roughness": 0.087,
        "Transmission Weight": 0.0,
        "Emission Strength": 0.0,
    }.items():
        socket = surface.inputs[key]
        for link in list(socket.links):
            tree.links.remove(link)
        socket.default_value = value
    output = next(n for n in tree.nodes if n.type == "OUTPUT_MATERIAL")
    mix = tree.nodes.new("ShaderNodeMixShader")
    clear = tree.nodes.new("ShaderNodeBsdfTransparent")
    clear.inputs[0].default_value = (*[0.61 + 0.39 * v for v in rgb], 1)
    # Let the softboxes illuminate objects through the sloped windshield.
    rays = tree.nodes.new("ShaderNodeLightPath")
    amount = tree.nodes.new("ShaderNodeMath")
    amount.operation = "MAXIMUM"
    amount.inputs[0].default_value = transmission
    tree.links.new(rays.outputs["Is Shadow Ray"], amount.inputs[1])
    tree.links.new(amount.outputs[0], mix.inputs[0])
    tree.links.new(surface.outputs[0], mix.inputs[1])
    tree.links.new(clear.outputs[0], mix.inputs[2])
    tree.links.new(mix.outputs[0], output.inputs[0])


for material in bpy.data.materials:
    if not material.use_nodes:
        continue
    bs = next(
        (n for n in material.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None
    )
    if bs is None:
        continue
    if material.name.startswith("Canopy glass"):
        glazing(material, bs)
    elif material.name in {"Metal Maniacs", "Acceleron", "Rally"}:
        # Keep the paint colours and graphic maps embedded in each GLB.
        bs.inputs["Coat Weight"].default_value = {"normal": 0.74, "pulse": 0.71, "rally": 0.61}[mode]
        bs.inputs["Coat Roughness"].default_value = 0.13
    elif material.name in {"Polished rim", "Exhaust • rolled edge", "chrome"}:
        # Retain narrow reflections on the machined wheel lips and exhaust outlets.
        bs.inputs["Metallic"].default_value = 0.925
        bs.inputs["Roughness"].default_value = 0.148


def place(obj, target):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat("-Z", "Y").to_euler()


def mirror(point):
    return (direction * point[0], side * point[1], point[2])


def panel(name, loc, target, x, y, power, color, visible=True):
    data = bpy.data.lights.new(name, "AREA")
    data.energy = power
    data.shape = "RECTANGLE"
    data.size = x
    data.size_y = y
    data.color = color
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    obj.location = mirror(loc)
    place(obj, mirror(target))
    obj.visible_glossy = visible
    return obj


def finish(name, rgb, rough=0.7, met=0.015):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bs = m.node_tree.nodes.get("Principled BSDF")
    bs.inputs["Base Color"].default_value = (*rgb, 1)
    bs.inputs["Roughness"].default_value = rough
    bs.inputs["Metallic"].default_value = met
    return m


def frame_vehicle(cam):
    # Fit every edition from the projected body, canopy, wheels and aero parts.
    cam.data.sensor_fit = "HORIZONTAL"
    bpy.context.view_layer.update()
    view_matrix = cam.matrix_world.inverted()
    low, high = np.full(2, np.inf), np.full(2, -np.inf)
    for part in vehicle:
        if part.hide_render or not len(part.data.vertices):
            continue
        matrix = np.asarray(view_matrix @ part.matrix_world)
        xyz = np.empty(len(part.data.vertices) * 3, dtype=np.float32)
        part.data.vertices.foreach_get("co", xyz)
        coords = xyz.reshape((-1, 3)) @ matrix[:3, :3].T + matrix[:3, 3]
        projected = coords[:, :2] / -coords[:, 2:3]
        low = np.minimum(low, projected.min(axis=0))
        high = np.maximum(high, projected.max(axis=0))
    aspect = scene.render.resolution_y / w
    zoom = min(np.array([0.857, 0.790 * aspect]) / (high - low))
    cam.data.lens = cam.data.sensor_width * zoom
    center = (high + low) * (0.5 * zoom)
    cam.data.shift_x = center[0]
    cam.data.shift_y = center[1] + 0.009
    print(f"Lens {cam.data.lens:.1f} mm, projected size {zoom * (high - low)}")


# Seamless floor with a curved return behind the car.
camera_position = {
    "normal": (-7.35, -8.24, 3.78),
    "pulse": (-7.35, -8.24, 3.78),
    "rally": (-5.67, -10.08, 3.26),
}[mode]
cx, cy, _ = mirror(camera_position)
horizontal_distance = math.hypot(cx, cy)
dx, dy = -cx / horizontal_distance, -cy / horizontal_distance
pts = [(-25, -0.002), (1.6, -0.002), (2.3, -0.002)]
for i in range(25):
    a = i / 24 * math.pi / 2
    pts.append((3.65 + 1.8 * math.sin(a), 1.8 - 1.8 * math.cos(a) - 0.002))
pts.append((5.45, 12))
verts = [(dx * r - dy * s, dy * r + dx * s, h) for r, h in pts for s in [-26, 26]]
mesh = bpy.data.meshes.new("Cyc")
mesh.from_pydata(
    verts, [], [(k, k + 2, k + 3, k + 1) for k in range(0, len(verts) - 2, 2)]
)
mesh.update()
for face in mesh.polygons:
    face.use_smooth = True
obj = bpy.data.objects.new("Cyc", mesh)
scene.collection.objects.link(obj)
# Neutral steel sweep. The darker rally paint needs a little more separation.
floor = (0.092, 0.098, 0.108) if mode != "rally" else (0.115, 0.122, 0.134)
mesh.materials.append(finish("Steel grey", floor, 0.385))


def flag(name, loc, size, rgb):
    bpy.ops.mesh.primitive_cube_add(size=1, location=mirror(loc))
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = size
    obj.data.materials.append(finish(name, rgb))
    obj.visible_camera = False
    obj.visible_shadow = False


flag("Black flag", (-5, -0.8, 1.12), (0.02, 8.0, 1.65), (0.024, 0.025, 0.033))
flag("Door contrast", (-0.5, -4.9, 1.48), (8.9, 0.06, 0.45), (0.018, 0.021, 0.025))
flag("Bounce", (-0.5, -5, 0.55), (9.0, 0.08, 1.1), (0.65, 0.66, 0.68))
flag("Tall V-flat", (4.45, -3.0, 2.45), (0.07, 5, 4.8), (0.021, 0.023, 0.027))
panel("Longbox", (-0.5, 0, 5.6), (0, 0, 0.25), 6.1, 1.88, 810, (1, 1, 1), False)
panel("North", (-3.7, -4.0, 3.15), (-0.65, 0, 0.8), 3.4, 2.3, 370, (0.98, 0.99, 1))
panel("Strip", (2.4, -2.85, 2.28), (0.86, 0, 0.97), 3.8, 0.37, 228, (1, 1, 1))
# A broad, low-power card on the far side picks out the grille surround.
panel("Chrome return", (-3.32, 3.8, 1.36), (-2.28, 0, 0.61), 2.75, 1.82, 75, (1, 1, 1))
panel("Door", (-4.6, 1.35, 2.0), (-1, 0, 0.78), 1.08, 3.1, 275, (1, 1, 1))
panel("Edge", (1.3, 3.7, 3.9), (0.71, 0, 1.0), 4.6, 1.3, 510, (0.98, 0.99, 1), False)
panel(
    "Wash",
    (-1.62, 3.0, 1.55),
    (1.6, 5.5, 0.87),
    4.0,
    1.5,
    {"normal": 265, "pulse": 305, "rally": 355}[mode],
    (0.934, 0.97, 1),
    False,
)
panel("Floor bounce", (-0.34, -3.2, 0.33), (-0.1, 0, 0.78), 5, 0.55, 32, (1, 1, 1))

# One softbox traces the hood, the other catches the polished rim.
panel("Hood strip", (-1.18, 1.74, 3.93), (-1.06, 0, 1.05), 3.55, 0.23, 107, (1, 1, 1))
panel("Wheel glint", (-3.7, -2.75, 1.08), (-0.6, 0, 0.51), 0.36, 1.5, 49, (1, 1, 1))

bpy.ops.object.camera_add(location=mirror(camera_position))
camera = bpy.context.object
camera.name = "Hollowback • " + view
place(camera, (0, 0, 0.61))
scene.camera = camera
frame_vehicle(camera)
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.view_settings.exposure = {"normal": -0.36, "pulse": -0.52, "rally": -0.16}[mode]
bpy.ops.render.render(write_still=True)
