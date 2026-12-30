#!/usr/bin/env python3
"""LoongBones 导入后原图校对门禁（2026-12-30 用户定版）。

每次 import_spine 之后、save_project 之前必须运行：
  1. 导出纯贴图 pose 图（与原立绘逐处比对：双手/手指/武器握持/整体朝向）
  2. 导出骨骼线+骨骼名 pose 图（核对关节圆圈是否贴合手腕/手指/武器）
  3. 对照原始 Spine JSON 的约束转换差异（IK bendPositive / transform 权重）
  4. 输出 JSON 报告，人工确认通过后才允许 save_project

用法：
  python3 tools/loongbones_verify_import.py --url <lbm_.../mcp> [--tab <tabId>] \
      [--spine tools/spine_import/hero_0501_clean/hero_0501_clean.json] \
      [--prefix tools/verify_hero_0501]
"""
import argparse
import base64
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import loongbones_mcp as L

MCP_CFG = os.path.expanduser('~/.workbuddy/mcp.json')


def default_url():
    try:
        cfg = json.load(open(MCP_CFG, encoding='utf-8'))
        return cfg['mcpServers']['loongbones']['url']
    except Exception:
        return None


def save_shot(prefix, suffix, **kw):
    r = L.call('get_screenshot', dict(mode='pose', backgroundType='checker',
                                      maxWidth=1024, **kw))
    d = r.get('data') or r
    img = d.get('image')
    if not img:
        raise RuntimeError('get_screenshot 未返回图片: ' + str(d)[:300])
    path = prefix + '_' + suffix + '.png'
    with open(path, 'wb') as f:
        f.write(base64.b64decode(img.split(',')[-1]))
    return path, d.get('meta', {})


def spine_constraints(path):
    if not path or not os.path.exists(path):
        return {}
    d = json.load(open(path, encoding='utf-8'))
    return {
        'ik': {c.get('name'): {'bones': c.get('bones'), 'target': c.get('target'),
                               'bendPositive': c.get('bendPositive', True),
                               'weight': c.get('weight', 1)}
               for c in d.get('ik', [])},
        'transform': {c.get('name'): {'bones': c.get('bones'), 'target': c.get('target'),
                                      'rotateMix': c.get('rotateMix', 1),
                                      'translateMix': c.get('translateMix', 1),
                                      'scaleMix': c.get('scaleMix', 1),
                                      'shearMix': c.get('shearMix', 1)}
                      for c in d.get('transform', [])},
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--url', default=default_url())
    ap.add_argument('--tab', default=None, help='目标 tabId；不传则用当前聚焦编辑器')
    ap.add_argument('--spine', default=None, help='原始 Spine JSON，用于约束转换差异核对')
    ap.add_argument('--prefix', default='tools/verify_import')
    args = ap.parse_args()
    if not args.url:
        raise SystemExit('缺少 --url 且 ~/.workbuddy/mcp.json 未配置 loongbones')
    L.URL = args.url
    L.init()

    editors = (L.call('list_open_editors').get('data') or {}).get('editors', [])
    if args.tab:
        L.call('bind_editor', {'tabId': args.tab})
    snap = L.call('get_project_snapshot', {'include': [], 'detail': 'summary',
                                           'maxChars': 16000}).get('data') or {}
    cur = snap.get('current') or {}
    arm = next((a for a in snap.get('armatures', []) if a.get('isCurrent')), {})
    print('[TARGET] work=%s armature=%s bones=%s slots=%s anims=%s' % (
        (snap.get('work') or {}).get('workId') or (snap.get('work') or {}).get('name'),
        cur.get('armature'), arm.get('bones'), arm.get('slots'), arm.get('animations')))
    print('[EDITORS]', json.dumps([{'tabId': e.get('tabId'), 'workId': e.get('workId'),
                                    'focused': e.get('focused')} for e in editors],
                                   ensure_ascii=False))

    display_png, meta_d = save_shot(args.prefix, 'display', render='display')
    bones_png, meta_b = save_shot(args.prefix, 'bones', render='both', showBoneName=True)
    print('[SHOTS]', display_png, bones_png)

    db_constraints = (L.call('get_constraints_detail', {'names': ['*']}).get('data') or {}).get('constraints', [])
    db_ik = {c['name']: c for c in db_constraints if c.get('type') == 'ik'}
    db_tr = {c['name']: c for c in db_constraints if c.get('type') == 'transform'}
    sp = spine_constraints(args.spine)
    diffs = []
    for name, c in sp.get('ik', {}).items():
        d = db_ik.get(name)
        if not d:
            diffs.append({'type': 'ik', 'name': name, 'issue': 'missing'})
        elif bool(d.get('bendPositive')) != bool(c['bendPositive']):
            diffs.append({'type': 'ik', 'name': name, 'issue': 'bendPositive_flipped',
                          'spine': c['bendPositive'], 'dragonbones': d.get('bendPositive')})
    for name, c in sp.get('transform', {}).items():
        d = db_tr.get(name)
        if not d:
            diffs.append({'type': 'transform', 'name': name, 'issue': 'missing'})
        else:
            for sk, dk in (('translateMix', 'weightTranslate'), ('scaleMix', 'weightScale'),
                           ('rotateMix', 'weightRotate')):
                sp_v = round(c[sk] * 100, 2)
                db_v = round(float(d.get(dk, 0)), 2)
                if abs(sp_v - db_v) > 1:
                    diffs.append({'type': 'transform', 'name': name, 'issue': dk + '_mismatch',
                                  'spine_pct': sp_v, 'dragonbones_pct': db_v})

    report = {
        'work': snap.get('work'), 'current': cur, 'armature': arm,
        'display_png': display_png, 'bones_png': bones_png,
        'constraint_diffs': diffs,
        'checklist': [
            '硬判据：对照原图核对 *_display.png 双手/手指/武器握持是否与原图贴合、无撕裂',
            '对照 *_bones.png 骨骼名图核对关节圆圈是否落在手腕/指根/武器挂点',
            '有 constraint_diffs 时按 Spine 原值逐条修正（update_ik_constraint / update_transform_constraint）',
            '修正后重跑本脚本，确认 *_display.png 与原图逐处贴合且 constraint_diffs=0，再 save_project',
        ],
    }
    rep = args.prefix + '_report.json'
    with open(rep, 'w', encoding='utf-8') as f:
        json.dump(report, f, ensure_ascii=False, indent=2)
    print('[REPORT]', rep, 'constraint_diffs=', len(diffs))
    for x in diffs:
        print('  DIFF', json.dumps(x, ensure_ascii=False))
    if diffs:
        print('[WARN] 约束转换与 Spine 原值不一致，手臂/手势会偏离原图；'
              '须按 Spine 原值修正并复校至 diffs=0 后再 save_project')


if __name__ == '__main__':
    main()
