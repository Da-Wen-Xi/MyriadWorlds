#!/usr/bin/env python3
"""
接收模拟器引导上传回执，自动完成云端模式收尾：
1. 从真实 fileID 推导 heroes/ 目录前缀写入 tools/hero_cloud_config.json
2. 删除临时 cloud_bootstrap.js
3. 重跑 patch_wechat_build_assets.js + import_cocos_to_game.js 恢复纯代码主包

用法：python3 tools/cloud_upload_receiver.py  （监听 127.0.0.1:18768，收到回执后自动退出）
"""
import json
import os
import subprocess
import sys
import threading
from http.server import BaseHTTPRequestHandler, HTTPServer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CFG = os.path.join(ROOT, 'tools', 'hero_cloud_config.json')
BOOT = os.path.join(ROOT, 'cloud_bootstrap.js')


def finish(ids):
    if not ids:
        return 'NO IDS'
    prefix = ids[0].split('/heroes/')[0] + '/heroes/'
    cfg = json.load(open(CFG, 'r', encoding='utf-8'))
    cfg['mode'] = 'cloud'
    cfg['fileIdPrefix'] = prefix
    with open(CFG, 'w', encoding='utf-8') as f:
        json.dump(cfg, f, ensure_ascii=False, indent=2)
    if os.path.exists(BOOT):
        os.remove(BOOT)
    for script in ('patch_wechat_build_assets.js', 'import_cocos_to_game.js'):
        subprocess.run(['node', os.path.join(ROOT, 'tools', script)], cwd=ROOT, check=True)
    return prefix


class Handler(BaseHTTPRequestHandler):
    def do_POST(self):
        try:
            n = int(self.headers.get('Content-Length', 0))
            data = json.loads(self.rfile.read(n).decode('utf-8'))
            ids = data.get('ids') or []
            prefix = finish(ids)
            msg = 'OK ' + prefix
            print(msg, flush=True)
            self.send_response(200)
            self.end_headers()
            self.wfile.write(msg.encode('utf-8'))
        except Exception as e:
            print('ERROR', e, flush=True)
            self.send_response(500)
            self.end_headers()
            self.wfile.write(str(e).encode('utf-8'))
        threading.Timer(0.5, lambda: threading.Thread(target=server.shutdown, daemon=True).start()).start()

    def log_message(self, *args):
        pass


if __name__ == '__main__':
    server = HTTPServer(('127.0.0.1', 18768), Handler)
    threading.Timer(600, lambda: threading.Thread(target=server.shutdown, daemon=True).start()).start()
    print('RECEIVER READY 127.0.0.1:18768', flush=True)
    server.serve_forever()
