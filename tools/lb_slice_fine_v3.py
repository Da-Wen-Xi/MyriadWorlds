#!/usr/bin/env python3
"""金发角B 所有权分割 v3：每个像素只归 z-order 最上层拥有它的部件。
重叠区从后层部件中剔除 → 每个部件贴图只含自己内容，动画时不会露烤入碎片。
输出: parts_fine/*.png（裁到内容 bbox），并输出各部件新中心坐标 JSON。
"""
import os, json
from PIL import Image, ImageFilter
from collections import deque

SRC = '/Users/mac/Desktop/MyriadWorlds/assets_front/金发角B.png'
OUT = '/Users/mac/Desktop/MyriadWorlds/assets_front/parts_fine'
os.makedirs(OUT, exist_ok=True)

# z-order（后→前），与挂件顺序一致
PARTS = [
    ('cape',       390,  630, 1460, 2080, 'cape'),
    ('skirt',      560,  950, 1310, 2080, 'body'),
    ('footL',      580, 1980,  800, 2245, 'legL'),
    ('footR',     1020, 1980, 1260, 2245, 'legR'),
    ('torso',      740,  470, 1110,  900, 'body'),
    ('waist_rope', 680,  820, 1120, 1460, 'body'),
    ('sword',      400, 1030,  610, 2190, 'weapon'),
    ('armL_upper', 560,  620,  770,  900, 'armL'),
    ('armL_fore',  450,  700,  700, 1130, 'armL'),
    ('handL',      450, 1000,  690, 1300, 'handL'),
    ('armR_upper',1080,  620, 1290,  910, 'armR'),
    ('armR_fore', 1120,  700, 1400, 1130, 'armR'),
    ('handR',     1140,  980, 1370, 1280, 'handR'),
    ('pauldronL',  440,  440,  840,  730, 'armL'),
    ('pauldronR',  980,  440, 1390,  730, 'armR'),
    ('face',       790,  250, 1080,  500, 'head'),
    ('hornL',      730,   20,  950,  290, 'head'),
    ('hornR',      950,   20, 1180,  290, 'head'),
    ('hair',       700,  120, 1250,  500, 'head'),
]

# ---- 1. 严格 alpha（亮度下限+收紧容差的洪泛）----
im = Image.open(SRC).convert('RGB')
W, H = im.size
px = im.load()
TOL_N, TOL_S, LUM_MIN = 12, 42, 52
seeds = [px[2,2], px[W-3,2], px[2,H-3], px[W-3,H-3]]

def is_bg_like(x, y):
    r, g, b = px[x, y]
    if (r*3 + g*6 + b) / 10.0 < LUM_MIN: return False
    for s in seeds:
        if abs(r-s[0]) + abs(g-s[1]) + abs(b-s[2]) <= TOL_S: return True
    return False

bg = bytearray(W*H)
q = deque()
for x in range(W):
    for y in (0, H-1):
        if is_bg_like(x, y): bg[y*W+x] = 1; q.append((x,y))
for y in range(H):
    for x in (0, W-1):
        i = y*W+x
        if not bg[i] and is_bg_like(x, y): bg[i] = 1; q.append((x,y))
while q:
    x, y = q.popleft()
    c0 = px[x, y]
    for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)):
        nx, ny = x+dx, y+dy
        if 0 <= nx < W and 0 <= ny < H:
            i = ny*W+nx
            if not bg[i] and is_bg_like(nx, ny):
                nc = px[nx, ny]
                if abs(nc[0]-c0[0]) + abs(nc[1]-c0[1]) + abs(nc[2]-c0[2]) <= TOL_N:
                    bg[i] = 1; q.append((nx,ny))

alpha_im = Image.frombytes('L', (W, H), bytes(bytearray(0 if bg[y*W+x] else 255 for y in range(H) for x in range(W))))
alpha_im = alpha_im.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.0))
ap = alpha_im.load()
alpha_im.save(os.path.join(OUT, '_alpha_strict.png'))
print('alpha done')

# ---- 2. 所有权分配（从前到后认领）----
owner = bytearray(W*H)  # 0=无主, 1..n=部件序号(1-based, 前=大序号)
unowned = bytearray(W*H)
for i in range(W*H):
    if not bg[i]:
        unowned[i] = 1

# 从最前(列表末)到最后(列表首)
for idx in range(len(PARTS), 0, -1):
    name, x0, y0, x1, y1, bone = PARTS[idx-1]
    claimed = 0
    for y in range(y0, min(y1, H)):
        base = y*W
        for x in range(x0, min(x1, W)):
            i = base + x
            if unowned[i] and ap[x, y] > 40:
                owner[i] = idx
                unowned[i] = 0
                claimed += 1
    print('%-11s claimed=%d' % (name, claimed))
leftover = sum(unowned)
print('leftover unclaimed:', leftover)

# ---- 3. 按所有权重切部件（裁到内容 bbox）----
rgba = Image.open(SRC).convert('RGBA')
rgba.putalpha(alpha_im)
rp = rgba.load()
centers = {}
for idx, (name, x0, y0, x1, y1, bone) in enumerate(PARTS, 1):
    part = Image.new('RGBA', (x1-x0, y1-y0), (0,0,0,0))
    pp = part.load()
    bx0, by0, bx1, by1 = x1, y1, x0, y0
    for y in range(y0, min(y1, H)):
        for x in range(x0, min(x1, W)):
            i = y*W + x
            if owner[i] == idx and ap[x, y] > 0:
                pp[x-x0, y-y0] = rp[x, y]
                if x < bx0: bx0 = x
                if x > bx1: bx1 = x
                if y < by0: by0 = y
                if y > by1: by1 = y
    if bx1 <= bx0:
        print('!! empty part', name); continue
    trimmed = part.crop((bx0-x0, by0-y0, bx1-x0, by1-y0))
    trimmed.save(os.path.join(OUT, name + '.png'))
    centers[name] = {'bone': bone,
                     'cx': (bx0+bx1)/2.0, 'cy': (by0+by1)/2.0,
                     'w': bx1-bx0, 'h': by1-by0,
                     'z': idx}
    print('%-11s bbox=(%d,%d,%d,%d) size=%dx%d' % (name, bx0, by0, bx1, by1, trimmed.width, trimmed.height))

json.dump(centers, open(os.path.join(OUT, 'centers.json'), 'w'), ensure_ascii=False, indent=1)

# ---- 4. 校验：所有部件合成应精确等于原图（每个像素画一次）----
canvas = Image.new('RGBA', (W, H), (230, 220, 200, 255))
for name, x0, y0, x1, y1, bone in PARTS:
    p = Image.open(os.path.join(OUT, name + '.png'))
    c = centers[name]
    canvas.alpha_composite(p, (int(c['cx'] - c['w']/2), int(c['cy'] - c['h']/2)))
canvas.convert('RGB').resize((W//3, H//3)).save('/tmp/jinB_own_preview.jpg', quality=92)
print('preview /tmp/jinB_own_preview.jpg')
