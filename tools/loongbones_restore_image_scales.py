#!/usr/bin/env python3
"""导入 Spine 后按 image_scales.json 还原被龙骨 import_spine 丢弃的 32 个图片附件缩放。

经验（2026-12-29/30）：MCP 每批 5 个写调用稳定，12 个并发会断连；
偶发 502 需重试，且须分批及时 save_project 以免重连回滚。

用法：
  python3 tools/loongbones_restore_image_scales.py \
      --scales tools/spine_import/hero_050602/image_scales.json \
      --armature 1003_黑金龙角剑修
"""
import argparse
import json
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import loongbones_mcp as L


def init_retry(tries=5):
    for i in range(tries):
        try:
            L.init()
            return True
        except Exception as e:
            print('[INIT RETRY]', i + 1, str(e)[:120], flush=True)
            time.sleep(1.0 + i * 0.8)
    return False


def call_retry(name, args, tries=4, timeout=180):
    last = None
    for i in range(tries):
        try:
            r = L.call(name, args, timeout=timeout)
            if (r.get('meta') or {}).get('status') == 'ok':
                return r
            last = r
        except Exception as e:
            last = {'error': str(e)}
        time.sleep(1.0 + i * 0.8)
        # 网关偶发 502 会丢 session，重连一次
        try:
            L.init()
        except Exception:
            pass
    return last


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--scales', default='tools/spine_import/hero_050602/image_scales.json')
    ap.add_argument('--armature', default=None)
    ap.add_argument('--batch', type=int, default=5)
    ap.add_argument('--no-save', action='store_true')
    args = ap.parse_args()

    if not init_retry():
        raise RuntimeError('MCP 网关重试后仍不可用')
    snap = call_retry('get_project_snapshot', {'include': [], 'detail': 'summary'}).get('data', {})
    cur = snap.get('current') or {}
    arm = args.armature or cur.get('armature')
    print('[TARGET] work=%s armature=%s' % ((snap.get('work') or {}).get('name'), arm))

    items = json.load(open(args.scales, encoding='utf-8'))
    if arm:
        sd = call_retry('get_slots_detail', {}).get('data', {})
        slots = sd.get('slots') or []
        names = {s.get('name') for s in slots} if isinstance(slots, list) else set(slots.keys())
        missing = [x['slot'] for x in items if x['slot'] not in names]
        if missing:
            print('[WARN] slot 不存在，跳过:', missing)
        items = [x for x in items if x['slot'] in names] if names else items

    ok = 0
    for i in range(0, len(items), args.batch):
        batch = items[i:i + args.batch]
        for x in batch:
            r = call_retry('update_slot_transform', {
                'slot': x['slot'], 'scaleX': x['sx'], 'scaleY': x['sy']
            })
            status = (r.get('meta') or {}).get('status')
            if status == 'ok':
                ok += 1
            else:
                print('[FAIL]', x['slot'], json.dumps(r, ensure_ascii=False)[:300])
        print('[BATCH] %d-%d ok=%d/%d' % (i + 1, i + len(batch), ok, len(items)), flush=True)
        time.sleep(0.5)
        if not args.no_save and (i + args.batch) % 10 == 0:
            s = call_retry('save_project', {})
            print('[SAVE]', json.dumps(s.get('data') or s, ensure_ascii=False)[:160], flush=True)

    if not args.no_save:
        s = call_retry('save_project', {})
        print('[SAVE FINAL]', json.dumps(s.get('data') or s, ensure_ascii=False)[:200])
    print('[DONE] restored %d/%d' % (ok, len(items)))
    if ok != len(items):
        sys.exit(1)


if __name__ == '__main__':
    main()
