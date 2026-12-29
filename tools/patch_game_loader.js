#!/usr/bin/env node
/**
 * 直接把清单驱动的多角色云端加载器注入游戏根 assets/main/index.js。
 *
 * 用于在仅有游戏工程（无 MyriadWorlds_ART / Cocos Creator）的终端继续迭代运行时：
 *   node tools/patch_game_loader.js
 *
 * 与 tools/patch_wechat_build_assets.js 共用 tools/hero_loader_runtime.js，
 * 因此重新从 ART 构建并导入后不会丢功能。
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const RUNTIME = require('./hero_loader_runtime');

const MAIN_JS = path.join(path.resolve(__dirname, '..'), 'assets', 'main', 'index.js');

function main() {
  const src = fs.readFileSync(MAIN_JS, 'utf8');
  const patched = RUNTIME.patchMainJs(src);
  new vm.Script(patched, { filename: 'assets/main/index.js' }); // 语法门控
  fs.writeFileSync(MAIN_JS, patched);
  const { manifest, tag, fileIdRoot, publicRoot } = RUNTIME.loadInputs();
  console.log('PATCH GAME LOADER OK');
  console.log('  heroes    ', Object.keys(manifest.heroes || {}).join(', '));
  console.log('  cacheTag  ', tag);
  console.log('  fileIdRoot', fileIdRoot);
  console.log('  publicRoot', publicRoot);
  console.log('  main.js   ', patched.length, 'chars');
}

main();
