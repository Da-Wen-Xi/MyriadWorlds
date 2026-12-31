/**
 * 有头模式获取 MCP 链接并保持编辑器会话（headless 下编辑器卡 loading 90%）。
 * 用法: node tools/lb_get_link_headed.js <workId> <outFile> [keepMs]
 * 流程: 打开编辑器 → 点「连接服务器」→ 点「重新生成专属链接」→ 捕获 POST /api/mcp-tokens
 *       → 写 out_File → 同步 ~/.workbuddy/mcp.json → 保持窗口 N ms
 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const { chromium } = require('/Users/mac/node_modules/playwright');

const workId = process.argv[2] || 'FFQnYQjD';
const outFile = process.argv[3] || '/tmp/lb_new_mcp_link.txt';
const keepMs = parseInt(process.argv[4] || '7200000', 10);
const tok = fs.readFileSync('/tmp/lb_token.txt', 'utf8').trim();

(async () => {
  const browser = await chromium.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: false,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--window-size=1500,950']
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
  await connectBtn.waitFor({ timeout: 180000 });
  console.log('[OK] 编辑器已加载，MCP 面板就绪');
  await connectBtn.click();
  await page.getByRole('button', { name: /断\s*开/ }).waitFor({ timeout: 30000 });
  console.log('[OK] 编辑器已连接 MCP 网关');
  await page.getByRole('button', { name: '重新生成专属链接' }).click();
  for (let i = 0; i < 60 && !createdToken; i++) await page.waitForTimeout(500);
  if (!createdToken) throw new Error('未捕获到 /api/mcp-tokens 返回的专属令牌');
  const url = `https://www.loongbones.com/t/${createdToken}/mcp`;
  fs.writeFileSync(outFile, url);
  console.log('[LINK]', url);

  // 同步 ~/.workbuddy/mcp.json
  try {
    const cfgPath = path.join(os.homedir(), '.workbuddy/mcp.json');
    const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    if (cfg.mcpServers && cfg.mcpServers.loongbones) {
      cfg.mcpServers.loongbones.url = url;
      fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2));
      console.log('[SYNC] mcp.json updated');
    }
  } catch (e) { console.log('[SYNC-ERR]', e.message); }

  // 校验绑定
  const h = { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + createdToken };
  for (let i = 0; i < 10; i++) {
    try {
      const resp = await fetch(url, { method: 'POST', headers: h,
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call',
          params: { name: 'list_open_editors', arguments: {} } }) }).then(r => r.text());
      if (resp.includes(workId)) { console.log('[BOUND]', workId); break; }
      console.log('[WAIT]', resp.slice(0, 200));
    } catch (e) { console.log('[ERR]', e.message); }
    await new Promise(r => setTimeout(r, 2000));
  }

  console.log('[KEEP] 保持编辑器窗口与 WS 会话', keepMs, 'ms');
  await page.waitForTimeout(keepMs);
  await browser.close();
  console.log('[DONE]');
})().catch(e => { console.error('[FATAL]', e.message); process.exit(1); });
