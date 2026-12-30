#!/usr/bin/env node
/**
 * 将 MyriadWorlds_ART 的 Cocos Creator 微信小游戏构建产物导入到游戏工程根目录 MyriadWorlds。
 *
 * 约定：
 * - MyriadWorlds       = 游戏工程目录（微信开发者工具导入/预览/上传的唯一目录，同时保存原生逻辑与配置真源）
 * - MyriadWorlds_ART   = 美术资源工程（LoongBones / Cocos 场景 / 龙骨资产 / 构建来源）
 *
 * 用法：
 *   node tools/import_cocos_to_game.js [构建产物目录]
 *
 * 行为：
 * - 同步构建产物的运行文件到工程根，覆盖 game.js / game.json / assets / src / cocos-js 等
 * - 保留原生源码 js/、tools/、tests/、cloudfunctions/、.workbuddy/、.git/
 * - 首次执行时备份原生 game.js 到 tools/native_game.js.bak
 * - 合并 project.config.json：以原生配置为基底，补 Cocos 所需的 setting.useIsolateContext
 */
const fs = require('fs');
const path = require('path');

const GAME_ROOT = path.resolve(__dirname, '..');
const ART_ROOT = path.resolve(GAME_ROOT, '..', 'MyriadWorlds_ART');
const BUILD_ROOT = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.join(ART_ROOT, 'build', 'wechatgame', 'wechatgame');

// 这些目录属于原生工程真源/工具，构建产物不得覆盖
const KEEP_NATIVE = new Set(['cloudfunctions', 'js', 'tools', 'tests', '.workbuddy', '.git']);
// 这些文件单独处理
const SKIP_FILES = new Set(['project.config.json']);
// 这些原生目录不参与微信上传打包，减小包体
const EXTRA_IGNORE = ['js', 'tools', 'tests', '.workbuddy', '.git', '.agents', 'cloudfunctions'];

function copyDir(src, dst, stats) {
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (entry.isDirectory()) {
      copyDir(s, d, stats);
    } else if (entry.isFile()) {
      fs.copyFileSync(s, d);
      stats.files++;
      stats.bytes += fs.statSync(d).size;
    }
  }
}

function main() {
  if (!fs.existsSync(path.join(BUILD_ROOT, 'game.js'))) {
    throw new Error('构建产物缺少 game.js：' + BUILD_ROOT);
  }

  const stats = { files: 0, bytes: 0, replaced: [] };

  // 首次备份原生入口
  const nativeEntry = path.join(GAME_ROOT, 'game.js');
  const backup = path.join(GAME_ROOT, 'tools', 'native_game.js.bak');
  if (fs.existsSync(nativeEntry) && !fs.existsSync(backup)) {
    const head = fs.readFileSync(nativeEntry, 'utf8');
    if (head.includes("require('./js/main.js')")) {
      fs.copyFileSync(nativeEntry, backup);
    }
  }

  for (const entry of fs.readdirSync(BUILD_ROOT, { withFileTypes: true })) {
    if (KEEP_NATIVE.has(entry.name) || SKIP_FILES.has(entry.name)) continue;
    const s = path.join(BUILD_ROOT, entry.name);
    const d = path.join(GAME_ROOT, entry.name);
    if (entry.isDirectory()) {
      copyDir(s, d, stats);
    } else if (entry.isFile()) {
      if (fs.existsSync(d)) stats.replaced.push(entry.name);
      fs.copyFileSync(s, d);
      stats.files++;
      stats.bytes += fs.statSync(d).size;
    }
  }

  // 合并 project.config.json（保留原生真源配置 + Cocos 运行时隔离配置）
  const cfgPath = path.join(GAME_ROOT, 'project.config.json');
  const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  cfg.setting = cfg.setting || {};
  cfg.setting.useIsolateContext = true;
  cfg.packOptions = cfg.packOptions || { ignore: [], include: [] };
  const ignoreSet = new Set((cfg.packOptions.ignore || []).map(x => `${x.type}:${x.value}`));
  for (const value of EXTRA_IGNORE) {
    const type = value.includes('/') ? 'folder' : 'folder';
    ignoreSet.add(`${type}:${value}`);
  }
  cfg.packOptions.ignore = Array.from(ignoreSet).map(k => {
    const idx = k.indexOf(':');
    return { type: k.slice(0, idx), value: k.slice(idx + 1) };
  });
  cfg.description = '《昆仑道友》微信小游戏工程 · Cocos Creator 3.8 + DragonBones 美术资源 / 原生逻辑配置真源';
  fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + '\n');

  console.log(`IMPORT OK  ${BUILD_ROOT} -> ${GAME_ROOT}`);
  console.log(`files=${stats.files}  bytes=${stats.bytes}  replaced=${stats.replaced.join(', ') || '(none)'}`);
  require('child_process').execFileSync(process.execPath, [path.join(__dirname, 'check_package_size.js')], { stdio: 'inherit' });
}

main();
