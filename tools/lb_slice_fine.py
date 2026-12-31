#!/usr/bin/env python3
"""金发角B 细粒度拆件 v2：19 部件（肩甲/大臂/前臂/手独立），严格 alpha，亮背景预览。"""
import os
from PIL import Image, ImageFilter

OUT = '/Users/mac/Desktop/MyriadWorlds/assets_front/parts_fine'
os.makedirs(OUT, exist_ok=True)

rgba = Image.open('/Users/mac/Desktop/MyriadWorlds/assets_front/金发角B.png').convert('RGBA')
alpha = Image.open('/tmp/alpha_strict.png').filter(ImageFilter.GaussianBlur(0.8))
rgba.putalpha(alpha)

# (name, x0, y0, x1, y1, bone)  全分辨率像素；z-order = 列表顺序（后=上层）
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
for name, x0, y0, x1, y1, bone in PARTS:
    rgba.crop((x0, y0, x1, y1)).save(os.path.join(OUT, name + '.png'))
    print(name, (x1-x0, y1-y0), '->', bone)

# 亮背景拼装预览
canvas = Image.new('RGBA', rgba.size, (230, 220, 200, 255))
for name, x0, y0, x1, y1, bone in PARTS:
    p = Image.open(os.path.join(OUT, name + '.png'))
    canvas.alpha_composite(p, (x0, y0))
canvas.convert('RGB').resize((rgba.width//3, rgba.height//3)).save('/tmp/jinB_fine_preview.jpg', quality=90)
print('preview /tmp/jinB_fine_preview.jpg')
