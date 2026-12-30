#!/usr/bin/env node
/**
 * 自动获取 LoongBones 指定作品的专属 MCP 链接。
 * 用法：node tools/loongbones_get_mcp_link.js <workId> [outFile] [--keep-ms=180000]
 * 原理：用无头 Chrome + 网页登录态打开作品编辑器，自动点击「连接服务器」，
 * 拦截 POST /api/mcp-tokens 响应拿到专属链接，并轮询 MCP 确认绑定该作品。
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('/Users/mac/node_modules/playwright');

const workId = process.argv[2] || '10AgHRo2';
const outFile = process.argv[3] || '/tmp/lb_new_mcp_link.txt';
const keepArg = process.argv.find(a => a.startsWith('--keep-ms='));
const keepMs = keepArg ? Number(keepArg.split('=')[1]) : 180000;

function readWebToken() {
  if (fs.existsSync('/tmp/lb_token.txt')) {
    const t = fs.readFileSync('/tmp/lb_token.txt', 'utf8').trim();
    if (t) return t;
  }
  const glob = require('child_process').execSync(
    `python3 - <<'EOF'
import glob, re
for p in glob.glob('/Users/mac/Library/Application Support/Google/Chrome/*/Local Storage/leveldb/*'):
    try: b = open(p, 'rb').read()
    except: continue
    m = re.search(rb'_https://www\\.loongbones\\.com\\x00\\x01token\\x01.{0,16}(eyJ[A-Za-z0-9_\\-\\.]+)', b)
    if m:
        print(m.group(1).decode()); break
EOF`, { encoding: 'utf8' }).trim();
  if (!glob) throw new Error('未找到龙骨网页登录态 token');
  fs.writeFileSync('/tmp/lb_token.txt', glob);
  return glob;
}

async function mcpListEditors(url) {
  const h = { 'Content-Type': 'application/json', 'Accept': 'application/json, text/event-stream' };
  const init = await fetch(url, {
    method: 'POST', headers: h,
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize',
      params: { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'lb-link-probe', version: '1.0' } } })
  });
  const sid = init.headers.get('mcp-session-id');
  if (sid) h['mcp-session-id'] = sid;
  await init.text();
  await fetch(url, { method: 'POST', headers: h,
    body: JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) });
  const r = await fetch(url, { method: 'POST', headers: h,
    body: JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/call',
      params: { name: 'list_open_editors', arguments: {} } }) });
  return await r.text();
}

(async () => {
  const tok = readWebToken();
  const browser = await chromium.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage']
  });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript((t) => { try { localStorage.setItem('token', t); } catch (e) {} }, tok);
  const page = await ctx.newPage();

  let createdToken = null;
  page.on('response', async r => {
    if (r.url().includes('/api/mcp-tokens') && r.request().method() === 'POST') {
      try {
        const d = await r.json();
        const t = d && (d.token || (d.data && d.data.token));
        if (t) createdToken = t;
      } catch (e) {}
    }
  });

  await page.goto(`https://www.loongbones.com/editor/?workId=${workId}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  const connectBtn = page.getByRole('button', { name: '连接服务器' });
  await connectBtn.waitFor({ timeout: 90000 });
  console.log('[OK] 编辑器已加载，MCP 面板就绪');
  // 第一步：连接网关（WS 注册当前作品 tab）
  await connectBtn.click();
  await page.getByRole('button', { name: /断\s*开/ }).waitFor({ timeout: 30000 });
  console.log('[OK] 编辑器已连接 MCP 网关');
  // 第二步：生成专属链接（撤销旧令牌并签发新令牌）
  await page.getByRole('button', { name: '重新生成专属链接' }).click();

  for (let i = 0; i < 40 && !createdToken; i++) await page.waitForTimeout(500);
  if (!createdToken) throw new Error('未捕获到 /api/mcp-tokens 返回的专属令牌');

  const link = `https://www.loongbones.com/t/${createdToken}/mcp`;
  fs.writeFileSync(outFile, link);
  console.log('[LINK]', link);
  console.log('[OUT]', outFile);
  // 新令牌会撤销旧令牌，必须同步更新 mcp.json，否则 tools/loongbones_mcp.py 会 401
  const cfgPath = path.join(process.env.HOME, '.workbuddy', 'mcp.json');
  if (fs.existsSync(cfgPath)) {
    const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    if (cfg.mcpServers && cfg.mcpServers.loongbones) {
      cfg.mcpServers.loongbones.url = link;
      fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + '\n');
      console.log('[MCP-JSON] 已同步', cfgPath);
    }
  }

  // 轮询确认 MCP 网关已把目标作品注册到该令牌
  for (let i = 0; i < 10; i++) {
    await page.waitForTimeout(600);
    const resp = await mcpListEditors(link);
    if (resp.includes(workId)) {
      console.log('[BOUND]', workId, resp.slice(0, 600));
      break;
    }
    if (i === 9) console.log('[WARN] 尚未绑定到目标作品：', resp.slice(0, 600));
  }

  if (keepMs > 0) {
    console.log(`[KEEP] 保持编辑器会话 ${keepMs}ms 以维持 WS 连接（Ctrl+C 可提前结束）`);
    await new Promise(r => setTimeout(r, keepMs));
  }
  await browser.close();
})().catch(e => { console.error('[ERR]', e.message); process.exit(1); });
