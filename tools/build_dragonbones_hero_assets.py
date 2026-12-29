#!/usr/bin/env python3
"""
把 LoongBones 当前作品（hero_050602_clean-ske）导出的 DragonBones 5.5 骨架
与本地去旋转 Spine 图集合成 Cocos Creator 3.8 可直接加载的三件套：

  assets/resources/dragonbones/wanjie_hero/wanjie_hero_ske.json
  assets/resources/dragonbones/wanjie_hero/wanjie_hero_tex.json
  assets/resources/dragonbones/wanjie_hero/wanjie_hero_tex.png

要点：
1. Spine atlas 的 size 为透明裁剪后的紧凑区域，龙骨骨架里的 width/height 对应 orig。
   因此按 orig 尺寸把透明边缘补回，UV 与 image 附件的中心偏移才能与骨架严格对齐。
2. 全部输出 rotate:false，规避 Cocos DragonBones 对 rotate:true 子纹理的兼容问题。
3. 同时按 idle 帧 0 做 FK 求解，打印人物渲染包围盒，供页面尺寸校准使用。

用法：
  python3 tools/build_dragonbones_hero_assets.py \
    tools/assets_src/wanjie_hero_ske.json \
    tools/spine_import/hero_050602_clean/hero_050602_clean.atlas \
    tools/spine_import/hero_050602_clean/hero_050602_clean.png \
    ../MyriadWorlds_ART/assets/resources/dragonbones/wanjie_hero
"""
import json
import math
import os
import sys
from PIL import Image

ATLAS_W = 2048
ATLAS_H = 4096
PAD = 2


def parse_atlas(path):
    lines = [l.strip() for l in open(path, 'r', encoding='utf-8').read().splitlines()]
    regions = {}
    cur = None
    for l in lines:
        if not l:
            continue
        if ':' not in l:
            if l.endswith('.png'):
                continue
            cur = l
            regions[cur] = {}
            continue
        if cur is None:
            continue
        k, v = l.split(':', 1)
        regions[cur][k.strip()] = v.strip()
    for name, r in regions.items():
        r['x'], r['y'] = [int(v) for v in r['xy'].split(',')]
        r['w'], r['h'] = [int(v) for v in r['size'].split(',')]
        r['origW'], r['origH'] = [int(v) for v in r['orig'].split(',')]
        r['ox'], r['oy'] = [int(v) for v in r['offset'].split(',')]
        assert r['rotate'].lower() == 'false', f'{name} 仍是 rotate:true'
    return regions


def mat_mul(a, b):
    # 2x3 仿射矩阵 [a0,a1,a2,a3,tx,ty]
    return [
        a[0] * b[0] + a[2] * b[1],
        a[1] * b[0] + a[3] * b[1],
        a[0] * b[2] + a[2] * b[3],
        a[1] * b[2] + a[3] * b[3],
        a[0] * b[4] + a[2] * b[5] + a[4],
        a[1] * b[4] + a[3] * b[5] + a[5],
    ]


def local_mat(t):
    """与 Cocos dragonBones.Transform.toMatrix 严格一致（skX/skY 为角度）"""
    x = float(t.get('x', 0))
    y = float(t.get('y', 0))
    skx = float(t.get('skX', 0)) * math.pi / 180.0
    sky = float(t.get('skY', 0)) * math.pi / 180.0
    sx = float(t.get('scX', 1))
    sy = float(t.get('scY', 1))
    rot = sky
    skew = skx - rot
    a = math.cos(rot) * sx
    b = math.sin(rot) * sx
    c = -math.sin(skew + rot) * sy
    d = math.cos(skew + rot) * sy
    return [a, b, c, d, x, y]


def transform_pt(m, x, y):
    return (m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5])


