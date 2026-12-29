#!/usr/bin/env node
/**
 * 微信小游戏主包体积门控（硬限制 4MB = 4096KB）。
 *
 * 统计口径与 project.config.json packOptions.ignore 一致，并额外预留
 * 开发者工具打包元信息开销（SAFETY_MB）。超过阈值直接非零退出，
 * 防止预览/上传再次触发 Error 80051: source size exceed max limit 4MB。
 *
 * 用法：node tools/check_package_size.js
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const HARD_LIMIT = 4 * 1024 * 1024;
const SAFETY = 200 * 1024; // 开发者工具打包元信息 / 配置开销预留

function readIgnore() {
  const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'project.config.json'), 'utf8'));
  return new Set((cfg.packOptions && cfg.packOptions.ignore || []).map(x => x.value));
}

function ignored(rel, ignore) {
  for (const x of ignore) {
    if (rel === x || rel.startsWith(x + '/')) return true;
  }
  return false;
}

function walk(dir, ignore, files) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    const rel = path.relative(ROOT, p).split(path.sep).join('/');
    if (ignored(rel, ignore)) continue;
    if (entry.isDirectory()) walk(p, ignore, files);
    else if (entry.isFile()) files.push({ path: rel, size: fs.statSync(p).size });
  }
  return files;
}

function main() {
  const ignore = readIgnore();
  ignore.add('.git');
  const files = walk(ROOT, ignore, []);
  const total = files.reduce((s, f) => s + f.size, 0);
  const kb = n => (n / 1024).toFixed(1) + ' KB';

  console.log('PACKAGE SIZE CHECK');
  console.log('  total     ', kb(total), `(${total} bytes)`);
  console.log('  hard limit', kb(HARD_LIMIT));
  console.log('  headroom  ', kb(HARD_LIMIT - SAFETY - total), `(safety ${kb(SAFETY)})`);
  console.log('  top files :');
  for (const f of files.sort((a, b) => b.size - a.size).slice(0, 8)) {
    console.log('   ', kb(f.size).padStart(10), f.path);
  }

  if (total > HARD_LIMIT - SAFETY) {
    console.error('FAIL: 主包体积超出安全阈值，预览/上传会触发 80051。');
    console.error('后续美术资源请走 tools/hero_cloud_pipeline.py 打包并上传云存储，勿直接塞进 assets/。');
    process.exit(1);
  }
  console.log('OK: 主包体积在 4MB 安全阈值内。');
}

main();
