#!/usr/bin/env python3
"""
把 LoongBones 导出的 DragonBones 5.5 骨架（shape 矢量显示对象）转换成
Cocos Creator 3.8 可直接导入的 DragonBones 图集三件套：

  wanjie_hero_ske.json  骨骼数据（display 改为 image，坐标原点对齐 bbox 中心）
  wanjie_hero_tex.json  图集描述（SubTexture 数组）
  wanjie_hero_tex.png   图集纹理（透明底，白描边 + 原填充色）

LoongBones 的 shape.vertices 每 6 个 float 为一个控制点：
  [inX, inY, anchorX, anchorY, outX, outY]
paths[].indexes 是控制点索引，相邻点之间以三次贝塞尔曲线连接。

用法：
  python3 tools/build_dragonbones_atlas.py <loongbones_ske.json> <output_dir>
"""
import json
import math
import os
import sys
from PIL import Image, ImageDraw

SCALE = 4          # 超采样倍率，保证描边平滑
CURVE_STEPS = 12   # 每段贝塞尔采样数
PAD = 3            # 每个子图四周留白，避免描边被裁
ATLAS_W = 256      # 图集宽
ATLAS_H = 256      # 图集高


def rgba(color_int, opacity=1.0):
    c = int(color_int)
    return ((c >> 16) & 255, (c >> 8) & 255, c & 255, int(round(255 * float(opacity))))


def cubic(p0, p1, p2, p3, t):
    u = 1.0 - t
    x = u ** 3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t ** 3 * p3[0]
    y = u ** 3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t ** 3 * p3[1]
    return (x, y)


def sample_path(verts, indexes):
    """把控制点索引列表采样为闭合折线（骨骼局部坐标）"""
    pts = []
    for idx in indexes:
        b = idx * 6
        pts.append({
            'in': (verts[b], verts[b + 1]),
            'anchor': (verts[b + 2], verts[b + 3]),
            'out': (verts[b + 4], verts[b + 5]),
        })
    poly = []
    n = len(pts)
    for i in range(n):
        a = pts[i]
        b = pts[(i + 1) % n]
        for k in range(CURVE_STEPS):
            poly.append(cubic(a['anchor'], a['out'], b['in'], b['anchor'], k / CURVE_STEPS))
    return poly


def draw_display(display):
    """返回一个部件的 (RGBA Image, 中心在骨骼局部的坐标 cx, cy)"""
    shape = display.get('shape') or {}
    verts = shape.get('vertices') or []
    paths = shape.get('paths') or []
    if not verts or not paths:
        raise ValueError('display %s 缺少矢量数据' % display.get('name'))

    sampled = [sample_path(verts, p.get('indexes') or []) for p in paths if len(p.get('indexes') or []) >= 2]
    all_pts = [pt for poly in sampled for pt in poly]
    min_x = min(p[0] for p in all_pts)
    max_x = max(p[0] for p in all_pts)
    min_y = min(p[1] for p in all_pts)
    max_y = max(p[1] for p in all_pts)
    cx, cy = (min_x + max_x) / 2.0, (min_y + max_y) / 2.0

    w = int(math.ceil(max_x - min_x)) + PAD * 2
    h = int(math.ceil(max_y - min_y)) + PAD * 2
    img = Image.new('RGBA', (w * SCALE, h * SCALE), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    def to_px(pt):
        return ((pt[0] - min_x + PAD) * SCALE, (pt[1] - min_y + PAD) * SCALE)

    for path, poly in zip([p for p in paths if len(p.get('indexes') or []) >= 2], sampled):
        px_poly = [to_px(pt) for pt in poly]
        style = path.get('style') or {}
        fill_style = style.get('fill')
        stroke_style = style.get('stroke')
        fill = rgba(fill_style['color'], fill_style.get('opacity', 1)) if fill_style else None
        outline = rgba(stroke_style['color'], stroke_style.get('opacity', 1)) if stroke_style else None
        stroke_w = int(round(float(stroke_style.get('width', 1)) * SCALE)) if stroke_style else 0
        draw.polygon(px_poly, fill=fill)
        if outline and stroke_w > 0:
            draw.line(px_poly + [px_poly[0]], fill=outline, width=stroke_w, joint='curve')

    img = img.resize((w, h), Image.Resampling.LANCZOS)
    return img, cx, cy


def main():
    if len(sys.argv) < 3:
        print('Usage: build_dragonbones_atlas.py <ske.json> <out_dir>', file=sys.stderr)
        sys.exit(2)
    src, out_dir = sys.argv[1], sys.argv[2]
    os.makedirs(out_dir, exist_ok=True)

    with open(src, 'r', encoding='utf-8') as f:
        ske = json.load(f)

    atlas_img = Image.new('RGBA', (ATLAS_W, ATLAS_H), (0, 0, 0, 0))
    sub_textures = []
    cursor_x, cursor_y, row_h = 2, 2, 0

    for armature in ske.get('armature', []):
        for skin in armature.get('skin', []):
            for slot in skin.get('slot', []):
                for disp in slot.get('display', []):
                    if disp.get('type') != 'shape':
                        continue
                    part, cx, cy = draw_display(disp)
                    name = disp['name']
                    if cursor_x + part.width + 2 > ATLAS_W:
                        cursor_x = 2
                        cursor_y += row_h + 2
                        row_h = 0
                    if cursor_y + part.height + 2 > ATLAS_H:
                        raise RuntimeError('图集容量不足，请增大 ATLAS_W/ATLAS_H')
                    atlas_img.paste(part, (cursor_x, cursor_y), part)
                    sub_textures.append({
                        'name': name,
                        'x': cursor_x,
                        'y': cursor_y,
                        'width': part.width,
                        'height': part.height
                    })
                    disp.pop('shape', None)
                    disp['type'] = 'image'
                    disp['path'] = name
                    t = disp.get('transform') or {}
                    t['x'] = round(cx, 4)
                    t['y'] = round(cy, 4)
                    t.setdefault('skX', 0)
                    t.setdefault('skY', 0)
                    t.setdefault('scX', 1)
                    t.setdefault('scY', 1)
                    disp['transform'] = t
                    cursor_x += part.width + 2
                    row_h = max(row_h, part.height)

    atlas_name = 'wanjie_hero_tex'
    atlas = {
        'name': atlas_name,
        'imagePath': atlas_name + '.png',
        'width': ATLAS_W,
        'height': ATLAS_H,
        'scale': 1,
        'SubTexture': sub_textures
    }

    ske_path = os.path.join(out_dir, 'wanjie_hero_ske.json')
    tex_path = os.path.join(out_dir, atlas_name + '.json')
    png_path = os.path.join(out_dir, atlas_name + '.png')
    with open(ske_path, 'w', encoding='utf-8') as f:
        json.dump(ske, f, ensure_ascii=False, separators=(',', ':'))
    with open(tex_path, 'w', encoding='utf-8') as f:
        json.dump(atlas, f, ensure_ascii=False, indent=2)
    atlas_img.save(png_path, 'PNG')

    print('SKE', ske_path, os.path.getsize(ske_path))
    print('TEX', tex_path, os.path.getsize(tex_path))
    print('PNG', png_path, os.path.getsize(png_path))
    for st in sub_textures:
        print(' ', st['name'], st['width'], 'x', st['height'], '@', st['x'], st['y'])


if __name__ == '__main__':
    main()
