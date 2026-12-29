// 一键重建微信小游戏业务包补丁（不依赖本机 Cocos Creator / ART 工程）
// 顺序：git HEAD 基线 → 清单驱动骨骼加载器 → 水墨仙侠上下对峙 UI 皮肤
// 用法：node tools/rebuild_game_bundle.js

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const MAIN = path.join(ROOT, 'assets', 'main', 'index.js');

const base = execFileSync('git', ['show', 'HEAD:assets/main/index.js'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
fs.writeFileSync(MAIN, base, 'utf8');

require('./patch_game_loader.js');
const uiSkin = require('./patch_battle_ui.js');
const homeScreen = require('./patch_home_screen.js');
let out = uiSkin.patch(fs.readFileSync(MAIN, 'utf8'));
out = homeScreen.patch(out);
fs.writeFileSync(MAIN, out, 'utf8');

const src = fs.readFileSync(MAIN, 'utf8');
new Function(src); // 语法门控
console.log('REBUILD OK: ' + (src.length / 1024).toFixed(1) + ' KB, loader + battle UI + home screen injected');
