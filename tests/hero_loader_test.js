#!/usr/bin/env node
/**
 * 清单驱动多角色加载器回归测试（在本地模拟 wx / Cocos 运行时直接执行真实注入代码）。
 *
 * 覆盖：按 hero_id 下载、本地缓存命中、双角色独立资产、LRU 与旧 cacheTag 清理、
 *       云端失败降级公网 URL、attachHero 使用 hero 的 armatureName、主包体积门控。
 *
 * 用法：node tests/hero_loader_test.js
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const MAIN_JS = path.join(ROOT, 'assets', 'main', 'index.js');
const RUNTIME = require(path.join(ROOT, 'tools', 'hero_loader_runtime'));

const { tag, fileIdRoot, publicRoot } = RUNTIME.loadInputs();

// ---------- 虚拟微信运行时 ----------
const USER_DATA = 'http://usr'; // 微信小游戏真实 USER_DATA_PATH 形态
const files = new Map();        // path -> Buffer
const dirs = new Set([USER_DATA]); // 初始不存在 hero_assets，必须 mkdirSync 后 saveFile
const cloudFiles = new Map();   // fileID -> Buffer
const httpFiles = new Map();    // url -> Buffer
const storage = new Map();
const stats = { cloud: 0, http: 0, image: 0 };
let failSave = false;           // 模拟 USER_DATA_PATH 写入失败时回退临时文件

function norm(p) { return p.replace(/\/$/, ''); }
function parent(p) { const s = norm(p); return s.slice(0, s.lastIndexOf('/')) || USER_DATA; }
function ensureDir(p) {
  p = norm(p);
  const scheme = p.indexOf('://');
  let cur = scheme >= 0 ? p.slice(0, scheme + 3) : '';
  const rest = scheme >= 0 ? p.slice(scheme + 3) : p;
  for (const seg of rest.split('/')) {
    if (!seg) continue;
    cur += (cur && !cur.endsWith('/') ? '/' : '') + seg;
    dirs.add(cur);
  }
}
function put(p, data) {
  ensureDir(parent(p));
  files.set(norm(p), Buffer.isBuffer(data) ? data : Buffer.from(data));
}
function virtualFS() {
  return {
    mkdirSync(p, recursive) {
      p = norm(p);
      if (!recursive && !dirs.has(parent(p))) throw new Error('ENOENT parent ' + parent(p));
      ensureDir(p);
    },
    accessSync(p) {
      p = norm(p);
      if (!files.has(p) && !dirs.has(p)) throw new Error('ENOENT ' + p);
    },
    readFileSync(p, enc) {
      p = norm(p);
      if (!files.has(p)) throw new Error('ENOENT ' + p + ' | files=' + Array.from(files.keys()).join(',') + ' | dirs=' + Array.from(dirs).join(','));
      const b = files.get(p);
      return enc ? b.toString(enc) : b;
    },
    writeFileSync(p, data, enc) {
      p = norm(p);
      if (!dirs.has(parent(p))) throw new Error('ENOENT ' + parent(p));
      put(p, enc ? Buffer.from(data, enc) : data);
    },
    statSync(p) {
      p = norm(p);
      if (files.has(p)) return { size: files.get(p).length, isDirectory: () => false };
      if (dirs.has(p)) return { size: 0, isDirectory: () => true };
      throw new Error('ENOENT ' + p);
    },
    readdirSync(p) {
      p = norm(p);
      const out = new Set();
      for (const d of dirs) if (parent(d) === p) out.add(d.slice(p.length + 1));
      for (const f of files.keys()) if (parent(f) === p) out.add(f.slice(p.length + 1));
      return Array.from(out);
    },
    unlinkSync(p) { files.delete(norm(p)); },
    rmdirSync(p) {
      p = norm(p);
      for (const f of Array.from(files.keys())) if (f === p || f.startsWith(p + '/')) files.delete(f);
      for (const d of Array.from(dirs)) if (d === p || d.startsWith(p + '/')) dirs.delete(d);
    },
    saveFile({ tempFilePath, filePath, success, fail }) {
      if (failSave) return fail && fail({ errMsg: 'saveFile:fail storage full' });
      if (!files.has(norm(tempFilePath))) return fail && fail({ errMsg: 'no temp file' });
      const dest = norm(filePath);
      if (!dirs.has(parent(dest))) return fail && fail({ errMsg: 'saveFile:fail no such file or directory ' + parent(dest) });
      put(dest, files.get(norm(tempFilePath)));
      success && success({ savedFilePath: dest });
    },
  };
}
const wx = {
  env: { USER_DATA_PATH: USER_DATA },
  getFileSystemManager: virtualFS,
  cloud: {
    DYNAMIC_CURRENT_ENV: 'myriadworlds-d1gnipk9f3da94280',
    init() {},
    downloadFile({ fileID, success, fail }) {
      stats.cloud++;
      if (cloudFiles.has(fileID)) {
        const tmp = '/tmp/cloud_' + stats.cloud;
        put(tmp, cloudFiles.get(fileID));
        success({ tempFilePath: tmp });
      } else fail({ errMsg: 'cloud file not found: ' + fileID });
    },
  },
  downloadFile({ url, success, fail }) {
    stats.http++;
    if (httpFiles.has(url)) {
      const tmp = '/tmp/http_' + stats.http;
      put(tmp, httpFiles.get(url));
      success({ tempFilePath: tmp });
    } else fail({ errMsg: 'http 404: ' + url });
  },
  createImage() {
    const im = { width: 0, height: 0 };
    Object.defineProperty(im, 'src', {
      set(p) {
        const b = files.get(norm(p));
        if (!b) { setTimeout(() => im.onerror && im.onerror(new Error('img missing ' + p)), 0); return; }
        stats.image++;
        im.width = b.readUInt16BE(0);
        im.height = b.readUInt16BE(2);
        setTimeout(() => im.onload && im.onload(), 0);
      },
    });
    return im;
  },
  getStorageSync(k) { return storage.get(k) || ''; },
  setStorageSync(k, v) { storage.set(k, v); },
};

// ---------- 极简 Cocos / DragonBones 桩 ----------
class Texture2D { constructor() { this.mipmaps = []; } }
class ImageAsset { constructor() { this._nativeData = null; } }
class DragonBonesAsset {
  set dragonBonesJson(v) { this._dragonBonesJson = v; }
  get dragonBonesJson() { return this._dragonBonesJson; }
}
class DragonBonesAtlasAsset {
  constructor() { this._texture = new Texture2D(); }
  set atlasJson(v) { this._atlasJson = v; this._atlasJsonData = JSON.parse(v); }
  get atlasJson() { return this._atlasJson; }
  set texture(v) { this._texture = v; }
  get texture() { return this._texture; }
}
class ArmatureDisplay {
  set dragonAsset(v) { this.dragonAssetRef = v; }
  set dragonAtlasAsset(v) { this.dragonAtlasAssetRef = v; }
  querySocketPathByName() { return ['root/ArmFront/HandSocket']; }
  playAnimation(name, times) { this.anim = { name, times }; }
}
class Node {
  constructor(name) { this.name = name; this.children = []; this.components = []; }
  addChild(n) { this.children.push(n); return n; }
  addComponent(c) { const o = new c(); this.components.push(o); return o; }
  setPosition() {} setScale() {}
}
class UITransform { setContentSize(w, h) { this.w = w; this.h = h; } }
class DragonBoneSocket {}
const cc = {
  Texture2D, ImageAsset, Node, UITransform,
  Color: class {}, Graphics: class {}, Label: class {}, Vec2: class {}, Vec3: class {},
  input: { on() {}, off() {} }, Input: { EventType: { KEY_DOWN: 1 } },
  KeyCode: { DIGIT_1: 1 }, Widget: class {},
  resources: { load(_, cls, cb) { cb(null, cls === DragonBonesAtlasAsset ? new DragonBonesAtlasAsset() : new DragonBonesAsset()); } },
  cclegacy: {},
  _RF: { push() {}, pop() {} },
};
const dragonBones = { DragonBonesAsset, DragonBonesAtlasAsset, ArmatureDisplay, DragonBoneSocket, ImageAsset };
class SkeletonData { constructor() { this.textures = []; this.textureNames = []; } }
class Skeleton {
  set skeletonData(v) { this._skeletonData = v; }
  get skeletonData() { return this._skeletonData; }
  setAnimation(track, name, loop) { this.anim = { track, name, loop }; }
}
const sp = { SkeletonData, Skeleton };
cc.sp = sp;
const NODE = { RoleRoot: 'RoleRoot', HandSocket: 'HandSocket' };
const deps = {
  cc,
  dragonBones,
  resources: cc.resources,
  Node, UITransform,
  './rollupPluginModLoBabelHelpers.js': { asyncToGenerator: fn => fn },
  './AlignContract.ts': { NODE, DESIGN_W: 540, DESIGN_H: 960, toCocos: () => ({ x: 0, y: 0 }), applyDesignResolution() {}, loadAlignConfigs: () => ({}) },
  './RoleView.ts': { RoleView: class {} },
  './BattleEngine.ts': { STATE: {}, Battle: class {} },
  './SaveBridge.ts': { SaveBridge: class {} },
};

// ---------- 加载真实注入代码 ----------
const sandbox = {
  wx,
  console: { log: () => {}, warn: (...a) => console.warn(...a) },
  Promise, Date, Math, JSON, Object, Array, Error, Number, String, Boolean,
  GameGlobal: null,
  __modules: {},
  __exports: {},
};
sandbox.System = {
  register(name, depNames, factory) {
    sandbox.__exports[name] = {};
    const req = (key, def) => {
      if (key && typeof key === 'object') { Object.assign(sandbox.__exports[name], key); return key; }
      return Object.prototype.hasOwnProperty.call(deps, key) ? deps[key] : def;
    };
    const mod = factory(req);
    const ccNS = Object.assign({}, cc, { cclegacy: cc, resources: cc.resources, dragonBones });
    (depNames || []).forEach((dep, i) => {
      if (typeof mod.setters[i] !== 'function') return;
      const ns = dep === 'cc' ? ccNS : (deps[dep] || {});
      mod.setters[i](ns);
    });
    sandbox.__modules[name] = mod;
  },
};
sandbox.GameGlobal = sandbox;
sandbox.__wjCC = Object.assign({}, cc, { cclegacy: cc, resources: cc.resources, dragonBones });
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(MAIN_JS, 'utf8'), sandbox, { filename: 'assets/main/index.js' });

function getExports(name) {
  sandbox.__modules[name].execute();
  return sandbox.__exports[name];
}
const heroMod = getExports('chunks:///_virtual/DragonBonesHero.ts');
assert.strictEqual(typeof heroMod.loadHeroAssets, 'function', 'DragonBonesHero 缺少 loadHeroAssets');
assert.strictEqual(typeof heroMod.attachHero, 'function', 'DragonBonesHero 缺少 attachHero');
// BattleWorld 模块也需 execute 以注册 GameGlobal.wanjieHeroLoader
deps['./DragonBonesHero.ts'] = heroMod;
getExports('chunks:///_virtual/BattleWorld.ts');
assert.strictEqual(typeof sandbox.wanjieHeroLoader.switchPair, 'undefined', '切换 API 应在 bind 后可用');

// ---------- 构造云端包 ----------
function png(w, h) { const b = Buffer.alloc(8); b.writeUInt16BE(w, 0); b.writeUInt16BE(h, 2); return b; }
function seedCloudHero(id, w = 2288, h = 2336) {
  const ske = JSON.stringify({ version: '5.5', name: id + '_ske', armature: [{ name: id }] });
  const tex = JSON.stringify({ name: id + '_tex', width: w, height: h, SubTexture: [{ name: 'body' }] });
  const img = png(w, h);
  const base = fileIdRoot + id + '/';
  const url = publicRoot + id + '/';
  cloudFiles.set(base + 'ske.json', Buffer.from(ske));
  cloudFiles.set(base + 'tex.json', Buffer.from(tex));
  cloudFiles.set(base + 'tex.png', img);
  httpFiles.set(url + 'ske.json', Buffer.from(ske));
  httpFiles.set(url + 'tex.json', Buffer.from(tex));
  httpFiles.set(url + 'tex.png', img);
  // 模拟 hero_cloud_pipeline.py 上传后刷新 manifest.json
  sandbox.__heroManifest.heroes[id] = { cloudPrefix: 'heroes/' + id + '/', files: ['ske.json', 'tex.json', 'tex.png'] };
  return { ske, tex, img };
}
const h1 = seedCloudHero('wanjie_hero');
const h2 = seedCloudHero('hero_050602', 1024, 1024);

(async () => {
  // 1. 首次下载
  const a1 = await heroMod.loadHeroAssets('wanjie_hero');
  assert.strictEqual(a1.cacheHit, false);
  assert.strictEqual(a1.armatureName, 'wanjie_hero');
  assert.strictEqual(a1.ske.dragonBonesJson, h1.ske);
  assert.strictEqual(a1.atlas._texture.mipmaps[0]._width, 2288);
  assert.strictEqual(stats.http, 3, '首次应走 3 次公网网关下载（PG 桶真机优先）');
  assert.strictEqual(stats.cloud, 0, '公网成功不应再走云主路');
  console.log('[OK] 按 hero_id 下载并挂载独立 Cocos 资产');

  // 2. 重复加载命中本地缓存
  const nCloud = stats.cloud;
  const a1b = await heroMod.loadHeroAssets('wanjie_hero');
  assert.strictEqual(a1b.cacheHit, true);
  assert.strictEqual(stats.cloud, nCloud, '命中缓存不应再次下载');
  console.log('[OK] 重复加载命中本地缓存');

  // 3. 第二个 hero_id 独立目录 / 独立资产
  const a2 = await heroMod.loadHeroAssets('hero_050602');
  assert.strictEqual(a2.cacheHit, false);
  assert.strictEqual(a2.armatureName, 'hero_050602');
  assert.notStrictEqual(a2.ske._uuid, a1.ske._uuid, '双角色骨架 UUID 必须不同');
  assert.notStrictEqual(a2.atlas._uuid, a1.atlas._uuid, '双角色图集 UUID 必须不同');
  assert.strictEqual(a2.atlas._texture.mipmaps[0]._width, 1024);
  assert.strictEqual(a2.ske.dragonBonesJson, h2.ske);
  assert.ok(files.has(USER_DATA + '/hero_assets/hero_050602_' + tag + '/tex.png'));
  console.log('[OK] 切换第二个 hero_id 独立显示且不串纹理');

  // 4. 同时加载敌我两个不同角色
  const pair = await heroMod.loadHeroAssets('hero_050602', 'wanjie_hero');
  assert.strictEqual(pair.enemy.armatureName, 'hero_050602');
  assert.strictEqual(pair.player.armatureName, 'wanjie_hero');
  assert.notStrictEqual(pair.enemy.atlas._texture, pair.player.atlas._texture);
  console.log('[OK] 敌我双角色并行加载，资产实例互不共享');

  // 5. attachHero 使用各自 armatureName 与 HandSocket
  const role = { root: new Node('RoleRoot'), nodes: { RoleRoot: {}, HandSocket: {}, Body: {} } };
  const att = heroMod.attachHero(role, pair.enemy);
  assert.strictEqual(att.display.armatureName, 'hero_050602');
  assert.ok(att.socketNode, 'HandSocket 挂点应存在');
  assert.strictEqual(att.display.anim.name, 'idle');
  assert.strictEqual(att.display.anim.times, 0, 'idle 必须无限循环');
  assert.strictEqual(role.nodes.Body.active, false, '占位部件应关闭');
  console.log('[OK] attachHero 按 hero armatureName 挂载与无限循环待机');

  // 6. 旧 cacheTag 清理 + LRU（maxHeroes=4）
  put(USER_DATA + '/hero_assets/wanjie_hero_v3/ske.json', 'old-cache');
  assert.ok(files.has(USER_DATA + '/hero_assets/wanjie_hero_v3/ske.json'));
  const lruHeroes = ['h_a', 'h_b', 'h_c', 'h_d', 'h_e'];
  for (const id of lruHeroes) seedCloudHero(id, 512, 512);
  for (const id of lruHeroes) await heroMod.loadHeroAssets(id);
  assert.strictEqual(files.has(USER_DATA + '/hero_assets/wanjie_hero_v3/ske.json'), false, '旧 cacheTag 目录应被清理');
  const idx = JSON.parse(files.get(USER_DATA + '/hero_assets/index.json').toString('utf8'));
  assert.ok(Object.keys(idx).length <= 4, '缓存目录数应受 maxHeroes=4 限制: ' + Object.keys(idx).join(','));
  assert.strictEqual(files.has(USER_DATA + '/hero_assets/h_a_' + tag + '/ske.json'), false, '最久未用 h_a 应被淘汰');
  assert.strictEqual(files.has(USER_DATA + '/hero_assets/h_e_' + tag + '/ske.json'), true, '最新 h_e 应保留');
  console.log('[OK] LRU 缓存淘汰与旧 cacheTag 清理');

  // 7. 公网失败降级云主路 fileID
  const fallbackId = 'h_fallback';
  const fb = seedCloudHero(fallbackId, 600, 600);
  for (const name of ['ske.json', 'tex.json', 'tex.png']) {
    httpFiles.delete(publicRoot + fallbackId + '/' + name);
  }
  const nCloudFb = stats.cloud;
  const af = await heroMod.loadHeroAssets(fallbackId);
  assert.strictEqual(af.armatureName, fallbackId);
  assert.strictEqual(af.ske.dragonBonesJson, fb.ske);
  assert.ok(stats.cloud >= nCloudFb + 3, '应降级走云主路 fileID');
  console.log('[OK] 公网网关失败自动降级云主路 fileID');

  // 8. saveFile 失败时直接用临时文件（不读不存在的缓存路径）
  const tempId = 'h_temp_only';
  const tp = seedCloudHero(tempId, 700, 700);
  failSave = true;
  const at = await heroMod.loadHeroAssets(tempId);
  failSave = false;
  assert.strictEqual(at.armatureName, tempId);
  assert.strictEqual(at.ske.dragonBonesJson, tp.ske);
  assert.strictEqual(at.atlas._texture.mipmaps[0]._width, 700);
  console.log('[OK] USER_DATA_PATH 写入失败时回退临时文件仍可显示');

  // 8b. urlBase 角色（1001/1002）跳过云端直接走 jsDelivr CDN
  const cdnId = 'wanjie_hero_1001';
  const cdnBase = 'https://cdn.jsdelivr.net/gh/Da-Wen-Xi/MyriadWorlds_ART@main/loongbones_packs/' + cdnId + '/';
  const cdnSke = JSON.stringify({ version: '5.5', armature: [{ name: cdnId, animation: [{ name: 'skill0' }, { name: 'skill1' }, { name: 'skill4' }] }] });
  const cdnTex = JSON.stringify({ SubTexture: [] });
  httpFiles.set(cdnBase + 'ske.json', Buffer.from(cdnSke));
  httpFiles.set(cdnBase + 'tex.json', Buffer.from(cdnTex));
  httpFiles.set(cdnBase + 'tex.png', png(4096, 2000));
  sandbox.__heroManifest.heroes[cdnId] = { urlBase: cdnBase, files: ['ske.json', 'tex.json', 'tex.png'] };
  const nCloudBefore = stats.cloud, nHttpBefore = stats.http;
  const ac = await heroMod.loadHeroAssets(cdnId);
  assert.strictEqual(stats.cloud, nCloudBefore, '带 urlBase 的角色不应走云端下载');
  assert.strictEqual(stats.http, nHttpBefore + 3, '带 urlBase 的角色应直接走 CDN 三件套');
  assert.strictEqual(ac.ske.dragonBonesJson, cdnSke);
  assert.strictEqual(ac.armatureName, cdnId);
  console.log('[OK] urlBase 角色跳过云端直连 jsDelivr CDN 下载');

  // 9. 回归：BattleWorld 模块中 s=Graphics，绝不能用 s.RoleRoot 隐藏占位，否则 RoleRoot 自身被关掉
  const loadBody = RUNTIME.buildBattleLoadBody('wanjie_hero');
  assert.ok(!loadBody.includes('s.RoleRoot'), 'BattleWorld 的 s 是 Graphics，不可用于读取 RoleRoot');
  assert.ok(loadBody.includes('"RoleRoot"'), '加载期隐藏占位必须使用字面量 RoleRoot 保留父节点');
  const hiddenRole = { root: new Node('RoleRoot'), nodes: { RoleRoot: {}, HandSocket: {}, Body: {} } };
  hiddenRole.root.active = false;
  hiddenRole.nodes.RoleRoot.active = false;
  heroMod.attachHero(hiddenRole, pair.player);
  assert.strictEqual(hiddenRole.root.active, true, '挂载真实骨骼后必须恢复 RoleRoot 可见');
  console.log('[OK] 云加载期只隐藏占位部件，RoleRoot 始终可见（真机空白回归）');

  // 9b. Spine 3.8 分支：hero_0501 走引擎内置 cc.sp，不触碰 DragonBones 资产
  const spId = 'hero_0501_spine_test';
  const spSke = JSON.stringify({ skeleton: { spine: '3.8.84' }, bones: [{ name: 'root' }], animations: { idle: {} } });
  const spAtlas = 'hero_0501_clean.png\nsize: 2048,2048\nformat: RGBA8888\n';
  seedCloudHero(spId, 2048, 2310);
  cloudFiles.set(fileIdRoot + spId + '/ske.json', Buffer.from(spSke));
  cloudFiles.set(fileIdRoot + spId + '/tex.json', Buffer.from(spAtlas));
  httpFiles.set(publicRoot + spId + '/ske.json', Buffer.from(spSke));
  httpFiles.set(publicRoot + spId + '/tex.json', Buffer.from(spAtlas));
  sandbox.__heroManifest.heroes[spId] = { engine: 'spine', display: { scale: 0.128, x: 12, y: 77.8 } };
  const asp = await heroMod.loadHeroAssets(spId);
  assert.strictEqual(asp.engine, 'spine');
  assert.strictEqual(asp.spineData._atlasText, spAtlas);
  assert.strictEqual(asp.spineData.textureNames[0], 'hero_0501_clean.png');
  const spRole = { root: new Node('RoleRoot'), nodes: { RoleRoot: {}, HandSocket: {}, Body: {} } };
  const attached = heroMod.attachHero(spRole, asp);
  assert.strictEqual(attached.display.constructor.name, 'Skeleton');
  assert.strictEqual(attached.display.anim.name, 'idle');
  assert.strictEqual(attached.display.anim.loop, true);
  assert.strictEqual(spRole.root.active, true);
  console.log('[OK] Spine 3.8 角色走 cc.sp 加载并挂载 Skeleton（不串 DragonBones）');

  // 10. 主包体积门控
  const sizeOut = execFileSync(process.execPath, [path.join(ROOT, 'tools', 'check_package_size.js')], { encoding: 'utf8' });
  assert.ok(sizeOut.includes('OK:'), '主包体积门控未通过');
  console.log('[OK] ' + sizeOut.split('\n').find(l => l.includes('total')).trim());

  console.log('\nHERO_LOADER_TEST_PASS 12/12');
})().catch(err => {
  console.error(err);
  process.exit(1);
});
