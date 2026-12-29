#!/usr/bin/env node
/**
 * 从云开发控制台复制的任一 FileID 自动提取 heroes/ 目录前缀，
 * 写入 tools/hero_cloud_config.json，并自动重跑资源注入、同步与体积门控。
 *
 * 用法：
 *   node tools/set_cloud_prefix.js "cloud://xxx.yyy/heroes/wanjie_hero/ske.json"
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const CFG = path.join(__dirname, 'hero_cloud_config.json');

function main() {
  const fileID = (process.argv[2] || '').trim();
  const m = fileID.match(/^(cloud:\/\/[^/]+\/.*?\/heroes)\//);
  if (!m) {
    console.error('用法: node tools/set_cloud_prefix.js "cloud://<env>.<bucket>/heroes/<id>/<file>"');
    console.error('请粘贴云存储控制台里 heroes/ 下任一文件的完整 FileID。');
    process.exit(2);
  }
  const prefix = m[1] + '/';
  const cfg = JSON.parse(fs.readFileSync(CFG, 'utf8'));
  cfg.mode = 'cloud';
  cfg.fileIdPrefix = prefix;
  fs.writeFileSync(CFG, JSON.stringify(cfg, null, 2) + '\n');
  console.log('CLOUD PREFIX', prefix);
  for (const script of ['patch_wechat_build_assets.js', 'import_cocos_to_game.js']) {
    execFileSync(process.execPath, [path.join(__dirname, script)], { stdio: 'inherit' });
  }
}

main();
