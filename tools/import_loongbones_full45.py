#!/usr/bin/env python3
"""把 LoongBones 绘制的 45 帧「拔剑→弯曲→前挥→收剑」导入运行包与 ART 工程。

沿用既有动画名 sword_slash_30f 以兼容播放映射，内容替换为 45 帧完整四段动作；
保留 idle/pose、tex.json/tex.png 与骨架结构不变。
"""
import glob
import json
from pathlib import Path

GAME = Path('/Users/star/Desktop/MyriadWorlds')
ART = Path('/Users/star/Desktop/MyriadWorlds_ART')
EXPORT = Path(glob.glob('/tmp/lb_full45b/*ske.json')[0])
RUN = GAME / 'tools/hero_packs/wanjie_hero/ske.json'
ART_SKE = ART / 'loongbones_packs/wanjie_hero_draw/ske.json'


def main():
    exp = json.loads(EXPORT.read_text(encoding='utf-8'))
    arm = next(a for a in exp['armature'] if a['name'] == 'hero_050602_clean-ske')
    src = next(a for a in arm['animation'] if a['name'] == 'sword_full_45f')
    assert src['duration'] == 45

    tracks = [t for t in src['bone']
              if len(t.get('rotateFrame', [])) > 1 or len(t.get('translateFrame', [])) > 1]
    print('imported tracks:', [t['name'] for t in tracks])
    assert [t['name'] for t in tracks] == ['yougebo', 'youbi', 'youshou2', 'wuqi']

    run = json.loads(RUN.read_text(encoding='utf-8'))
    a = run['armature'][0]
    assert a['name'] == 'wanjie_hero' and len(a['bone']) == 134 and len(a['slot']) == 74
    idx = next(i for i, x in enumerate(a['animation']) if x['name'] == 'sword_slash_30f')
    a['animation'][idx] = {
        'name': 'sword_slash_30f',
        'duration': 45,
        'bone': tracks,
        'ffd': [],
    }
    assert [x['name'] for x in a['animation']] == ['idle', 'pose', 'sword_slash_30f']

    text = json.dumps(run, ensure_ascii=False, separators=(',', ':'))
    json.loads(text)
    for p in (RUN, ART_SKE):
        p.write_text(text, encoding='utf-8')
        print('WROTE', p, len(text), 'bytes')


if __name__ == '__main__':
    main()
