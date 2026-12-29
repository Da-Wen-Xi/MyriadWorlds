#!/usr/bin/env python3
"""把单个龙骨导出的 DragonBones 5.5 三件套打包成游戏运行时英雄包。

用法：python3 tools/pack_single_hero.py <解压目录> <导出前缀> <hero_id> [scale]
例：  python3 tools/pack_single_hero.py /tmp/lb_exp_1001 wanjie_hero_1001 wanjie_hero_1001 0.5
"""
import json
import os
import sys
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import split_exported_heroes as S


def inject_stand_pose(armature, hero_id):
    """按原 Spine 默认皮肤生成站立 POSE 动画（stand）：

    LoongBones 导出的 1001 idle 没有 slot 显示轨道，导致 193 个 slot 全部显示 display[0]，
    把技能特效帧和身体部件叠在一起。这里用 Spine 默认皮肤 setup attachment 精确指定
    每个 slot 的 displayIndex（不可见的槽设为 -1），骨骼保持 setup pose（直立站姿）。
    """
    tail = hero_id.rsplit('_', 1)[-1]           # 1001 / 1002
    spine_path = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                              'spine_import', tail, '1000' + tail[-1] + '.json')
    if not os.path.exists(spine_path):
        print(f'[stand] skip {hero_id}: spine source not found')
        return None
    spine = json.load(open(spine_path, encoding='utf-8'))
    setup = {s['name']: s.get('attachment') for s in spine.get('slots', [])}
    frames = []
    visible = 0
    for skin in armature.get('skin', []):
        for sl in skin.get('slot', []):
            name = sl['name']
            want = setup.get(name)
            idx = -1
            if want:
                for i, d in enumerate(sl.get('display', [])):
                    if (d.get('path') or d.get('name')) == want:
                        idx = i
                        break
            if idx >= 0:
                visible += 1
            frames.append({
                'name': name,
                'displayFrame': [
                    {'duration': 30, 'tweenEasing': 0, 'value': idx},
                    {'duration': 0, 'tweenEasing': 0, 'value': idx},
                ],
            })
    animations = armature.setdefault('animation', [])
    # 复制 idle 的 IK 轨道（含 bendPositive/weight）：编辑器站姿的手臂/飘带由 IK 解算，
    # stand 若缺失这些轨道会按默认参数反折，造成手部网格断裂、人物歪斜
    ik_tracks = []
    for a in animations:
        if a.get('name') == 'idle' and a.get('ik'):
            ik_tracks = a['ik']
            break
    stand = {'name': 'stand', 'duration': 30, 'playTimes': 0, 'slot': frames}
    if ik_tracks:
        stand['ik'] = json.loads(json.dumps(ik_tracks))
    animations[:] = [a for a in animations if a.get('name') != 'stand']
    animations.insert(0, stand)
    print(f'[stand] {hero_id}: {visible}/{len(frames)} setup attachments visible, ik={len(ik_tracks)}')
    return stand

Image.MAX_IMAGE_PIXELS = None


def main():
    src_dir, prefix, hero_id = sys.argv[1:4]
    scale = float(sys.argv[4]) if len(sys.argv) > 4 else S.SCALE
    ske = json.load(open(os.path.join(src_dir, prefix + '_ske.json'), encoding='utf-8'))
    tex = json.load(open(os.path.join(src_dir, prefix + '_tex.json'), encoding='utf-8'))
    src_img = Image.open(os.path.join(src_dir, prefix + '_tex.png')).convert('RGBA')
    sub_by_name = {s['name']: s for s in tex['SubTexture']}

    armature = next(a for a in ske['armature'] if a['name'] == hero_id)
    needed = S.display_names(armature)
    patches = {}
    for name in needed:
        s = sub_by_name[name]
        crop = src_img.crop((s['x'], s['y'], s['x'] + s['width'], s['y'] + s['height']))
        if scale != 1:
            crop = crop.resize((max(1, round(crop.width * scale)), max(1, round(crop.height * scale))),
                               Image.Resampling.LANCZOS)
        patches[name] = crop
    atlas_img, subs = S.pack_patches(patches)

    one_ske = dict(ske)
    one_ske['name'] = hero_id + '_ske'
    one_arm = json.loads(json.dumps(armature))
    one_arm['name'] = hero_id
    # 保留龙骨导出的 IK 约束：编辑器中的正常站姿依赖 IK 解算，删除后手臂/飘带会塌回绑定姿势
    S.scale_armature(one_arm, scale)
    inject_stand_pose(one_arm, hero_id)
    one_ske['armature'] = [one_arm]
    one_tex = {
        'imagePath': 'tex.png', 'width': atlas_img.width, 'height': atlas_img.height,
        'name': hero_id + '_tex', 'SubTexture': subs,
    }
    out_dir = os.path.join(S.PACKS, hero_id)
    os.makedirs(out_dir, exist_ok=True)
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
