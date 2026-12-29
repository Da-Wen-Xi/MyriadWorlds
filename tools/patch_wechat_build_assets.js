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

  // 6. 同步 DragonBonesHero.ts 的尺寸校准到构建包编译脚本
  const mainJsPath = path.join(ART_ROOT, 'build', 'wechatgame', 'wechatgame', 'assets', 'main', 'index.js');
  const mainJs = fs.readFileSync(mainJsPath, 'utf8');
  const oldStart = 'attachHero:function(e,o){';
  const oldEnd = 'loadHeroAssets:function(){';
  const s0 = mainJs.indexOf(oldStart);
  const s1 = mainJs.indexOf(oldEnd, s0);
  if (s0 < 0 || s1 < 0) throw new Error('未找到构建包中的 attachHero 编译片段');
  const newBody = 'attachHero:function(e,o){' +
    'var n=new a("DragonBonesHero");e.root.addChild(n),' +
    'n.addComponent(r).setContentSize(77,135);' +
    'var d=n.addComponent(t.ArmatureDisplay);' +
    'd.dragonAsset=o.ske,d.dragonAtlasAsset=o.atlas,d.armatureName=i,' +
    'n.setPosition(12,77.8,0),n.setScale(0.128,0.128,1),d.playAnimation("idle",0);' +
    'var c=null,l=(d.querySocketPathByName("HandSocket")||[]).concat(d.querySocketPathByName("youshou2")||[]);' +
    'if(l.length>0){c=new a("DB_HandSocket"),n.addChild(c),c.addComponent(r).setContentSize(1,1);' +
    'var u=new t.DragonBoneSocket;u.path=l[0],u.target=c,d.sockets=[u]}' +
    'Object.keys(e.nodes).forEach((function(o){o!==s.RoleRoot&&o!==s.HandSocket&&(e.nodes[o].active=!1)}));' +
    'return{display:d,socketNode:c}},';
  let patchedJs = mainJs.slice(0, s0) + newBody + mainJs.slice(s1);

  // 7. 绕开微信端 DragonBones 紧凑反序列化字段为空的问题：
  //    仍由 Cocos 的 resources.load 实例化两个资产对象，再把已校验的
  //    骨架 / 图集 JSON 与真实 Texture2D 直接写入运行时字段。
  const laStart = patchedJs.indexOf('loadHeroAssets:function(){');
  const rfIdx = patchedJs.indexOf('o._RF.push({},"0ee3bryz', laStart);
  if (laStart < 0 || rfIdx < 0) throw new Error('未找到构建包中的 loadHeroAssets 编译片段');
  let newLoad;
  if (CLOUD_MODE) {
    // 纯云端模式：主包不含任何立绘 JSON / PNG，运行时按云存储 fileID 下载
    // 到 wx.env.USER_DATA_PATH 缓存，再替换 Cocos 资产对象的纹理与骨架数据。
    newLoad = 'loadHeroAssets:function(){' +
      'var PFX='+JSON.stringify(CLOUD_PREFIX)+',URL_BASE='+JSON.stringify(PUBLIC_BASE)+',HERO="wanjie_hero",TAG='+JSON.stringify(CACHE_TAG)+';' +
      'var FS=wx.getFileSystemManager(),DIR=wx.env.USER_DATA_PATH+"/hero_assets/"+HERO+"_"+TAG+"/";' +
      'try{FS.mkdirSync(DIR,true)}catch(_){}' +
      'function ok(p){try{FS.accessSync(p);return !0}catch(_){return !1}}' +
      'function fetch(name){var dest=DIR+name;if(ok(dest))return Promise.resolve(dest);' +
      'var id=PFX+name,url=URL_BASE+name;' +
      'function step(i){if(i>=2)return Promise.reject(new Error("cloud fetch failed: "+name));' +
      'return new Promise(function(R,J){' +
      'if(i===0){if(wx.cloud&&wx.cloud.downloadFile)wx.cloud.downloadFile({fileID:id,success:function(r){R(r.tempFilePath)},fail:J});else J(new Error("no wx.cloud"))}' +
      'else wx.downloadFile({url:url,success:function(r){R(r.tempFilePath)},fail:J})' +
      '}).then(function(tmp){return new Promise(function(R){FS.saveFile({tempFilePath:tmp,filePath:dest,success:function(){R(dest)},fail:function(){R(tmp)}})})})' +
      '.catch(function(e){console.warn("[DB-CLOUD-RETRY]",name,i,e&&e.errMsg);return step(i+1)})}return step(0)}' +
      'function img(p){return new Promise(function(R,J){var im=wx.createImage();im.onload=function(){R(im)};im.onerror=J;im.src=p})}' +
      'if(wx.cloud&&wx.cloud.init)wx.cloud.init({env:wx.cloud.DYNAMIC_CURRENT_ENV,traceUser:!0});' +
      'return Promise.all([fetch("ske.json"),fetch("tex.json"),fetch("tex.png")]).then(function(ps){' +
      'var SK=FS.readFileSync(ps[0],"utf8"),AK=FS.readFileSync(ps[1],"utf8");' +
      'return new Promise(function(R,J){n.load(d+"/wanjie_hero_ske",t.DragonBonesAsset,function(e,ske){' +
      'if(e||!ske)return J(e||new Error("ske load failed"));' +
      'n.load(d+"/wanjie_hero_tex",t.DragonBonesAtlasAsset,function(e,atlas){' +
      'if(e||!atlas)return J(e||new Error("atlas load failed"));' +
      'img(ps[2]).then(function(im){var tex=atlas._texture,ia=tex&&tex.image;' +
      'if(!ia)ia=new t.ImageAsset();' +
      'ia._nativeData=im;ia._width=im.width;ia._height=im.height;' +
      'tex.mipmaps=[ia];' +
      'ske.dragonBonesJson=SK;atlas._atlasJson=AK,atlas._atlasJsonData=JSON.parse(AK);' +
      'console.log("[DB-CLOUD]",SK.length,atlas._atlasJsonData.SubTexture.length,im.width,im.height);' +
      'R({ske:ske,atlas:atlas})}).catch(J)})})})})}';
  } else {
    // 本地过渡模式：云端 fileIdPrefix 尚未配置时，先内联已校验的数据保证预览可用
    const skeLiteral = JSON.stringify(skeText);
    const atlasLiteral = JSON.stringify(atlasText);
    newLoad = 'loadHeroAssets:function(){' +
      'var SK='+skeLiteral+',AK='+atlasLiteral+';' +
      'return new Promise((function(res,rej){' +
      'n.load(d+"/wanjie_hero_ske",t.DragonBonesAsset,(function(e,ske){' +
      'if(e||!ske)return rej(e||new Error("ske load failed"));' +
      'n.load(d+"/wanjie_hero_tex",t.DragonBonesAtlasAsset,(function(e,atlas){' +
      'if(e||!atlas)return rej(e||new Error("atlas load failed"));' +
      'ske.dragonBonesJson=SK;' +
      'atlas._atlasJson=AK,atlas._atlasJsonData=JSON.parse(AK);' +
      'console.log("[DB]",ske.dragonBonesJson.length,atlas._atlasJsonData.SubTexture.length,atlas._texture&&atlas._texture.width,atlas._texture&&atlas._texture.height);' +
      'res({ske:ske,atlas:atlas})' +
      '}))}))}))}' ;
  }
  patchedJs = patchedJs.slice(0, laStart) + newLoad + '}),' + patchedJs.slice(rfIdx);
  fs.writeFileSync(mainJsPath, patchedJs);

  console.log('PATCH BUILD ASSETS OK');
  console.log('  ske', path.basename(skeFile), skeText.length, 'chars');
  console.log('  atlas', path.basename(atlasFile), atlasObj.SubTexture.length, 'subtextures');
  console.log('  png', W + 'x' + H, png.length, 'bytes');
}

main();
