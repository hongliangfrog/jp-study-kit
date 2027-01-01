"""3D 场景模型（低多边形，导出 GLB 给 three.js）：
  kosoado.glb  房间 + 两个人 + 可拖动的物品（こそあど：按「离谁近」选 これ/それ/あれ）
  counters.glb 量词货架上的东西（本 枚 匹 台 冊 個 杯）
  shrine.glb   神社参拜：鸟居、手水舍、赛钱箱、拜殿和铃
用法：tools/heavy.sh blender -b -t 2 --python tools/blender/scenes.py
输出：site/media/3d/*.glb
"""
import math
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(__file__))
import bkit  # noqa: E402
from bkit import M, ball, box, capsule, cone, cyl, export_glb, join  # noqa: E402


def reset():
    bkit.reset()
    bkit._M.clear()  # 重置场景后旧材质失效，缓存要清掉

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "site", "media", "3d")


def person(name, x, y, shirt, hair, skin="#f6d7bd", girl=False):
    s, h, k = M(shirt, .7), M(hair, .6), M(skin, .7)
    body = cyl((x, y, 0.62), 0.22, 0.75, s, v=16, r2=0.17)
    legs = [capsule((x + dx, y, 0.05), (x + dx, y, 0.3), 0.07, M("#3a3f4b", .7)) for dx in (-0.09, 0.09)]
    head = ball((x, y, 1.18), 0.21, k, seg=16, rings=10)
    hairo = ball((x, y + 0.03, 1.24), 0.225, h, s=(1, 1, 0.8), seg=16, rings=10)
    parts = [body, head, hairo] + legs
    if girl:
        parts.append(ball((x, y + 0.12, 1.05), 0.17, h, s=(1.2, 0.6, 1.3), seg=12, rings=8))
    eyes = [ball((x + dx, y - 0.19, 1.2), 0.025, M("#222222"), seg=8, rings=6) for dx in (-0.07, 0.07)]
    o = join(parts + eyes, name)
    return o


def obj_kosoado():
    reset()
    objs = []
    floor = box((0, 0, -0.05), (8, 6, 0.1), M("#e9dcb8", .9), bevel=0.02)
    for i in range(8):
        box((-3.5 + i, 0, 0.005), (0.02, 6, 0.01), M("#cdbb8c", .9))
    floor = join([floor] + [o for o in bpy.data.objects if o.name.startswith("Cube") and o != floor], "floor")
    wall = join([box((0, 3.05, 1.2), (8, 0.1, 2.4), M("#f7efe0", .9)), box((-4.05, 0, 1.2), (0.1, 6.2, 2.4), M("#f3e8d3", .9))], "wall")
    table = join([box((0, 0.3, 0.42), (1.6, 1.0, 0.08), M("#a8774f", .7), bevel=0.02)] + [box((x, y, 0.2), (0.08, 0.08, 0.4), M("#8a6446", .8)) for x in (-0.7, 0.7) for y in (-0.1, 0.7)], "table")
    shelf = join([box((-3.2, 2.6, 0.9), (1.4, 0.5, 1.8), M("#b98c62", .8), bevel=0.02)] + [box((-3.2, 2.33, 0.5 + i * 0.5), (1.3, 0.04, 0.03), M("#8a6446", .8)) for i in range(3)], "shelf")
    me = person("me", -1.6, -1.2, "#2d5b88", "#2b2b33")
    you = person("you", 1.8, -1.0, "#d9503b", "#4a3426", girl=True)
    book = join([box((0, 0, 0.06), (0.34, 0.46, 0.08), M("#4f9466", .6), bevel=0.01), box((0.0, 0.0, 0.06), (0.30, 0.44, 0.065), M("#fffaf0", .8))], "book")
    pen = join([cyl((0, 0, 0.04), 0.025, 0.42, M("#2d5b88", .5), rot=(0, math.pi / 2, 0), v=10), cone((0.24, 0, 0.04), 0.025, 0.06, M("#333333"), rot=(0, math.pi / 2, 0), v=10)], "pen")
    bag = join([box((0, 0, 0.25), (0.6, 0.25, 0.45), M("#3a3f4b", .6), bevel=0.05), box((0, -0.13, 0.32), (0.4, 0.02, 0.18), M("#e9a62c", .6))], "bag")
    clock = join([cyl((0, 0, 0.2), 0.2, 0.08, M("#ffffff", .5), rot=(math.pi / 2, 0, 0), v=24), cyl((0, 0.03, 0.2), 0.22, 0.06, M("#d9503b", .5), rot=(math.pi / 2, 0, 0), v=24),
                  box((0, -0.05, 0.25), (0.02, 0.01, 0.12), M("#222222")), box((0.04, -0.05, 0.2), (0.1, 0.01, 0.02), M("#222222")), box((0, 0, 0.02), (0.2, 0.1, 0.04), M("#d9503b"))], "clock")
    vase = join([cyl((0, 0, 0.18), 0.12, 0.36, M("#2d5b88", .3), v=16, r2=0.08), cyl((0, 0, 0.5), 0.012, 0.35, M("#4f9466"), v=6), ball((0, 0, 0.7), 0.09, M("#ec9fb0", .7), seg=10, rings=8)], "vase")
    umb = join([cyl((0, 0, 0.45), 0.02, 0.9, M("#555555"), v=8), cone((0, 0, 0.62), 0.14, 0.55, M("#4f9466", .6), v=8), torus_handle()], "umbrella")
    hat = join([cyl((0, 0, 0.03), 0.3, 0.03, M("#f2b33d", .8), v=24), cyl((0, 0, 0.12), 0.17, 0.18, M("#f2b33d", .8), v=24), cyl((0, 0, 0.08), 0.175, 0.04, M("#d9503b", .6), v=24)], "hat")
    objs = [floor, wall, table, shelf, me, you, book, pen, bag, clock, vase, umb, hat]
    print("kosoado", export_glb(os.path.join(OUT, "kosoado.glb"), objs))


