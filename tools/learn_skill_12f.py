#!/usr/bin/env python3
"""在 LoongBones 中把 1002 的 skill0 挥砍动画精确学习/重定时为 12 帧挥剑斩击。"""
import json
import math
import os
import sys
import time
import urllib.error

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import loongbones_mcp as L

SKE = '/tmp/lb_exp_1002/wanjie_hero_1002_ske.json'
SRC = 'skill0'
DST = 'sword_slash_12f'
SRC_DUR = 38
LENGTH = 12


def frames_of(lst):
    out, t = [], 0
    for f in lst:
        out.append(t)
        d = f.get('duration', 1)
        t += d
        if d == 0:
            break
    return out


def plan_merged_deletes():
    a = json.load(open(SKE, encoding='utf-8'))['armature'][0]
    an = next(x for x in a['animation'] if x['name'] == SRC)
    plan = {}
    for obj in an.get('bone', []) + an.get('slot', []):
        name = obj['name']
        pairs = ([('translateFrame', 'translate'), ('rotateFrame', 'rotate'), ('scaleFrame', 'scale')]
                 if 'bone' in obj or name in {x['name'] for x in a['bone']}
                 else [('displayFrame', 'displayIndex'), ('colorFrame', 'color')])
        types, drop = [], set()
        for key, tt in pairs:
            fs = frames_of(obj.get(key, []))
            if len(fs) < 2:
                continue
            groups = {}
            for f in fs:
                groups.setdefault(min(LENGTH - 1, int(math.floor(f * LENGTH / SRC_DUR))), []).append(f)
            d = set()
            for g, items in groups.items():
                keep = items[0] if g == 0 else items[-1]
                d.update(x for x in items if x != keep)
            d.discard(fs[0])
            d.discard(max(fs))
            if d:
                types.append(tt)
                drop |= d
        if drop:
            plan[name] = (types, sorted(drop))
    return plan


def call_retry(name, args=None, timeout=60):
    for attempt in range(5):
        try:
            r = L.call(name, args or {}, timeout=timeout)
            time.sleep(0.28)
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
    eds = E.get('data', {}).get('editors', [])
    ed = next((e for e in eds if e.get('workId') == 'E2ho-sXk'), None)
    if not ed:
        print('NO_EDITOR', json.dumps(eds, ensure_ascii=False))
        return 2
    call_retry('bind_editor', {'tabId': ed['tabId']})
    print('BOUND', ed['workId'], flush=True)

    an = call_retry('get_animations').get('data', {}).get('animations', [])
    if not any(x['name'] == DST for x in an):
        r = call_retry('clone_animation', {'name': SRC, 'newName': DST, 'select': True})
        print('CLONE', r.get('meta', {}).get('status'), flush=True)
    else:
        print('RESUME existing', DST, flush=True)

    plan = plan_merged_deletes()
    print('MERGED_DELETE_TASKS', len(plan), 'frames', sum(len(v[1]) for v in plan.values()), flush=True)
    ok = 0
    for i, (name, (types, fs)) in enumerate(plan.items(), 1):
        r = call_retry('delete_keyframe', {
            'target': name, 'timelineType': types, 'frames': fs, 'animation': DST
        })
        if r.get('meta', {}).get('status') == 'ok':
            ok += 1
        elif 'not found' not in str(r.get('meta', {}).get('message', '')).lower():
            print('DEL_FAIL', name, types, str(r.get('meta'))[:180], flush=True)
        if i % 20 == 0:
            print('PROGRESS', i, '/', len(plan), flush=True)
    print('DELETE_OK', ok, '/', len(plan), flush=True)

    for attempt in range(3):
        r = call_retry('retime_timeline', {
            'from': 0, 'to': SRC_DUR, 'mode': 'scale', 'newLength': LENGTH,
            'animation': DST, 'overwrite': True
        }, timeout=120)
        print('RETIME', attempt, json.dumps(r, ensure_ascii=False)[:700], flush=True)
        if r.get('meta', {}).get('status') == 'ok':
            break

    print('ANIMS', json.dumps(call_retry('get_animations'), ensure_ascii=False)[-700:], flush=True)
    print('SAVE', json.dumps(call_retry('save_project'), ensure_ascii=False)[:300], flush=True)
    return 0


if __name__ == '__main__':
    sys.exit(main())
