#!/usr/bin/env python3
"""Render a DragonBones 5.5 animation frame to PNG for pose verification."""
import json, math, os, sys
from PIL import Image, ImageDraw

PACK = '/Users/star/Desktop/MyriadWorlds_ART/loongbones_packs'


def mat_mul(m, n):
    a, b, c, d, tx, ty = m
    e, f, g, h, ux, uy = n
    return (a * e + c * f, b * e + d * f,
            a * g + c * h, b * g + d * h,
            a * ux + c * uy + tx, b * ux + d * uy + ty)


def tr_matrix(x=0, y=0, rot=0, skx=0, sky=0, scx=1, scy=1):
    r = math.radians(rot)
    sx = math.radians(skx)
    sy = math.radians(sky)
    return (math.cos(sy + r) * scx, math.sin(sy + r) * scx,
            -math.sin(sx + r) * scy, math.cos(sx + r) * scy, x, y)


def tr_from_dict(t):
    return tr_matrix(t.get('x', 0), t.get('y', 0), t.get('rotation', 0),
                     t.get('skX', 0), t.get('skY', 0),
                     t.get('scX', 1), t.get('scY', 1))


def frame_at(timeline, t=0):
    """Return additive transform offsets from a bone timeline at time t."""
    out = {'x': 0, 'y': 0, 'rotate': 0, 'scX': 1, 'scY': 1}
    for key in ('translateFrame', 'rotateFrame', 'scaleFrame'):
        frames = timeline.get(key, [])
        cur = None
        acc = 0
        for f in frames:
            dur = f.get('duration', 0)
            if acc <= t < acc + dur or (dur == 0 and acc == t):
                cur = f
                break
            acc += dur
        if cur is None and frames:
            cur = frames[-1]
        if not cur:
            continue
        if key == 'translateFrame':
            out['x'] += cur.get('x', 0)
            out['y'] += cur.get('y', 0)
        elif key == 'rotateFrame':
            out['rotate'] += cur.get('rotate', 0)
        elif key == 'scaleFrame':
            out['scX'] *= cur.get('x', 1)
            out['scY'] *= cur.get('y', 1)
    return out


def slot_index_at(stl, t=0):
    frames = stl.get('displayFrame', [])
    acc = 0
    for f in frames:
        dur = f.get('duration', 0)
        if acc <= t < acc + dur:
            return f.get('value', 0)
        acc += dur
    return frames[-1].get('value', 0) if frames else 0


