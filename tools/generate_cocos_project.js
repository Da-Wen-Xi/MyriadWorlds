// 生成 Cocos Creator 3.8 主场景、全部 .meta 与命令行构建配置
// 用法：node tools/generate_cocos_project.js [cocosProjectPath]
// 设计分辨率 540x960 SHOW_ALL；GameRoot 挂 BattleBootstrap 组件，运行时构建竖屏战斗 UI。

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const SRC = path.resolve(__dirname, '..');
const DST = path.resolve(process.argv[2] || process.env.MYRIADWORLDS_ART || path.resolve(__dirname, '..', '..', 'MyriadWorlds_ART'));
const ASSETS = path.join(DST, 'assets');
const COCOS_APP = process.env.COCOS_CREATOR_APP || '/Applications/Cocos/Creator/3.8.8/CocosCreator.app';
const TEMPLATE = path.join(COCOS_APP, 'Contents/Resources/resources/3d/engine/editor/assets/default_file_content/scene/scene-2d.scene');

if (!fs.existsSync(path.join(DST, 'package.json'))) {
  throw new Error('目标目录不是 Cocos 工程: ' + DST);
}
if (!fs.existsSync(TEMPLATE)) {
  throw new Error('未找到 Cocos 2D 场景模板: ' + TEMPLATE);
}

// 确定性 UUID v5（基于路径 SHA1），保证多次生成 meta 不变
const NS = Buffer.from('6ba7b8109dad11d180b400c04fd430c8', 'hex');
function uuid5(name) {
  const hash = crypto.createHash('sha1');
  hash.update(NS);
  hash.update(Buffer.from(name, 'utf8'));
  const b = hash.digest().slice(0, 16);
  b[6] = (b[6] & 0x0f) | 0x50;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = b.toString('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
}

// Cocos 场景组件类型：前 5 位 hex 原样 + 后 27 位每 3 hex 拆成 2 个 base64 字符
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

function relFromAssets(p) {
  return path.relative(ASSETS, p).split(path.sep).join('/');
}

function writeMetaIfMissing(target, rel) {
  const metaPath = target + '.meta';
  if (fs.existsSync(metaPath)) return;
  const uuid = uuid5('MyriadWorlds_ART/' + rel);
  let meta;
  if (fs.statSync(target).isDirectory()) {
    meta = {
      ver: '1.1.0', importer: 'directory', imported: true, uuid,
      files: [], subMetas: {},
      userData: { compressionType: {}, isRemoteBundle: {} }
    };
  } else if (target.endsWith('.ts')) {
    meta = {
      ver: '4.0.23', importer: 'typescript', imported: true, uuid,
      files: [], subMetas: {},
      userData: {
        moduleId: 'project:///assets/' + rel.replace(/\.ts$/, '.js'),
        importerSettings: 7,
        simulateGlobals: []
      }
    };
  } else if (target.endsWith('.json')) {
    meta = {
      ver: '1.0.0', importer: 'json', imported: true, uuid,
      files: ['.json'], subMetas: {}, userData: {}
    };
  } else if (target.endsWith('.scene')) {
    meta = {
      ver: '1.1.35', importer: 'scene', imported: true, uuid,
      files: ['.json'], subMetas: {}, userData: {}
    };
  } else {
    return;
  }
  fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2) + '\n', 'utf8');
}

function ensureMetaTree(dir) {
  for (const name of fs.readdirSync(dir).sort()) {
    const full = path.join(dir, name);
    if (full.endsWith('.meta')) continue;
    writeMetaIfMissing(full, relFromAssets(full));
    if (fs.statSync(full).isDirectory()) ensureMetaTree(full);
  }
}

// 1. 先为现有资源（含 BattleBootstrap.ts）生成 .meta
ensureMetaTree(ASSETS);
const bootstrapMeta = JSON.parse(fs.readFileSync(path.join(ASSETS, 'scripts/align/BattleBootstrap.ts.meta'), 'utf8'));
const componentType = compressUuid(bootstrapMeta.uuid);

// 2. 生成 battle.scene
const sceneDir = path.join(ASSETS, 'scene');
fs.mkdirSync(sceneDir, { recursive: true });
writeMetaIfMissing(sceneDir, 'scene');
const scenePath = path.join(sceneDir, 'battle.scene');
const sceneMetaPath = scenePath + '.meta';
// 若 Creator 已为场景分配 uuid，沿用之，避免重跑脚本导致 meta 与场景 _id 不一致
const sceneUuid = fs.existsSync(sceneMetaPath)
  ? JSON.parse(fs.readFileSync(sceneMetaPath, 'utf8')).uuid
  : uuid5('MyriadWorlds_ART/assets/scene/battle.scene');
const data = JSON.parse(fs.readFileSync(TEMPLATE, 'utf8'));

data[0]._name = 'battle';
data[1]._name = 'battle';
data[1]._id = sceneUuid;
// Canvas 居中并锁定设计分辨率 540x960（配合 view.setDesignResolutionSize SHOW_ALL）
data[2]._lpos = { __type__: 'cc.Vec3', x: 0, y: 0, z: 0 };
data[2]._children.push({ __id__: 15 });
// 相机纯黑底
data[4]._color = { __type__: 'cc.Color', r: 0, g: 0, b: 0, a: 255 };
data[4]._clearFlags = 7;
data[5]._contentSize = { __type__: 'cc.Size', width: 540, height: 960 };

const rootId = uuid5('MyriadWorlds_ART/assets/scene/battle.scene/GameRoot');
const compId = uuid5('MyriadWorlds_ART/assets/scene/battle.scene/BattleBootstrap');

data.push({
  __type__: 'cc.Node',
  _name: 'GameRoot',
  _objFlags: 0,
  _parent: { __id__: 2 },
  _children: [],
  _active: true,
  _components: [{ __id__: 16 }],
  _prefab: null,
  _lpos: { __type__: 'cc.Vec3', x: 0, y: 0, z: 0 },
  _lrot: { __type__: 'cc.Quat', x: 0, y: 0, z: 0, w: 1 },
  _lscale: { __type__: 'cc.Vec3', x: 1, y: 1, z: 1 },
  _layer: 33554432,
  _euler: { __type__: 'cc.Vec3', x: 0, y: 0, z: 0 },
  _id: rootId
});
data.push({
  __type__: componentType,
  _name: '',
  _objFlags: 0,
  node: { __id__: 15 },
  _enabled: true,
  __prefab: null,
  _id: compId
});

fs.writeFileSync(scenePath, JSON.stringify(data, null, 2) + '\n', 'utf8');
writeMetaIfMissing(scenePath, 'scene/battle.scene');
// 二次确保新增 .meta 齐全
ensureMetaTree(ASSETS);

// 3. 生成命令行构建配置（供 configPath 使用）
const buildConfig = {
  platform: 'wechatgame',
  debug: false,
  buildPath: path.join(DST, 'build/wechatgame'),
  startScene: sceneUuid,
  md5Cache: false,
  name: '万界长生',
  packages: {
    wechatgame: {
      appid: 'wx99070c6c0dac4801',
      orientation: 'portrait',
      deviceOrientation: 'portrait',
      renderScale: 1
    }
  }
};
const configPath = path.join(DST, 'build-config.json');
fs.writeFileSync(configPath, JSON.stringify(buildConfig, null, 2) + '\n', 'utf8');

console.log('SCENE ' + scenePath);
console.log('SCENE_UUID ' + sceneUuid);
console.log('BOOTSTRAP_COMPONENT ' + componentType + ' <- ' + bootstrapMeta.uuid);
console.log('BUILD_CONFIG ' + configPath);
