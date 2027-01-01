"""言の葉町：首页的小镇地图（低多边形、等距视角）。每个建筑是一个学习模块，渲染后把建筑顶部投影到画面上，写出热点位置。
用法：tools/heavy.sh blender -b -t 2 --python tools/blender/town.py
输出：site/media/img/town.webp（1920×1080）、site/data/town.js（J.TOWN.spots：{id: {x%, y%}}）
"""
import json
import math
import os
import random
import sys

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

sys.path.insert(0, os.path.dirname(__file__))
from bkit import M, ball, box, cone, cyl, join, lin, reset  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
random.seed(7)
reset()
sc = bpy.context.scene
C = {"grass": M("#a7cf8e", .9), "grass2": M("#93c27e", .9), "road": M("#efe4cf", .85), "water": M("#86c0db", .4), "sand": M("#f1dfb5", .9), "cliff": M("#d8c49a", .95),
     "wall": M("#fbf4e6", .7), "wall2": M("#f3e2c7", .7), "roofR": M("#d9503b", .6), "roofB": M("#2d5b88", .6), "roofG": M("#4f9466", .6), "roofD": M("#4a4f5c", .6),
     "wood": M("#a8774f", .8), "dark": M("#3a3f4b", .6), "glass": M("#bfe0ef", .15), "torii": M("#e0432f", .5), "white": M("#ffffff", .6), "sakura": M("#f5b8c8", .8),
     "leaf": M("#6fae6a", .85), "leaf2": M("#86bf6e", .85), "trunk": M("#8a6446", .9), "snow": M("#fbfcff", .5), "mtn": M("#7d9bc4", .9), "yellow": M("#f2b33d", .6), "stone": M("#c9c2b4", .9)}
# ---------- 地面：一块圆角台地 + 道路 + 小河 ----------
ground = cyl((0, 0, -0.35), 13, 0.7, C["grass"], v=64)
cyl((0, 0, -0.9), 13.2, 0.5, C["cliff"], v=64, r2=12.4)
for i, (x0, y0, sx, sy) in enumerate(((0, 0, 24, 1.4), (0, -0.3, 1.4, 22), (-6, 4.5, 1.1, 8), (6.5, -4, 1.1, 8))):
    box((x0, y0, 0.03 + i * 0.012), (sx, sy, 0.05), C["road"])  # 每条路高度略不同，避免重叠面闪黑
cyl((10.2, -7.6, 0.04), 1.6, 0.06, C["water"], v=28)  # 小湖
water2 = M("#8cc4dd", .35)


def tree(x, y, s=1.0, kind="leaf"):
    cyl((x, y, 0.35 * s), 0.09 * s, 0.7 * s, C["trunk"], v=8)
    if kind == "sakura":
        for dx, dy, dz in ((0, 0, 1.0), (0.25, 0.1, 0.85), (-0.2, 0.15, 0.9), (0.05, -0.22, 0.88)):
            ball((x + dx * s, y + dy * s, dz * s), 0.34 * s, C["sakura"], seg=10, rings=8)
    elif kind == "pine":
        cone((x, y, 1.0 * s), 0.45 * s, 1.2 * s, C["leaf"], v=8)
    else:
        ball((x, y, 0.95 * s), 0.45 * s, C[random.choice(["leaf", "leaf2"])], seg=10, rings=8)


def gable(x, y, w, d, h, mat, rot=0):
    """人字形屋顶"""
    bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=1, radius2=0, depth=1, location=(x, y, h), rotation=(0, 0, math.pi / 4 + rot))
    o = bpy.context.active_object
    o.scale = (w * 0.75, d * 0.75, 0.9)
    o.data.materials.append(mat)
    return o


def house(x, y, w=1.6, d=1.4, h=1.0, roof="roofR", wall="wall"):
    box((x, y, h / 2), (w, d, h), C[wall], bevel=0.03)
    gable(x, y, w + 0.25, d + 0.25, h + 0.42, C[roof])
    box((x, y - d / 2 - 0.01, 0.32), (0.32, 0.04, 0.6), C["wood"])


SPOTS = {}


def spot(name, x, y, z):
    e = bpy.data.objects.new("spot_" + name, None)
    e.location = (x, y, z)
    sc.collection.objects.link(e)
    SPOTS[name] = e


# 学校：长楼 + 钟楼
box((-7.5, 0.9, 1.0), (4.6, 1.8, 2.0), C["wall"], bevel=0.04)
for i in range(6):
    box((-9.3 + i * 0.72, -0.02, 1.35), (0.42, 0.04, 0.42), C["glass"])
    box((-9.3 + i * 0.72, -0.02, 0.62), (0.42, 0.04, 0.42), C["glass"])
