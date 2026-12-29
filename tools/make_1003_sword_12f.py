#!/usr/bin/env python3
"""在 LoongBones 的 1003 作品(D0gnU_Sa)中制作 12 帧挥剑斩击动画 sword_slash_12f。"""
import json
import sys
import time
import urllib.error

sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import loongbones_mcp as L

NAME = 'sword_slash_12f'
# 8 个关键帧点铺满 0..12 帧：起手 → 抬剑蓄力 → 挥砍 → 斩到底 → 收势
KEYS = [0, 2, 4, 5, 7, 9, 11, 12]
POSES = {
    'yougebo': [-2.1, -22, -40, -42, -8, 28, 36, -2.1],
    'youbi':   [0,    -35, -65, -68, -12, 48, 56, 0],
    'youshou2':[0,    -12, -25, -26, 8,   22, 16, 0],
    'zuogebo': [0,     6,   12,  12,  3,   -8, -10, 0],
    'tou':     [-8.8, -5,   0,   0,  -6, -14, -16, -8.8],
}


def call_retry(name, args=None, timeout=60):
    for attempt in range(5):
        try:
            r = L.call(name, args or {}, timeout=timeout)
            time.sleep(0.25)
            return r
        except urllib.error.HTTPError as e:
            if e.code == 429:
                time.sleep(2.0 * (attempt + 1))
                continue
            raise
    return {'meta': {'status': 'error', 'code': 'RATE_LIMIT'}}


def main():
    L.init()
    E = call_retry('list_open_editors')
    ed = next((x for x in E.get('data', {}).get('editors', []) if x.get('workId') == 'D0gnU_Sa'), None)
    if not ed:
        print('NO_1003_EDITOR', json.dumps(E, ensure_ascii=False))
        return 2
    call_retry('bind_editor', {'tabId': ed['tabId']})
    print('BOUND', ed['workId'], flush=True)

    an = call_retry('get_animations').get('data', {}).get('animations', [])
    if any(x['name'] == NAME for x in an):
        print('DEL_OLD', call_retry('delete_animation', {'name': NAME}), flush=True)
    print('CREATE', json.dumps(call_retry('create_animation', {'name': NAME}), ensure_ascii=False)[:300], flush=True)

    count = 0
    for bone, vals in POSES.items():
        for frame, val in zip(KEYS, vals):
            r = call_retry('insert_keyframe', {
                'target': bone, 'timelineType': 'rotate', 'frame': frame,
                'number': val, 'easing': 'easeInOut', 'animation': NAME
            })
            if r.get('meta', {}).get('status') != 'ok':
                print('FAIL', bone, frame, str(r.get('meta'))[:180], flush=True)
            else:
                count += 1
    print('KEYFRAMES', count, flush=True)
    print('ANIMS', json.dumps(call_retry('get_animations'), ensure_ascii=False)[:800], flush=True)
    print('SAVE', json.dumps(call_retry('save_project'), ensure_ascii=False)[:300], flush=True)
    return 0


if __name__ == '__main__':
    sys.exit(main())
