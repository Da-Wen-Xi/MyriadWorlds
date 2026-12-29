#!/usr/bin/env python3
"""只读学习 1003 (D0gnU_Sa) 的骨架/装配模式：骨骼链、74 插槽与显示对象、动画轨道对照。

产出 tools/hero_packs/1003_skeleton_study.json，供明天按「逐件图片可移动」思路制作动画。
"""
import json
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import loongbones_mcp as L

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'tools', 'hero_packs', '1003_skeleton_study.json')
WORK_ID = 'D0gnU_Sa'


def call(name, args=None, timeout=60):
    for i in range(4):
        try:
            r = L.call(name, args or {}, timeout=timeout)
            if r.get('meta', {}).get('status') == 'ok':
                return r.get('data')
            return r
        except Exception as e:
            print('  retry', name, args, type(e).__name__, flush=True)
            time.sleep(1.0 + i)
    return None


def main():
    L.init()
    eds = call('list_open_editors') or {}
    ed = next((e for e in eds.get('editors', []) if e.get('workId') == WORK_ID), None)
    if not ed:
        print('NO_EDITOR', json.dumps(eds, ensure_ascii=False))
        return 2
    call('bind_editor', {'tabId': ed['tabId']})
    call('switch_edit_mode', {'mode': 'pose'})

    snap = call('get_project_snapshot', {'include': ['bones', 'slots'], 'detail': 'summary', 'maxChars': 16000}) or {}
    cur = snap.get('current') or {}
    arm = cur.get('armature')

    # 骨骼链（含父子与全局变换）
    bones = (call('get_bones_detail', {'names': ['*']}) or {}).get('bones', [])
    # 74 插槽 + 每件显示对象详情
    slots = (call('get_slots_detail') or {}).get('slots', [])
    details = []
    for s in slots:
        sn = s['name']
        disp = call('get_display_detail', {'slot': sn, 'display': s['currentDisplay']})
        details.append({
            'slot': sn,
            'parentBone': s['parentBone'],
            'zOrder': s['zOrder'],
            'display': s['currentDisplay'],
            'displayDetail': disp,
        })

    anims = {}
    for name in ['idle', 'sword_draw_45f', 'sword_full_45f', 'sword_slash_30f']:
        ov = call('get_animation_overview', {'animation': name})
        if isinstance(ov, dict) and ov.get('name'):
            anims[name] = {
                'frames': ov.get('frames'),
                'bones': len(ov.get('bones', [])),
                'slots': len(ov.get('slots', [])),
                'ffds': len(ov.get('ffds', [])),
                'boneNames': [b['name'] for b in ov.get('bones', [])],
                'slotNames': [s['name'] for s in ov.get('slots', [])],
            }

    armBones = [b for b in bones if b.get('parent') == 'shenti2' or b['name'] in
                ('root', 'bone', 'shenti', 'shenti2', 'yougebo', 'youbi', 'youshou2', 'wuqi',
                 'zuogebo', 'zuoshou5', 'zuoshou7')]
    out = {
        'workId': WORK_ID,
        'armature': arm,
        'editMode': cur.get('editMode'),
        'boneCount': len(bones),
        'slotCount': len(slots),
        'rightArmChain': armBones,
        'slots': details,
        'animationTracks': anims,
        'rules': [
            '装配/骨架模式(pose)：74 个插槽各自挂一张图片或网格，可逐件用 update_slot_transform 移动/旋转/缩放；相对父骨骼本地坐标。',
            '动画模式(animation)：当前帧调用 update_slot_transform 或 update_bone 会自动打关键帧；先父后子串行改骨骼。',
            'image 显示对象刚性跟随所属骨骼；mesh 显示对象按权重跨骨骼平滑变形（如 youshou2 权重绑定 youbi+youshou2，inspect_mesh healthy=true）。',
            'idle 原动画驱动 120 根骨骼 + 8 条 FFD + 1 条插槽 displayIndex，其中 youxiabai/zuoxiabai*/pifeng*/yaodai* 才是各片衣袖/披风/腰带的独立运动骨。',
            '旧 sword_draw_45f 只写 4 根骨(rotate)，0 插槽/0 FFD，所以白金大袖不会单独随臂挥出；正确做法是连衣袖/肩甲/飘带对应骨骼与插槽一起逐帧驱动。',
        ],
    }
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=2)
    print('STUDY SAVED', OUT, 'bones', len(bones), 'slots', len(slots))
    for k, v in anims.items():
        print(' ', k, 'frames', v['frames'], 'bones', v['bones'], 'slots', v['slots'], 'ffds', v['ffds'])
    return 0


if __name__ == '__main__':
    sys.exit(main())
