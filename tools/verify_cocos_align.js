// Cocos ↔ 原生小游戏对齐与构建产物验收
// 用法：node tools/verify_cocos_align.js [cocosProjectPath]
// 覆盖：配置同源哈希、场景与组件 UUID 绑定、战斗逻辑同构 50 局、微信构建产物完整性。

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const SRC = path.resolve(__dirname, '..');
const ART = path.resolve(process.argv[2] || process.env.MYRIADWORLDS_ART || path.join(SRC, '..', 'MyriadWorlds_ART'));
const RES = path.join(ART, 'assets/resources/config');
const BUILD = path.join(ART, 'build/wechatgame/wechatgame');
const COCOS_APP = process.env.COCOS_CREATOR_APP || '/Applications/Cocos/Creator/3.8.8/CocosCreator.app';
const TS_CANDIDATES = [
  path.join(COCOS_APP, 'Contents/Resources/app.asar.unpacked/node_modules/typescript'),
  (() => { try { return path.dirname(require.resolve('typescript/package.json')); } catch (_) { return ''; } })(),
];
const TS_LIB = TS_CANDIDATES.find(p => p && fs.existsSync(path.join(p, 'lib', 'typescript.js'))) || '';

let pass = 0;
function ok(label) { pass++; console.log('  ✓ ' + label); }
function assert(cond, msg) { if (!cond) throw new Error(msg); }
if (!fs.existsSync(RES)) {
  console.error('未找到 Cocos 美术工程：' + ART);
  console.error('请将 MyriadWorlds_ART 放在同级目录，或设置环境变量 MYRIADWORLDS_ART=<美术工程路径>；');
  console.error('仅游戏工程环境请改跑：node tests/smoke_test.js && node tests/hero_loader_test.js');
  process.exit(2);
}
if (!TS_LIB) {
  console.error('未找到 TypeScript 编译器，请安装 Cocos Creator 3.8.8 或 npm i -D typescript。');
  process.exit(2);
}

// 1. 配置同源哈希
console.log('\n[1] 配置同源校验');
const manifest = JSON.parse(fs.readFileSync(path.join(RES, 'align_manifest.json'), 'utf8'));
for (const [name, meta] of Object.entries(manifest.files)) {
  const text = fs.readFileSync(path.join(RES, name), 'utf8');
  const hash = crypto.createHash('sha256').update(text).digest('hex');
  assert(hash === meta.sha256, '哈希不一致: ' + name);
  JSON.parse(text);
}
assert(manifest.designResolution.w === 540 && manifest.designResolution.h === 960, '设计分辨率不是 540x960');
assert(manifest.lockedAnchor === 'RoleRoot/ArmFront/HandSocket', '挂点路径被修改');
const layoutCfg = JSON.parse(fs.readFileSync(path.join(RES, 'layout.json'), 'utf8'));
assert(layoutCfg.headerH > 0 && layoutCfg.enemy && typeof layoutCfg.enemy.groundY === 'number', 'layout.json 未按 Cocos 契约展开 LAYOUT');
assert(layoutCfg.buttons && layoutCfg.buttons.equip && layoutCfg.buttons.anchor, 'layout.json 缺少 buttons');
ok(`${Object.keys(manifest.files).length} 份配置 JSON 与 SHA256 全部一致`);
ok(`设计分辨率 540x960 · 锁定挂点 ${manifest.lockedAnchor} · layout 契约字段齐全`);

// 2. 场景与组件绑定
console.log('\n[2] 场景与组件绑定');
const KEYS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function compressUuid(uuid) {
  const h = uuid.replace(/-/g, '');
  let out = h.slice(0, 5);
  for (let i = 5; i < 32; i += 3) {
    const v = parseInt(h.slice(i, i + 3), 16);
    out += KEYS[(v >> 6) & 63] + KEYS[v & 63];
  }
  return out;
}
const scene = JSON.parse(fs.readFileSync(path.join(ART, 'assets/scene/battle.scene'), 'utf8'));
const sceneMeta = JSON.parse(fs.readFileSync(path.join(ART, 'assets/scene/battle.scene.meta'), 'utf8'));
const bootMeta = JSON.parse(fs.readFileSync(path.join(ART, 'assets/scripts/align/BattleBootstrap.ts.meta'), 'utf8'));
assert(scene[1]._id === sceneMeta.uuid, '场景 _id 与 meta.uuid 不一致');
const gameRoot = scene.find(o => o.__type__ === 'cc.Node' && o._name === 'GameRoot');
assert(!!gameRoot, '缺少 GameRoot 节点');
const bootComp = scene[gameRoot._components[0].__id__];
assert(bootComp.__type__ === compressUuid(bootMeta.uuid), 'BattleBootstrap 组件 UUID 未绑定');
assert(scene[5]._contentSize.width === 540 && scene[5]._contentSize.height === 960, 'Canvas 尺寸错误');
assert(scene[4]._clearFlags === 7 && scene[4]._color.r === 0, '相机非纯黑底');
ok(`启动场景 battle.scene uuid=${sceneMeta.uuid}`);
ok(`GameRoot → BattleBootstrap (${bootComp.__type__}) 绑定正确`);
ok('Canvas 540x960 · Camera 纯黑底');

