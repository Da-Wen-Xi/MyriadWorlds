#!/usr/bin/env python3
"""v3：正确解析 Spine 3.8 蒙皮网格（len(uvs)*2 < len(vertices) 即加权内联格式）。
计算每个部件 UV像素->世界 的最小二乘仿射，输出摆放表 + 两种 uv-v 假设的合成预览对比。"""
import json, math, os

SRC = '/Users/mac/Desktop/MyriadWorlds/tools/spine_import/hero_050602_clean/hero_050602.json'
IMGDIR = '/Users/mac/Desktop/D004-古风仙侠角色立绘SPINE动画83套/hero_050602/images'
j = json.load(open(SRC))

def png_size(path):
    with open(path, 'rb') as f:
        head = f.read(24)
    return int.from_bytes(head[16:20], 'big'), int.from_bytes(head[20:24], 'big')

png = {}
for f in os.listdir(IMGDIR):
    if f.endswith('.png'):
        png[f[:-4]] = png_size(os.path.join(IMGDIR, f))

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
    cos, sin = math.cos(r), math.sin(r)
    return [cos*sx, sin*sx, -sin*sy, cos*sy, x, y]

def visit(name):
    if name in world: return world[name]
    b = bones[name]
    M = local_mat(b)
    p = b.get('parent')
    if p: M = mat_mul(visit(p), M)
    world[name] = M
    return M

for name in bones: visit(name)

def apply(M, x, y):
    return (M[0]*x + M[2]*y + M[4], M[1]*x + M[3]*y + M[5])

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

def decompose(M):
    a, b, c, d = M[0], M[1], M[2], M[3]
    rot = math.degrees(math.atan2(b, a))
    sx = math.hypot(a, b)
    det = a*d - b*c
    sy = math.hypot(c, d)
    if det < 0: sy = -sy
    return rot, sx, sy

def parse_mesh_verts(a, bone_name):
    """返回 [(world_x, world_y), ...]（setup pose 世界坐标）与 mesh 宽高"""
    vs = a['vertices']; us = a['uvs']
    w = a.get('width') or a.get('w'); h = a.get('height') or a.get('h')
    nvert = len(us) // 2
    if len(vs) == len(us):  # 非蒙皮：顶点在槽骨骼本地空间
        M = world[bone_name]
        return [apply(M, vs[2*i], vs[2*i+1]) for i in range(nvert)], w, h
    # 蒙皮内联格式: [cnt, (boneIdx, x, y, weight)*cnt] * nvert
    out = []
    k = 0
    for vi in range(nvert):
        cnt = int(vs[k]); k += 1
        X = Y = 0.0
        for _ in range(cnt):
            bi = int(vs[k]); vx = vs[k+1]; vy = vs[k+2]; g = vs[k+3]; k += 4
            wx, wy = apply(world[j['bones'][bi]['name']], vx, vy)
            X += wx*g; Y += wy*g
        out.append((X, Y))
    return out, w, h

skin = j['skins'][0]['attachments']
plans = []
for slot in j['slots']:
    sname = slot['name']; bone_name = slot['bone']
    atts = skin.get(sname, {})
    if not atts: continue
    an, a = next(iter(atts.items()))
    typ = a.get('type', 'region')
    pw, ph = png.get(an, (a.get('width'), a.get('height')))
    if typ == 'mesh':
        pts, w, h = parse_mesh_verts(a, bone_name)
        us = a['uvs']
        for vflip in (0, 1):
            uv_px = [(us[2*i]*w, (h - us[2*i+1]*h) if vflip else us[2*i+1]*h) for i in range(len(pts))]
            M = fit_affine(uv_px, pts)
            plans.append({'slot': sname, 'att': an, 'type': 'mesh', 'vflip': vflip,
                          'M': M, 'pw': pw, 'ph': ph, 'w': w, 'h': h})
    else:
        x = a.get('x', 0); y = a.get('y', 0); rot = a.get('rotation', 0)
        W = a.get('width'); H = a.get('height')
        r = math.radians(rot); cos, sin = math.cos(r), math.sin(r)
        sX = (W/pw) if pw else 1; sY = (H/ph) if ph else 1
        M = mat_mul(world[bone_name], [cos*sX, sin*sX, -sin*sY, cos*sY, x, y])
        plans.append({'slot': sname, 'att': an, 'type': 'region', 'vflip': 0,
                      'M': M, 'pw': pw, 'ph': ph, 'w': W, 'h': H})

def to_display(M):
    """spine y-up -> 显示 y-down 矩阵 + 中心点"""
    Md = [M[0], -M[1], -M[2], M[3], M[4], -M[5]]
    rot, sx, sy = decompose(Md)
    return rot, sx, sy

from PIL import Image
for vflip in (0, 1):
    im = Image.new('RGBA', (760, 1000), (45, 45, 45, 255))
    ox, oy, SCALE = 380, 680, 0.4
    for p in plans:  # slots 顺序 = z 序；同 slot 两个 vflip 只画当前假设
        if p['vflip'] != vflip: continue
        img = Image.open(os.path.join(IMGDIR, p['att'] + '.png')).convert('RGBA')
        rot, sx, sy = to_display(p['M'])
        W = max(1, int(p['pw'] * sx * SCALE)); H = max(1, int(p['ph'] * abs(sy) * SCALE))
        img = img.resize((W, H)).rotate(-rot, expand=True, resample=Image.BICUBIC)
        cx = p['M'][0]*(p['pw']/2) + p['M'][2]*(p['ph']/2) + p['M'][4]
        cy = -(p['M'][1]*(p['pw']/2) + p['M'][3]*(p['ph']/2) + p['M'][5])
        im.alpha_composite(img, (int(ox + cx*SCALE - img.width/2), int(oy + cy*SCALE - img.height/2)))
    im.convert('RGB').save(f'/tmp/lb_v3_uv{vflip}.jpg', quality=90)
    print('saved uv', vflip)
json.dump({'n': len(plans)}, open('/tmp/lb_v3_count.json', 'w'))
print('parts per vflip:', len(plans)//2)
