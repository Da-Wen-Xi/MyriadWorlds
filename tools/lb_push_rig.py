#!/usr/bin/env python3
"""把 v4 蓝图推送到 LoongBones 编辑器（作品 FFQnYQjD 金发剑修_四向建模）。

流程（全部串行，逐步确认——官方文档要求有依赖的步骤必须串行）：
1. get_project_snapshot 确认单骨架空场景，以现有根骨作 root
2. import_image ×N（部件图 base64）
3. create_bone ×8（世界坐标枢轴，rotation=0）
4. 按原 slot 顺序 add_image_display（bone/asset/x/y）+ update_slot_transform（rot/scale）
5. get_project_snapshot 复核
用法: python3 tools/lb_push_rig.py [--dry] [--skip-images] [--resume=N]
"""
import sys, json, os, base64, time

sys.path.insert(0, '/Users/mac/Desktop/MyriadWorlds/tools')
import loongbones_mcp as M

IMGDIR = '/Users/mac/Desktop/D004-古风仙侠角色立绘SPINE动画83套/hero_050602/images'
PLAN = '/Users/mac/Desktop/MyriadWorlds/tools/lb_build_plan_v4.json'
DRY = '--dry' in sys.argv
SKIP_IMAGES = '--skip-images' in sys.argv
RESUME = 0
if '--resume' in sys.argv:
    RESUME = int(sys.argv[sys.argv.index('--resume') + 1])

plan = json.load(open(PLAN, encoding='utf-8'))
bones = plan['bones']
parts = plan['parts']
assets = sorted({p['att'] for p in parts})
print('bones:', len(bones), '| parts:', len(parts), '| unique assets:', len(assets))

import urllib.error

def call(name, args=None, retries=6):
    if args is None: args = {}
    time.sleep(0.4)
    for i in range(retries + 1):
        try:
            r = M.call(name, args)
            s = json.dumps(r, ensure_ascii=False)
            if '"status":"error"' in s or ('"code"' in s and 'error' in s.lower()):
                print(f'  !! {name} error: {s[:260]}')
                return r
            return r
        except urllib.error.HTTPError as e:
            code = e.code
            print(f'  !! {name} HTTP{code} ({i})')
            if i == retries:
                raise
            if code == 429:
                time.sleep(60)
            elif code == 502 or code == 503:
                time.sleep(10)
            else:
                try: M.init()
                except Exception: pass
                time.sleep(5)
        except Exception as e:
            print(f'  !! {name} EXC ({i}): {e}')
            if i == retries:
                raise
            try:
                M.init()
            except Exception:
                pass
            time.sleep(10)

# ---------- 1. 快照确认 ----------
snap = call('get_project_snapshot')
s = json.dumps(snap, ensure_ascii=False)
print('snapshot:', s[:400])
arms = (snap.get('data') or {}).get('armatures') or []
if not arms:
    raise SystemExit('没有骨架，中止')

# ---------- 2. 导入部件图 ----------
if not SKIP_IMAGES:
    lib = call('get_library_assets')
    existing = set()
    la = (lib.get('data') or {}).get('assets') or []
    for a in la:
        existing.add(a.get('name'))
    print('素材库已有:', len(existing))
    done = 0
    for k, an in enumerate(assets):
        if an in existing:
            print(f'  [{k+1}/{len(assets)}] {an} 已存在，跳过')
            continue
        if k < RESUME and an not in existing:
            # resume 模式：只重试未完成的
            pass
        p = os.path.join(IMGDIR, an + '.png')
        b64 = base64.b64encode(open(p, 'rb').read()).decode()
        r = call('import_image', {'base64': b64, 'name': an})
        done += 1
        if done % 10 == 0 or k == len(assets) - 1:
            print(f'  [{k+1}/{len(assets)}] imported {an} ({len(b64)//1024}KB b64)')
else:
    print('跳过图片导入')

# ---------- 3. 建骨骼 ----------
# 现有根骨作 root
arm = arms[0]
root_name = None
bs = arm.get('bones') or []
if bs and isinstance(bs, list):
    root_name = bs[0].get('name') if isinstance(bs[0], dict) else bs[0]
elif isinstance(bs, int) or (arm.get('bones') == 1):
    root_name = 'root'
if not root_name:
    root_name = 'root'
print('root bone:', root_name)
bone_map = {'root': root_name}
created = set()
# create_bone 需要世界坐标：本骨架全为纯平移（rot=0），世界位置 = 父世界 + 局部
world_pos = {'root': (0.0, 0.0)}
for b in bones:
    if b['parent'] is None:
        continue
    px, py = world_pos[b['parent']]
    world_pos[b['name']] = (px + b['x'], py + b['y'])
for b in bones:
    if b['parent'] is None:
        continue
    if b['name'] in created:
        continue
    wx, wy = world_pos[b['name']]
    args = {'name': b['name'], 'x': round(wx, 2), 'y': round(wy, 2), 'rotation': 0}
    if b['parent']:
        args['parent'] = bone_map.get(b['parent'], b['parent'])
    r = call('create_bone', args)
    bone_map[b['name']] = b['name']
    created.add(b['name'])
    print(f"  bone {b['name']} parent={b['parent']} world=({wx:.1f},{wy:.1f}) ->",
          json.dumps(r, ensure_ascii=False)[:120])

# ---------- 4. 挂部件（断点续推：跳过已有插槽） ----------
snap_full = call('get_project_snapshot', {'detail': 'full'})
existing_slots = {(sl.get('name')) for sl in ((snap_full.get('data') or {}).get('slots') or [])}
print('已有插槽', len(existing_slots), sorted(existing_slots)[:8], '...')
slot_of = {}
fails = []
skipped = 0
for k, p in enumerate(parts):
    if p['slot'] in existing_slots:
        skipped += 1
        slot_of[p['slot']] = p['slot']
        continue
    args = {'bone': bone_map.get(p['bone'], p['bone']), 'asset': p['att'],
            'x': float(p['x']), 'y': float(p['y'])}
    r = call('add_image_display', args)
    rs = json.dumps(r, ensure_ascii=False)
    # 提取返回的 slot 名
    slot = None
    try:
        d = r.get('data') or {}
        slot = d.get('slot') or d.get('slotName') or (d.get('result') or {}).get('slot')
    except Exception:
        pass
    if not slot:
        m = None
        import re as _re
        mm = _re.search(r'"slot(?:Name)?"\s*:\s*"([^"]+)"', rs)
        if mm: slot = mm.group(1)
    if not slot:
        slot = p['slot']
        print(f'  !! 未取得 slot 名，假设为 {slot}: {rs[:160]}')
    slot_of[p['slot']] = slot
    r2 = call('update_slot_transform', {'slot': slot, 'rotation': float(p['rot']),
                                        'scaleX': float(p['sx']), 'scaleY': float(p['sy'])})
    ok2 = '"status":"error"' not in json.dumps(r2, ensure_ascii=False)
    if not ok2:
        fails.append((p['slot'], json.dumps(r2, ensure_ascii=False)[:160]))
    if (k + 1) % 10 == 0 or k == len(parts) - 1:
        print(f'  [{k+1}/{len(parts)}] {p["att"]} -> bone {p["bone"]} slot={slot}')

# ---------- 5. 复核 ----------
snap2 = call('get_project_snapshot')
s2 = json.dumps(snap2, ensure_ascii=False)
print('final snapshot:', s2[:600])
print('fails:', fails)
if not DRY:
    pass
print('DONE. skipped', skipped, 'fails', len(fails))
