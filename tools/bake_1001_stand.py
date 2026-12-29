#!/usr/bin/env python3
"""用原 Spine 加权网格真值烘焙 1001 的完整站立姿态，注入 DragonBones 英雄包。

龙骨 import_spine 对 1001 的右臂加权网格解算有误（编辑器里手部即缺失），
本脚本按 Spine→打包骨架的精确坐标映射把完整 setup 姿态烘焙成 image display，
仅用于 stand 待机动画；skill0/skill1/skill4/hurt0 等仍使用原网格动画。

坐标标定（来自 1_13 网格逐顶点最小二乘）：
    packed_db = 2.526 * (spine_x, -spine_y) + (-3.079, -6.637)
"""
import json, math, os, sys
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import render_spine_mesh_setup as R

ROOT = '/Users/star/Desktop/MyriadWorlds'
SPINE_DIR = os.path.join(ROOT, 'tools', 'spine_import', '1001')
PACK_DIR = os.path.join(ROOT, 'tools', 'hero_packs', 'wanjie_hero_1001')
SCALE = 2.5261
OFF_X, OFF_Y = -3.079, -6.637
SUB_NAME = 'wanjie_stand_1001'


def spine_to_db(x, y):
    return (SCALE * x + OFF_X, -SCALE * y + OFF_Y)


