#!/usr/bin/env python3
"""把金发角B.png 拆成骨骼建模部件图。
背景去除：从图像边缘洪泛填充（相邻容差+种子容差），兼容渐变背景。
切割：矩形切（重叠区由 z-order 遮挡，编辑器内按原层级堆叠）。
输出: /Users/mac/Desktop/MyriadWorlds/assets_front/parts/*.png
"""
import os, sys
from PIL import Image
from collections import deque

SRC = '/Users/mac/Desktop/MyriadWorlds/assets_front/金发角B.png'
OUT = '/Users/mac/Desktop/MyriadWorlds/assets_front/parts'
os.makedirs(OUT, exist_ok=True)

im = Image.open(SRC).convert('RGB')
W, H = im.size
px = im.load()

# ---------- 1. 洪泛去背景 ----------
def color_close(a, b, tol):
    return abs(a[0]-b[0]) + abs(a[1]-b[1]) + abs(a[2]-b[2]) <= tol

TOL_NEIGHBOR = 18   # 相邻像素容差（渐变）
TOL_SEED = 60       # 与种子容差（暗角）
bg = bytearray(W * H)  # 1 = 背景

seeds = []
for x in range(W):
    seeds.append((x, 0)); seeds.append((x, H-1))
for y in range(H):
    seeds.append((0, y)); seeds.append((W-1, y))

q = deque()
for (x, y) in seeds:
    i = y * W + x
    if not bg[i]:
        bg[i] = 1
        q.append((x, y))

while q:
    x, y = q.popleft()
    c = px[x, y]
    i0 = y * W + x
    for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)):
        nx, ny = x+dx, y+dy
        if 0 <= nx < W and 0 <= ny < H:
            ni = ny * W + nx
            if not bg[ni]:
                nc = px[nx, ny]
                if color_close(nc, c, TOL_NEIGHBOR) or color_close(nc, px[nx-dx*0 or 2, ny], 0):
                    pass
                if color_close(nc, c, TOL_NEIGHBOR):
                    # 还需与整体背景大致同族（防止吃进角色内部暗色连通区）
                    if color_close(nc, px[2, 2], TOL_SEED) or color_close(nc, px[W-3, 2], TOL_SEED) or color_close(nc, px[2, H-3], TOL_SEED):
                        bg[ni] = 1
                        q.append((nx, ny))

# 回填漏网角落：bg 统计
nbg = sum(bg)
print('bg pixels: %d / %d (%.1f%%)' % (nbg, W*H, 100.0*nbg/(W*H)))

# ---------- 2. 生成带 alpha 整图 ----------
rgba = Image.open(SRC).convert('RGBA')
alpha = Image.frombytes('L', (W, H), bytes(bytearray(255 if not bg[y*W+x] else 0 for y in range(H) for x in range(W))))
# 边缘收缩 1px + 轻微羽化，消除灰边
from PIL import ImageFilter
alpha = alpha.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
rgba.putalpha(alpha)
rgba.save(os.path.join(OUT, '_full_alpha.png'))

# ---------- 3. 矩形切部件 ----------
# (name, x0, y0, x1, y1) 全分辨率像素
PARTS = [
    ('cape',      380,  640, 1460, 2060),
    ('skirt',     560,  930, 1300, 2090),
    ('footL',     590, 1920,  800, 2245),
    ('footR',    1030, 1920, 1260, 2245),
    ('torso',     710,  480, 1120, 1010),
    ('sword',     400, 1030,  590, 2110),
    ('armL',      450,  530,  730, 1280),
    ('armR',     1070,  530, 1360, 1280),
    ('pauldronL', 450,  450,  900,  780),
    ('pauldronR', 930,  450, 1360,  780),
    ('face',      760,  240, 1090,  490),
    ('hornL',     730,   10,  950,  290),
    ('hornR',     950,   10, 1180,  290),
    ('hair',      680,  120, 1240,  510),
]
for name, x0, y0, x1, y1 in PARTS:
    p = rgba.crop((x0, y0, x1, y1))
    p.save(os.path.join(OUT, name + '.png'))
    print(name, p.size)

# ---------- 4. 拼装预览（按 z-order）验证切割层级 ----------
canvas = Image.new('RGBA', (W, H), (45, 45, 45, 255))
for name, x0, y0, x1, y1 in PARTS:
    p = Image.open(os.path.join(OUT, name + '.png'))
    canvas.alpha_composite(p, (x0, y0))
canvas.convert('RGB').resize((W//3, H//3)).save('/tmp/jinB_parts_preview.jpg', quality=90)
print('preview /tmp/jinB_parts_preview.jpg')
