#!/usr/bin/env python3
"""LoongBones streamable-HTTP MCP 客户端（供导入/导出脚本复用）。"""
import json
import os
import sys
import urllib.request


def _default_url():
    cfg = os.path.expanduser('~/.workbuddy/mcp.json')
    try:
        return json.load(open(cfg, encoding='utf-8'))['mcpServers']['loongbones']['url']
    except Exception:
        return 'https://www.loongbones.com/t/lbm_s4PgD1eY7ERl2Ly8I1r4SR8up6H0HKPnsxYstYr4r0s/mcp'


URL = _default_url()
SID = None


def post(payload, timeout=180):
    global SID
    headers = {'Content-Type': 'application/json', 'Accept': 'application/json, text/event-stream'}
    if SID:
        headers['mcp-session-id'] = SID
    req = urllib.request.Request(URL, data=json.dumps(payload).encode('utf-8'), headers=headers, method='POST')
    with urllib.request.urlopen(req, timeout=timeout) as r:
        SID = r.headers.get('mcp-session-id') or SID
        body = r.read().decode('utf-8')
        return json.loads(body) if body.strip() else {}


def init():
    global SID
    SID = None
    post({'jsonrpc': '2.0', 'id': 1, 'method': 'initialize',
          'params': {'protocolVersion': '2025-03-26', 'capabilities': {},
                     'clientInfo': {'name': 'wanjie-import', 'version': '1.0'}}})
    post({'jsonrpc': '2.0', 'method': 'notifications/initialized'})


def call(name, args=None, timeout=180):
    r = post({'jsonrpc': '2.0', 'id': 9, 'method': 'tools/call',
              'params': {'name': name, 'arguments': args or {}}}, timeout=timeout)
    res = r.get('result', {})
    txt = ''.join(c.get('text', '') for c in res.get('content', []) if c.get('type') == 'text')
    try:
        return json.loads(txt)
    except Exception:
        return {'raw': txt, 'isError': res.get('isError', False)}


if __name__ == '__main__':
    init()
    tool = sys.argv[1]
    args = json.loads(sys.argv[2]) if len(sys.argv) > 2 else {}
    print(json.dumps(call(tool, args), ensure_ascii=False, indent=2))
