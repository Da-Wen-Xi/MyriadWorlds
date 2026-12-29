#!/usr/bin/env python3
"""把 LoongBones 导出的 1003 屈肘挥剑 30 帧导入运行包与 ART 工程。

只替换 sword_slash_30f，保留下午已验收的 idle/pose、tex.json/tex.png 与骨架结构。
"""
import json
from pathlib import Path

GAME = Path('/Users/star/Desktop/MyriadWorlds')
ART = Path('/Users/star/Desktop/MyriadWorlds_ART')
EXPORT = Path('/tmp/lb_v12/wanjie_hero_1003_v12_ske.json')
RUN = GAME / 'tools/hero_packs/wanjie_hero/ske.json'
ART_SKE = ART / 'loongbones_packs/wanjie_hero_draw/ske.json'


def main():
    exp = json.loads(EXPORT.read_text(encoding='utf-8'))
    src_arm = next(a for a in exp['armature'] if a['name'] == 'hero_050602_clean-ske')
    src_anim = next(a for a in src_arm['animation'] if a['name'] == 'sword_slash_30f')
    assert src_anim['duration'] == 30

    # 仅保留有实际关键帧的骨骼轨道 + 网格 FFD 轨道
    clean = {
        'name': 'sword_slash_30f',
        'duration': 30,
        'bone': [t for t in src_anim['bone']
                 if any(isinstance(v, list) and len(v) > 0 for k, v in t.items() if k != 'name')],
        'ffd': src_anim.get('ffd', []),
    }
    print('imported bone tracks:', [t['name'] for t in clean['bone']])

    run = json.loads(RUN.read_text(encoding='utf-8'))
    arm = run['armature'][0]
    assert arm['name'] == 'wanjie_hero' and len(arm['bone']) == 134 and len(arm['slot']) == 74
    idx = next(i for i, a in enumerate(arm['animation']) if a['name'] == 'sword_slash_30f')
    arm['animation'][idx] = clean
    assert [a['name'] for a in arm['animation']] == ['idle', 'pose', 'sword_slash_30f']

    text = json.dumps(run, ensure_ascii=False, separators=(',', ':'))
    json.loads(text)
    for p in (RUN, ART_SKE):
        p.write_text(text, encoding='utf-8')
        print('WROTE', p, len(text), 'bytes')


if __name__ == '__main__':
    main()
