#!/usr/bin/env python3
"""用 hero_050602 的 74 张部件图拼装「正面站姿」预览图（世界仿射 + 精确逆仿射合成）。
用法: python3 lb_compose_front.py [out_png]
参数在 CONFIG 区，迭代调参用。"""
import json, math, os, sys
from PIL import Image

TOOLS = os.path.dirname(os.path.abspath(__file__))
IMG_DIR = '/Users/mac/Desktop/D004-古风仙侠角色立绘SPINE动画83套/hero_050602/images'
PLAN = os.path.join(TOOLS, 'lb_build_plan_v4.json')
SKE = os.path.join(TOOLS, 'spine_import/jinfa_4dir_export/jinfa_4dir/jinfa_4dir_ske.json')

# ---------------- CONFIG（世界坐标，y 向下，单位=显示像素） ----------------
CFG = {
    # 双臂绕肩关节整体摆动角度（度）。display y-down，+为顺时针(视觉上)
    'armL_swing': 0,      # image-left 臂（持剑）
    'armR_swing': 0,      # image-right 臂（张掌）
    # 臂组平移（把整体拉近身体）
    'armL_shift': (0, 0),
    'armR_shift': (0, 0),
    # 武器：绕握点旋转角度 + 相对握点平移
    'weapon_rot': 0,
    'weapon_shift': (0, 0),
    # 披风组：平移 + 绕披风枢轴旋转
    'cape_shift': (0, 0),
    'cape_rot': 0,
    # 腿组平移
    'legL_shift': (0, 0),
    'legR_shift': (0, 0),
    # 整体
    'zoom': 1.0,
}


def mat_mul(A, B):
    a, b, c, d, tx, ty = A
    e, f, g, h, ux, uy = B
    return (a * e + c * f, b * e + d * f,
            a * g + c * h, b * g + d * h,
            a * ux + c * uy + tx, b * ux + d * uy + ty)


def apply(M, x, y):
    return (M[0] * x + M[2] * y + M[4], M[1] * x + M[3] * y + M[5])


def local_mat(x, y, rot, sx, sy):
    r = math.radians(rot)
    return (math.cos(r) * sx, math.sin(r) * sx, -math.sin(r) * sy, math.cos(r) * sy, x, y)


def rot_about(M, px, py, deg):
    """绕世界点 (px,py) 旋转 deg 度（y-down 显示系，+为顺时针视觉方向）"""
    r = math.radians(deg)
    R = (math.cos(r), math.sin(r), -math.sin(r), math.cos(r), 0, 0)
    T1 = (1, 0, 0, 1, -px, -py)
    T2 = (1, 0, 0, 1, px, py)
    return mat_mul(T2, mat_mul(R, mat_mul(T1, M)))


def translate(M, dx, dy):
    return mat_mul((1, 0, 0, 1, dx, dy), M)


def center_of(M, w, h):
    return apply(M, w / 2, h / 2)


