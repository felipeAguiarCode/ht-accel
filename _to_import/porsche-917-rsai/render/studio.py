"""Render a Porsche 917-RS AI GLB in a Cycles studio.

From the project root, run e.g.
    blender -b -P render/studio.py -- normal 1440 42
Arguments: normal|gulf|hippie [width [samples [front|rear]]]
The three hero views use different front angles.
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
if mode not in {"normal", "gulf", "hippie"}:
    raise ValueError("Choose normal, gulf or hippie")
w = int(args[1]) if len(args) > 1 else 1440
samples = int(args[2]) if len(args) > 2 else 42
hero = len(args) <= 3
view = "front" if hero else args[3]
if view not in {"front", "rear"}:
    raise ValueError("Choose front or rear")
if w < 16 or samples < 1:
    raise ValueError("Supply a positive sample count and a width of at least 16 pixels")

# glTF +Z (passenger side) becomes Blender -Y. The car's nose remains at -X.
side = -1 if mode == "gulf" else 1
direction = -1 if view == "rear" else 1
suf = "" if mode == "normal" else "-" + mode
source = folder.parent / "dist" / ("porsche-917-rsai" + suf + ".glb")
if not source.exists():
    raise FileNotFoundError(f"Extract the Porsche 917-RS AI models first. Expected {source}")

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.name = "Porsche 917-RS AI"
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
angle = "" if hero else "-" + view
scene.render.filepath = str(folder / f"{source.stem}{angle}-{w}.png")
scene.world = bpy.data.worlds.new("Gallery")
scene.world.use_nodes = True
bg = scene.world.node_tree.nodes.get("Background")
bg.inputs[0].default_value = (0.56, 0.58, 0.61, 1)
bg.inputs[1].default_value = 0.34

bpy.ops.import_scene.gltf(filepath=str(source))
vehicle = [obj for obj in scene.objects if obj.type == "MESH"]
print("Porsche 917-RS AI", source.name, len(vehicle), "meshes")


def linear_rgb(rgb):
    def convert(x):
        x /= 255
        return x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4

    return tuple(convert((rgb >> shift) & 255) for shift in (16, 8, 0))


def glazing(material, surface, name):
    # Treat the thin glazing as a coated, coloured sheet. Keep the seats legible under studio light.
    tint, transmission = {
        "normal": (0x11121D, 0.46),
        "gulf": (0x35312B, 0.74),
        "hippie": (0x171B20, 0.64),
    }[mode]
    lamp = name in {"Fluted glass", "Perspex headlamp cover"}
    if lamp:
        tint = 0x718181
        transmission = 0.91 if name == "Perspex headlamp cover" else 0.84
    elif name.endswith("hatch glass"):
        transmission = 0.52 if mode == "normal" else 0.79
    rgb = linear_rgb(tint)
    tree = material.node_tree
    for key, value in {
        "Alpha": 1.0,
        "Base Color": (*rgb, 1.0),
        "Roughness": 0.105,
        "Metallic": 0.17 if lamp else 0.38,
        "Coat Weight": 0.55,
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
    # Normalize the tint separately from its reflected colour so the red
    # harnesses and gauges remain visible through the curved screen.
    density = 0.025 if lamp else {"normal": 0.065, "gulf": 0.055, "hippie": 0.07}[mode]
    clear.inputs[0].default_value = (
        *[1.0 - density * (1.0 - v / max(rgb)) for v in rgb],
        1,
    )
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
    name = material.name.split(".", 1)[0]
    if name.endswith("hatch glass") or name in {
        "glass", "Door window",
        "Fluted glass", "Perspex headlamp cover",
    }:
        glazing(material, bs, name)
    elif name in {"917 • deck", "917 • left", "917 • right", "917 • enamel"}:
        # Keep the paint colours and graphic maps embedded in each GLB.
        bs.inputs["Coat Weight"].default_value = {"normal": 0.34, "gulf": 0.71, "hippie": 0.61}[mode]
        bs.inputs["Coat Roughness"].default_value = 0.13
    elif name in {"RSAI • machined titanium", "chrome", "Exhaust • rolled edge"}:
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
    "normal": (-9.97, -6.52, 4.701),
    "gulf": (-8.55, -8.0, 3.9),
    "hippie": (-5.29, -10.91, 4.1),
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
# Neutral steel sweep. The darker hippie paint needs a little more separation.
floor = (0.058, 0.064, 0.073) if mode == "gulf" else (0.074, 0.081, 0.092)
mesh.materials.append(finish("Steel grey", floor, 0.355))


def flag(name, loc, size, rgb):
    bpy.ops.mesh.primitive_cube_add(size=1, location=mirror(loc))
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = size
    obj.data.materials.append(finish(name, rgb))
    obj.visible_camera = False
    obj.visible_shadow = False


flag("Black flag", (-5, -0.8, 1.12), (0.02, 8.0, 1.65), (0.024, 0.025, 0.033))
flag("Door contrast", (-0.5, -4.9, 1.22), (8.9, 0.06, 0.39), (0.018, 0.021, 0.025))
flag("Bounce", (-0.5, -5, 0.415), (9.0, 0.08, 0.83), (0.65, 0.66, 0.68))
flag("Tall V-flat", (4.45, -3.0, 2.45), (0.07, 5, 4.8), (0.021, 0.023, 0.027))
panel("Longbox", (-0.5, 0, 5.6), (0, 0, 0.25), 6.1, 1.88, 810, (1, 1, 1), False)
panel("North", (-3.7, -4.0, 3.15), (-0.65, 0, 0.56), 3.5, 2.05, 345, (0.98, 0.99, 1))
panel("Strip", (2.4, -2.85, 2.28), (0.86, 0, 0.63), 4.15, 0.41, 213, (1, 1, 1))
# A low, broad reflection separates the cover and the two headlamp reflectors.
panel("Chrome return", (-3.32, 3.8, 1.36), (-1.84, 0, 0.37), 2.75, 1.62, 79, (1, 1, 1))
panel("Door", (-4.6, 1.35, 2.0), (-1, 0, 0.51), 1.08, 2.82, 221, (1, 1, 1))
panel("Edge", (1.3, 3.7, 3.9), (0.71, 0, 1.0), 4.6, 1.3, 510, (0.98, 0.99, 1), False)
panel(
    "Wash",
    (-1.62, 3.0, 1.55),
    (1.6, 5.5, 0.87),
    4.0,
    1.5,
    {"normal": 254, "gulf": 234, "hippie": 265}[mode],
    (0.934, 0.97, 1),
    False,
)
panel("Floor bounce", (-0.34, -3.2, 0.33), (-0.1, 0, 0.39), 5, 0.46, 26, (1, 1, 1))

# One softbox traces the hood, the other catches the polished rim.
panel("Hood strip", (-1.18, 1.74, 3.93), (-1.06, 0, 0.55), 3.55, 0.23, 107, (1, 1, 1))
panel("Wheel glint", (-3.7, -2.75, 1.08), (-0.6, 0, 0.51), 0.36, 1.5, 49, (1, 1, 1))

bpy.ops.object.camera_add(location=mirror(camera_position))
camera = bpy.context.object
camera.name = "Porsche 917-RS AI • " + view
place(camera, ({"normal": 0.0, "gulf": 0.0, "hippie": 0.04}[mode], 0, 0.44 if mode == "normal" else 0.436))
scene.camera = camera
frame_vehicle(camera)
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.view_settings.exposure = {"normal": -0.47, "gulf": -0.52, "hippie": -0.41}[mode]
bpy.ops.render.render(write_still=True)