def render_baked():
    skel = json.load(open(os.path.join(SPINE_DIR, '10001.json'), encoding='utf-8'))
    regions = R.parse_atlas(os.path.join(SPINE_DIR, '10001_q.atlas'))
    img = Image.open(os.path.join(SPINE_DIR, '10001_q.png')).convert('RGBA')
    B = {b['name']: b for b in skel['bones']}
    mats = {}

    def bmat(name):
        if name in mats:
            return mats[name]
        b = B.get(name)
        if not b:
            return (1, 0, 0, 1, 0, 0)
        m = R.mat_mul(bmat(b['parent']) if b.get('parent') else (1, 0, 0, 1, 0, 0),
                      R.spine_mat(b.get('x', 0), b.get('y', 0), b.get('rotation', 0),
                                  b.get('scaleX', 1), b.get('scaleY', 1)))
        mats[name] = m
        return m

    attachments = {}
    for sk in skel['skins']:
        for sname, atts in sk['attachments'].items():
            for aname, att in atts.items():
                attachments[(sname, aname)] = att

    draws = []
    for sdef in skel['slots']:
        att = attachments.get((sdef['name'], sdef.get('attachment')))
        if not att:
            continue
        page, reg = regions.get(att.get('name', sdef.get('attachment')), (None, None))
        if not reg:
            continue
        x, y = map(int, reg['xy'].split(','))
        w, h = map(int, reg['size'].split(','))
        patch = img.crop((x, y, x + w, y + h))
        bm = bmat(sdef['bone'])
        if att.get('type') == 'mesh':
            verts, uvs, tris = att['vertices'], att['uvs'], att['triangles']
            world, i = [], 0
            while i < len(verts):
                count = int(verts[i]); i += 1
                vx = vy = 0.0
                for _ in range(count):
                    bidx = int(verts[i]); bx, by, bw = verts[i + 1], verts[i + 2], verts[i + 3]; i += 4
                    wx, wy = R.apply(R.mat_mul(bm, bmat(skel['bones'][bidx]['name'])), bx, by)
                    vx += wx * bw; vy += wy * bw
                world.append(spine_to_db(vx, vy))
            draws.append(('mesh', world, uvs, tris, patch))
        else:
            m = R.mat_mul(bm, R.spine_mat(att.get('x', 0), att.get('y', 0), att.get('rotation', 0),
                                          att.get('scaleX', 1), att.get('scaleY', 1)))
            m = R.mat_mul(m, (1, 0, 0, 1, -att.get('width', w) / 2, -att.get('height', h) / 2))
            # 先求 Spine 空间四角，再整体映射至 DB 空间（含 Y 翻转）
            corners = [R.apply(m, px, py) for px, py in ((0, 0), (w, 0), (0, h), (w, h))]
            dbs = [spine_to_db(px, py) for px, py in corners]
            # 由 DB 空间四角反求仿射 (a,b,c,d,tx,ty)
            p0, p1, p2 = corners[0], corners[1], corners[2]
            q0, q1, q2 = dbs[0], dbs[1], dbs[2]
            den = (p0[0] - p2[0]) * (p1[1] - p2[1]) - (p1[0] - p2[0]) * (p0[1] - p2[1])
            a = ((q0[0] - q2[0]) * (p1[1] - p2[1]) - (q1[0] - q2[0]) * (p0[1] - p2[1])) / den
            c = ((q1[0] - q2[0]) * (p0[0] - p2[0]) - (q0[0] - q2[0]) * (p1[0] - p2[0])) / den
            b = ((q0[1] - q2[1]) * (p1[1] - p2[1]) - (q1[1] - q2[1]) * (p0[1] - p2[1])) / den
            d = ((q1[1] - q2[1]) * (p0[0] - p2[0]) - (q0[1] - q2[1]) * (p1[0] - p2[0])) / den
            e = q2[0] - a * p2[0] - c * p2[1]
            f = q2[1] - b * p2[0] - d * p2[1]
            draws.append(('region', (a, b, c, d, e, f), patch))

    xs, ys = [], []
    for dr in draws:
        if dr[0] == 'region':
            m = dr[1]
            w, h = dr[2].size
            for px, py in ((0, 0), (w, 0), (0, h), (w, h)):
                p = R.apply(m, px, py); xs.append(p[0]); ys.append(p[1])
        else:
            for p in dr[1]:
                xs.append(p[0]); ys.append(p[1])
    minx, maxx, miny, maxy = min(xs), max(xs), min(ys), max(ys)
    pad = 2
    W, H = int(math.ceil(maxx - minx)) + pad * 2, int(math.ceil(maxy - miny)) + pad * 2
    ox, oy = -minx + pad, -miny + pad
    canvas = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    for dr in draws:
        if dr[0] == 'region':
            m, patch = dr[1], dr[2]
            A, B, C, D, tx, ty = m
            det = A * D - B * C
            if abs(det) < 1e-6:
                continue
            e, f = tx + ox, ty + oy
            inv = (D / det, -C / det, -(D * e - C * f) / det,
                   -B / det, A / det, -(-B * e + A * f) / det)
            warped = patch.transform((W, H), Image.Transform.AFFINE, inv, resample=Image.Resampling.BICUBIC)
            canvas.alpha_composite(warped)
        else:
            world, uvs, tris, patch = dr[1], dr[2], dr[3], dr[4]
            pw, ph = patch.size
            for k in range(0, len(tris), 3):
                i0, i1, i2 = tris[k], tris[k + 1], tris[k + 2]
                p0 = (world[i0][0] + ox, world[i0][1] + oy)
                p1 = (world[i1][0] + ox, world[i1][1] + oy)
                p2 = (world[i2][0] + ox, world[i2][1] + oy)
                t0 = (uvs[i0 * 2] * pw, uvs[i0 * 2 + 1] * ph)
                t1 = (uvs[i1 * 2] * pw, uvs[i1 * 2 + 1] * ph)
                t2 = (uvs[i2 * 2] * pw, uvs[i2 * 2 + 1] * ph)
                den = (p0[0] - p2[0]) * (p1[1] - p2[1]) - (p1[0] - p2[0]) * (p0[1] - p2[1])
                if abs(den) < 1e-6:
                    continue
                a = ((t0[0] - t2[0]) * (p1[1] - p2[1]) - (t1[0] - t2[0]) * (p0[1] - p2[1])) / den
                c = ((t1[0] - t2[0]) * (p0[0] - p2[0]) - (t0[0] - t2[0]) * (p1[0] - p2[0])) / den
                b = ((t0[1] - t2[1]) * (p1[1] - p2[1]) - (t1[1] - t2[1]) * (p0[1] - p2[1])) / den
                d = ((t1[1] - t2[1]) * (p0[0] - p2[0]) - (t0[1] - t2[1]) * (p1[0] - p2[0])) / den
                e = t2[0] - a * p2[0] - c * p2[1]
                f = t2[1] - b * p2[0] - d * p2[1]
                warped = patch.transform((W, H), Image.Transform.AFFINE, (a, c, e, b, d, f),
                                         resample=Image.Resampling.BICUBIC)
                mask = Image.new('L', (W, H), 0)
                ImageDraw.Draw(mask).polygon([p0, p1, p2], fill=255)
                warped.putalpha(Image.composite(warped.getchannel('A'), Image.new('L', (W, H), 0), mask))
                canvas.alpha_composite(warped)
    # 中心相对 DB 原点的偏移
    cx = (minx + maxx) / 2
    cy = (miny + maxy) / 2
    return canvas, cx, cy


