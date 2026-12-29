#!/usr/bin/env node
/**
 * 把最新的 DragonBones 三件套直接注入 Cocos Creator 微信小游戏构建产物，
 * 并同步源工程 .meta，避免必须重跑 Cocos 构建。
 *
 * 用法：node tools/patch_wechat_build_assets.js
 */
const fs = require('fs');
const path = require('path');

const GAME_ROOT = path.resolve(__dirname, '..');
const ART_ROOT = path.resolve(GAME_ROOT, '..', 'MyriadWorlds_ART');
const ASSET_DIR = path.join(ART_ROOT, 'assets', 'resources', 'dragonbones', 'wanjie_hero');
const BUILD_ASSETS = path.join(ART_ROOT, 'build', 'wechatgame', 'wechatgame', 'assets', 'resources');
const IMPORT_DIR = path.join(BUILD_ASSETS, 'import');
const LOADER_RUNTIME = require('./hero_loader_runtime');
const CLOUD_CFG = JSON.parse(fs.readFileSync(path.join(__dirname, 'hero_cloud_config.json'), 'utf8'));
const CLOUD_MODE = (CLOUD_CFG.mode || 'cloud') !== 'local';
const CLOUD_PREFIX = (CLOUD_CFG.fileIdPrefix || ('cloud://' + CLOUD_CFG.env + '/heroes/wanjie_hero/')).trim();
const PUBLIC_BASE = (CLOUD_CFG.publicBaseUrl || ('https://' + CLOUD_CFG.env + '.api.tcloudbasegateway.com/v1/storages/object/heroes/heroes/wanjie_hero/')).trim();
const CACHE_TAG = (CLOUD_CFG.cacheTag || 'v1').trim();
const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNgYGBgAAAABQABeqhXUAAAAABJRU5ErkJggg==',
  'base64'
);

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.isFile() && p.endsWith('.json')) out.push(p);
  }
  return out;
}

function findImport(typeTag) {
  const hit = walk(IMPORT_DIR).find(f => {
    const d = JSON.parse(fs.readFileSync(f, 'utf8'));
    const raw = Array.isArray(d[3]) ? d[3][0] : d[3];
    const cls = Array.isArray(raw) ? raw[0] : raw;
    return cls === typeTag;
  });
  if (!hit) throw new Error('构建包缺少资源类型: ' + typeTag);
  return hit;
}

