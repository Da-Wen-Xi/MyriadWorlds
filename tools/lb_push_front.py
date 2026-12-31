#!/usr/bin/env python3
"""金发角B 正面建模推送到 FFQnYQjD：
create_empty_armature → 删旧『金发剑修_四向』→ rename → 建 9 骨 → 导 14 部件图 → 挂件（z-order）→ 校验 → save。
坐标约定（已由导出 JSON 验证）：编辑器 API 为屏幕坐标 y 向下；
部件图心 = 槽位锚点；全部缩放 S=0.2；世界原点 = 原图中心 (912,1136)。
"""
import sys, json, os, base64, time
sys.path.insert(0, '/Users/mac/Desktop/MyriadWorlds/tools')
import loongbones_mcp as M
import urllib.error

S = 0.2
CX, CY = 912, 1136          # 原图中心像素
PARTS_DIR = '/Users/mac/Desktop/MyriadWorlds/assets_front/parts'

# (slot, bone, cx_px, cy_px) —— 部件图心像素；z-order 即本列表顺序（后=上层）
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
# 骨骼：name, parent, 世界枢轴像素
BONE_PIVOTS = [
    ('body',   'root',  900.0,  900.0),
    ('head',   'body',  900.0,  480.0),
    ('armL',   'body',  684.0,  516.0),
    ('armR',   'body', 1116.0,  516.0),
    ('legL',   'body',  786.0,  990.0),
    ('legR',   'body', 1014.0,  990.0),
    ('cape',   'body',  900.0,  705.0),
    ('weapon', 'armL',  534.0, 1170.0),
]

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

# 1. 新建骨架
r = c('create_empty_armature', {'name': 'jinfazhengmian'})
print('create:', json.dumps(r, ensure_ascii=False)[:160])
if not ok(r):
    raise SystemExit('create_empty_armature failed')

# 2. 删除旧骨架（一个作品一个骨架）
r = c('delete_armature', {'name': '金发剑修_正面'})
print('delete old 金发剑修_正面:', 'ok' if ok(r) else json.dumps(r, ensure_ascii=False)[:200])

# 2b. 清理旧部件素材（避免重名冲突）
for slot, _, _, _ in PARTS:
    r = c('delete_asset', {'asset': slot}, quiet=True)
    print(f'  delete_asset {slot}:', 'ok' if ok(r) else 'absent/err')

# 3. 改名
c('rename_armature', {'name': 'jinfazhengmian', 'newName': '金发剑修_正面'}, quiet=True)

# 4. 确认根骨名
r = c('get_project_snapshot')
d = r.get('data') or {}
cur = [a for a in d.get('armatures', []) if a.get('isCurrent')]
root_name = 'root'
if cur:
    bl = cur[0].get('bones')
    if isinstance(bl, list) and bl:
        root_name = bl[0].get('name') if isinstance(bl[0], dict) else bl[0]
print('current armature:', cur[0].get('name') if cur else '?', '| root:', root_name)

# 5. 建 8 骨（世界枢轴，屏幕坐标 y 向下）
for name, parent, px, py in BONE_PIVOTS:
    wx, wy = w(px, py)
    r = c('create_bone', {'name': name, 'parent': root_name if parent == 'root' else parent,
                          'x': round(wx, 2), 'y': round(wy, 2), 'rotation': 0})
    print(f'  bone {name} parent={parent} world=({wx:.1f},{wy:.1f}) ok={ok(r)}')

# 6. 导入部件图
lib = c('get_library_assets')
existing = set()
for a in ((lib.get('data') or {}).get('assets') or []):
    existing.add(a.get('name'))
print('素材库已有:', len(existing))
for k, (slot, bone, px, py) in enumerate(PARTS):
    if slot in existing:
        print(f'  [{k+1}] {slot} 已存在，跳过导入')
        continue
    p = os.path.join(PARTS_DIR, slot.replace('jf_', '') + '.png')
    b64 = base64.b64encode(open(p, 'rb').read()).decode()
    r = c('import_image', {'base64': b64, 'name': slot})
    print(f'  [{k+1}/{len(PARTS)}] import {slot} ({len(b64)//1024}KB b64) ok={ok(r)}')

# 7. 挂件（z-order 按顺序）+ 缩放
fails = []
for k, (slot, bone, px, py) in enumerate(PARTS):
    wx, wy = w(px, py)
    bx, by = w(*next((bpx, bpy) for n, _, bpx, bpy in BONE_PIVOTS if n == bone)) if bone != 'root' else (0.0, 0.0)
    lx, ly = round(wx - bx, 2), round(wy - by, 2)
    r1 = c('add_image_display', {'bone': bone, 'asset': slot, 'x': lx, 'y': ly})
    if not ok(r1):
        print(f'  !! add fail {slot}: {json.dumps(r1, ensure_ascii=False)[:180]}')
        fails.append(slot)
        continue
    r2 = c('update_slot_transform', {'slot': slot, 'rotation': 0,
                                     'scaleX': S, 'scaleY': S}, quiet=True)
    if not ok(r2):
        print(f'  !! transform fail {slot}: {json.dumps(r2, ensure_ascii=False)[:180]}')
        fails.append(slot)
    print(f'  [{k+1}/{len(PARTS)}] {slot} -> {bone} local=({lx},{ly}) ok={ok(r1)}')

# 8. 复核 + 保存
r = c('get_project_snapshot')
d = r.get('data') or {}
print('final armatures:', json.dumps(d.get('armatures'), ensure_ascii=False)[:300])
r = c('save_project')
print('save_project:', json.dumps(r, ensure_ascii=False)[:220])
print('DONE. fails:', fails)
