#!/usr/bin/env python3
"""把龙骨导出的多骨架 DragonBones 5.5 数据包按骨架拆成独立英雄包。

- 按骨架的 skin 显示引用筛选 SubTexture，重排到 ≤4096×4096 的单张纹理
- 统一等比缩放 SCALE（默认 0.5），并同步缩放骨架坐标，保证人物显示尺寸不变
- 保留 ik 约束、动画 IK 轨道与 FFD 网格变形轨道（编辑器正常站姿与衣袖变形依赖它们）

输入：export_project 解压目录（wanjie_heroes_ske.json / _tex.json / _tex.png）
输出：tools/hero_packs/<hero_id>/{ske.json,tex.json,tex.png}
"""
import json
import os
import sys
from PIL import Image

Image.MAX_IMAGE_PIXELS = None

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PACKS = os.path.join(ROOT, 'tools', 'hero_packs')
MAX_W = MAX_H = 4096
GAP = 2
SCALE = 0.5


def display_names(armature):
    names = set()
    for skin in armature.get('skin', []):
        for slot in skin.get('slot', []):
            for d in slot.get('display', []):
                if d.get('type') in (None, 'image') or 'path' in d:
                    names.add(d.get('path') or d.get('name'))
    return names


def scale_transform(t, s):
    if isinstance(t, dict):
        if 'x' in t:
            t['x'] = round(float(t['x']) * s, 4)
        if 'y' in t:
            t['y'] = round(float(t['y']) * s, 4)


def scale_display(d, s):
    if not isinstance(d, dict):
        return
    scale_transform(d.get('transform'), s)
    verts = d.get('vertices')
    if isinstance(verts, list):
        d['vertices'] = [round(float(v) * s, 3) for v in verts]
    # mesh display 的 bonePose 每 7 个数一组：[boneIdx, m00, m01, m10, m11, tx, ty]
    # tx/ty 是平移分量，必须随骨架一起缩放，否则网格相对骨骼放大/错位
    bp = d.get('bonePose')
    if isinstance(bp, list):
        for i in range(5, len(bp), 7):
            bp[i] = round(float(bp[i]) * s, 4)
            if i + 1 < len(bp):
                bp[i + 1] = round(float(bp[i + 1]) * s, 4)


def scale_armature(a, s):
    if s == 1:
        return
    box = a.get('aabb')
    if isinstance(box, dict):
        for k in ('x', 'y', 'width', 'height'):
            if k in box:
                box[k] = round(float(box[k]) * s, 4)
    for b in a.get('bone', []):
        scale_transform(b.get('transform'), s)
    for sl in a.get('slot', []):
        for d in sl.get('display', []):
            scale_display(d, s)
    for skin in a.get('skin', []):
        for sl in skin.get('slot', []):
            for d in sl.get('display', []):
                scale_display(d, s)
    for anim in a.get('animation', []):
        # 保留 FFD 网格变形轨道（衣服/飘带依赖它），同步缩放顶点偏移
        for ffd in anim.get('ffd', []):
            for f in ffd.get('frame', []):
                verts = f.get('vertices')
                if isinstance(verts, list):
                    f['vertices'] = [round(float(v) * s, 3) for v in verts]
        for bt in anim.get('bone', []):
            # DragonBones 5.5 骨骼时间轴：位移放在 translateFrame 里；frame 为兼容旧格式
            for f in bt.get('translateFrame', []):
                scale_transform(f, s)
            for f in bt.get('frame', []):
                scale_transform(f, s)
                scale_transform(f.get('transform'), s)
        for st in anim.get('slot', []):
            for f in st.get('frame', []):
                scale_transform(f.get('transform'), s)


def pack_patches(patches, max_w=MAX_W, max_h=MAX_H, gap=GAP):
    items = sorted(patches.items(), key=lambda kv: (-kv[1].height, -kv[1].width, kv[0]))
    x = y = shelf_h = gap
    placed = {}
    for name, img in items:
        w, h = img.size
        if x + w + gap > max_w:
            x = gap
            y += shelf_h + gap
            shelf_h = 0
        if y + h + gap > max_h:
            raise RuntimeError(f'atlas {max_w}x{max_h} cannot fit {name} at y={y}')
        placed[name] = (x, y)
        x += w + gap
        shelf_h = max(shelf_h, h)
    total_h = min(max_h, ((y + shelf_h + gap + 15) // 16) * 16)
    atlas = Image.new('RGBA', (max_w, total_h), (0, 0, 0, 0))
    subs = []
    for name, (px, py) in placed.items():
        img = patches[name]
        atlas.alpha_composite(img, (px, py))
        subs.append({'x': px, 'y': py, 'width': img.width, 'height': img.height, 'name': name})
    return atlas, subs


def main():
    src_dir = sys.argv[1]
    scale = float(sys.argv[2]) if len(sys.argv) > 2 else SCALE
    mapping = {'hero_1001-ske': 'hero_1001', 'hero_1002-ske': 'hero_1002'}
    ske = json.load(open(os.path.join(src_dir, 'wanjie_heroes_ske.json'), encoding='utf-8'))
    tex = json.load(open(os.path.join(src_dir, 'wanjie_heroes_tex.json'), encoding='utf-8'))
    src_img = Image.open(os.path.join(src_dir, 'wanjie_heroes_tex.png')).convert('RGBA')
    sub_by_name = {s['name']: s for s in tex['SubTexture']}

    for armature in ske['armature']:
        hero_id = mapping.get(armature['name'])
        if not hero_id:
            continue
        needed = display_names(armature)
        patches = {}
        for name in needed:
            s = sub_by_name[name]
            crop = src_img.crop((s['x'], s['y'], s['x'] + s['width'], s['y'] + s['height']))
            if scale != 1:
                crop = crop.resize((max(1, round(crop.width * scale)), max(1, round(crop.height * scale))),
                                   Image.Resampling.LANCZOS)
            patches[name] = crop
        atlas_img, subs = pack_patches(patches)

        out_dir = os.path.join(PACKS, hero_id)
        os.makedirs(out_dir, exist_ok=True)
        one_ske = dict(ske)
        one_ske['name'] = hero_id + '_ske'
        one_arm = json.loads(json.dumps(armature))
        one_arm['name'] = hero_id
        scale_armature(one_arm, scale)
        one_ske['armature'] = [one_arm]

        one_tex = {
            'imagePath': 'tex.png',
            'width': atlas_img.width,
            'height': atlas_img.height,
            'name': hero_id + '_tex',
            'SubTexture': subs,
        }
        with open(os.path.join(out_dir, 'ske.json'), 'w', encoding='utf-8') as f:
            json.dump(one_ske, f, ensure_ascii=False, separators=(',', ':'))
        with open(os.path.join(out_dir, 'tex.json'), 'w', encoding='utf-8') as f:
            json.dump(one_tex, f, ensure_ascii=False, separators=(',', ':'))
        atlas_img.quantize(colors=256, method=Image.Quantize.FASTOCTREE).save(
            os.path.join(out_dir, 'tex.png'), 'PNG', optimize=True, compress_level=9
        )
        sizes = {n: os.path.getsize(os.path.join(out_dir, n)) for n in ('ske.json', 'tex.json', 'tex.png')}
        print(f'{hero_id} scale={scale}: patches={len(patches)} atlas={atlas_img.size} ' +
              ', '.join(f'{k}={v/1024:.1f}KB' for k, v in sizes.items()) +
              f' total={sum(sizes.values())/1024:.1f}KB')


if __name__ == '__main__':
    main()
