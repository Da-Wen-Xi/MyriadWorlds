#!/usr/bin/env python3
"""收敛 1003 的 30 帧拔剑前挥动画幅度（不动贴图 / idle / pose / 帧数 / 轨道结构）。

基线取自 MyriadWorlds_ART 仓库 HEAD 的 loongbones_packs/wanjie_hero_draw/ske.json，
因此本脚本幂等，可反复调系数而不产生累积缩放。

用法：
  python3 tools/refine_1003_sword.py
"""
import json
import subprocess
from pathlib import Path

GAME = Path('/Users/star/Desktop/MyriadWorlds')
ART = Path('/Users/star/Desktop/MyriadWorlds_ART')
ART_REL = 'loongbones_packs/wanjie_hero_draw/ske.json'
TARGETS = [
    GAME / 'tools/hero_packs/wanjie_hero/ske.json',
    ART / ART_REL,
]

# 骨骼轨道收敛系数（rotate / translate 分开，稳住下盘与披风，突出持剑臂）
SCALE = {
    'yaodai9': (0.40, 0.40),
    'shenti2': (0.55, None),
    'tou': (0.60, None),
    'zuogebo': (0.60, 0.50),
    'yougebo': (0.55, 0.45),
    'youbi': (0.60, 0.45),
    'youshou2': (0.55, 0.45),
    'wuqi': (None, 0.45),  # wuqi 旋转用下面显式挥砍曲线
    'yaodai1': (0.45, None),
    'yaodai8': (0.45, None),
    'qianxiabai': (0.45, None),
    'youxiabai': (0.45, None),
    'pifeng8': (0.45, None),
    'pifeng9': (0.45, None),
    'pifeng1': (0.45, None),
    'pifeng2': (0.45, None),
    'youdaizi': (0.45, 0.40),
    'zuodaizi': (0.45, 0.40),
}

# 拔剑出鞘 → 向前横扫斜劈 → 收势：起手收住 -45°，中段前挥到 +70°，末尾回 0°
WUQI_ROTATE = [-45, -42, -35, -18, 5, 28, 52, 70, 65, 48, 28, 12, 0]


def main():
    raw = subprocess.check_output(['git', '-C', str(ART), 'show', 'HEAD:' + ART_REL])
    data = json.loads(raw.decode('utf-8'))
    arm = data['armature'][0]
    anims = [a for a in arm.get('animation', []) if a.get('name') == 'sword_slash_30f']
    if len(anims) != 1:
        raise SystemExit('未找到唯一的 sword_slash_30f 动画')
    anim = anims[0]
    if anim.get('duration') != 30 or len(anim.get('bone', [])) != 18:
        raise SystemExit('动画结构异常：预期 30 帧 / 18 骨骼轨道')

    for track in anim['bone']:
        name = track['name']
        if name not in SCALE:
            raise SystemExit('未知轨道：' + name)
        rs, ts = SCALE[name]
        if name == 'wuqi':
            rf = track.get('rotateFrame')
            if rf and len(rf) == len(WUQI_ROTATE):
                for f, v in zip(rf, WUQI_ROTATE):
                    f['rotate'] = v
        elif rs is not None and 'rotateFrame' in track:
            for f in track['rotateFrame']:
                if 'rotate' in f:
                    f['rotate'] = int(round(f['rotate'] * rs))
        if ts is not None and 'translateFrame' in track:
            for f in track['translateFrame']:
                for axis in ('x', 'y'):
                    if axis in f:
                        f[axis] = int(round(f[axis] * ts))

    text = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
    # 校验语法与关键指标
    check = json.loads(text)
    ca = check['armature'][0]
    assert [a['name'] for a in ca['animation']] == ['idle', 'pose', 'sword_slash_30f']
    assert len(ca['bone']) == 134 and len(ca['slot']) == 74

    for p in TARGETS:
        p.write_text(text, encoding='utf-8')
        print('WROTE', p, len(text), 'bytes')


if __name__ == '__main__':
    main()
