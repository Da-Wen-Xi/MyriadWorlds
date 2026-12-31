/**
 * 一次性导出龙骨三件套（Spine Json 3.8.80），带 Playwright 下载捕获。
 * 用法: node tools/lb_export_spine.js <workId>
 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const { chromium } = require('/Users/mac/node_modules/playwright');

const workId = process.argv[2] || 'FFQnYQjD';
const outDir = '/Users/mac/Desktop/MyriadWorlds/tools/spine_import/jinfa_4dir_export';
const tok = fs.readFileSync('/tmp/lb_token.txt', 'utf8').trim();

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function waitForEditor(page, timeoutMs) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    const has = await page.evaluate(() => {
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = w.nextNode())) {
        const t = n.textContent;
        if (t && (t.indexOf('MCP') >= 0 || t.indexOf('连接服务器') >= 0)) return true;
      }
      return false;
    }).catch(() => false);
    if (has) return true;
    await sleep(3000);
  }
  return false;
}

async function clickByText(page, text, timeoutMs) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    const ok = await page.evaluate((txt) => {
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = w.nextNode())) {
        if (n.textContent.trim() === txt) {
          let e = n.parentElement;
          while (e && e !== document.body) {
            const r = e.getBoundingClientRect();
            if (r.width > 0 && r.height > 0) {
              e.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, view: window }));
              e.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true, view: window }));
              e.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
              return true;
            }
            e = e.parentElement;
          }
        }
      }
      return false;
    }, text).catch(() => false);
    if (ok) return true;
    await sleep(2000);
  }
  return false;
}

(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: false, args: ['--no-sandbox', '--disable-dev-shm-usage', '--window-size=1500,950']
  });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  await ctx.addInitScript((t) => { try { localStorage.setItem('token', t); } catch (e) {} }, tok);
  const page = await ctx.newPage();

  const downloads = [];
  page.on('download', async d => {
    const f = path.join(outDir, d.suggestedFilename());
    try { await d.saveAs(f); downloads.push(f); console.log('[DL]', d.suggestedFilename()); }
    catch (e) { console.log('[DL-ERR]', d.suggestedFilename(), e.message); }
  });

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

  let loaded = false;
  for (let attempt = 1; attempt <= 3 && !loaded; attempt++) {
    console.log('[LOAD] attempt', attempt);
    try {
      await page.goto(`https://www.loongbones.com/editor/?workId=${workId}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    } catch (e) { console.log('[LOAD-ERR]', e.message); }
    loaded = await waitForEditor(page, 90000);
    if (!loaded && attempt < 3) { try { await page.reload({ waitUntil: 'domcontentloaded' }); } catch (e) {} }
  }
  if (!loaded) throw new Error('编辑器加载超时（3 次）');
  console.log('[OK] 编辑器已加载');
  await sleep(1500);

  if (!(await clickByText(page, 'MCP', 20000))) throw new Error('点击 MCP 标签失败');
  await sleep(1500);
  if (!(await clickByText(page, '连接服务器', 30000))) throw new Error('点击 连接服务器 失败');
  console.log('[OK] 已连接服务器');
  await sleep(3000);
  if (!(await clickByText(page, '重新生成专属链接', 30000))) throw new Error('点击 重新生成专属链接 失败');
  for (let i = 0; i < 40 && !createdToken; i++) await sleep(500);
  if (!createdToken) throw new Error('未捕获到专属令牌');
  const url = `https://www.loongbones.com/t/${createdToken}/mcp`;
  console.log('[LINK]', url);
  const cfgPath = path.join(os.homedir(), '.workbuddy/mcp.json');
  const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  if (cfg.mcpServers && cfg.mcpServers.loongbones) cfg.mcpServers.loongbones.url = url;
  fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2));
  console.log('[OK] mcp.json 已更新');

  await sleep(2000);

  // 通过 HTTP 调 export_project（Spine Json 3.8.80）
  let sessionId = null;
  async function mcpCall(id, name, args) {
    const headers = { 'Content-Type': 'application/json', 'Accept': 'application/json, text/event-stream' };
    if (sessionId) headers['Mcp-Session-Id'] = sessionId;
    const res = await fetch(url, {
      method: 'POST', headers,
      body: JSON.stringify({ jsonrpc: '2.0', id, method: 'tools/call', params: { name, arguments: args } })
    });
    const raw = await res.text();
    let line = raw;
    if (raw.includes('data:')) {
      for (const l of raw.split('\n')) if (l.startsWith('data:')) { line = l.slice(5).trim(); break; }
    }
    return JSON.parse(line);
  }

  const init = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json, text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'exporter', version: '1.0' } } })
  });
  sessionId = init.headers.get('mcp-session-id');
  console.log('[INIT]', init.status, 'SID=', sessionId);

  console.log('[EXPORT] Spine Json 3.8.80 ...');
  const r1 = await mcpCall(2, 'export_project', { type: 'data', dataType: 'Spine Json', dataVersion: '3.8.80', exportName: 'jinfa_4dir', saveMode: 'download' });
  console.log('[EXPORT-R1]', JSON.stringify(r1).slice(0, 400));

  // 等下载落地
  for (let i = 0; i < 30 && downloads.length === 0; i++) await sleep(1000);
  await sleep(3000);

  console.log('[FILES]', JSON.stringify(fs.readdirSync(outDir)));
  await browser.close();
  console.log('[DONE]');
})().catch(e => { console.error('[FATAL]', e.message); process.exit(1); });
