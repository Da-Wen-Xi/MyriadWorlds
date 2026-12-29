// 单向同步：MyriadWorlds（原生小游戏逻辑真源）→ MyriadWorlds_ART（Cocos 3.8 美术工程）
// 用法：node tools/sync_to_cocos.js [cocosProjectPath]
// 只同步配置与契约清单，不覆盖 Cocos 场景、脚本及美术资源。

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const SRC = path.resolve(__dirname, '..');
const DST = path.resolve(process.argv[2] || process.env.MYRIADWORLDS_ART || path.resolve(__dirname, '..', '..', 'MyriadWorlds_ART'));
const RES = path.join(DST, 'assets', 'resources', 'config');

if (!fs.existsSync(path.join(DST, 'package.json'))) {
  throw new Error('目标目录不是 Cocos 工程: ' + DST);
}
fs.mkdirSync(RES, { recursive: true });

const files = [
  'battle_config.js',
  'animations.js',
  'equipment.js',
  'layout.js'
];

const manifest = {
  source: 'MyriadWorlds',
  target: 'MyriadWorlds_ART',
  generatedAt: new Date().toISOString(),
  designResolution: { w: 540, h: 960, policy: 'SHOW_ALL' },
  coordMap: {
    note: 'Canvas2D 左上原点 y 向下；Cocos 节点以父节点中心为锚点 y 向上。Canvas 设计中心为 (270,480)，Cocos 中该点为 (0,0)。',
    toCocos: 'x_cc = x_canvas - 270; y_cc = 480 - y_canvas',
    toCanvas: 'x_canvas = x_cc + 270; y_canvas = 480 - y_cc'
  },
  nodeTree: [
    'RoleRoot',
    'RoleRoot/Cape',
    'RoleRoot/ArmBack',
    'RoleRoot/Body',
    'RoleRoot/Head',
    'RoleRoot/ArmFront',
    'RoleRoot/ArmFront/HandSocket',
    'RoleRoot/ArmFront/HandSocket/Weapon',
    'RoleRoot/Effect'
  ],
  lockedAnchor: 'RoleRoot/ArmFront/HandSocket',
  fps: 12,
  files: {}
};

for (const name of files) {
  const srcPath = path.join(SRC, 'js', 'config', name);
  const raw = require(srcPath);
  // 原生 layout.js 导出 { W, H, LAYOUT, BUTTONS }；Cocos 契约期望扁平布局 + buttons
  const data = name === 'layout.js'
    ? Object.assign({}, raw.LAYOUT || raw, { buttons: raw.BUTTONS || (raw.LAYOUT || raw).buttons })
    : raw;
  const outName = name.replace(/\.js$/, '.json');
  const outPath = path.join(RES, outName);
  const json = JSON.stringify(data, null, 2) + '\n';
  fs.writeFileSync(outPath, json, 'utf8');
  manifest.files[outName] = {
    sha256: crypto.createHash('sha256').update(json).digest('hex'),
    bytes: Buffer.byteLength(json, 'utf8')
  };
  console.log('SYNC ' + outName + ' -> assets/resources/config/' + outName);
}

// 云开发配置（去掉运行时函数字段，保留纯数据）
const cloudCfg = require(path.join(SRC, 'js', 'config', 'cloud_config.js'));
const cloudJson = JSON.stringify({
  enabled: cloudCfg.enabled,
  collection: cloudCfg.collection,
  syncDebounceMs: cloudCfg.syncDebounceMs,
  appid: 'wx99070c6c0dac4801',
  env: 'DYNAMIC_CURRENT_ENV',
  desktopOrientation: 'portrait'
}, null, 2) + '\n';
fs.writeFileSync(path.join(RES, 'cloud_config.json'), cloudJson, 'utf8');
manifest.files['cloud_config.json'] = {
  sha256: crypto.createHash('sha256').update(cloudJson).digest('hex'),
  bytes: Buffer.byteLength(cloudJson, 'utf8')
};
console.log('SYNC cloud_config.json -> assets/resources/config/cloud_config.json');

// 动画与装备契约摘要，便于 Cocos 侧核对 clip 与动作集
const animations = require(path.join(SRC, 'js', 'config', 'animations.js'));
const equipment = require(path.join(SRC, 'js', 'config', 'equipment.js'));
manifest.clips = Object.keys(animations.clips || {});
manifest.weaponTypes = Object.keys(equipment.actionSets || {});
manifest.zOrder = equipment.zOrder || {};
manifest.items = Object.keys(equipment.items || {});
const syncedLayout = JSON.parse(fs.readFileSync(path.join(RES, 'layout.json'), 'utf8'));
manifest.buttons = Object.keys(syncedLayout.buttons);

const manifestPath = path.join(RES, 'align_manifest.json');
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
console.log('SYNC align_manifest.json (clips=' + manifest.clips.length +
  ', weaponTypes=' + manifest.weaponTypes.length +
  ', items=' + manifest.items.length + ', buttons=' + manifest.buttons.length + ')');
