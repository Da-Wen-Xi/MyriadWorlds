#!/usr/bin/env python3
"""
以 Cocos DragonBones (yDown=false) 的同一套坐标与缩放规则，渲染 540x960 页面预览，
核验人物在上下半区的实际大小、落地位置与不遮挡 UI。
"""
import json
import math
import os
import sys
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = os.environ.get('MYRIADWORLDS_ART') or os.path.abspath(os.path.join(ROOT, '..', 'MyriadWorlds_ART'))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
import build_dragonbones_hero_assets as B

W, H = 540, 960
SCALE = 0.128          # DragonBonesHero.ts HERO_SCALE
OFF_X = 12.0           # HERO_OFFSET_X
OFF_Y = 77.8           # HERO_OFFSET_Y
ROOT_SCALE = 1.45      # layout.json enemy/player scale

SKE = os.path.join(ROOT, 'tools', 'assets_src', 'wanjie_hero_ske.json')
TEX = os.path.join(ART, 'assets', 'resources', 'dragonbones', 'wanjie_hero', 'wanjie_hero_tex.json')
PNG = os.path.join(ART, 'assets', 'resources', 'dragonbones', 'wanjie_hero', 'wanjie_hero_tex.png')
OUT = os.path.join(ROOT, 'tools', 'hero_layout_preview.png')


def main():
    ske = json.load(open(SKE, encoding='utf-8'))
    tex = json.load(open(TEX, encoding='utf-8'))
    atlas = Image.open(PNG).convert('RGBA')
    st = {s['name']: s for s in tex['SubTexture']}
    arm = ske['armature'][0]
    bp, sp = B.first_frame_pose(arm)
    bones = {b['name']: b for b in arm['bone']}
    world = {}

    def get_world(name):
        if name in world:
            return world[name]
        b = bones.get(name)
        pm = get_world(b['parent']) if b and b.get('parent') else [1, 0, 0, 1, 0, 0]
        if not b:
            return pm
        t = dict(b.get('transform') or {})
        t.update(bp.get(name, {}))
        m = B.mat_mul(pm, B.local_mat(t))
        world[name] = m
        return m

    for b in arm['bone']:
        get_world(b['name'])

    canvas = Image.new('RGB', (W, H), (28, 28, 28))
    d = ImageDraw.Draw(canvas)
    # 页面 UI 参考线
    d.rectangle([0, 0, W, 68], outline=(90, 90, 90))
    d.rectangle([24, 100, 516, 113], outline=(80, 80, 80))
    d.rectangle([24, 121, 516, 132], outline=(80, 80, 80))
    d.line([(0, 367), (W, 367)], fill=(90, 90, 90))
    d.line([(0, 677), (W, 677)], fill=(90, 90, 90))
    d.rectangle([24, 720, 516, 733], outline=(80, 80, 80))
    d.rectangle([24, 741, 516, 752], outline=(80, 80, 80))
    d.rectangle([24, 808, 516, 950], outline=(60, 60, 60))

    def draw_hero(root_x, root_y, mirror):
        """按 DragonBones yDown=false 的翻转规则绘制一个角色"""
        sign = -1 if mirror else 1

        def to_px(x, y_down):
            # DragonBones y 向下 -> Cocos y 向上（取反），再经 node/root 缩放定位
            xc = OFF_X + SCALE * x
            yc = OFF_Y - SCALE * y_down
            return (root_x + sign * ROOT_SCALE * xc, root_y - ROOT_SCALE * yc)

        # 收集并绘制所有 display（mesh + image）
        draws = []
        for slot in arm['slot']:
            sp0 = sp.get(slot['name'], {})
            di = int(sp0.get('displayIndex', 0))
            ss = None
            for skin in arm['skin']:
                for candidate in skin['slot']:
                    if candidate['name'] == slot['name']:
                        ss = candidate
                        break
                if ss:
                    break
            if not ss or di >= len(ss['display']):
                continue
            disp = ss['display'][di]
            name = disp.get('path') or disp.get('name')
            if name not in st:
                continue
            dt = dict(disp.get('transform') or {})
            dt.update(sp0.get('transform') or {})
            m = B.mat_mul(world.get(slot['parent'], [1, 0, 0, 1, 0, 0]), B.local_mat(dt))
            draws.append((disp, st[name], m))

        # 简单按槽顺序绘制（Cocos 按 slot zOrder，预览近似即可）
        for disp, sub, m in draws:
            u0, v0, uw, uh = sub['x'], sub['y'], sub['width'], sub['height']
            verts = disp.get('vertices') if disp.get('type') == 'mesh' else None
            uvs = disp.get('uvs') or []
            tris = disp.get('triangles') or []
            if verts and uvs and tris:
                pts = [B.transform_pt(m, verts[i], verts[i + 1]) for i in range(0, len(verts) - 1, 2)]
                px = [to_px(p[0], p[1]) for p in pts]
                # 逐三角形取样（重心坐标）
                for k in range(0, len(tris) - 2, 3):
                    i0, i1, i2 = tris[k], tris[k + 1], tris[k + 2]
                    if max(i0, i1, i2) >= len(px):
                        continue
                    a, b, c = px[i0], px[i1], px[i2]
                    ta = (u0 + uvs[i0 * 2] * uw, v0 + uvs[i0 * 2 + 1] * uh)
                    tb = (u0 + uvs[i1 * 2] * uw, v0 + uvs[i1 * 2 + 1] * uh)
                    tc = (u0 + uvs[i2 * 2] * uw, v0 + uvs[i2 * 2 + 1] * uh)
                    minx = max(0, int(min(a[0], b[0], c[0])))
                    maxx = min(W - 1, int(max(a[0], b[0], c[0])) + 1)
                    miny = max(0, int(min(a[1], b[1], c[1])))
                    maxy = min(H - 1, int(max(a[1], b[1], c[1])) + 1)
                    denom = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
                    if abs(denom) < 1e-6:
                        continue
                    for y in range(miny, maxy + 1):
                        for x in range(minx, maxx + 1):
                            l1 = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / denom
                            l2 = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / denom
                            l3 = 1 - l1 - l2
                            if l1 >= -0.02 and l2 >= -0.02 and l3 >= -0.02:
                                sx = int(ta[0] * l1 + tb[0] * l2 + tc[0] * l3)
                                sy = int(v0 + uh - (ta[1] * l1 + tb[1] * l2 + tc[1] * l3))
                                if 0 <= sx < atlas.width and 0 <= sy < atlas.height:
                                    rgba = atlas.getpixel((sx, sy))
                                    if rgba[3] > 0:
                                        canvas.putpixel((x, y), rgba[:3])
            else:
                w, h = sub['width'], sub['height']
                corners = [B.transform_pt(m, x, y) for x, y in
                           [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)]]
                pts = [to_px(p[0], p[1]) for p in corners]
                # 用仿射变换把子图映射到目标四边形（近似为平行四边形）
                patch = atlas.crop((u0, v0, u0 + uw, v0 + uh))
                # 目标 bbox 与简单缩放（预览用途）
                xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
                tw, th = max(1, int(max(xs) - min(xs))), max(1, int(max(ys) - min(ys)))
                patch = patch.resize((tw, th), Image.Resampling.BILINEAR)
                cx, cy = int((min(xs) + max(xs)) / 2), int((min(ys) + max(ys)) / 2)
                canvas.paste(patch, (cx - tw // 2, cy - th // 2), patch)

    draw_hero(270, 675, False)
    draw_hero(270, 365, True)
    canvas.save(OUT)
    print('PREVIEW', OUT)


if __name__ == '__main__':
    main()