box((-7.5, 0.9, 2.12), (4.8, 2.0, 0.2), C["roofD"])
box((-7.5, 0.9, 2.7), (1.0, 1.0, 1.2), C["wall2"])
cyl((-7.5, 0.4, 2.85), 0.32, 0.06, C["white"], rot=(math.pi / 2, 0, 0), v=24)
cone((-7.5, 0.9, 3.55), 0.8, 0.6, C["roofB"], v=4)
box((-7.5, -1.9, 0.09), (4.8, 2.2, 0.04), C["sand"])  # 操场
spot("school", -7.5, 0.9, 3.9)
# 神社：小山 + 台阶 + 鸟居 + 本殿
cyl((7.2, 6.0, 0.6), 3.2, 1.2, C["grass2"], v=24, r2=2.4)
for i in range(5):
    box((7.2, 2.9 + i * 0.25, 0.12 + i * 0.24), (1.0, 0.3, 0.24), C["stone"])
for sx in (-0.55, 0.55):
    cyl((7.2 + sx, 3.0, 0.75), 0.07, 1.5, C["torii"], v=12)
box((7.2, 3.0, 1.52), (1.6, 0.14, 0.1), C["torii"])
box((7.2, 3.0, 1.32), (1.3, 0.1, 0.08), C["torii"])
box((7.2, 6.3, 1.75), (1.8, 1.4, 1.1), C["wood"])
gable(7.2, 6.3, 2.5, 2.0, 2.65, C["roofD"])
spot("shrine", 7.2, 5.6, 3.3)
# 车站：月台 + 站房 + 小电车
box((0, 9.4, 0.25), (9, 1.6, 0.5), C["stone"])
box((-1.5, 9.4, 1.0), (3.2, 1.4, 1.2), C["wall2"], bevel=0.04)
box((-1.5, 9.4, 1.7), (3.6, 1.8, 0.16), C["roofG"])
box((2.6, 10.6, 0.75), (4.2, 1.0, 1.0), C["white"], bevel=0.12)
box((2.6, 10.1, 0.8), (3.8, 0.04, 0.3), C["glass"])
box((2.6, 10.6, 0.42), (4.25, 1.02, 0.12), C["roofB"])
spot("station", -1.5, 9.4, 2.2)
# 便利店
box((-3.8, -4.2, 0.6), (2.2, 1.6, 1.2), C["white"], bevel=0.03)
box((-3.8, -5.02, 0.95), (2.22, 0.03, 0.22), C["roofG"])
box((-3.8, -5.02, 0.78), (2.22, 0.03, 0.08), C["roofB"])
box((-3.8, -5.03, 0.4), (1.6, 0.03, 0.55), C["glass"])
spot("shop", -3.8, -4.2, 1.7)
# 图书馆：宽楼 + 柱廊
box((3.6, -4.6, 0.9), (3.0, 2.0, 1.8), C["wall2"], bevel=0.03)
for i in range(5):
    cyl((2.4 + i * 0.6, -5.75, 0.8), 0.1, 1.6, C["white"], v=10)
box((3.6, -5.2, 1.85), (3.4, 3.0, 0.18), C["roofB"])
gable(3.6, -4.6, 3.2, 2.2, 2.25, C["roofB"])
spot("library", 3.6, -4.6, 2.9)
# 邮局 + 红色邮筒
house(9.2, -3.2, 2.0, 1.6, 1.2, "roofR")
cyl((8.0, -4.3, 0.35), 0.16, 0.7, C["torii"], v=12)
ball((8.0, -4.3, 0.72), 0.16, C["torii"], seg=12, rings=6)
spot("post", 9.2, -3.2, 2.1)
# 公园：樱花、池塘、长椅
cyl((-8.0, -6.6, 0.045), 1.3, 0.05, C["water"], v=24)
for x, y in ((-9.8, -5.0), (-6.4, -5.4), (-7.0, -8.4), (-9.6, -8.0), (-5.8, -7.6)):
    tree(x, y, 1.1, "sakura")
box((-8.0, -4.9, 0.22), (1.0, 0.3, 0.08), C["wood"])
spot("park", -8.0, -6.6, 2.0)
# 咖啡馆：小房子 + 条纹遮阳棚
house(-0.2, -8.2, 1.8, 1.4, 1.0, "roofD", "wall2")
for i in range(4):
    box((-0.85 + i * 0.44, -9.05, 0.95), (0.22, 0.45, 0.04), C["torii" if i % 2 else "white"], rot=(math.radians(25), 0, 0))
