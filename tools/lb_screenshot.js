/**
 * 连接编辑器并截取指定动画帧画面。
 * 用法: node tools/lb_screenshot.js <workId> <animation> <frame0time> <outPng>
 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const { chromium } = require('/Users/mac/node_modules/playwright');

const workId = process.argv[2] || 'FFQnYQjD';
const animName = process.argv[3] || 'front_idle';
const animTime = parseFloat(process.argv[4] || '0');
const outPng = process.argv[5] || '/tmp/lb_shot.png';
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
  const browser = await chromium.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: false, args: ['--no-sandbox', '--disable-dev-shm-usage', '--window-size=1500,950']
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

  let loaded = false;
  for (let attempt = 1; attempt <= 3 && !loaded; attempt++) {
    try {
      await page.goto(`https://www.loongbones.com/editor/?workId=${workId}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    } catch (e) {}
    loaded = await waitForEditor(page, 90000);
    if (!loaded && attempt < 3) { try { await page.reload({ waitUntil: 'domcontentloaded' }); } catch (e) {} }
  }
  if (!loaded) throw new Error('编辑器加载超时');
  console.log('[OK] 编辑器已加载');
  await sleep(1500);
  if (!(await clickByText(page, 'MCP', 20000))) throw new Error('点击 MCP 标签失败');
  await sleep(1500);
  if (!(await clickByText(page, '连接服务器', 30000))) throw new Error('点击 连接服务器 失败');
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

  await sleep(2000);
  let sessionId = null;
  async function mcpCall(id, name, args) {
    const headers = { 'Content-Type': 'application/json', 'Accept': 'application/json, text/event-stream' };
    if (sessionId) headers['Mcp-Session-Id'] = sessionId;
    const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify({ jsonrpc: '2.0', id, method: 'tools/call', params: { name, arguments: args } }) });
    const raw = await res.text();
    let line = raw;
    if (raw.includes('data:')) {
      for (const l of raw.split('\n')) if (l.startsWith('data:')) { line = l.slice(5).trim(); break; }
    }
    const d = JSON.parse(line);
    const c = (d.result && d.result.content) || [];
    let text = c.map(x => x.text || '').join('\n');
    const img = c.find(x => x.type === 'image' && x.data);
    return { text, img, meta: d };
  }

  const init = await fetch(url, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json, text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'shot', version: '1.0' } } })
  });
  sessionId = init.headers.get('mcp-session-id');
  console.log('[INIT]', init.status, 'SID=', sessionId);

  const sel = await mcpCall(2, 'select_animation', { name: animName });
  console.log('[SEL]', sel.text.slice(0, 200));
  const cf = await mcpCall(3, 'set_current_frame', { frame: Math.round(animTime * 30) });
  console.log('[FRAME]', cf.text.slice(0, 200));
  await sleep(1500);
  const shot = await mcpCall(4, 'get_screenshot', {});
  let b64 = shot.img && shot.img.data;
  if (!b64) {
    try {
      const j = JSON.parse(shot.text);
      const uri = (j.data && j.data.image) || '';
      if (uri.startsWith('data:image')) b64 = uri.split(',', 2)[1];
    } catch (e) {}
  }
  if (b64) {
    fs.writeFileSync(outPng, Buffer.from(b64, 'base64'));
    console.log('[SHOT]', outPng, fs.statSync(outPng).size, 'bytes');
  } else {
    console.log('[SHOT-TEXT]', shot.text.slice(0, 400));
  }
  await browser.close();
  console.log('[DONE]');
})().catch(e => { console.error('[FATAL]', e.message); process.exit(1); });
