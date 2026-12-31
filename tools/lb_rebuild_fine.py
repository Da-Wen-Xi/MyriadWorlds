#!/usr/bin/env python3
"""金发角B 细粒度重建 v2：FFQnYQjD 删旧骨架 → 11 骨 → 19 细部件挂件 → 去重槽位 → 保存。
坐标：屏幕系 y 向下，S=0.2，世界原点=原图中心 (912,1136)。
"""
import sys, json, os, base64, time, io
sys.path.insert(0, '/Users/mac/Desktop/MyriadWorlds/tools')
import loongbones_mcp as M
import urllib.error
from PIL import Image

S = 0.2
CX, CY = 912, 1136
PARTS_DIR = '/Users/mac/Desktop/MyriadWorlds/assets_front/parts_fine'
MAX_BYTES = 400 * 1024

# 从 centers.json 读取部件（所有权分割 v4 产出），z 顺序 = z 字段
_c = json.load(open(os.path.join(PARTS_DIR, 'centers.json')))
_order = sorted(_c.items(), key=lambda kv: kv[1]['z'])
PARTS = [('jf_' + name, v['bone'], v['cx'] + 0.5, v['cy'] + 0.5) for name, v in _order]
BONE_PIVOTS = {
    'body': (900.0, 900.0), 'head': (900.0, 480.0),
    'armL': (684.0, 516.0), 'armR': (1116.0, 516.0),
    'handL': (575.0, 1075.0), 'handR': (1265.0, 1050.0),
    'legL': (786.0, 990.0), 'legR': (1014.0, 990.0),
    'cape': (900.0, 705.0), 'weapon': (534.0, 1170.0),
}
BONE_PARENT = {
    'body': 'root', 'head': 'body', 'armL': 'body', 'armR': 'body',
    'handL': 'armL', 'handR': 'armR', 'legL': 'body', 'legR': 'body',
    'cape': 'body', 'weapon': 'handL',
}

def w(px, py):
    return ((px - CX) * S, (py - CY) * S)

TAB_ID = 'b7cdd638-856f-4000-8ab8-fe7c956b194a'

def c(name, args=None, retries=8, quiet=False):
    for i in range(retries):
        try:
            time.sleep(1.2)
            a = dict(args or {})
            if name != 'bind_editor' and name != 'list_open_editors':
                a.setdefault('tabId', TAB_ID)
            r = M.call(name, a)
            meta = (r.get('meta') or {})
            if meta.get('status') == 'error':
                if not quiet:
                    print(f'  !! {name} tool-error: {json.dumps(r, ensure_ascii=False)[:200]}')
                return r
            return r
        except urllib.error.HTTPError as e:
            print(f'  {name} HTTP{e.code} ({i})')
            time.sleep(60 if e.code == 429 else 8)
            try: M.init()
            except Exception: pass
        except Exception as e:
            print(f'  {name} ERR {e} ({i})')
            try: M.init()
            except Exception: pass
            time.sleep(8)
    raise SystemExit(f'{name} failed after retries')

def ok(r):
    return bool(r) and (r.get('meta') or {}).get('status') == 'ok'

M.init()
time.sleep(1)

# ---- 0. 绑定编辑器标签页（新作品 LxxeI5IT）----
rb = c('bind_editor', {'tabId': 'b7cdd638-856f-4000-8ab8-fe7c956b194a'})
print('bind_editor:', 'ok' if ok(rb) else json.dumps(rb, ensure_ascii=False)[:200])

# ---- 1. 预处理：超限图缩放 ----
factor = {}
for slot, _, _, _ in PARTS:
    name = slot.replace('jf_', '')
    p = os.path.join(PARTS_DIR, name + '.png')
    f = 1.0
    data = open(p, 'rb').read()
    while len(data) > MAX_BYTES and f > 0.3:
        f *= 0.85
        im = Image.open(p)
        im2 = im.resize((max(1, int(im.width * f)), max(1, int(im.height * f))), Image.LANCZOS)
        buf = io.BytesIO()
        im2.save(buf, 'PNG', optimize=True)
        data = buf.getvalue()
    if f < 1.0:
        open(p.replace('.png', '_resized.png'), 'wb').write(data)
        print(f'{slot}: -> {len(data)//1024}KB (f={f:.2f})')
    factor[slot] = f

# ---- 2. 先建空骨架，再删旧骨架与素材 ----
r = c('create_empty_armature', {'name': 'jinfazhengmian'})
print('create:', json.dumps(r, ensure_ascii=False)[:140])
if not ok(r):
    raise SystemExit('create_empty_armature failed')

snap = c('get_project_snapshot')
arms = (snap.get('data') or {}).get('armatures') or []
for a in arms:
    if a.get('isCurrent'):
        continue
    r = c('delete_armature', {'name': a.get('name')})
    print(f'delete armature {a.get("name")}:', 'ok' if ok(r) else json.dumps(r, ensure_ascii=False)[:150])