def torus_handle():
    bpy.ops.mesh.primitive_torus_add(major_radius=0.06, minor_radius=0.015, location=(0.06, 0, 0.0), rotation=(math.pi / 2, 0, 0), major_segments=12, minor_segments=6)
    o = bpy.context.active_object
    o.data.materials.append(M("#555555"))
    return o


def obj_counters():
    reset()
    objs = []
    objs.append(join([cyl((0, 0, 0.03), 0.035, 0.6, M("#f2b33d", .6), rot=(0, math.pi / 2, 0), v=6), cone((0.34, 0, 0.03), 0.035, 0.08, M("#e9d2a8"), rot=(0, math.pi / 2, 0), v=6)], "pencil"))
    objs.append(join([box((0, 0, 0.01 + i * 0.012), (0.42, 0.6, 0.008), M("#ffffff", .9)) for i in range(3)], "paper"))
    cat = [ball((0, 0, 0.18), 0.2, M("#e9a62c", .8), s=(1.4, 0.9, 0.9), seg=14, rings=10), ball((0.28, 0, 0.32), 0.14, M("#e9a62c", .8), seg=14, rings=10),
           cone((0.3, -0.07, 0.46), 0.05, 0.1, M("#e9a62c"), v=4), cone((0.3, 0.07, 0.46), 0.05, 0.1, M("#e9a62c"), v=4), cyl((-0.3, 0, 0.3), 0.03, 0.35, M("#e9a62c"), rot=(0, -0.5, 0), v=8)]
    cat += [ball((0.4, dy, 0.34), 0.02, M("#222222"), seg=6, rings=4) for dy in (-0.05, 0.05)]
    objs.append(join(cat, "cat"))
    car = [box((0, 0, 0.16), (0.8, 0.4, 0.2), M("#d9503b", .4), bevel=0.05), box((-0.05, 0, 0.32), (0.45, 0.36, 0.16), M("#bfe0ef", .2), bevel=0.04)]
    car += [cyl((x, y, 0.08), 0.08, 0.06, M("#222222"), rot=(math.pi / 2, 0, 0), v=12) for x in (-0.25, 0.25) for y in (-0.2, 0.2)]
    objs.append(join(car, "car"))
    objs.append(join([box((0, 0, 0.05), (0.32, 0.45, 0.1), M("#2d5b88", .6), bevel=0.01), box((0.012, 0, 0.05), (0.3, 0.43, 0.085), M("#fffaf0", .8))], "book"))
    objs.append(join([ball((0, 0, 0.13), 0.13, M("#d9503b", .45), s=(1, 1, 0.9), seg=16, rings=10), cyl((0, 0, 0.27), 0.01, 0.06, M("#6b4a2d"), v=6), ball((0.04, 0, 0.29), 0.03, M("#4f9466"), s=(1.6, 0.6, 0.4), seg=8, rings=6)], "apple"))
    objs.append(join([cyl((0, 0, 0.1), 0.09, 0.2, M("#ffffff", .3), v=20, r2=0.07), cyl((0, 0, 0.17), 0.08, 0.02, M("#7a4a2b", .3), v=20), cyl((0, 0, 0.0), 0.12, 0.02, M("#ffffff", .3), v=20)], "cup"))
    objs.append(join([box((0, 0, 0.6), (3.6, 0.6, 0.05), M("#b98c62", .8)), box((0, 0, 0.0), (3.6, 0.6, 0.05), M("#b98c62", .8)), box((-1.8, 0, 0.3), (0.06, 0.6, 1.2), M("#8a6446", .8)), box((1.8, 0, 0.3), (0.06, 0.6, 1.2), M("#8a6446", .8))], "shelf"))
    print("counters", export_glb(os.path.join(OUT, "counters.glb"), objs))


