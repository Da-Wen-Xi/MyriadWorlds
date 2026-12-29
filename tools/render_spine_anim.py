#!/usr/bin/env python3
"""Render a Spine animation frame from spine_import/<id> for ground-truth pose."""
import json, math, os, sys
from PIL import Image
import render_spine_setup as S


def timeline(frames, t):
    if not frames:
        return None
    cur = frames[0]
    for f in frames:
        if f.get('time', 0) <= t:
            cur = f
        else:
            break
    return cur


def render(hid, anim_name, t, out_path, zoom=1.0):
    folder = os.path.join(S.ATLAS, hid)
    skel = json.load(open(os.path.join(folder, '1000' + hid[-1] + '.json'), encoding='utf-8'))
    pages, regions = S.parse_atlas(os.path.join(folder, '1000' + hid[-1] + '_q.atlas'))
    imgs = {p: Image.open(os.path.join(folder, p)).convert('RGBA') for p in pages}
    B = {b['name']: b for b in skel['bones']}
    A = skel['animations'][anim_name]
    anim = {}
    for bname, bt in A.get('bones', {}).items():
        for ch in ('rotate', 'translate', 'scale'):
            if ch in bt:
                anim.setdefault(bname, {})[ch] = timeline(bt[ch], t)
    mats = {}

    def bmat(name):
        if name in mats:
            return mats[name]
        b = B.get(name)
        if not b:
            return (1, 0, 0, 1, 0, 0)
        x, y = b.get('x', 0), b.get('y', 0)
        rot = b.get('rotation', 0)
        scx, scy = b.get('scaleX', 1), b.get('scaleY', 1)
        ov = anim.get(name, {})
        if 'rotate' in ov:
            rot = ov['rotate'].get('angle', rot)
        if 'translate' in ov:
            x = ov['translate'].get('x', x)
            y = ov['translate'].get('y', y)
        if 'scale' in ov:
            scx = ov['scale'].get('x', scx)
            scy = ov['scale'].get('y', scy)
        local = S.spine_mat(x, y, rot, scx, scy)
        m = S.mat_mul(bmat(b['parent']) if b.get('parent') else (1, 0, 0, 1, 0, 0), local)
        mats[name] = m
        return m

    setup = {s['name']: s.get('attachment') for s in skel['slots']}
    sa = {}
    for sk in skel['skins']:
        for sname, atts in sk['attachments'].items():
            for aname, att in atts.items():
                sa[(sname, aname)] = att
    patches = []
    for s in skel['slots']:
        aname = setup.get(s['name'])
        att = sa.get((s['name'], aname))
        if not att:
            continue
        page, reg = regions.get(att.get('name', aname), (None, None))
        if not reg:
            continue
        x, y = map(int, reg['xy'].split(','))
        w, h = map(int, reg['size'].split(','))
        rot90 = reg.get('rotate', '0') == 'true'
        patch = imgs[page].crop((x, y, x + (h if rot90 else w), y + (w if rot90 else h)))
        if rot90:
            patch = patch.rotate(90, expand=True)
            w, h = h, w
        m = S.mat_mul(bmat(s['bone']), S.spine_mat(
            att.get('x', 0), att.get('y', 0), att.get('rotation', 0),
            att.get('scaleX', 1), att.get('scaleY', 1)))
        m = S.mat_mul(m, (1, 0, 0, 1, -att.get('width', w) / 2, -att.get('height', h) / 2))
        m = (m[0] * zoom, m[1] * zoom, m[2] * zoom, m[3] * zoom, m[4] * zoom, m[5] * zoom)
        patches.append((m, patch))

    xs, ys = [], []
    for m, p in patches:
        w, h = p.size
        for px, py in ((0, 0), (w, 0), (0, h), (w, h)):
            xs.append(m[0] * px + m[2] * py + m[4])
            ys.append(m[1] * px + m[3] * py + m[5])
    minx, maxx, miny, maxy = min(xs), max(xs), min(ys), max(ys)
    print(hid, anim_name, 't=', t, 'visible=', len(patches), 'size=', (round(maxx - minx, 1), round(maxy - miny, 1)))
    pad = 30
    W, H = int(maxx - minx + pad * 2), int(maxy - miny + pad * 2)
    canvas = Image.new('RGBA', (W, H), (24, 24, 28, 255))
    ox, oy = -minx + pad, -miny + pad
    for m, p in patches:
        a, b, c, d, tx, ty = m
        det = a * d - b * c
        if abs(det) < 1e-6:
            continue
        e, f = tx + ox, ty + oy
        inv = (d / det, -c / det, -(d / det * e - c / det * f),
               -b / det, a / det, -(-b / det * e + a / det * f))
        canvas.alpha_composite(p.transform((W, H), Image.Transform.AFFINE, inv, resample=Image.Resampling.BICUBIC))
    canvas.convert('RGB').save(out_path)
    print('  saved', out_path)


if __name__ == '__main__':
    render(sys.argv[1], sys.argv[2], float(sys.argv[3]), sys.argv[4])