def main(out_path):
    plan = json.load(open(PLAN))
    bones = {b['name']: b for b in plan['bones']}
    # 骨骼世界矩阵（display 空间，y-down）
    world = {}

    def visit(name):
        if name in world:
            return world[name]
        b = bones[name]
        if b['parent']:
            M = mat_mul(visit(b['parent']), local_mat(b['x'], b['y'], b.get('rot', 0), b.get('sx', 1), b.get('sy', 1)))
        else:
            M = local_mat(b['x'], b['y'], b.get('rot', 0), b.get('sx', 1), b.get('sy', 1))
        world[name] = M
        return M

    for b in plan['bones']:
        visit(b['name'])

    parts = plan['parts']
    # 部件显示世界仿射 D = WD_bone ∘ Locdb ∘ T(-pw/2,-ph/2)（uv 像素 → 显示世界）
    W = {}
    for pt in parts:
        L = local_mat(pt['x'], pt['y'], pt.get('rot', 0), pt.get('sx', 1), pt.get('sy', 1))
        Tn = (1, 0, 0, 1, -pt['pw'] / 2, -pt['ph'] / 2)
        W[pt['slot']] = mat_mul(world[pt['bone']], mat_mul(L, Tn))

    # 关键枢轴（世界）
    piv = {n: apply(world[n], 0, 0) for n in world}
    print('pivots:', {k: (round(v[0], 1), round(v[1], 1)) for k, v in piv.items()})

    # 尺寸
    ske = json.load(open(SKE))
    zorder = [s['name'] for s in ske['slots']]
    sizes = {}
    for pt in parts:
        sizes[pt['slot']] = (pt['pw'], pt['ph'])

    def grp_angle_center(M, w, h, px, py, deg, shift):
        M = rot_about(M, px, py, deg)
        return translate(M, shift[0], shift[1])

    # 应用组变换
    W2 = dict(W)
    # 手中心（近似用 zuoshou1 / youshou1 的中心）
    handL = center_of(W['zuoshou1'], *sizes['zuoshou1'])
    handR = center_of(W['youshou1'], *sizes['youshou1'])
    # 臂组（肩枢轴）
    for s in list(W2):
        pt = next(p for p in parts if p['slot'] == s)
        if pt['bone'] == 'armL':
            W2[s] = grp_angle_center(W[s], *sizes[s], *piv['armL'], CFG['armL_swing'], CFG['armL_shift'])
        elif pt['bone'] == 'armR':
            W2[s] = grp_angle_center(W[s], *sizes[s], *piv['armR'], CFG['armR_swing'], CFG['armR_shift'])
        elif pt['bone'] == 'cape':
            W2[s] = grp_angle_center(W[s], *sizes[s], *piv['cape'], CFG['cape_rot'], CFG['cape_shift'])
        elif pt['bone'] == 'legL':
            M = W[s]
            W2[s] = translate(M, CFG['legL_shift'][0], CFG['legL_shift'][1])
        elif pt['bone'] == 'legR':
            M = W[s]
            W2[s] = translate(M, CFG['legR_shift'][0], CFG['legR_shift'][1])
        elif pt['bone'] == 'weapon':
            # 武器跟随左臂：绕左手上一点旋转 + 平移（握点取武器中心）
            c = center_of(W[s], *sizes[s])
            M = rot_about(W[s], c[0], c[1], CFG['weapon_rot'])
            W2[s] = translate(M, CFG['weapon_shift'][0] + CFG['armL_shift'][0], CFG['weapon_shift'][1] + CFG['armL_shift'][1])

    # 合成
    zoom = CFG['zoom']
    xs, ys = [], []
    for s, M in W2.items():
        w, h = sizes[s]
        for px, py in ((0, 0), (w, 0), (0, h), (w, h)):
            p = apply(M, px, py)
            xs.append(p[0]); ys.append(p[1])
    minx, maxx, miny, maxy = min(xs), max(xs), min(ys), max(ys)
    pad = 40
    Wc, Hc = int((maxx - minx) * zoom + pad * 2), int((maxy - miny) * zoom + pad * 2)
    canvas = Image.new('RGBA', (Wc, Hc), (24, 24, 28, 255))
    for s in zorder:
        if s not in W2:
            continue
        img_path = os.path.join(IMG_DIR, s + '.png')
        if not os.path.exists(img_path):
            print('  [miss]', s)
            continue
        patch = Image.open(img_path).convert('RGBA')
        w, h = sizes[s]
        if patch.size != (w, h):
            patch = patch.resize((w, h), Image.Resampling.LANCZOS)
        M = W2[s]
        M = (M[0] * zoom, M[1] * zoom, M[2] * zoom, M[3] * zoom, (M[4] - minx + pad) * zoom, (M[5] - miny + pad) * zoom)
        a, b, c, d, tx, ty = M
        det = a * d - b * c
        if abs(det) < 1e-6:
            continue
        inv = (d / det, -c / det, -(d / det * tx - c / det * ty),
               -b / det, a / det, -(-b / det * tx + a / det * ty))
        canvas.alpha_composite(patch.transform((Wc, Hc), Image.Transform.AFFINE, inv, resample=Image.Resampling.BICUBIC))
    canvas.convert('RGB').save(out_path)
    print('saved', out_path, canvas.size)


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '/tmp/jinfa_front_compose.png'
    main(out)
