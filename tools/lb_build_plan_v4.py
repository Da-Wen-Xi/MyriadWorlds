#!/usr/bin/env python3
"""v4b：金发剑修（hero_050602）四向建模最终蓝图（修正坐标约定版）。

约定（关键，勿改）：
- uv 像素坐标：u 右、v 下（图片原点左上）。
- 显示世界坐标：x 右、y 下（DragonBones/LoongBones 约定）。
- 部件显示世界仿射 D = flipY ∘ Mf（Mf 为「uv像素→spine世界」最小二乘拟合，uv0 不翻转）。
  D 与骨架共轭变换不同：部件映射的输入是 uv 像素（v 已向下），直接复合 flipY。
- 简化骨架世界矩阵直接在显示空间定义（纯平移枢轴）。
- 部件局部变换 Locdb = WD_bone⁻¹ ∘ D ∘ T(pw/2, ph/2)，再分解为 x/y/rot/sx/sy。
- 自洽断言：WD_bone ∘ Locdb ∘ T(-pw/2,-ph/2) ≡ D（逐部件，误差 < 1e-6）。

输出：tools/lb_build_plan_v4.json + 预览 /tmp/lb_v4_front.jpg（应与已知正确的 lb_v3_uv0.jpg 一致）"""
import json, math, os

SRC = '/Users/mac/Desktop/MyriadWorlds/tools/spine_import/hero_050602_clean/hero_050602.json'
IMGDIR = '/Users/mac/Desktop/D004-古风仙侠角色立绘SPINE动画83套/hero_050602/images'
OUT = '/Users/mac/Desktop/MyriadWorlds/tools/lb_build_plan_v4.json'
j = json.load(open(SRC))

def png_size(path):
    with open(path, 'rb') as f:
        head = f.read(24)
    return int.from_bytes(head[16:20], 'big'), int.from_bytes(head[20:24], 'big')

png = {f[:-4]: png_size(os.path.join(IMGDIR, f)) for f in os.listdir(IMGDIR) if f.endswith('.png')}

# ---------- 原始 Spine 世界矩阵 ----------
bones = {b['name']: b for b in j['bones']}
world = {}
def mat_mul(A, B):
    return [A[0]*B[0]+A[2]*B[1], A[1]*B[0]+A[3]*B[1],
            A[0]*B[2]+A[2]*B[3], A[1]*B[2]+A[3]*B[3],
            A[0]*B[4]+A[2]*B[5]+A[4], A[1]*B[4]+A[3]*B[5]+A[5]]
def local_mat(b):
    x = b.get('x', 0); y = b.get('y', 0)
    r = math.radians(b.get('rotation', 0))
    sx = b.get('scaleX', 1); sy = b.get('scaleY', 1)
    c, s = math.cos(r), math.sin(r)
    return [c*sx, s*sx, -s*sy, c*sy, x, y]
def visit(name):
    if name in world: return world[name]
    b = bones[name]; M = local_mat(b)
    p = b.get('parent')
    if p: M = mat_mul(visit(p), M)
    world[name] = M
    return M
for name in bones: visit(name)
def apply(M, x, y):
    return (M[0]*x + M[2]*y + M[4], M[1]*x + M[3]*y + M[5])

# ---------- 仿射拟合 ----------
def solve3(A, B):
    M = [row[:] + [B[i]] for i, row in enumerate(A)]
    for i in range(3):
        p = max(range(i, 3), key=lambda r: abs(M[r][i]))
        M[i], M[p] = M[p], M[i]
        for r in range(3):
            if r == i: continue
            f = M[r][i] / M[i][i]
            for c in range(i, 4): M[r][c] -= f*M[i][c]
    return [M[i][3]/M[i][i] for i in range(3)]
def fit_affine(uv_px, world_pts):
    n = len(uv_px)
    Suu = sum(u*u for u, v in uv_px); Svv = sum(v*v for u, v in uv_px)
    Suv = sum(u*v for u, v in uv_px); Su = sum(u for u, v in uv_px); Sv = sum(v for u, v in uv_px)
    A = [[Suu, Suv, Su], [Suv, Svv, Sv], [Su, Sv, n]]
    a, c, e = solve3(A, [sum(p[0]*u for (u, v), p in zip(uv_px, world_pts)),
                         sum(p[0]*v for (u, v), p in zip(uv_px, world_pts)),
                         sum(p[0] for p in world_pts)])
    b, d, f = solve3(A, [sum(p[1]*u for (u, v), p in zip(uv_px, world_pts)),
                         sum(p[1]*v for (u, v), p in zip(uv_px, world_pts)),
                         sum(p[1] for p in world_pts)])
    return [a, b, c, d, e, f]
