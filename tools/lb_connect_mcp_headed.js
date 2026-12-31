/**
 * 有头模式连接 MCP 网关（稳健版：轮询等待编辑器加载完成，兼容 div 型 UI）。
 * 用法: node tools/lb_connect_mcp_headed.js <workId> <outFile> [keepMs]
 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const { chromium } = require('/Users/mac/node_modules/playwright');

const workId = process.argv[2] || 'FFQnYQjD';
const outFile = process.argv[3] || '/tmp/lb_new_mcp_link.txt';
const keepMs = parseInt(process.argv[4] || '7200000', 10);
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
              const ev = new MouseEvent('mousedown', { bubbles: true, cancelable: true, view: window });
              e.dispatchEvent(ev);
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

  // 加载重试（最多 3 次）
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
  console.log('[OK] 编辑器已加载，MCP 面板可见');

  // MCP 面板默认收起：先点右栏「MCP」标签展开
  if (!(await clickByText(page, 'MCP', 20000))) throw new Error('点击 MCP 标签失败');
  console.log('[OK] 已展开 MCP 面板');
  await sleep(1500);

  if (!(await clickByText(page, '连接服务器', 30000))) throw new Error('点击 连接服务器 失败');
  console.log('[OK] 已点击 连接服务器');
  await sleep(3000);

  if (!(await clickByText(page, '重新生成专属链接', 30000))) throw new Error('点击 重新生成专属链接 失败');
  console.log('[OK] 已点击 重新生成专属链接');

  for (let i = 0; i < 40 && !createdToken; i++) await sleep(500);
  if (!createdToken) throw new Error('未捕获到专属令牌');
  const url = `https://www.loongbones.com/t/${createdToken}/mcp`;
  fs.writeFileSync(outFile, url);
  console.log('[LINK]', url);

  try {
    const cfgPath = path.join(os.homedir(), '.workbuddy/mcp.json');
    const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    if (cfg.mcpServers && cfg.mcpServers.loongbones) {
      cfg.mcpServers.loongbones.url = url;
      fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2));
      console.log('[SYNC] mcp.json updated');
    }
  } catch (e) { console.log('[SYNC-ERR]', e.message); }

  console.log('[KEEP] 保持会话', keepMs, 'ms');
  await page.waitForTimeout(keepMs);
  await browser.close();
  console.log('[DONE]');
})().catch(e => { console.error('[FATAL]', e.message); process.exit(1); });
