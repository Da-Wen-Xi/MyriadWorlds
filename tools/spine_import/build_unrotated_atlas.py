#!/usr/bin/env python3
"""把 Spine atlas 中 rotate:true 的区块旋正重排，生成全 rotate:false 的三件套。

用于绕过 LoongBones import_spine 不旋正 rotate:true 子纹理的缺陷：
- 像素：图集内 rotate:true 占用矩形 (h, w)，顺时针旋转 90° 还原为 (w, h) 正立图
- atlas：全部写 rotate:false，更新 xy，其余 size/orig/offset/index 原样保留
- skeleton JSON：UV 以 region size 归一化，旋正后像素与 size 对应，故无需改动
"""
import os
import sys
import shutil
from PIL import Image


def parse_atlas(path):
    lines = open(path, encoding='utf8').read().replace('\r\n', '\n').replace('\r', '\n').splitlines()
    blocks = []
    cur = None
    for line in lines:
        s = line.strip()
        if not s:
            continue
        if ':' not in s:
            cur = {'name': s}
            blocks.append(cur)
        elif cur is not None:
            k, v = s.split(':', 1)
            cur[k.strip()] = v.strip()
    return blocks[0], blocks[1:]


def pair(s):
    return [int(v.strip()) for v in s.split(',')]


def pack(regions, max_width=2048, gap=2):
    """按高度降序 shelf packing，返回 (宽, 高, {name: (x, y)})"""
    items = []
    for r in regions:
        w, h = pair(r['size'])
        items.append((r['name'], w, h))
    items.sort(key=lambda t: (-t[2], -t[1], t[0]))
    x = gap
    y = gap
    shelf_h = 0
    placed = {}
    for name, w, h in items:
        if x + w + gap > max_width:
            x = gap
            y += shelf_h + gap
            shelf_h = 0
        placed[name] = (x, y)
        x += w + gap
        shelf_h = max(shelf_h, h)
    return max_width, y + shelf_h + gap, placed


def main():
    src = sys.argv[1]
    out = sys.argv[2]
    base = os.path.basename(src.rstrip('/'))
    os.makedirs(out, exist_ok=True)
    atlas_path = os.path.join(src, base + '.atlas')
    tex_path = os.path.join(src, base + '.png')
    ske_path = os.path.join(src, base + '.json')

    header, regions = parse_atlas(atlas_path)
    out_base = os.path.basename(out.rstrip('/'))
    tex_src = Image.open(tex_path).convert('RGBA')

    # 取每个 region 的正立像素
    patches = {}
    rotated = []
    for r in regions:
        name = r['name']
        w, h = pair(r['size'])
        x, y = pair(r['xy'])
        if r.get('rotate') == 'true':
            patch = tex_src.crop((x, y, x + h, y + w)).rotate(-90, expand=True)
            rotated.append(name)
        else:
            patch = tex_src.crop((x, y, x + w, y + h))
        assert patch.size == (w, h), (name, patch.size, (w, h))
        patches[name] = patch

    W, H, placed = pack(regions)
    tex_out = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    for r in regions:
        name = r['name']
        x, y = placed[name]
        tex_out.alpha_composite(patches[name], (x, y))

    tex_out.save(os.path.join(out, out_base + '.png'))
    out_lines = [
        out_base + '.png',
        'size: %d,%d' % (W, H),
        'format: RGBA8888',
        'filter: Linear,Linear',
        'repeat: none',
    ]
    for r in regions:
        name = r['name']
        x, y = placed[name]
        out_lines.append(name)
        out_lines.append('  rotate: false')
        out_lines.append('  xy: %d, %d' % (x, y))
        for k in ('size', 'orig', 'offset', 'index'):
            if k in r:
                out_lines.append('  %s: %s' % (k, r[k]))
    open(os.path.join(out, out_base + '.atlas'), 'w', encoding='utf8').write('\n'.join(out_lines) + '\n')
    shutil.copyfile(ske_path, os.path.join(out, out_base + '.json'))
    print('regions', len(regions), 'rotated', len(rotated))
    print('atlas', W, 'x', H, 'out', out_base, 'rotated samples', rotated[:8])


if __name__ == '__main__':
    main()
