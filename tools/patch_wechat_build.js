// Cocos Creator 构建微信小游戏后，把竖屏 / AppID / 云开发配置对齐到导出目录
// 用法：node tools/patch_wechat_build.js <cocos-wechatgame-build-dir>
// 注意：每次重新构建都会覆盖游戏包，需重新执行一次本脚本。

const fs = require('fs');
const path = require('path');

const SRC = path.resolve(__dirname, '..');
const BUILD = path.resolve(process.argv[2] || '');
if (!process.argv[2] || !fs.existsSync(BUILD)) {
  console.error('用法: node tools/patch_wechat_build.js <Cocos 导出的微信小游戏目录>');
  process.exit(1);
}

const gameJson = JSON.parse(fs.readFileSync(path.join(SRC, 'game.json'), 'utf8'));
const projJson = JSON.parse(fs.readFileSync(path.join(SRC, 'project.config.json'), 'utf8'));

// 1. 竖屏 + PC 等比可拉伸（与原生 DEMO 完全一致）
const targetGame = path.join(BUILD, 'game.json');
const existGame = fs.existsSync(targetGame) ? JSON.parse(fs.readFileSync(targetGame, 'utf8')) : {};
const mergedGame = Object.assign({}, existGame, gameJson, {
  deviceOrientation: 'portrait',
  desktopDeviceOrientation: 'portrait',
  resizable: true,
  displayMode: 'desktop'
});
fs.writeFileSync(targetGame, JSON.stringify(mergedGame, null, 2) + '\n', 'utf8');
console.log('PATCH game.json (portrait + desktop portrait + resizable)');

// 2. 真实 AppID + 云函数根目录
const targetProj = path.join(BUILD, 'project.config.json');
const existProj = fs.existsSync(targetProj) ? JSON.parse(fs.readFileSync(targetProj, 'utf8')) : {};
const mergedProj = Object.assign({}, existProj, {
  appid: projJson.appid,
  compileType: 'game',
  cloudfunctionRoot: 'cloudfunctions/',
  projectname: projJson.projectname
});
fs.writeFileSync(targetProj, JSON.stringify(mergedProj, null, 2) + '\n', 'utf8');
console.log('PATCH project.config.json (appid=' + projJson.appid + ', cloudfunctionRoot)');

// 3. 复制云函数（如果存在）
const srcCf = path.join(SRC, 'cloudfunctions');
const dstCf = path.join(BUILD, 'cloudfunctions');
if (fs.existsSync(srcCf)) {
  copyDir(srcCf, dstCf);
  console.log('COPY cloudfunctions/ -> ' + dstCf);
}

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const name of fs.readdirSync(from)) {
    if (name === 'node_modules') continue;
    const s = path.join(from, name);
    const d = path.join(to, name);
    if (fs.statSync(s).isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}