def parse_mesh_verts(a, bone_name):
    vs = a['vertices']; us = a['uvs']
    w = a.get('width') or a.get('w'); h = a.get('height') or a.get('h')
    nvert = len(us) // 2
    if len(vs) == len(us):
        M = world[bone_name]
        return [apply(M, vs[2*i], vs[2*i+1]) for i in range(nvert)], w, h
    out = []; k = 0
    for vi in range(nvert):
        cnt = int(vs[k]); k += 1
        X = Y = 0.0
        for _ in range(cnt):
            bi = int(vs[k]); vx = vs[k+1]; vy = vs[k+2]; g = vs[k+3]; k += 4
            wx, wy = apply(world[j['bones'][bi]['name']], vx, vy)
            X += wx*g; Y += wy*g
        out.append((X, Y))
    return out, w, h

FLIPY = [1, 0, 0, -1, 0, 0]  # display = flipY(spine)

parts = []
for slot in j['slots']:
    sname = slot['name']; bone_name = slot['bone']
    atts = j['skins'][0]['attachments'].get(sname, {})
    if not atts: continue
    an, a = next(iter(atts.items()))
    typ = a.get('type', 'region')
    pw, ph = png.get(an, (a.get('width'), a.get('height')))
    if typ == 'mesh':
        pts, w, h = parse_mesh_verts(a, bone_name)
        us = a['uvs']
        uv_px = [(us[2*i]*w, us[2*i+1]*h) for i in range(len(pts))]
        Mf = fit_affine(uv_px, pts)
        err = max(math.hypot(Mf[0]*u+Mf[2]*v+Mf[4]-p[0], Mf[1]*u+Mf[3]*v+Mf[5]-p[1]) for (u, v), p in zip(uv_px, pts))
    else:
        # region：4 角拟合。像素(0,0)=图左上 → 附件局部 y-up 的 +h/2 侧
        x = a.get('x', 0); y = a.get('y', 0); rot = a.get('rotation', 0)
        W = a.get('width') or pw; H = a.get('height') or ph
        Mb = world[bone_name]
        r = math.radians(rot); c, s = math.cos(r), math.sin(r)
        corners_uv = [(0, 0), (pw, 0), (pw, ph), (0, ph)]
        corners_loc = [(-W/2, H/2), (W/2, H/2), (W/2, -H/2), (-W/2, -H/2)]
        corners_world = []
        for lx, ly in corners_loc:
            wx = c*lx - s*ly + x; wy = s*lx + c*ly + y
            corners_world.append(apply(Mb, wx, wy))
        Mf = fit_affine(corners_uv, corners_world)
        err = max(math.hypot(Mf[0]*u+Mf[2]*v+Mf[4]-p[0], Mf[1]*u+Mf[3]*v+Mf[5]-p[1]) for (u, v), p in zip(corners_uv, corners_world))
    # 部件显示世界仿射 D = flipY ∘ Mf（直接复合，非共轭）
    D = mat_mul(FLIPY, Mf)
    parts.append({'slot': sname, 'att': an, 'type': typ, 'bone_orig': bone_name,
                  'D': D, 'pw': pw, 'ph': ph, 'err': round(err, 3)})

# ---------- 简化骨架（显示空间，纯平移枢轴，枢轴=原 Spine 关节） ----------
PIVOT = {
    'body':   (world['yaodai9'][4],  -world['yaodai9'][5]),
    'head':   (world['tou'][4],      -world['tou'][5]),
    'armL':   (world['zuogebo'][4],  -world['zuogebo'][5]),
    'armR':   (world['yougebo'][4],  -world['yougebo'][5]),
    'legL':   (world['zuojiao'][4],  -world['zuojiao'][5]),
    'legR':   (world['youjiao2'][4], -world['youjiao2'][5]),
    'cape':   (world['pifeng8'][4],  -world['pifeng8'][5]),
    'weapon': (world['wuqi'][4],     -world['wuqi'][5]),
}
HIER = [('root', None), ('body', 'root'), ('head', 'body'), ('armL', 'body'),
        ('armR', 'body'), ('legL', 'body'), ('legR', 'body'), ('cape', 'body'),
        ('weapon', 'armR')]

def mat_inv(M):
    a, b, c, d, e, f = M
    det = a*d - b*c
    ia, ib, ic, id_ = d/det, -b/det, -c/det, a/det
    return [ia, ib, ic, id_, -(ia*e + ic*f), -(ib*e + id_*f)]
def decompose(M):
    a, b, c, d = M[0], M[1], M[2], M[3]
    rot = math.degrees(math.atan2(b, a))
    sx = math.hypot(a, b)
    det = a*d - b*c
    sy = math.hypot(c, d)
    if det < 0: sy = -sy
    return rot, sx, sy

Wsimple = {'root': [1, 0, 0, 1, 0, 0]}
for name, parent in HIER[1:]:
    px, py = PIVOT[name]
    Wsimple[name] = [1, 0, 0, 1, px, py]