def render(hero_id, anim_name, t=0, out_path=None, zoom=1.0):
    base = os.path.join(PACK, 'wanjie_hero_' + hero_id)
    ske = json.load(open(os.path.join(base, 'ske.json'), encoding='utf-8'))
    tex = json.load(open(os.path.join(base, 'tex.json'), encoding='utf-8'))
    img = Image.open(os.path.join(base, tex['imagePath'])).convert('RGBA')
    subs = {s['name']: s for s in tex['SubTexture']}
    arm = ske['armature'][0]
    anims = {a['name']: a for a in arm['animation']}
    stand = anims['stand']
    anim = anims.get(anim_name)

    bones = {b['name']: b for b in arm['bone']}
    bone_mats = {}
    # Bone animation offsets at frame t
    anim_bones = {bt['name']: frame_at(bt, t) for bt in anim.get('bone', [])} if anim else {}

    def bone_mat(name):
        if name in bone_mats:
            return bone_mats[name]
        b = bones.get(name)
        if not b:
            return (1, 0, 0, 1, 0, 0)
        tdict = dict(b.get('transform', {}))
        off = anim_bones.get(name)
        if off:
            tdict['x'] = tdict.get('x', 0) + off['x']
            tdict['y'] = tdict.get('y', 0) + off['y']
            tdict['rotation'] = tdict.get('rotation', 0) + off['rotate']
            tdict['scX'] = tdict.get('scX', 1) * off['scX']
            tdict['scY'] = tdict.get('scY', 1) * off['scY']
        local = tr_from_dict(tdict)
        parent = bone_mat(b['parent']) if b.get('parent') else (1, 0, 0, 1, 0, 0)
        m = mat_mul(parent, local)
        bone_mats[name] = m
        return m

    # Slot displayIndex: stand defines setup visibility; override with anim slot timelines when present
    stand_idx = {s['name']: slot_index_at(s, 0) for s in stand.get('slot', [])}
    anim_idx = {s['name']: slot_index_at(s, t) for s in anim.get('slot', [])} if anim else {}
    slot_displays = {s['name']: s.get('display', []) for sk in arm['skin'] for s in sk['slot']}
    slot_defs = {s['name']: s for s in arm['slot']}

    # Collect patches with world transforms
    patches = []
    for sname, idx in stand_idx.items():
        if idx in anim_idx and anim_name not in ('stand',):
            idx = anim_idx[sname]
        if idx is None or idx < 0:
            continue
        displays = slot_displays.get(sname, [])
        if idx >= len(displays):
            continue
        disp = displays[idx]
        path = disp.get('path') or disp.get('name')
        sub = subs.get(path)
        if not sub:
            continue
        sdef = slot_defs.get(sname, {})
        parent = bone_mat(sdef.get('parent'))
        dtr = disp.get('transform', {})
        # image pivot = center
        m = mat_mul(parent, tr_from_dict(dtr))
        m = mat_mul(m, (1, 0, 0, 1, -disp.get('width', sub['width']) / 2, -disp.get('height', sub['height']) / 2))
        m = (m[0] * zoom, m[1] * zoom, m[2] * zoom, m[3] * zoom, m[4] * zoom, m[5] * zoom)
        patches.append((m, img.crop((sub['x'], sub['y'], sub['x'] + sub['width'], sub['y'] + sub['height']))))

    # Compute bounds
    xs, ys = [], []
    for m, patch in patches:
        w, h = patch.size
        for px, py in ((0, 0), (w, 0), (0, h), (w, h)):
            xs.append(m[0] * px + m[2] * py + m[4])
            ys.append(m[1] * px + m[3] * py + m[5])
    if not xs:
        print('NO PATCHES')
        return
    minx, maxx, miny, maxy = min(xs), max(xs), min(ys), max(ys)
    print(hero_id, anim_name, 't=', t, 'visible=', len(patches),
          'bbox=', tuple(round(v, 1) for v in (minx, miny, maxx, maxy)),
          'size=', (round(maxx - minx, 1), round(maxy - miny, 1)))
    # Render to padded canvas
    pad = 60
    W = int(maxx - minx + pad * 2)
    H = int(maxy - miny + pad * 2)
    canvas = Image.new('RGBA', (W, H), (24, 24, 28, 255))
    draw = ImageDraw.Draw(canvas)
    # Axis cross
    ox = -minx + pad
    oy = -miny + pad
    draw.line([(0, oy), (W, oy)], fill=(60, 60, 90, 255), width=1)
    draw.line([(ox, 0), (ox, H)], fill=(60, 60, 90, 255), width=1)
    # Depth sort by bone hierarchy depth (approximate by slot order)
    for m, patch in sorted(patches, key=lambda p: p[0][4] + p[0][5]):
        a, b, c, d, tx, ty = m
        det = a * d - b * c
        if abs(det) < 1e-6:
            continue
        # Affine transform via PIL: (a, b, c, d, e, f) maps source->dest
        e = tx + ox
        f = ty + oy
        try:
            inv = (d / det, -c / det, -(d / det * e - c / det * f),
                   -b / det, a / det, -(-b / det * e + a / det * f))
            warped = patch.transform((W, H), Image.Transform.AFFINE, inv,
                                     resample=Image.Resampling.BICUBIC)
            canvas.alpha_composite(warped)
        except Exception as ex:
            print('  transform err', ex)
    if out_path:
        canvas.convert('RGB').save(out_path)
        print('  saved', out_path)


if __name__ == '__main__':
    hid = sys.argv[1]
    anim = sys.argv[2] if len(sys.argv) > 2 else 'stand'
    t = float(sys.argv[3]) if len(sys.argv) > 3 else 0
    out = sys.argv[4] if len(sys.argv) > 4 else '/tmp/pose_%s_%s.png' % (hid, anim)
    render(hid, anim, t, out)