function main() {
  const skeText = fs.readFileSync(path.join(ASSET_DIR, 'wanjie_hero_ske.json'), 'utf8');
  const atlasText = fs.readFileSync(path.join(ASSET_DIR, 'wanjie_hero_tex.json'), 'utf8');
  const atlasObj = JSON.parse(atlasText);
  // 云模式：主包内只留 1×1 透明占位 PNG（运行时从云下载真实图集替换纹理）
  const png = CLOUD_MODE ? PNG_1X1 : fs.readFileSync(path.join(ASSET_DIR, 'wanjie_hero_tex.png'));
  const W = CLOUD_MODE ? 1 : atlasObj.width;
  const H = CLOUD_MODE ? 1 : atlasObj.height;

  // 1. DragonBonesAsset
  //    d[4] = 预展开描述符副本（运行时不读），d[5] = 运行时反序列化数据。
  //    完整骨架只在 loadHeroAssets 的内联变量中存一份，d[4]/d[5] 均留最小合法
  //    占位（避免 Cocos init 时 _dragonBonesJson 为空崩溃），避免主包重复膨胀。
  const minSke = JSON.stringify({
    version: '5.5', name: 'wanjie_hero_ske',
    armature: [{ name: 'wanjie_hero', bone: [{ name: 'root' }], slot: [], skin: [], animation: [] }]
  });
  const skeFile = findImport('dragonBones.DragonBonesAsset');
  const skeArr = JSON.parse(fs.readFileSync(skeFile, 'utf8'));
  for (const idx of [4, 5]) {
    skeArr[idx][0][1] = 'wanjie_hero_ske';
    skeArr[idx][0][2] = minSke;
  }
  fs.writeFileSync(skeFile, JSON.stringify(skeArr));

  // 2. DragonBonesAtlasAsset（同理，只留最小合法图集描述符）
  const atlasFile = findImport('dragonBones.DragonBonesAtlasAsset');
  const atlasArr = JSON.parse(fs.readFileSync(atlasFile, 'utf8'));
  const minAtlas = { name: atlasObj.name, imagePath: atlasObj.imagePath,
    width: atlasObj.width, height: atlasObj.height, scale: 1, SubTexture: [] };
  for (const idx of [4, 5]) {
    atlasArr[idx][0][1] = atlasObj.name;
    atlasArr[idx][0][2] = JSON.stringify(minAtlas);
    atlasArr[idx][0][3] = minAtlas;
  }
  fs.writeFileSync(atlasFile, JSON.stringify(atlasArr));

  // 3. ImageAsset 原生 PNG（唯一 native PNG）
  const nativePng = path.join(BUILD_ASSETS, 'native', 'ed', 'ed4755f1-7139-4a7e-8116-b37566f4a942.png');
  if (!fs.existsSync(nativePng)) throw new Error('未找到 native 图集 PNG');
  fs.writeFileSync(nativePng, png);
  const imgFile = findImport('cc.ImageAsset');
  const imgArr = JSON.parse(fs.readFileSync(imgFile, 'utf8'));
  imgArr[5][0].w = W;
  imgArr[5][0].h = H;
  fs.writeFileSync(imgFile, JSON.stringify(imgArr));

  // 4. SpriteFrame 指向整张图集（DragonBones 不依赖，但保持引擎内一致）
  const sfData = {
    name: atlasObj.name,
    rect: { x: 0, y: 0, width: W, height: H },
    offset: { x: 0, y: 0 },
    originalSize: { width: W, height: H },
    rotated: false,
    capInsets: [0, 0, 0, 0],
    vertices: {
      rawPosition: [-W / 2, -H / 2, 0, W / 2, -H / 2, 0, -W / 2, H / 2, 0, W / 2, H / 2, 0],
      indexes: [0, 1, 2, 2, 1, 3],
      uv: [0, H, W, H, 0, 0, W, 0],
      nuv: [0, 1, 1, 1, 0, 0, 1, 0],
      minPos: { x: -W / 2, y: -H / 2, z: 0 },
      maxPos: { x: W / 2, y: H / 2, z: 0 }
    },
    packable: true,
    pixelsToUnit: 100,
    pivot: { x: 0.5, y: 0.5 },
    meshType: 0
  };
  const sfFile = findImport('cc.SpriteFrame');
  const sfArr = JSON.parse(fs.readFileSync(sfFile, 'utf8'));
  sfArr[5][0] = sfData;
  fs.writeFileSync(sfFile, JSON.stringify(sfArr));

  // 5. 同步源工程 png.meta 的 spriteFrame 用户数据
  const metaPath = path.join(ASSET_DIR, 'wanjie_hero_tex.png.meta');
  const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
  const sfUd = meta.subMetas.f9941.userData;
  Object.assign(sfUd, {
    trimType: 'none', rotated: false,
    offsetX: 0, offsetY: 0, trimX: 0, trimY: 0,
    width: W, height: H, rawWidth: W, rawHeight: H,
    vertices: sfData.vertices
  });
  fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2) + '\n');

  // 6. 同步 DragonBonesHero.ts 的尺寸校准 + 清单驱动的多角色云端加载器
  //    到构建包编译脚本（含 BattleWorld 双角色挂载与切换 API）。
  const mainJsPath = path.join(ART_ROOT, 'build', 'wechatgame', 'wechatgame', 'assets', 'main', 'index.js');
  const mainJs = fs.readFileSync(mainJsPath, 'utf8');
  const patchedJs = LOADER_RUNTIME.patchMainJs(mainJs, { cloudMode: CLOUD_MODE });
  fs.writeFileSync(mainJsPath, patchedJs);

  console.log('PATCH BUILD ASSETS OK');
  console.log('  ske', path.basename(skeFile), skeText.length, 'chars');
  console.log('  atlas', path.basename(atlasFile), atlasObj.SubTexture.length, 'subtextures');
  console.log('  png', W + 'x' + H, png.length, 'bytes');
}

main();
