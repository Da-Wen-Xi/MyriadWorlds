#!/usr/bin/env python3
"""在 LoongBones 中绘制 1003 完整三段式拔剑挥砍收剑动画（45 帧）。

上身/腰带/披风/下摆/左臂完全不动（新动画不含这些轨道），
只有持剑臂 4 根骨骼有关键帧，且肘部(youbi)全程弯曲。

段落：0-14 按剑抽剑出鞘 / 14-31 屈肘向前挥砍 / 31-45 收剑归位。
"""
import base64
import json
import sys
import time

sys.path.insert(0, '/Users/star/Desktop/MyriadWorlds/tools')
import loongbones_mcp as L

TAB = '9edca51e-dec8-4d3c-9e11-f6caab017af7'
ANIM = 'sword_full_45f'

# frame: (yougebo_rot, youbi_rot, youshou2_rot, wuqi_rot)
ROT = {
    0:  (-2.1,  0,   0,   0),    # 对齐 idle
    3:  (-4,   35,  -8, -18),    # 屈肘按剑柄
    8:  (-12,  62, -18, -52),    # 抽剑出鞘
    12: (-16,  72, -24, -78),    # 剑离鞘，举至身侧蓄势
    16: (-8,   58, -20, -55),    # 转腕前送
    20: (6,    42, -12, -10),    # 起劈
    24: (16,   30,  -6,  35),    # 向前横扫
    28: (18,   26,  -4,  62),    # 砍到底定格
    31: (12,   34,  -8,  45),    # 回弹
    35: (-2,   55, -16,   5),    # 收剑起手
    39: (-8,   62, -18, -28),    # 收剑回身侧/归鞘
    42: (-4,   26,  -6,  -8),    # 接近 idle
    45: (-2.1,  0,   0,   0),    # 完全对齐 idle
}

# 骨骼平移小幅配合，仅持剑链；首末 [0,0]
TR = {
    'yougebo':  {0: [0, 0], 8: [-3, -2], 12: [-3, -2], 20: [1, 1], 28: [3, 2], 35: [-1, -1], 39: [-2, -1], 45: [0, 0]},
    'youbi':    {0: [0, 0], 8: [-3, -3], 12: [-3, -2], 20: [1, 1], 28: [3, 2], 35: [0, 0], 39: [-2, -2], 45: [0, 0]},
    'youshou2': {0: [0, 0], 8: [-5, -5], 12: [-6, -4], 20: [2, 2], 28: [4, 2], 35: [-2, -2], 39: [-5, -4], 45: [0, 0]},
    'wuqi':     {0: [0, 0], 8: [-3, -3], 12: [-4, -3], 20: [1, 1], 28: [3, 2], 35: [-1, -1], 39: [-3, -2], 45: [0, 0]},
}
BONES = ('yougebo', 'youbi', 'youshou2', 'wuqi')


def call_retry(name, args, tries=12):
    for i in range(tries):
        try:
            r = L.call(name, args, timeout=180)
            if r.get('meta', {}).get('status') == 'ok':
                return r
            code = str(r.get('meta', {}).get('code', ''))
            if 'RATE' in code or '429' in code or 'Too Many' in str(r):
                time.sleep(min(1.5 * (i + 1), 8))
                continue
            return r
        except Exception as e:
            if '429' in str(e):
                time.sleep(min(1.5 * (i + 1), 8))
                continue
            print('ERR', name, str(e)[:150], flush=True)
            time.sleep(1)
    raise RuntimeError('重试耗尽 ' + name)


def main():
    for i in range(10):
        try:
            L.init()
            if call_retry('bind_editor', {'tabId': TAB}).get('meta', {}).get('status') == 'ok':
                break
        except Exception as e:
            print('connect retry', str(e)[:80], flush=True)
            time.sleep(2)

    r = call_retry('create_animation', {'name': ANIM})
    print('CREATE', json.dumps(r, ensure_ascii=False)[:300], flush=True)
    if r.get('meta', {}).get('status') != 'ok':
        raise SystemExit('创建动画失败')

    # 旋转关键帧（每帧一次调用，timelineType 用数组同时覆盖同帧其它类型）
    for frame, vals in sorted(ROT.items()):
        for idx, bone in enumerate(BONES):
            args = {'target': bone, 'timelineType': 'rotate', 'frame': frame,
                    'number': vals[idx], 'animation': ANIM}
            rr = call_retry('insert_keyframe', args)
            if rr.get('meta', {}).get('status') != 'ok':
                print('FAIL ROT', args, str(rr)[:200], flush=True)
        print('ROT frame', frame, flush=True)
        time.sleep(0.15)

    for bone, mapping in TR.items():
        for frame, pair in sorted(mapping.items()):
            args = {'target': bone, 'timelineType': 'translate', 'frame': frame,
                    'pair': pair, 'animation': ANIM}
            rr = call_retry('insert_keyframe', args)
            if rr.get('meta', {}).get('status') != 'ok':
                print('FAIL TR', args, str(rr)[:200], flush=True)
        print('TR', bone, flush=True)
        time.sleep(0.15)

    print('ANIMS', json.dumps(call_retry('get_animations', {}), ensure_ascii=False)[:600], flush=True)
    print('OVERVIEW', json.dumps(call_retry('get_animation_overview', {'animation': ANIM}), ensure_ascii=False)[:1500], flush=True)
    shot = call_retry('get_screenshot', {
        'mode': 'animation', 'animation': ANIM, 'render': 'display',
        'frameStart': 0, 'frameEnd': 45, 'sampling': 'interval',
        'interval': 5, 'maxCells': 10, 'maxWidth': 1024,
    })
    d = shot.get('data', {})
    if 'image' in d:
        raw = base64.b64decode(d['image'].split(',')[-1])
        open('/tmp/lb_full45.png', 'wb').write(raw)
        print('SHOT /tmp/lb_full45.png', len(raw), flush=True)
    else:
        print('SHOT ERR', str(shot)[:400], flush=True)


if __name__ == '__main__':
    main()