def main():
    baked, cx, cy = render_baked()
    print('baked stand', baked.size, 'center', (round(cx, 2), round(cy, 2)))
    baked.save('/tmp/wanjie_stand_1001_baked.png')

    tex = json.load(open(os.path.join(PACK_DIR, 'tex.json'), encoding='utf-8'))
    ske = json.load(open(os.path.join(PACK_DIR, 'ske.json'), encoding='utf-8'))
    atlas = Image.open(os.path.join(PACK_DIR, 'tex.png')).convert('RGBA')
    # 追加到图集底部（4096 宽足够）
    px, py = 2, atlas.height + 2
    if py + baked.height > 4096:
        raise RuntimeError('atlas height overflow')
    new_atlas = Image.new('RGBA', (atlas.width, py + baked.height + 2), (0, 0, 0, 0))
    new_atlas.alpha_composite(atlas, (0, 0))
    new_atlas.alpha_composite(baked, (px, py))
    new_atlas.quantize(colors=256, method=Image.Quantize.FASTOCTREE).save(
        os.path.join(PACK_DIR, 'tex.png'), 'PNG', optimize=True, compress_level=9)
    tex['height'] = new_atlas.height
    tex['SubTexture'] = [s for s in tex['SubTexture'] if s['name'] != SUB_NAME]
    tex['SubTexture'].append({'x': px, 'y': py, 'width': baked.width, 'height': baked.height, 'name': SUB_NAME})
    json.dump(tex, open(os.path.join(PACK_DIR, 'tex.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))

    arm = ske['armature'][0]
    arm['slot'] = [s for s in arm['slot'] if s['name'] != SUB_NAME]
    arm['slot'].append({'name': SUB_NAME, 'parent': 'root'})
    for skin in arm['skin']:
        skin['slot'] = [s for s in skin['slot'] if s['name'] != SUB_NAME]
        skin['slot'].append({'name': SUB_NAME, 'display': [{
            'name': SUB_NAME, 'path': SUB_NAME,
            'width': baked.width, 'height': baked.height, 'type': 'image',
            'transform': {'x': round(cx, 3), 'y': round(cy, 3), 'skX': 0, 'skY': 0, 'scX': 1, 'scY': 1},
        }]})
    for anim in arm['animation']:
        stl = anim.setdefault('slot', [])
        stl[:] = [s for s in stl if s['name'] != SUB_NAME]
        val = 0 if anim['name'] == 'stand' else -1
        stl.append({'name': SUB_NAME, 'displayFrame': [
            {'duration': anim.get('duration', 30), 'tweenEasing': 0, 'value': val},
            {'duration': 0, 'tweenEasing': 0, 'value': val},
        ]})
        if anim['name'] == 'stand':
            for s in stl:
                if s['name'] != SUB_NAME:
                    for f in s.get('displayFrame', []):
                        f['value'] = -1
    json.dump(ske, open(os.path.join(PACK_DIR, 'ske.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('injected', SUB_NAME, 'atlas', atlas.width, new_atlas.height)


if __name__ == '__main__':
    main()