lib = c('get_library_assets')
for a in ((lib.get('data') or {}).get('assets') or []):
    n = a.get('name') or ''
    if n.startswith('jf_'):
        r = c('delete_asset', {'asset': n})
        print(f'  delete_asset {n}:', 'ok' if ok(r) else json.dumps(r, ensure_ascii=False)[:200])

c('rename_armature', {'name': 'jinfazhengmian', 'newName': '金发剑修_正面_细'}, quiet=True)

r = c('get_project_snapshot')
d = r.get('data') or {}
cur = [a for a in d.get('armatures', []) if a.get('isCurrent')]
root_name = 'root'
if cur:
    bl = cur[0].get('bones')
    if isinstance(bl, list) and bl:
        root_name = bl[0].get('name') if isinstance(bl[0], dict) else bl[0]
print('armature:', cur[0].get('name') if cur else '?', '| root:', root_name)

# ---- 4. 建 10 骨 ----
for name, parent, (px, py) in [(n, BONE_PARENT[n], BONE_PIVOTS[n]) for n in BONE_PIVOTS]:
    wx, wy = w(px, py)
    r = c('create_bone', {'name': name, 'parent': root_name if parent == 'root' else parent,
                          'x': round(wx, 2), 'y': round(wy, 2), 'rotation': 0})
    print(f'  bone {name} parent={parent} world=({wx:.1f},{wy:.1f}) ok={ok(r)}')

# ---- 5. 导入部件图 ----
lib = c('get_library_assets')
existing = {a.get('name') for a in ((lib.get('data') or {}).get('assets') or [])}
for k, (slot, bone, px, py) in enumerate(PARTS):
    if slot in existing:
        print(f'  [{k+1}] {slot} 已存在')
        continue
    name = slot.replace('jf_', '')
    p = os.path.join(PARTS_DIR, name + ('_resized.png' if factor[slot] < 1.0 else '.png'))
    b64 = base64.b64encode(open(p, 'rb').read()).decode()
    r = c('import_image', {'base64': b64, 'name': slot})
    print(f'  [{k+1}/{len(PARTS)}] import {slot} ok={ok(r)}')

# ---- 6. 挂件 + 缩放（已存在的槽位只补 transform，不重复 add）----
time.sleep(1)
snap0 = c('get_project_snapshot', {'detail': 'full'})
_exist0 = {sl.get('name') for sl in ((snap0.get('data') or {}).get('slots') or [])}
print('existing slots before mount:', sorted(_exist0))
for k, (slot, bone, px, py) in enumerate(PARTS):
    wx, wy = w(px, py)
    bx, by = w(*BONE_PIVOTS[bone])
    lx, ly = round(wx - bx, 2), round(wy - by, 2)
    sc = round(S / factor[slot], 4)
    if slot in _exist0:
        r2 = c('update_slot_transform', {'slot': slot, 'x': lx, 'y': ly, 'rotation': 0,
                                         'scaleX': sc, 'scaleY': sc}, quiet=True)
        print(f'  [{k+1}/{len(PARTS)}] {slot} 已存在，补transform ok={ok(r2)} local=({lx},{ly}) scale={sc}')
        continue
    r1 = c('add_image_display', {'bone': bone, 'asset': slot, 'x': lx, 'y': ly})
    if not ok(r1):
        print(f'  !! add fail {slot}: {json.dumps(r1, ensure_ascii=False)[:160]}')
        continue
    r2 = c('update_slot_transform', {'slot': slot, 'rotation': 0,
                                     'scaleX': sc, 'scaleY': sc}, quiet=True)
    if not ok(r2):
        print(f'  !! transform fail {slot}: {json.dumps(r2, ensure_ascii=False)[:160]}')
    print(f'  [{k+1}/{len(PARTS)}] {slot} -> {bone} local=({lx},{ly}) scale={sc}')

# ---- 7. 去重槽位（防重试导致的重复挂载）----
time.sleep(2)
snap = c('get_project_snapshot', {'detail': 'full'})
slots = (snap.get('data') or {}).get('slots') or []
names = [sl.get('name') for sl in slots]
from collections import Counter
dup = {n: cnt for n, cnt in Counter(names).items() if cnt > 1}
print('slots total:', len(names), 'unique:', len(set(names)), 'dup:', dup)
for n, cnt in dup.items():
    for _ in range(cnt - 1):
        r = c('delete_slot', {'slot': n}, quiet=True)
        print(f'  delete dup slot {n}:', 'ok' if ok(r) else json.dumps(r, ensure_ascii=False)[:120])

snap = c('get_project_snapshot')
d = (snap.get('data') or {})
print('final armatures:', json.dumps(d.get('armatures'), ensure_ascii=False)[:200])

# ---- 8. 保存 ----
r = c('save_project')
print('save_project:', json.dumps(r, ensure_ascii=False)[:200])
print('REBUILD FINE DONE')