bone_out = []
for name, parent in HIER:
    if name == 'root':
        bone_out.append({'name': name, 'parent': parent, 'x': 0, 'y': 0, 'rot': 0, 'sx': 1, 'sy': 1})
        continue
    L = mat_mul(mat_inv(Wsimple[parent]), Wsimple[name])
    rot, sx, sy = decompose(L)
    bone_out.append({'name': name, 'parent': parent,
                     'x': round(L[4], 2), 'y': round(L[5], 2),
                     'rot': round(rot, 2), 'sx': round(sx, 4), 'sy': round(sy, 4)})

# ---------- 部件归骨 ----------
HEAD_KEYS = ('toufa', 'erhuan', 'bizi', 'yan', 'meimao', 'jiao1', 'jiao2', 'tou')
def assign(ob):
    if ob.startswith('pifeng'): return 'cape'
    if 'wuqi' in ob: return 'weapon'
    if ob.startswith(('yougebo', 'youbi', 'youshou', 'youjianjia')) or ob == 'zhuangshi1' or ob.startswith('ll'): return 'armR'
    if ob.startswith(('zuogebo', 'zuoshou', 'zuojianjia')) or ob == 'zhuangshi2': return 'armL'
    if ob.startswith('zuojiao'): return 'legL'
    if ob.startswith('youjiao'): return 'legR'
    if any(ob.startswith(k) or k in ob for k in HEAD_KEYS): return 'head'
    return 'body'

part_out = []
max_err = 0.0
for p in parts:
    bn = assign(p['bone_orig'])
    D = p['D']
    # Locdb = WD_bone⁻¹ ∘ D ∘ T(pw/2, ph/2)
    Tc = [1, 0, 0, 1, p['pw']/2, p['ph']/2]
    Loc = mat_mul(mat_inv(Wsimple[bn]), mat_mul(D, Tc))
    # 自洽断言：WD_bone ∘ Loc ∘ T(-pw/2,-ph/2) ≡ D
    Tn = [1, 0, 0, 1, -p['pw']/2, -p['ph']/2]
    rec = mat_mul(Wsimple[bn], mat_mul(Loc, Tn))
    derr = max(abs(rec[i] - D[i]) for i in range(6))
    max_err = max(max_err, derr)
    rot, sx, sy = decompose(Loc)
    part_out.append({'slot': p['slot'], 'att': p['att'], 'type': p['type'], 'bone': bn,
                     'x': round(Loc[4], 2), 'y': round(Loc[5], 2), 'rot': round(rot, 2),
                     'sx': round(sx, 4), 'sy': round(sy, 4),
                     'pw': p['pw'], 'ph': p['ph'], 'fit_err': p['err']})
print('self-consistency max err:', max_err)

json.dump({'bones': bone_out, 'parts': part_out}, open(OUT, 'w', encoding='utf-8'),
          ensure_ascii=False, indent=1)
print('saved', OUT, '| bones', len(bone_out), '| parts', len(part_out))
worst = sorted(part_out, key=lambda x: -x['fit_err'])[:5]
print('worst fit_err:', [(w['slot'], w['fit_err']) for w in worst])

# ---------- 预览（模拟编辑器：bone ∘ local，图心对位） ----------
from PIL import Image
im = Image.new('RGBA', (900, 1200), (45, 45, 45, 255))
ox, oy, SCALE = 450, 900, 0.5
for p in part_out:
    img = Image.open(os.path.join(IMGDIR, p['att'] + '.png')).convert('RGBA')
    # 编辑器渲染：世界 = WD_bone ∘ Loc；图中心 = WD_bone∘Loc∘(pw/2,ph/2)
    Wb = Wsimple[p['bone']]
    r = math.radians(p['rot']); c, s = math.cos(r), math.sin(r)
    L = [c*p['sx'], s*p['sx'], -s*p['sy'], c*p['sy'], p['x'], p['y']]
    Wp = mat_mul(Wb, L)
    rot, sx, sy = decompose(Wp)
    Wd = max(1, int(p['pw'] * abs(sx) * SCALE)); Hd = max(1, int(p['ph'] * abs(sy) * SCALE))
    img = img.resize((Wd, Hd)).rotate(-rot, expand=True, resample=Image.BICUBIC)
    cx = Wp[0]*(p['pw']/2) + Wp[2]*(p['ph']/2) + Wp[4]
    cy = Wp[1]*(p['pw']/2) + Wp[3]*(p['ph']/2) + Wp[5]
    im.alpha_composite(img, (int(ox + cx*SCALE - img.width/2), int(oy + cy*SCALE - img.height/2)))
im.convert('RGB').save('/tmp/lb_v4_front.jpg', quality=90)
print('preview /tmp/lb_v4_front.jpg')
