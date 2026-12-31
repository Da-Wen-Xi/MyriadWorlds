#!/usr/bin/env python3
"""金发角B 所有权分割 v4（跨骨骼精确切割）：
- 每个像素只归 z-order 最前、且认领框覆盖它的部件（alpha>40）。
- 同骨骼部件间重叠不处理（动画时一起动，烤入无害）——脸/角并入头发。
- 跨骨骼部件的认领框手工收紧，避免抢走后层内容：
  剑x1≤545(避裙)、大臂x≤735/x≥1115(避躯干)、肩甲x≤745/x≥1115(避躯干)、
  前臂y1≤1090、手x限内容、脚x避裙摆、头发y1≤470+脖子条。
输出: parts_fine/*.png（内容 bbox 裁剪）+ centers.json + 合成校验图。
"""
import os, json
from PIL import Image, ImageFilter
from collections import deque

SRC = '/Users/mac/Desktop/MyriadWorlds/assets_front/金发角B.png'
OUT = '/Users/mac/Desktop/MyriadWorlds/assets_front/parts_fine'
os.makedirs(OUT, exist_ok=True)

# z-order（后→前）；rects = 认领框列表（全分辨率像素）
PARTS = [
    ('cape',       [(390,  630, 1460, 2080)], 'cape'),
    ('skirt',      [(560,  950, 1310, 2080)], 'body'),
    ('footL',      [(612, 1980,  800, 2245)], 'legL'),
    ('footR',      [(1020,1980, 1250, 2245)], 'legR'),
    ('torso',      [(740,  470, 1110,  900)], 'body'),
    ('waist_rope', [(680,  820, 1120, 1460)], 'body'),
    ('sword',      [(400, 1030,  545, 2190)], 'weapon'),
    ('armL_upper', [(560,  620,  735,  900)], 'armL'),
    ('armL_fore',  [(470,  700,  685, 1090)], 'armL'),
    ('handL',      [(460, 1000,  665, 1300)], 'handL'),
    ('armR_upper', [(1115, 620, 1290,  910)], 'armR'),
    ('armR_fore',  [(1120, 700, 1325, 1090)], 'armR'),
    ('handR',      [(1195, 980, 1345, 1280)], 'handR'),
    ('pauldronL',  [(440,  440,  745,  730)], 'armL'),
    ('pauldronR',  [(1115, 440, 1390,  730)], 'armR'),
    ('hair',       [(700,  120, 1250,  470), (860, 435, 1015, 510)], 'head'),
]

# ---- 1. 严格 alpha 洪泛 ----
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

# ---- 2. 所有权（从前到后）----
owner = bytearray(W*H)
unowned = bytearray(1 if not bg[i] else 0 for i in range(W*H))
for idx in range(len(PARTS), 0, -1):
    name, rects, bone = PARTS[idx-1]
    claimed = 0
    for (x0, y0, x1, y1) in rects:
        for y in range(max(0,y0), min(y1, H)):
            base = y*W
            for x in range(max(0,x0), min(x1, W)):
                i = base + x
                if unowned[i] and ap[x, y] > 40:
                    owner[i] = idx
                    unowned[i] = 0
                    claimed += 1
    print('%-11s claimed=%d' % (name, claimed))
print('leftover:', sum(unowned))

# ---- 3. 切件（bbox 裁剪）----
rgba = Image.open(SRC).convert('RGBA')
rgba.putalpha(alpha_im)
rp = rgba.load()
centers = {}
for idx, (name, rects, bone) in enumerate(PARTS, 1):
    bx0, by0, bx1, by1 = W, H, 0, 0
    for (x0, y0, x1, y1) in rects:
        for y in range(max(0,y0), min(y1, H)):
            for x in range(max(0,x0), min(x1, W)):
                if owner[y*W+x] == idx and ap[x, y] > 0:
                    if x < bx0: bx0 = x
                    if x > bx1: bx1 = x
                    if y < by0: by0 = y
                    if y > by1: by1 = y
    if bx1 <= bx0:
        print('!! empty part', name)
        continue
    part = Image.new('RGBA', (bx1-bx0+1, by1-by0+1), (0,0,0,0))
    pp = part.load()
    for y in range(by0, by1+1):
        for x in range(bx0, bx1+1):
            if owner[y*W+x] == idx:
                pp[x-bx0, y-by0] = rp[x, y]
    part.save(os.path.join(OUT, name + '.png'))
    centers[name] = {'bone': bone, 'z': idx,
                     'cx': (bx0+bx1)/2.0, 'cy': (by0+by1)/2.0,
                     'w': bx1-bx0+1, 'h': by1-by0+1}
    print('%-11s bbox=(%d,%d)-(%d,%d) %dx%d' % (name, bx0, by0, bx1, by1, part.width, part.height))

json.dump(centers, open(os.path.join(OUT, 'centers.json'), 'w'), ensure_ascii=False, indent=1)

# ---- 4. 合成校验：应与原图逐像素一致 ----
canvas = Image.new('RGBA', (W, H), (230, 220, 200, 255))
for name, rects, bone in PARTS:
    if name not in centers: continue
    c = centers[name]
    p = Image.open(os.path.join(OUT, name + '.png'))
    canvas.alpha_composite(p, (int(c['cx'] - c['w']/2), int(c['cy'] - c['h']/2)))
diff_px = 0
op = canvas.load()
for y in range(0, H, 3):
    for x in range(0, W, 3):
        r1, g1, b1 = px[x, y]
        r2, g2, b2, a2 = op[x, y]
        if a2 > 120 and (abs(r1-r2) + abs(g1-g2) + abs(b1-b2)) > 90:
            diff_px += 1
print('sampled compose diff(px):', diff_px)
canvas.convert('RGB').resize((W//3, H//3)).save('/tmp/jinB_own_preview.jpg', quality=92)
print('preview /tmp/jinB_own_preview.jpg')