cyl((-1.3, -9.4, 0.25), 0.25, 0.04, C["white"], v=16)
spot("cafe", -0.2, -8.2, 1.9)
# 补习班：两层楼
box((5.6, -8.6, 1.2), (2.0, 1.6, 2.4), C["wall"], bevel=0.03)
for zz in (0.7, 1.6):
    for i in range(3):
        box((4.95 + i * 0.65, -9.42, zz + 0.1), (0.4, 0.04, 0.42), C["glass"])
box((5.6, -8.6, 2.5), (2.2, 1.8, 0.16), C["roofR"])
box((5.6, -9.43, 2.15), (1.4, 0.04, 0.3), C["yellow"])
spot("juku", 5.6, -8.6, 3.0)
# 工坊：带烟囱的小屋 + 齿轮
house(-5.6, 6.6, 2.2, 1.6, 1.1, "roofB", "wall2")
cyl((-4.9, 7.0, 1.9), 0.18, 1.0, C["dark"], v=10)
cyl((-6.9, 5.7, 0.6), 0.42, 0.12, C["yellow"], rot=(math.pi / 2, 0, 0), v=10)
spot("workshop", -5.6, 6.6, 2.4)
# 普通民居、树
for x, y, r in ((-2.5, 4.3, "roofR"), (1.6, 4.6, "roofD"), (-10.0, 3.6, "roofG"), (10.2, 1.6, "roofB"), (0.6, 2.5, "roofG")):
    house(x, y, 1.3, 1.1, 0.8, r)
for _ in range(38):
    a, r = random.uniform(0, 2 * math.pi), random.uniform(3, 12)
    x, y = r * math.cos(a), r * math.sin(a)
    if any((x - s.location.x) ** 2 + (y - s.location.y) ** 2 < 4.5 for s in SPOTS.values()) or abs(x) < 1.0 or abs(y + 0.3) < 1.0:
        continue
    tree(x, y, random.uniform(.7, 1.0), random.choice(["leaf", "leaf", "pine", "sakura"]))
# （远山在等距视角里会被画面上沿截断，去掉）

# ---------- 灯光、相机、渲染 ----------
sc.render.engine = "CYCLES"
sc.cycles.device = "CPU"
sc.cycles.samples = int(os.environ.get("SAMPLES", "28"))
sc.cycles.use_denoising = True
sc.cycles.max_bounces = 4
sc.render.resolution_x, sc.render.resolution_y = 1600, 900
sc.render.resolution_percentage = int(os.environ.get("PCT", "100"))
sc.view_settings.view_transform = "AgX" if "AgX" in [i.identifier for i in sc.view_settings.bl_rna.properties["view_transform"].enum_items] else "Standard"
sc.view_settings.look = "None"
w = bpy.data.worlds.new("w")
sc.world = w
w.use_nodes = True
bg = w.node_tree.nodes["Background"]
bg.inputs["Color"].default_value = (*lin("#cfe5ee"), 1)
bg.inputs["Strength"].default_value = 1.0
bpy.ops.object.light_add(type="SUN", location=(10, -10, 20))
sun = bpy.context.active_object
sun.data.energy, sun.data.angle = 3.6, math.radians(8)
sun.rotation_euler = (math.radians(48), math.radians(8), math.radians(35))
sun.data.color = (1.0, 0.95, 0.86)
bpy.ops.object.camera_add(location=(15.5, -21, 17.5))
cam = bpy.context.active_object
cam.data.type = "ORTHO"
cam.data.ortho_scale = 27.5
d = Vector((0.6, 2.2, 0.6)) - cam.location
cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
sc.camera = cam
out = os.path.join(ROOT, "site", "media", "img")
os.makedirs(out, exist_ok=True)
png = os.path.join(ROOT, "work", "town.png")
sc.render.filepath = png
sc.render.image_settings.file_format = "PNG"
bpy.ops.render.render(write_still=True)
spots = {}
for k, e in SPOTS.items():
    v = world_to_camera_view(sc, cam, e.location)
    spots[k] = {"x": round(v.x * 100, 1), "y": round((1 - v.y) * 100, 1)}
open(os.path.join(ROOT, "site", "data", "town.js"), "w", encoding="utf-8").write("/* 自动生成：tools/blender/town.py */\nJ.TOWN = " + json.dumps({"spots": spots}) + ";\n")
print("TOWN_DONE", spots)
