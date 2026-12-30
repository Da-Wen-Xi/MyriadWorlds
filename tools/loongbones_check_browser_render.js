#!/usr/bin/env node
/**
 * 用真实登录态打开 LoongBones 作品页，核对浏览器实际加载的内容版本并截图留证。
 * 用法：node tools/loongbones_check_browser_render.js <workId> <outPng>
 */
const fs = require('fs');
const { chromium } = require('/Users/mac/node_modules/playwright');

const workId = process.argv[2] || '10AgHRo2';
const outPng = process.argv[3] || 'tools/verify_10AgHRo2_browser.png';

function readWebToken() {
  const p = '/tmp/lb_token.txt';
  if (fs.existsSync(p)) {
    const t = fs.readFileSync(p, 'utf8').trim();
    if (t) return t;
  }
  const out = require('child_process').execSync(
    `python3 - <<'EOF'
import glob, re
for p in glob.glob('/Users/mac/Library/Application Support/Google/Chrome/*/Local Storage/leveldb/*'):
    try: b = open(p, 'rb').read()
    except: continue
    m = re.search(rb'_https://www\\.loongbones\\.com\\x00\\x01token\\x01.{0,16}(eyJ[A-Za-z0-9_\\-\\.]+)', b)
    if m:
        print(m.group(1).decode()); break
EOF`, { encoding: 'utf8' }).trim();
  if (!out) throw new Error('未找到龙骨网页登录态 token');
  fs.writeFileSync(p, out);
  return out;
}

(async () => {
  const tok = readWebToken();
  const browser = await chromium.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage']
  });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await ctx.addInitScript((t) => { try { localStorage.setItem('token', t); } catch (e) {} }, tok);
  const page = await ctx.newPage();
  const apiHits = [];
  page.on('response', async r => {
    if (r.url().includes(`/api/work/${workId}`) && r.request().method() === 'GET') {
      try { apiHits.push({ url: r.url(), data: await r.json() }); } catch (e) {}
    }
  });
  await page.goto(`https://www.loongbones.com/editor/?workId=${workId}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.getByRole('button', { name: '连接服务器' }).waitFor({ timeout: 120000 });
  await page.waitForTimeout(6000);
  console.log('[API]', JSON.stringify(apiHits.map(h => ({
    url: h.url,
    title: h.data && h.data.data && h.data.data.title,
    version: h.data && h.data.data && h.data.data.version,
    contentUrl: h.data && h.data.data && h.data.data.contentUrl
  })), null, 2));
  console.log('[URL]', page.url());
  console.log('[TITLE]', await page.title());
  await page.screenshot({ path: outPng });
  console.log('[OUT]', outPng);
  await browser.close();
})().catch(e => { console.error('[ERR]', e.message); process.exit(1); });
