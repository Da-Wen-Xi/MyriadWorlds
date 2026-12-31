#!/usr/bin/env python3
"""收尾：金发角B 正面建模——导入剩余部件图（超限自动缩放）+ 挂件 + 校验 + 保存。
接续 lb_push_front.py（骨架与 8 骨已建好，jf_footL 已在素材库）。
"""
import sys, json, os, base64, time, io
sys.path.insert(0, '/Users/mac/Desktop/MyriadWorlds/tools')
import loongbones_mcp as M
import urllib.error
from PIL import Image

S = 0.2
CX, CY = 912, 1136
PARTS_DIR = '/Users/mac/Desktop/MyriadWorlds/assets_front/parts'
MAX_BYTES = 400 * 1024

PARTS = [
    ('jf_cape',      'cape',    920.0, 1350.0),
    ('jf_skirt',     'body',    930.0, 1510.0),
    ('jf_footL',     'legL',    695.0, 2082.5),
    ('jf_footR',     'legR',   1145.0, 2082.5),
    ('jf_torso',     'body',    915.0,  745.0),
    ('jf_sword',     'weapon',  495.0, 1570.0),
    ('jf_armL',      'armL',    590.0,  905.0),
    ('jf_armR',      'armR',   1215.0,  905.0),
    ('jf_pauldronL', 'armL',    675.0,  615.0),
    ('jf_pauldronR', 'armR',   1145.0,  615.0),
    ('jf_face',      'head',    925.0,  365.0),
    ('jf_hornL',     'head',    840.0,  150.0),
    ('jf_hornR',     'head',   1065.0,  150.0),
    ('jf_hair',      'head',    960.0,  315.0),
]
BONE_PIVOTS = {
    'body': (900.0, 900.0), 'head': (900.0, 480.0),
    'armL': (684.0, 516.0), 'armR': (1116.0, 516.0),
    'legL': (786.0, 990.0), 'legR': (1014.0, 990.0),
    'cape': (900.0, 705.0), 'weapon': (534.0, 1170.0),
}

def w(px, py):
    return ((px - CX) * S, (py - CY) * S)

def c(name, args=None, retries=8, quiet=False):
    for i in range(retries):
        try:
            time.sleep(1.2)
            r = M.call(name, args)
            meta = (r.get('meta') or {})
            if meta.get('status') == 'error':
                if not quiet:
                    print(f'  !! {name} tool-error: {json.dumps(r, ensure_ascii=False)[:220]}')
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

# ---- 1. 预处理：超限部件图缩小，记录补偿比例 ----
factor = {}   # slot -> 缩小比例 f（槽位 scale = S / f）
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
        out = p.replace('.png', '_resized.png')
        open(out, 'wb').write(data)
        factor[slot] = f
        print(f'{slot}: {len(open(p,"rb").read())//1024}KB -> {len(data)//1024}KB (f={f:.2f}) -> {out}')
    else:
        factor[slot] = 1.0
        print(f'{slot}: {len(data)//1024}KB 原图可用')

# ---- 2. 导入缺失的图 ----
lib = c('get_library_assets')
existing = set()
for a in ((lib.get('data') or {}).get('assets') or []):
    existing.add(a.get('name'))
print('素材库已有:', len(existing), '需要导入:', [s for s, *_ in PARTS if s not in existing])

for k, (slot, bone, px, py) in enumerate(PARTS):
    if slot in existing:
        print(f'  [{k+1}] {slot} 已存在，跳过')
        continue
    name = slot.replace('jf_', '')
    p = os.path.join(PARTS_DIR, name + ('_resized.png' if factor[slot] < 1.0 else '.png'))
    b64 = base64.b64encode(open(p, 'rb').read()).decode()
    r = c('import_image', {'base64': b64, 'name': slot})
    print(f'  [{k+1}/{len(PARTS)}] import {slot} ok={ok(r)}')

# ---- 3. 挂件（z-order）----
fails = []
snap = c('get_project_snapshot')
slots_before = {sl.get('name') for sl in ((snap.get('data') or {}).get('slots') or [])}
print('挂件前已有槽位:', len(slots_before))

for k, (slot, bone, px, py) in enumerate(PARTS):
    if slot in slots_before:
        print(f'  [{k+1}] {slot} 已挂，跳过')
        continue
    wx, wy = w(px, py)
    bx, by = w(*BONE_PIVOTS[bone])
    lx, ly = round(wx - bx, 2), round(wy - by, 2)
    sc = round(S / factor[slot], 4)
    r1 = c('add_image_display', {'bone': bone, 'asset': slot, 'x': lx, 'y': ly})
    if not ok(r1):
        print(f'  !! add fail {slot}: {json.dumps(r1, ensure_ascii=False)[:180]}')
        fails.append(slot)
        continue
    r2 = c('update_slot_transform', {'slot': slot, 'rotation': 0,
                                     'scaleX': sc, 'scaleY': sc}, quiet=True)
    if not ok(r2):
        print(f'  !! transform fail {slot}: {json.dumps(r2, ensure_ascii=False)[:180]}')
        fails.append(slot)
    print(f'  [{k+1}/{len(PARTS)}] {slot} -> {bone} local=({lx},{ly}) scale={sc} ok={ok(r1)}')

# ---- 4. 复核 + 保存 ----
r = c('get_project_snapshot')
d = r.get('data') or {}
print('final armatures:', json.dumps(d.get('armatures'), ensure_ascii=False)[:300])
r = c('save_project')
print('save_project:', json.dumps(r, ensure_ascii=False)[:220])
print('DONE. fails:', fails)
