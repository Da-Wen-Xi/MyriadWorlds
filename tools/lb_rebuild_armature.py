#!/usr/bin/env python3
"""v2 重建：新建骨架（≤16字符）→ 删旧 armature1 → 建 9 骨 → 挂 74 件 → 改名 → 保存。
修正 ok() 判断：解析 meta.status（之前 json.dumps 带空格导致永不匹配）。"""
import sys, json, time
sys.path.insert(0, '/Users/mac/Desktop/MyriadWorlds/tools')
import loongbones_mcp as M
import urllib.error

PLAN = '/Users/mac/Desktop/MyriadWorlds/tools/lb_build_plan_v4.json'
plan = json.load(open(PLAN, encoding='utf-8'))
parts = plan['parts']
bones = plan['bones']

def c(name, args=None, retries=8, quiet=False):
    for i in range(retries):
        try:
            time.sleep(1.2)
            r = M.call(name, args)
            meta = (r.get('meta') or {})
            if meta.get('status') == 'error':
                if not quiet: print(f'  !! {name} tool-error: {json.dumps(r, ensure_ascii=False)[:200]}')
                return r
            return r
        except urllib.error.HTTPError as e:
            print(f'  {name} HTTP{e.code} ({i})')
            time.sleep(30 if e.code == 429 else 8)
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

# 1. 新建骨架（≤16 字符）
r = c('create_empty_armature', {'name': 'jinfaxiu4dir'})
print('create:', json.dumps(r, ensure_ascii=False)[:200])
if not ok(r):
    raise SystemExit('create_empty_armature failed')

# 2. 删除旧骨架
r = c('delete_armature', {'name': 'armature1'})
print('delete old:', 'ok' if ok(r) else json.dumps(r, ensure_ascii=False)[:200])

# 3. 改名
c('rename_armature', {'name': 'jinfaxiu4dir', 'newName': '金发剑修_四向'}, quiet=True)

# 4. 确认当前骨架与根骨
r = c('get_project_snapshot')
d = r.get('data') or {}
print('snapshot:', json.dumps(d.get('armatures'), ensure_ascii=False)[:250])
cur = [a for a in d.get('armatures', []) if a.get('isCurrent')]
root_name = 'root'
if cur:
    bl = cur[0].get('bones')
    if isinstance(bl, list) and bl:
        root_name = bl[0].get('name') if isinstance(bl[0], dict) else bl[0]
print('current armature:', cur[0].get('name') if cur else '?', '| root bone:', root_name)

# 5. 建 8 骨
world_pos = {'root': (0.0, 0.0)}
for b in bones:
    if b['parent'] is None: continue
    px, py = world_pos[b['parent']]
    world_pos[b['name']] = (px + b['x'], py + b['y'])
bone_map = {'root': root_name}
for b in bones:
    if b['parent'] is None: continue
    wx, wy = world_pos[b['name']]
    r = c('create_bone', {'name': b['name'], 'parent': bone_map[b['parent']],
                          'x': round(wx, 2), 'y': round(wy, 2), 'rotation': 0})
    bone_map[b['name']] = b['name']
    print(f"  bone {b['name']} ({wx:.1f},{wy:.1f}) ok={ok(r)}")

# 6. 挂 74 部件
for k, p in enumerate(parts):
    r1 = c('add_image_display', {'bone': bone_map.get(p['bone'], p['bone']),
                                 'asset': p['att'], 'x': float(p['x']), 'y': float(p['y'])})
    if not ok(r1):
        print(f'  !! add fail {p["slot"]}: {json.dumps(r1, ensure_ascii=False)[:180]}')
        continue
    r2 = c('update_slot_transform', {'slot': p['slot'], 'rotation': float(p['rot']),
                                     'scaleX': float(p['sx']), 'scaleY': float(p['sy'])}, quiet=True)
    if not ok(r2):
        print(f'  !! transform fail {p["slot"]}: {json.dumps(r2, ensure_ascii=False)[:180]}')
    if (k + 1) % 10 == 0 or k == len(parts) - 1:
        print(f'  [{k+1}/{len(parts)}] {p["slot"]}')

# 7. 复核 + 保存
r = c('get_project_snapshot')
print('final:', json.dumps((r.get('data') or {}).get('armatures'), ensure_ascii=False)[:250])
r = c('save_project')
print('save_project:', json.dumps(r, ensure_ascii=False)[:250])
print('REBUILD V2 DONE')
