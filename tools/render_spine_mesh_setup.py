#!/usr/bin/env python3
"""Faithfully render Spine setup pose (region + weighted mesh) for ground-truth comparison."""
import json, math, os, sys
from PIL import Image, ImageDraw

ROOT = '/Users/star/Desktop/MyriadWorlds'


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


def apply(m, x, y):
    return (m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5])


def parse_atlas(path):
    regions = {}
    page = None
    cur = None
    rec = {}
    for raw in open(path, encoding='utf-8').read().replace('\r\n', '\n').splitlines():
        ln = raw.strip()
        if not ln:
            if cur:
                regions[cur] = (page, rec)
            cur, rec = None, {}
            continue
        if ln.endswith('.png') and ':' not in ln:
            page = ln
        elif ':' not in ln:
            if cur:
                regions[cur] = (page, rec)
            cur, rec = ln, {}
        elif cur is not None:
            k, v = ln.split(':', 1)
            rec[k.strip()] = v.strip()
    if cur:
        regions[cur] = (page, rec)
    return regions


def render(hid, out_path, zoom=1.0):
    folder = os.path.join(ROOT, 'tools', 'spine_import', hid)
    skel = json.load(open(os.path.join(folder, '1000' + hid[-1] + '.json'), encoding='utf-8'))
    regions = parse_atlas(os.path.join(folder, '1000' + hid[-1] + '_q.atlas'))
    img = Image.open(os.path.join(folder, '1000' + hid[-1] + '_q.png')).convert('RGBA')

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

    attachments = {}
    for sk in skel['skins']:
        for sname, atts in sk['attachments'].items():
            for aname, att in atts.items():
                attachments[(sname, aname)] = att

    # Collect draw commands: ('region', matrix, patch) or ('mesh', world_verts, uvs, tris, patch)
    draws = []
    for sdef in skel['slots']:
        aname = sdef.get('attachment')
        att = attachments.get((sdef['name'], aname))
        if not att:
            continue
        reg_name = att.get('name', aname)
        page, reg = regions.get(reg_name, (None, None))
        if not reg:
            continue
        x, y = map(int, reg['xy'].split(','))
        w, h = map(int, reg['size'].split(','))
        patch = img.crop((x, y, x + w, y + h))
        bm = bmat(sdef['bone'])
        if att.get('type') == 'mesh':
            verts = att['vertices']
            uvs = att['uvs']
            tris = att['triangles']
            world = []
            i = 0
            while i < len(verts):
                count = int(verts[i])
                i += 1
                vx = vy = 0.0
                for _ in range(count):
                    bidx = int(verts[i])
                    bx, by = verts[i + 1], verts[i + 2]
                    bw = verts[i + 3]
                    i += 4
                    bone = skel['bones'][bidx]
                    wx, wy = apply(mat_mul(bm, bmat(bone['name'])), bx, by)
                    vx += wx * bw
                    vy += wy * bw
                world.append((vx * zoom, vy * zoom))
            draws.append(('mesh', world, uvs, tris, patch))
        else:
            m = mat_mul(bm, spine_mat(att.get('x', 0), att.get('y', 0), att.get('rotation', 0),
                                      att.get('scaleX', 1), att.get('scaleY', 1)))
            m = mat_mul(m, (1, 0, 0, 1, -(att.get('width', w) / 2) * zoom, -(att.get('height', h) / 2) * zoom))
            m = (m[0] * zoom, m[1] * zoom, m[2] * zoom, m[3] * zoom, m[4] * zoom, m[5] * zoom)
            draws.append(('region', m, patch))

    xs, ys = [], []
    for d in draws:
        if d[0] == 'region':
            m = d[1]
            w, h = d[2].size
            for px, py in ((0, 0), (w, 0), (0, h), (w, h)):
                p = apply(m, px, py)
                xs.append(p[0]); ys.append(p[1])
        else:
            for p in d[1]:
                xs.append(p[0]); ys.append(p[1])
    minx, maxx, miny, maxy = min(xs), max(xs), min(ys), max(ys)
    pad = 40
    W, H = int(maxx - minx + pad * 2), int(maxy - miny + pad * 2)
    canvas = Image.new('RGBA', (W, H), (24, 24, 28, 255))
    ox, oy = -minx + pad, -miny + pad

    for d in draws:
        if d[0] == 'region':
            m, patch = d[1], d[2]
            a, b, c, dd, tx, ty = m
            det = a * dd - b * c
            if abs(det) < 1e-6:
                continue
            e, f = tx + ox, ty + oy
            inv = (dd / det, -c / det, -(dd / det * e - c / det * f),
                   -b / det, a / det, -(-b / det * e + a / det * f))
            warped = patch.transform((W, H), Image.Transform.AFFINE, inv, resample=Image.Resampling.BICUBIC)
            canvas.alpha_composite(warped)
        else:
            world, uvs, tris, patch = d[1], d[2], d[3], d[4]
            pw, ph = patch.size
            for k in range(0, len(tris), 3):
                i0, i1, i2 = tris[k], tris[k + 1], tris[k + 2]
                p0 = (world[i0][0] + ox, world[i0][1] + oy)
                p1 = (world[i1][0] + ox, world[i1][1] + oy)
                p2 = (world[i2][0] + ox, world[i2][1] + oy)
                t0 = (uvs[i0 * 2] * pw, uvs[i0 * 2 + 1] * ph)
                t1 = (uvs[i1 * 2] * pw, uvs[i1 * 2 + 1] * ph)
                t2 = (uvs[i2 * 2] * pw, uvs[i2 * 2 + 1] * ph)
                # solve affine mapping dest triangle -> src uv triangle
                denom = (p0[0] - p2[0]) * (p1[1] - p2[1]) - (p1[0] - p2[0]) * (p0[1] - p2[1])
                if abs(denom) < 1e-6:
                    continue
                a = ((t0[0] - t2[0]) * (p1[1] - p2[1]) - (t1[0] - t2[0]) * (p0[1] - p2[1])) / denom
                c = ((t1[0] - t2[0]) * (p0[0] - p2[0]) - (t0[0] - t2[0]) * (p1[0] - p2[0])) / denom
                b = ((t0[1] - t2[1]) * (p1[1] - p2[1]) - (t1[1] - t2[1]) * (p0[1] - p2[1])) / denom
                dd = ((t1[1] - t2[1]) * (p0[0] - p2[0]) - (t0[1] - t2[1]) * (p1[0] - p2[0])) / denom
                e = t2[0] - a * p2[0] - c * p2[1]
                f = t2[1] - b * p2[0] - dd * p2[1]
                # PIL AFFINE 6 元组为 (A,B,C,D,E,F)：src_x=A*x+B*y+C, src_y=D*x+E*y+F
                warped = patch.transform((W, H), Image.Transform.AFFINE, (a, c, e, b, dd, f),
                                         resample=Image.Resampling.BICUBIC)
                mask = Image.new('L', (W, H), 0)
                ImageDraw.Draw(mask).polygon([p0, p1, p2], fill=255)
                warped.putalpha(Image.composite(warped.getchannel('A'), Image.new('L', (W, H), 0), mask))
                canvas.alpha_composite(warped)
    canvas.convert('RGB').save(out_path)
    print(hid, 'setup draws=', len(draws), 'bbox=', tuple(round(v, 1) for v in (minx, miny, maxx, maxy)),
          'size=', (round(maxx - minx, 1), round(maxy - miny, 1)), 'saved', out_path)


if __name__ == '__main__':
    render(sys.argv[1], sys.argv[2], float(sys.argv[3]) if len(sys.argv) > 3 else 1.0)
