#!/usr/bin/env python3
"""Render original Spine setup pose from spine_import/<id> for ground-truth comparison."""
import json, math, os, sys
from PIL import Image

ROOT = '/Users/star/Desktop/MyriadWorlds'
ATLAS = os.path.join(ROOT, 'tools', 'spine_import')


def mat_mul(m, n):
    a, b, c, d, tx, ty = m
    e, f, g, h, ux, uy = n
    return (a * e + c * f, b * e + d * f,
            a * g + c * h, b * g + d * h,
            a * ux + c * uy + tx, b * ux + d * uy + ty)


def spine_mat(x=0, y=0, rot=0, scx=1, scy=1):
    r = math.radians(rot)
    return (math.cos(r) * scx, math.sin(r) * scx,
            -math.sin(r) * scy, math.cos(r) * scy, x, y)


def parse_atlas(path):
    regions = {}
    lines = open(path, encoding='utf-8').read().replace('\r\n', '\n').split('\n')
    i = 0
    cur_page = None
    cur_name = None
    cur = {}
    pages = []
    while i < len(lines):
        ln = lines[i].strip()
        if not ln:
            if cur_name and cur:
                regions[cur_name] = (cur_page, dict(cur))
            cur_name, cur = None, {}
            i += 1
            continue
        if ln.endswith('.png') and ':' not in ln:
            cur_page = ln
            if cur_page not in pages:
                pages.append(cur_page)
        elif ':' not in ln:
            if cur_name and cur:
                regions[cur_name] = (cur_page, dict(cur))
            cur_name, cur = ln, {}
        elif ':' in ln and cur_name is not None:
            k, v = ln.split(':', 1)
            cur[k.strip()] = v.strip()
        i += 1
    if cur_name and cur:
        regions[cur_name] = (cur_page, dict(cur))
    return pages, regions


def render(hid, out_path):
    folder = os.path.join(ATLAS, hid)
    skel = json.load(open(os.path.join(folder, '1000' + hid[-1] + '.json'), encoding='utf-8'))
    atlas_path = os.path.join(folder, '1000' + hid[-1] + '_q.atlas')
    pages, regions = parse_atlas(atlas_path)
    imgs = {p: Image.open(os.path.join(folder, p)).convert('RGBA') for p in pages}
    B = {b['name']: b for b in skel['bones']}
    mats = {}

    def bmat(name):
        if name in mats:
            return mats[name]
        b = B.get(name)
        if not b:
            return (1, 0, 0, 1, 0, 0)
        local = spine_mat(b.get('x', 0), b.get('y', 0), b.get('rotation', 0),
                          b.get('scaleX', 1), b.get('scaleY', 1))
        m = mat_mul(bmat(b['parent']) if b.get('parent') else (1, 0, 0, 1, 0, 0), local)
        mats[name] = m
        return m

    setup = {s['name']: s.get('attachment') for s in skel['slots']}
    skin_attachments = {}
    for sk in skel['skins']:
        for sname, atts in sk['attachments'].items():
            for aname, att in atts.items():
                skin_attachments[(sname, aname)] = att

    patches = []
    for s in skel['slots']:
        aname = setup.get(s['name'])
        att = skin_attachments.get((s['name'], aname))
        if not att:
            continue
        page, reg = regions.get(att.get('name', aname), (None, None))
        if not reg:
            continue
        x, y = map(int, reg['xy'].split(','))
        w, h = map(int, reg['size'].split(','))
        rotate = reg.get('rotate', '0') == 'true'
        patch = imgs[page].crop((x, y, x + (h if rotate else w), y + (w if rotate else h)))
        if rotate:
            patch = patch.rotate(90, expand=True)
            w, h = h, w
        slot_def = next(sd for sd in skel['slots'] if sd['name'] == s['name'])
        m = mat_mul(bmat(slot_def['bone']), spine_mat(
            att.get('x', 0), att.get('y', 0), att.get('rotation', 0),
            att.get('scaleX', 1), att.get('scaleY', 1)))
        m = mat_mul(m, (1, 0, 0, 1, -att.get('width', w) / 2, -att.get('height', h) / 2))
        patches.append((m, patch))

    xs, ys = [], []
    for m, p in patches:
        w, h = p.size
        for px, py in ((0, 0), (w, 0), (0, h), (w, h)):
            xs.append(m[0] * px + m[2] * py + m[4])
            ys.append(m[1] * px + m[3] * py + m[5])
    minx, maxx, miny, maxy = min(xs), max(xs), min(ys), max(ys)
    print(hid, 'spine visible=', len(patches), 'bbox=', tuple(round(v, 1) for v in (minx, miny, maxx, maxy)),
          'size=', (round(maxx - minx, 1), round(maxy - miny, 1)), 'meta=', skel['skeleton'].get('width'), skel['skeleton'].get('height'))
    pad = 40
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
        warped = p.transform((W, H), Image.Transform.AFFINE, inv, resample=Image.Resampling.BICUBIC)
        canvas.alpha_composite(warped)
    canvas.convert('RGB').save(out_path)
    print('  saved', out_path)


if __name__ == '__main__':
    render(sys.argv[1], sys.argv[2])
