#!/usr/bin/env python3
"""
美术资源外置管线（主包零美术，避免撞 4MB 上限 / Error 80051）。

微信小游戏主包硬限制 4MB，Cocos 引擎已占约 3.0MB。因此所有美术资源一律
不走主包：按本工具打包后直传云存储 `heroes/<hero_id>/`，运行时按需下载到
wx.env.USER_DATA_PATH 并缓存。新增任意套数，主包字节数都不变。

用法：
  # 1. 打包一套立绘（输入：龙骨导出的骨架 JSON + 去旋转 Spine 图集三件套）
  python3 tools/hero_cloud_pipeline.py pack <ske.json> <atlas> <png> <hero_id>

  # 2. 上传到云存储并校验公网可达（自动更新 manifest）
  python3 tools/hero_cloud_pipeline.py upload <hero_id>
  python3 tools/hero_cloud_pipeline.py upload-all

  # 3. 仅刷新本地资源清单
  python3 tools/hero_cloud_pipeline.py manifest

输出目录结构：
  tools/hero_packs/<hero_id>/ske.json
  tools/hero_packs/<hero_id>/tex.json
  tools/hero_packs/<hero_id>/tex.png      # 256 色量化 + 裁空行，通常 < 250KB
"""
import json
import os
import subprocess
import sys
import urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_dragonbones_hero_assets as B

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PACKS = os.path.join(ROOT, 'tools', 'hero_packs')
MANIFEST = os.path.join(PACKS, 'manifest.json')


def pack(ske_path, atlas_path, png_path, hero_id):
    out_dir = os.path.join(PACKS, hero_id)
    os.makedirs(out_dir, exist_ok=True)
    ske = json.load(open(ske_path, 'r', encoding='utf-8'))
    regions = B.parse_atlas(atlas_path)
    src_img = B.Image.open(png_path).convert('RGBA')
    atlas_img, sub_textures = B.build_atlas(regions, src_img)

    ske['name'] = f'{hero_id}_ske'
    armature = ske['armature'][0]
    armature['name'] = hero_id
    for a in armature.get('animation', []):
        a.pop('ik', None)
        a.pop('ffd', None)
    tex = {
        'name': f'{hero_id}_tex',
        'imagePath': 'tex.png',
        'width': atlas_img.width,
        'height': atlas_img.height,
        'scale': 1,
        'SubTexture': sub_textures,
    }
    with open(os.path.join(out_dir, 'ske.json'), 'w', encoding='utf-8') as f:
        json.dump(ske, f, ensure_ascii=False, separators=(',', ':'))
    with open(os.path.join(out_dir, 'tex.json'), 'w', encoding='utf-8') as f:
        json.dump(tex, f, ensure_ascii=False, separators=(',', ':'))
    atlas_img.quantize(colors=256, method=B.Image.Quantize.FASTOCTREE).save(
        os.path.join(out_dir, 'tex.png'), 'PNG', optimize=True, compress_level=9
    )
    sizes = {n: os.path.getsize(os.path.join(out_dir, n)) for n in ('ske.json', 'tex.json', 'tex.png')}
    print(f'PACK {hero_id}: ' + ', '.join(f'{k}={v/1024:.1f}KB' for k, v in sizes.items()))
    print(f'  total {sum(sizes.values())/1024:.1f}KB -> cloud://heroes/{hero_id}/')
    return sizes


def manifest():
    os.makedirs(PACKS, exist_ok=True)
    data = json.load(open(MANIFEST, 'r', encoding='utf-8')) if os.path.exists(MANIFEST) else {'heroes': {}}
    for hero_id in sorted(os.listdir(PACKS)):
        d = os.path.join(PACKS, hero_id)
        if not os.path.isdir(d):
            continue
        files = {n: os.path.getsize(os.path.join(d, n)) for n in ('ske.json', 'tex.json', 'tex.png')
                 if os.path.isfile(os.path.join(d, n))}
        if len(files) == 3:
            data['heroes'][hero_id] = {
                'cloudPrefix': f'heroes/{hero_id}/',
                'files': sorted(files.keys()),
                'bytes': sum(files.values()),
            }
    with open(MANIFEST, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    print('MANIFEST', MANIFEST, 'heroes=', len(data['heroes']))


def cloud_config():
    cfg_path = os.path.join(ROOT, 'tools', 'hero_cloud_config.json')
    return json.load(open(cfg_path, 'r', encoding='utf-8'))


def upload(hero_id):
    d = os.path.join(PACKS, hero_id)
    if not os.path.isdir(d):
        raise SystemExit(f'资源包不存在：{d}')
    cfg = cloud_config()
    env, bucket = cfg['env'], cfg['bucket']
    base = cfg['publicBaseUrl'].replace('wanjie_hero', hero_id)
    for name in ('ske.json', 'tex.json', 'tex.png'):
        local = os.path.join(d, name)
        if not os.path.isfile(local):
            raise SystemExit(f'缺少文件：{local}')
        key = f'heroes/{hero_id}/{name}'
        cmd = ['tcb', 'storage', 'objects', 'upload', local, key,
               '-b', bucket, '-e', env, '--upsert', '--json']
        r = subprocess.run(cmd, capture_output=True, text=True)
        if r.returncode != 0:
            raise SystemExit(f'上传失败 {key}: {r.stdout[-400:]} {r.stderr[-400:]}')
        expected = os.path.getsize(local)
        with urllib.request.urlopen(base + name, timeout=15) as resp:
            actual = len(resp.read())
            status = resp.status
        if status != 200 or actual != expected:
            raise SystemExit(f'校验失败 {key}: HTTP {status}, {actual} != {expected}')
        print(f'UPLOAD {key}: {expected/1024:.1f}KB  HTTP {status} OK')
    # 首屏保底角色同时随代码包下发（assets/hero/），保持与云上三件套同版本
    if hero_id in cfg.get('bundleHeroes', []):
        bundle = os.path.join(ROOT, cfg.get('bundleDir', 'assets/hero/').strip('/'))
        os.makedirs(bundle, exist_ok=True)
        for name in ('ske.json', 'tex.json', 'tex.png'):
            import shutil
            shutil.copyfile(os.path.join(d, name), os.path.join(bundle, name))
        print(f'BUNDLE SYNC {bundle}: 3 files')
    manifest()
    chk = subprocess.run(['node', os.path.join(ROOT, 'tools', 'check_package_size.js')],
                         capture_output=True, text=True)
    print(chk.stdout.strip())
    if chk.returncode != 0:
        raise SystemExit('主包体积门控未通过')


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(2)
    cmd = sys.argv[1]
    if cmd == 'pack' and len(sys.argv) == 6:
        pack(*sys.argv[2:6])
        manifest()
    elif cmd == 'manifest':
        manifest()
    elif cmd == 'upload' and len(sys.argv) == 3:
        upload(sys.argv[2])
    elif cmd == 'upload-all':
        data = json.load(open(MANIFEST, 'r', encoding='utf-8')) if os.path.exists(MANIFEST) else {}
        for hero_id in sorted(data.get('heroes', {}).keys()):
            upload(hero_id)
    else:
        print(__doc__)
        sys.exit(2)


if __name__ == '__main__':
    main()