// 3. 战斗逻辑同构：原生 battle.js vs Cocos BattleEngine.ts，50 局逐事件对比
console.log('\n[3] 战斗逻辑同构回归（50 局逐事件比对）');
const ts = require(TS_LIB);
const engineSrc = fs.readFileSync(path.join(ART, 'assets/scripts/align/BattleEngine.ts'), 'utf8');
const js = ts.transpileModule(engineSrc, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 }
}).outputText;
const cocosMod = { exports: {} };
new Function('exports', 'require', 'module', js)(cocosMod.exports, require, cocosMod);
const native = require(path.join(SRC, 'js/core/battle.js'));
const cfgNative = require(path.join(SRC, 'js/config/battle_config.js'));
const cfgCocos = JSON.parse(fs.readFileSync(path.join(RES, 'battle_config.json'), 'utf8'));

function playOne(BattleCls, cfg, seed, stageIdx, weapon) {
  let s = seed;
  const rng = () => { s = (s * 1103515245 + 12345) >>> 0; return (s >>> 8) / 16777216; };
  const b = new BattleCls(cfg);
  b.setRng(rng);
  b.setWeaponType(weapon);
  b.start(stageIdx);
  const out = [];
  let guard = 0;
  while (b.state !== 'VICTORY' && b.state !== 'DEFEAT' && guard++ < 60) {
    if (b.state === 'PLAYER_TURN') {
      const skills = b.getPlayerSkills().filter(x => x.ok);
      const pick = skills[(seed + guard) % skills.length];
      // 跳过未生效的普通攻击：选技能与原生一致
      out.push(...b.playerAct(pick.id).map(e => JSON.stringify(e)));
    } else if (b.state === 'ENEMY_TURN') {
      out.push(...b.enemyAct().map(e => JSON.stringify(e)));
    }
  }
  out.push('FINAL:' + JSON.stringify({ state: b.state, round: b.round, hp: b.player.hp, ehp: b.enemy.hp }));
  return out;
}
const weapons = ['sword', 'staff'];
for (let i = 0; i < 50; i++) {
  const stage = i % cfgNative.stages.length;
  const weapon = weapons[i % 2];
  const a = playOne(native.Battle, cfgNative, i * 7919 + 13, stage, weapon);
  const b = playOne(cocosMod.exports.Battle, cfgCocos, i * 7919 + 13, stage, weapon);
  assert(JSON.stringify(a) === JSON.stringify(b), `第 ${i + 1} 局事件序列不一致`);
}
ok('50 局（双关卡 × 剑/杖）逐事件完全一致');

// 4. 构建产物
console.log('\n[4] 微信小游戏构建产物');
assert(fs.existsSync(path.join(BUILD, 'game.js')), '缺少 game.js');
assert(fs.existsSync(path.join(BUILD, 'assets/main/index.js')), '缺少业务脚本包');
const settings = JSON.parse(fs.readFileSync(path.join(BUILD, 'src/settings.json'), 'utf8'));
assert(settings.launch.launchScene === 'db://assets/scene/battle.scene', '启动场景不是 battle.scene');
const gameJson = JSON.parse(fs.readFileSync(path.join(BUILD, 'game.json'), 'utf8'));
assert(gameJson.deviceOrientation === 'portrait' && gameJson.desktopDeviceOrientation === 'portrait', '未对齐竖屏');
assert(gameJson.resizable === true && gameJson.displayMode === 'desktop', '未对齐 PC 适配');
const projJson = JSON.parse(fs.readFileSync(path.join(BUILD, 'project.config.json'), 'utf8'));
assert(projJson.appid === 'wx99070c6c0dac4801' && projJson.cloudfunctionRoot === 'cloudfunctions/', 'AppID 或云函数根目录未对齐');
const mainJs = fs.readFileSync(path.join(BUILD, 'assets/main/index.js'), 'utf8');
assert(mainJs.indexOf('BattleBootstrap') >= 0 && mainJs.indexOf('HandSocket') >= 0, '业务脚本未进入主包');
let total = 0;
(function walk(d) {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    const st = fs.statSync(p);
    if (st.isDirectory()) walk(p);
    else total += st.size;
  }
})(BUILD);
assert(total < 4 * 1024 * 1024, '主包超过 4MB: ' + total);
ok(`启动场景 battle.scene · AppID ${projJson.appid} · 竖屏 + PC 适配`);
ok(`业务脚本已入包 · 包体 ${(total / 1024 / 1024).toFixed(2)} MB (< 4MB)`);

console.log('\nCOCOS_ALIGN_VERIFY_PASS ' + pass + '/' + pass);
