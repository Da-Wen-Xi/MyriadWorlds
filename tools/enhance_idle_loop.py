#!/usr/bin/env python3
"""
为 DragonBones idle 动画补持续循环微动（不改原图、不改骨架、不重画）。

问题：源 idle 只有 13/119 根骨骼有非零关键帧，每根骨骼 80 帧内仅 3~4 个
关键帧，视觉上像「动一下就停」。本工具在保留原关键帧轨迹的前提下，按 10 帧
步长细分时间轴，给已参与动画的骨骼叠加无缝正弦微动（呼吸/摆臂/衣带飘动），
首尾 t=0 与 t=80 delta=0，保证 playAnimation('idle', 0) 无缝无限循环。
同时在动画数据写入 "playTimes": 0（DragonBones 规范：0=无限循环；缺省会被
ObjectDataParser 解析为 1，导致 -1 继承默认值后只播一次就静止）。

用法：
  python3 tools/enhance_idle_loop.py tools/hero_packs/<hero_id>/ske.json
首次运行会把原文件备份为同目录 ske.original.json。
"""
import hashlib
import json
import math
import os
import sys

DURATION = 80
STEP = 10
CHANNELS = {
    'translateFrame': ('x', 'y'),
    'rotateFrame': ('rotate',),
}


def frame_times(frames):
    times, t = [], 0
    for f in frames:
        times.append(t)
        t += f.get('duration', 0)
    return times


def sample(frames, times, t):
    if not frames:
        return None
    if t <= times[0]:
        f = frames[0]
    elif t >= times[-1]:
        f = frames[-1]
    else:
        i = 0
        while i + 1 < len(times) and times[i + 1] <= t:
            i += 1
        a, b = frames[i], frames[i + 1]
        span = times[i + 1] - times[i]
        k = (t - times[i]) / span if span else 0
        f = {key: a.get(key, 0) * (1 - k) + b.get(key, 0) * k for key in CHANNELS[cur_channel]}
    return {key: float(f.get(key, 0) or 0) for key in CHANNELS[cur_channel]}


def phase_for(name, channel):
    h = hashlib.md5((name + ':' + channel).encode()).digest()
    return (h[0] / 255.0) * 2 * math.pi


def enhance(ske):
    armatures = ske.get('armature', [])
    if not armatures:
        raise SystemExit('无效骨架：无 armature')
    idle = next((a for a in armatures[0].get('animation', []) if a.get('name') == 'idle'), None)
    if idle is None:
        raise SystemExit('无效骨架：缺少 idle 动画')
    duration = idle.get('duration', DURATION)
    # DragonBones ObjectDataParser._parseAnimation 缺省 playTimes=1；
    # playAnimation(name, -1) 继承此值后仅播一次。显式写 0 = 无限循环。
    idle['playTimes'] = 0
    touched = 0
    for bone in idle.get('bone', []):
        name = bone.get('name', '')
        for channel, keys in CHANNELS.items():
            global cur_channel
            cur_channel = channel
            frames = bone.get(channel)
            if not frames:
                continue
            times = frame_times(frames)
            # 只有原本参与了动作的骨骼通道才加微动，避免 119 根全动导致层级累积变形
            if not any(any(abs(float(f.get(k, 0) or 0)) > 1e-4 for k in keys) for f in frames):
                continue
            base_vals = [sample(frames, times, t) for t in times]
            if any(v is None for v in base_vals):
                continue
            # frameRate=30, 缩放 0.128：位移 >=18 原始单位（≈2.3px）、旋转 >=10 度才在缩放下肉眼可辨
            cloth = any(k in name for k in ('pifeng', 'yaodai', 'daizi', 'xiabai', 'kaijia'))
            amp = (24.0 if cloth else 18.0) if channel == 'translateFrame' else (14.0 if cloth else 10.0)
            ph = phase_for(name, channel)
            grid = sorted(set(range(0, duration + 1, STEP)) | set(t for t in times if 0 <= t <= duration))
            out = []
            for idx, t in enumerate(grid):
                # 在原始关键帧时刻严格保留原值，其余时刻叠加两周期正弦呼吸（首尾同值无缝循环）
                exact = t in times
                b = sample(frames, times, t)
                val = {}
                for ki, k in enumerate(keys):
                    delta = 0.0 if exact else amp * math.sin(4 * math.pi * t / duration + ph + ki * 1.1)
                    val[k] = round(b[k] + delta, 4)
                nt = (grid[idx + 1] - t) if idx + 1 < len(grid) else 0
                frame = {'duration': nt}
                if nt:
                    frame['curve'] = [0.25, 0, 0.75, 1]
                else:
                    frame['tweenEasing'] = 0
                frame.update(val)
                out.append(frame)
            bone[channel] = out
            touched += 1
    return ske, touched


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(2)
    path = os.path.abspath(sys.argv[1])
    backup = os.path.join(os.path.dirname(path), 'ske.original.json')
    if not os.path.exists(backup):
        with open(backup, 'w', encoding='utf-8') as f:
            json.dump(json.load(open(path, 'r', encoding='utf-8')), f, ensure_ascii=False, separators=(',', ':'))
        print('BACKUP', backup)
    ske = json.load(open(path, 'r', encoding='utf-8'))
    ske, touched = enhance(ske)
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(ske, f, ensure_ascii=False, separators=(',', ':'))
    idle = next(a for a in ske['armature'][0]['animation'] if a['name'] == 'idle')
    frames = sum(len(b.get('translateFrame', [])) + len(b.get('rotateFrame', [])) for b in idle['bone'])
    print(f'ENHANCED {path}: channels={touched} keyframes={frames} bytes={os.path.getsize(path)} '
          f'(orig={os.path.getsize(backup)})')


if __name__ == '__main__':
    main()