def obj_shrine():
    reset()
    red, wood, stone, roof, white = M("#e0432f", .5), M("#a8774f", .8), M("#c9c2b4", .9), M("#4a4f5c", .6), M("#ffffff", .7)
    ground = join([box((0, 2, -0.05), (7, 10, 0.1), M("#b9d79e", .95)), box((0, 2, 0.01), (1.2, 10, 0.02), stone)], "ground")
    torii = join([cyl((sx, -2, 1.1), 0.1, 2.2, red, v=12) for sx in (-0.9, 0.9)] + [box((0, -2, 2.25), (2.6, 0.22, 0.16), red), box((0, -2, 1.95), (2.1, 0.14, 0.1), red), box((0, -2, 2.12), (0.12, 0.12, 0.3), red), box((0, -2, 2.37), (2.8, 0.26, 0.08), M("#222222"))], "torii")
    choz = join([box((-2.0, 0.6, 0.3), (1.2, 0.6, 0.5), stone, bevel=0.04), box((-2.0, 0.6, 0.53), (1.0, 0.45, 0.06), M("#86c0db", .2))] + [cyl((-2.0 + sx, 0.6 + sy, 0.9), 0.05, 1.8, wood, v=8) for sx in (-0.6, 0.6) for sy in (-0.35, 0.35)]
                + [box((-2.0, 0.6, 1.85), (1.6, 1.1, 0.12), roof), cyl((-1.8, 0.45, 0.62), 0.05, 0.08, wood, v=10), box((-1.62, 0.45, 0.64), (0.3, 0.02, 0.02), wood)], "chozuya")
    saisen = join([box((0, 3.4, 0.3), (1.2, 0.5, 0.6), wood, bevel=0.03)] + [box((-0.45 + i * 0.15, 3.4, 0.62), (0.05, 0.5, 0.04), M("#6b4a2d")) for i in range(7)], "saisen")
    hall = join([box((0, 4.6, 0.25), (3.4, 2.0, 0.5), stone), box((0, 4.7, 1.1), (3.0, 1.6, 1.3), wood)] + [cyl((sx, 3.75, 1.0), 0.08, 1.6, red, v=10) for sx in (-1.4, -0.5, 0.5, 1.4)], "haiden")
    bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=1, radius2=0, depth=1, location=(0, 4.7, 2.35), rotation=(0, 0, math.pi / 4))
    rf = bpy.context.active_object
    rf.scale = (2.9, 1.9, 1.3)
    rf.data.materials.append(roof)
    hall = join([hall, rf], "haiden")
    suzu = join([cyl((0, 3.7, 1.25), 0.03, 0.9, M("#f2e6c8", .8), v=8), ball((0, 3.7, 1.75), 0.14, M("#e9a62c", .3, .8), seg=14, rings=10)], "suzu")
    lan = [join([cyl((sx, -0.5, 0.4), 0.12, 0.8, stone, v=8), box((sx, -0.5, 0.95), (0.4, 0.4, 0.3), stone), cone((sx, -0.5, 1.25), 0.32, 0.3, stone, v=4)], f"lantern{i}") for i, sx in enumerate((-1.3, 1.3))]
    trees = [join([cyl((x, y, 0.7), 0.12, 1.4, M("#8a6446"), v=8), cone((x, y, 2.0), 0.7, 1.8, M("#4f9466", .85), v=8)], f"tree{i}") for i, (x, y) in enumerate(((-3, 4), (3, 4.5), (-3.1, -1), (3.0, 0.5), (2.7, 6.2), (-2.8, 6.4)))]
    print("shrine", export_glb(os.path.join(OUT, "shrine.glb"), [ground, torii, choz, saisen, hall, suzu] + lan + trees))


os.makedirs(OUT, exist_ok=True)
obj_kosoado()
obj_counters()
obj_shrine()
print("SCENES_DONE")
