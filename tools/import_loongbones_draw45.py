#!/usr/bin/env python3
"""把 LoongBones 绘制的 45 帧「拔剑→屈肘→前挥→收剑」导入运行包与 ART 工程。

只追加 sword_draw_45f 一条动画，保留原始 idle/pose、贴图与骨架结构不变；
动画仅含右臂 4 根骨骼轨道（yougebo/youbi/youshou2/wuqi），上身与下盘零位移。
"""
import glob
import json
from pathlib import Path

GAME = Path('/Users/star/Desktop/MyriadWorlds')
ART = Path('/Users/star/Desktop/MyriadWorlds_ART')
EXPORT = Path(glob.glob('/tmp/lb_draw45/*ske.json')[0])
RUN = GAME / 'tools/hero_packs/wanjie_hero/ske.json'
ART_SKE = ART / 'loongbones_packs/wanjie_hero_draw/ske.json'


def main():
    exp = json.loads(EXPORT.read_text(encoding='utf-8'))
    src_arm = next(a for a in exp['armature'] if a['name'] == 'hero_050602_cle50602')
    src = next(a for a in src_arm['animation'] if a['name'] == 'sword_draw_45f')
    assert src['duration'] == 45
    tracks = [t for t in src['bone'] if len(t.get('rotateFrame', [])) > 1]
    assert [t['name'] for t in tracks] == ['yougebo', 'youbi', 'youshou2', 'wuqi']

    run = json.loads(RUN.read_text(encoding='utf-8'))
    a = run['armature'][0]
    assert a['name'] == 'wanjie_hero' and len(a['bone']) == 134 and len(a['slot']) == 74
    assert [x['name'] for x in a['animation']] == ['idle', 'pose']
    a['animation'].append({
        'name': 'sword_draw_45f',
        'duration': 45,
        'bone': tracks,
        'ffd': [],
    })

    text = json.dumps(run, ensure_ascii=False, separators=(',', ':'))
    json.loads(text)
    for p in (RUN, ART_SKE):
        p.write_text(text, encoding='utf-8')
        print('WROTE', p, len(text), 'bytes')


if __name__ == '__main__':
    main()
