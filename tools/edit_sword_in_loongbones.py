#!/usr/bin/env python3
"""在 LoongBones 编辑器中重画 1003 的 sword_slash_30f：
- 上身 / 腰带 / 披风 / 下摆 / 左臂全部锁死不动（删除活动轨道）
- 持剑臂改为明显屈肘的「按剑 → 抽剑 → 屈肘前挥 → 收势」30 帧

用法：
  python3 tools/edit_sword_in_loongbones.py upper     # 锁上身
  python3 tools/edit_sword_in_loongbones.py arm       # 重画手臂
  python3 tools/edit_sword_in_loongbones.py preview   # 截帧预览
"""
import base64
import json
import sys
import time

sys.path.insert(0, '/Users/star/Desktop/MyriadWorlds/tools')
import loongbones_mcp as L

ANIM = 'sword_slash_30f'
TAB = '9edca51e-dec8-4d3c-9e11-f6caab017af7'

# 上身与随动部件：删掉整条轨道，使骨骼在动画期间保持装配姿势（0 偏移）
UPPER_TRACKS = [
    ('shenti2', ['rotate']),
    ('tou', ['rotate']),
    ('yaodai1', ['rotate']),
    ('yaodai8', ['rotate']),
    ('yaodai9', ['rotate', 'translate']),
    ('qianxiabai', ['rotate']),
    ('youxiabai', ['rotate']),
    ('pifeng1', ['rotate']),
    ('pifeng2', ['rotate']),
    ('pifeng8', ['rotate']),
    ('pifeng9', ['rotate']),
    ('youdaizi', ['rotate', 'translate']),
    ('zuodaizi', ['rotate', 'translate']),
    ('zuogebo', ['rotate', 'translate']),
]

# 持剑臂关键帧：首末帧对齐 idle 第 0 帧，中段肘部全程保持 22°~60° 弯曲
ARM_KEYS = {
    'yougebo': {
        'rotate': {
            0: -2.1, 4: -3, 6: -6, 8: -10, 10: -14, 12: -8,
            15: 2, 18: 12, 20: 14, 22: 8, 25: 1, 28: -1.5, 30: -2.1,
        },
        'translate': {
            0: [0, 0], 4: [0, 0], 6: [-1, -1], 8: [-2, -2], 10: [-3, -2],
            12: [-2, -1], 15: [0, 0], 18: [2, 1], 20: [2, 1], 22: [1, 0],
            25: [0, 0], 28: [0, 0], 30: [0, 0],
        },
    },
    'youbi': {
        'rotate': {
            0: 0, 6: 48, 8: 56, 10: 60, 12: 52, 15: 38,
            18: 24, 20: 28, 22: 36, 25: 20, 28: 6, 30: 0,
        },
        'translate': {
            0: [0, 0], 6: [-2, -2], 8: [-3, -3], 10: [-3, -2], 12: [0, 0],
            15: [2, 2], 18: [3, 2], 20: [2, 2], 22: [1, 1], 25: [1, 1], 30: [0, 0],
        },
    },
    'youshou2': {
        'rotate': {
            0: 0, 6: -12, 10: -22, 12: -26, 15: -18, 18: -8,
            20: -12, 22: -18, 25: -8, 28: 0, 30: 0,
        },
        'translate': {
            0: [0, 0], 6: [-5, -5], 10: [-6, -4], 12: [-3, -2], 15: [2, 2],
            18: [4, 2], 20: [3, 2], 22: [2, 1], 25: [1, 0], 30: [0, 0],
        },
    },
    'wuqi': {
        'rotate': {
            0: 0, 4: -20, 6: -55, 8: -42, 10: -18, 12: 10,
            15: 38, 18: 55, 20: 48, 22: 30, 25: 14, 28: 4, 30: 0,
        },
        'translate': {
            0: [0, 0], 6: [-3, -3], 10: [-2, -2], 12: [0, 0], 15: [2, 1],
            18: [3, 2], 20: [2, 1], 22: [1, 1], 25: [1, 0], 30: [0, 0],
        },
    },
}


def call_retry(name, args, tries=12):
    for i in range(tries):
        try:
            r = L.call(name, args)
            meta = r.get('meta', {})
            if meta.get('status') == 'ok':
                return r
            code = meta.get('code', '')
            if code in ('RATE_LIMIT', 'TOO_MANY_REQUESTS', '429') or 'Too Many' in str(r):
                time.sleep(min(1.5 * (i + 1), 8))
                continue
            return r
        except Exception as e:
            if '429' in str(e):
                time.sleep(min(1.5 * (i + 1), 8))
                continue
            print('ERR', name, args, str(e)[:200], flush=True)
            time.sleep(1)
    raise RuntimeError('重试次数耗尽: ' + name + ' ' + json.dumps(args))


def connect():
    for i in range(10):
        try:
            L.init()
            r = call_retry('bind_editor', {'tabId': TAB})
            if r.get('meta', {}).get('status') == 'ok':
                return
        except Exception as e:
            print('connect retry', str(e)[:100], flush=True)
            time.sleep(3)
    raise RuntimeError('无法连接龙骨编辑器')


def do_upper():
    for target, types in UPPER_TRACKS:
        for tt in types:
            tl = call_retry('get_timeline', {'animation': ANIM, 'target': target, 'targetType': 'bone'})
            frames = []
            for item in tl.get('data', {}).get('timelines', []):
                if item.get('type') == tt:
                    frames = [f[0] for f in item.get('frames', [])]
            if not frames:
                continue
            r = call_retry('delete_keyframe', {'target': target, 'timelineType': [tt], 'frames': frames, 'animation': ANIM})
            print('DELETE', target, tt, len(frames), r.get('meta', {}).get('status'), flush=True)
            time.sleep(0.25)


def do_arm():
    # 先读现有帧号，用于删除不再需要的帧（如 youbi 的 28 帧等保留、无新增帧号）
    for target, tracks in ARM_KEYS.items():
        for tt, mapping in tracks.items():
            # insert_keyframe 在已有帧上会覆盖，所以直接按目标表逐帧写入
            for frame, val in sorted(mapping.items()):
                args = {'target': target, 'timelineType': tt, 'frame': frame, 'animation': ANIM}
                if tt == 'rotate':
                    args['number'] = val
                else:
                    args['pair'] = val
                r = call_retry('insert_keyframe', args)
                if r.get('meta', {}).get('status') != 'ok':
                    print('FAIL', args, str(r)[:200], flush=True)
            print('ARM', target, tt, 'frames', len(mapping), flush=True)
            time.sleep(0.2)


def do_preview(out='/tmp/lb_preview.png'):
    r = call_retry('get_screenshot', {
        'mode': 'animation', 'animation': ANIM, 'render': 'display',
        'frameStart': 0, 'frameEnd': 30, 'sampling': 'interval',
        'interval': 5, 'maxCells': 7, 'maxWidth': 1024,
    })
    d = r.get('data', {})
    if 'image' in d:
        raw = base64.b64decode(d['image'].split(',')[-1])
        open(out, 'wb').write(raw)
        print('SHOT', out, len(raw), {k: v for k, v in d.items() if k != 'image'})
    else:
        print('SHOT ERR', str(r)[:500])


if __name__ == '__main__':
    connect()
    mode = sys.argv[1] if len(sys.argv) > 1 else 'preview'
    {'upper': do_upper, 'arm': do_arm, 'preview': do_preview}[mode]()