def build_atlas(regions, src_img):
    """按 orig 尺寸还原每个附件并紧凑排入 POT 图集"""
    atlas_img = Image.new('RGBA', (ATLAS_W, ATLAS_H), (0, 0, 0, 0))
    sub_textures = []
    cx, cy, row_h = PAD, PAD, 0
    for name in sorted(regions.keys(), key=lambda n: -regions[n]['origH']):
        r = regions[name]
        ow, oh = r['origW'], r['origH']
        if cx + ow + PAD > ATLAS_W:
            cx = PAD
            cy += row_h + PAD
            row_h = 0
        assert cy + oh + PAD <= ATLAS_H, f'图集容量不足: {name} @ {cx},{cy}'
        # 还原裁剪区域到 orig 坐标系（透明边缘补回）
        patch = Image.new('RGBA', (ow, oh), (0, 0, 0, 0))
        crop = src_img.crop((r['x'], r['y'], r['x'] + r['w'], r['y'] + r['h']))
        patch.paste(crop, (r['ox'], r['oy']))
        atlas_img.paste(patch, (cx, cy), patch)
        sub_textures.append({
            'name': name,
            'x': cx, 'y': cy,
            'width': ow, 'height': oh,
        })
        cx += ow + PAD
        row_h = max(row_h, oh)
    # 裁掉尾部全透明空行（向上对齐到 16 像素，兼容 GPU 纹理）
    used_h = max(s['y'] + s['height'] + PAD for s in sub_textures)
    used_h = min(ATLAS_H, ((used_h + 15) // 16) * 16)
    atlas_img = atlas_img.crop((0, 0, ATLAS_W, used_h))
    return atlas_img, sub_textures


def first_frame_pose(armature):
    """取 idle 动画帧 0 的骨骼 / 插槽姿态（线性插值首帧）"""
    bone_poses, slot_poses = {}, {}
    anims = armature.get('animation') or []
    idle = next((a for a in anims if a.get('name') == 'idle'), None)
    if idle:
        for b in idle.get('bone', []):
            for f in b.get('frame', []):
                bone_poses[b['name']] = f.get('transform', {})
                break
        for s in idle.get('slot', []):
            for f in s.get('frame', []):
                slot_poses[s['name']] = f
                break
    return bone_poses, slot_poses


def estimate_bbox(armature, sub_textures):
    """按 idle 帧 0 计算所有 image/mesh 附件在骨架坐标系下的包围盒"""
    st = {s['name']: s for s in sub_textures}
    bone_poses, slot_poses = first_frame_pose(armature)
    bones = {b['name']: b for b in armature.get('bone', [])}
    world = {}
    order = []

    def get_world(name):
        if name in world:
            return world[name]
        b = bones.get(name)
        if not b:
            return [1, 0, 0, 1, 0, 0]
        parent = b.get('parent')
        pm = get_world(parent) if parent else [1, 0, 0, 1, 0, 0]
        t = dict(b.get('transform') or {})
        t.update(bone_poses.get(name, {}))
        m = mat_mul(pm, local_mat(t))
        world[name] = m
        order.append(name)
        return m

    for b in armature.get('bone', []):
        get_world(b['name'])

    xs, ys, body_xs, body_ys = [], [], [], []
    for slot in armature.get('slot', []):
        sp = slot_poses.get(slot['name'], {})
        disp_idx = int(sp.get('displayIndex', 0))
        skin_slot = None
        for skin in armature.get('skin', []):
            for ss in skin.get('slot', []):
                if ss.get('name') == slot['name']:
                    skin_slot = ss
                    break
            if skin_slot:
                break
        if not skin_slot:
            continue
        displays = skin_slot.get('display', [])
        if disp_idx >= len(displays):
            continue
        disp = displays[disp_idx]
        name = disp.get('path') or disp.get('name')
        if name not in st:
            continue
        w, h = st[name]['width'], st[name]['height']
        dt = dict(disp.get('transform') or {})
        dt.update(sp.get('transform') or {})
        m = mat_mul(world.get(slot.get('parent', 'root'), [1, 0, 0, 1, 0, 0]), local_mat(dt))
        verts = disp.get('vertices') if disp.get('type') == 'mesh' else None
        if verts:
            pts = [(verts[i], verts[i + 1]) for i in range(0, len(verts) - 1, 2)]
        else:
            pts = [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)]
        for px, py in pts:
            x, y = transform_pt(m, px, py)
            xs.append(x)
            ys.append(y)
            if name not in ('wuqi', 'wuqi1'):
                body_xs.append(x)
                body_ys.append(y)
    def box(a, b):
        return {'minX': round(min(a), 1), 'maxX': round(max(a), 1),
                'minY': round(min(b), 1), 'maxY': round(max(b), 1),
                'width': round(max(a) - min(a), 1), 'height': round(max(b) - min(b), 1)}
    return {'all': box(xs, ys), 'body': box(body_xs, body_ys)}


def main():
    if len(sys.argv) < 5:
        print('Usage: build_dragonbones_hero_assets.py <ske.json> <atlas> <png> <out_dir>', file=sys.stderr)
        sys.exit(2)
    ske_path, atlas_path, png_path, out_dir = sys.argv[1:5]
    os.makedirs(out_dir, exist_ok=True)

    ske = json.load(open(ske_path, 'r', encoding='utf-8'))
    regions = parse_atlas(atlas_path)
    src_img = Image.open(png_path).convert('RGBA')
    atlas_img, sub_textures = build_atlas(regions, src_img)

    # 统一命名为 wanjie_hero，与 DragonBonesHero.ts 契约一致
    ske['name'] = 'wanjie_hero_ske'
    armature = ske['armature'][0]
    armature['name'] = 'wanjie_hero'
    # 去掉编辑器专属的 ik / ffd 空帧，避免 Cocos 运行时解析警告
    if not armature.get('ik'):
        armature.pop('ik', None)
    for a in armature.get('animation', []):
        if not a.get('ik'):
            a.pop('ik', None)
        if not a.get('ffd'):
            a.pop('ffd', None)

    tex = {
        'name': 'wanjie_hero_tex',
        'imagePath': 'wanjie_hero_tex.png',
        'width': atlas_img.width,
        'height': atlas_img.height,
        'scale': 1,
        'SubTexture': sub_textures,
    }

    ske_out = os.path.join(out_dir, 'wanjie_hero_ske.json')
    tex_out = os.path.join(out_dir, 'wanjie_hero_tex.json')
    png_out = os.path.join(out_dir, 'wanjie_hero_tex.png')
    with open(ske_out, 'w', encoding='utf-8') as f:
        json.dump(ske, f, ensure_ascii=False, separators=(',', ':'))
    with open(tex_out, 'w', encoding='utf-8') as f:
        json.dump(tex, f, ensure_ascii=False, indent=2)
    # 256 色调色板量化：原素材为有限色手绘，视觉几乎无差，PNG 体积可降约 75%
    atlas_img.quantize(colors=256, method=Image.Quantize.FASTOCTREE).save(
        png_out, 'PNG', optimize=True, compress_level=9
    )

    bbox = estimate_bbox(armature, sub_textures)
    print('SKE', ske_out, os.path.getsize(ske_out))
    print('TEX', tex_out, os.path.getsize(tex_out))
    print('PNG', png_out, os.path.getsize(png_out), atlas_img.size)
    print('SubTexture', len(sub_textures))
    print('BBOX idle0', json.dumps(bbox))


if __name__ == '__main__':
    main()
