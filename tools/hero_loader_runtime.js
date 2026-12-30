#!/usr/bin/env node
/**
 * 清单驱动的 DragonBones 云端加载器（注入 Cocos 微信构建包的 ES5 运行时源码）。
 *
 * 由 tools/patch_wechat_build_assets.js（ART 构建产物）与
 * tools/patch_game_loader.js（游戏根产物）共用，保证两端注入代码完全一致。
 *
 * 设计约束：
 * - 主包只嵌入 tools/hero_packs/manifest.json 的小型清单与云环境配置，不含立绘资源。
 * - 按 hero_id 拼出 fileID/公网 URL，下载到 wx.env.USER_DATA_PATH/hero_assets/<hero>_<cacheTag>/。
 * - 缓存索引 index.json 记录 used 时间戳与体积，按数量/体积 LRU 清理，并删除旧 cacheTag 目录。
 * - 每个 hero_id 构造独立的 DragonBonesAsset / DragonBonesAtlasAsset / Texture2D 实例与
 *   唯一 _uuid，支持同时挂载两个不同角色（敌方/我方）且不串纹理。
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const CFG_PATH = path.join(__dirname, 'hero_cloud_config.json');
const MANIFEST_PATH = path.join(__dirname, 'hero_packs', 'manifest.json');

function loadInputs() {
  const cfg = JSON.parse(fs.readFileSync(CFG_PATH, 'utf8'));
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  const env = cfg.env;
  const bucket = cfg.bucket || 'heroes';
  const tag = cfg.cacheTag || 'v5';
  const lastHero = 'wanjie_hero';
  const prefix = (cfg.fileIdPrefix || '').trim();
  const publicUrl = (cfg.publicBaseUrl || '').trim();
  const fileIdRoot = prefix.endsWith(lastHero + '/')
    ? prefix.slice(0, -(lastHero.length + 1))
    : 'cloud://' + env + '.' + bucket + '/heroes/';
  const publicRoot = publicUrl.endsWith(lastHero + '/')
    ? publicUrl.slice(0, -(lastHero.length + 1))
    : 'https://' + env + '.api.tcloudbasegateway.com/v1/storages/object/heroes/heroes/';
  return { cfg, manifest, env, bucket, tag, fileIdRoot, publicRoot };
}

/**
 * 生成 execute 函数体内、loadHeroAssets 之前的辅助声明与 loadHeroAssets 方法源码。
 * 依赖注入作用域中的局部变量：e(require)、n(resources)、t(dragonBones)、d(资源目录)。
 */
function buildHeroLoaderSource() {
  const { cfg, manifest, tag, fileIdRoot, publicRoot } = loadInputs();
  const cfgLiteral = JSON.stringify({
    tag, fileIdRoot, publicRoot, maxHeroes: 4, maxBytes: 24 * 1024 * 1024,
    bundleDir: 'assets/hero/',
    bundleHeroes: cfg.bundleHeroes || ['wanjie_hero']
  });
  const manLiteral = JSON.stringify(manifest);
  return `
var HC_CFG=${cfgLiteral},HC_MAN=${manLiteral},HC_FS=null;
GameGlobal.__heroManifest=HC_MAN;
// 等待 ArmatureDisplay 完成 __preload/_buildArmature 后再播动画；
// 并显式把实时骨架加入 DragonBones 时钟（onEnable 早于 __preload 时会漏注册）
function hcPlayReady(d,anim,times){
  var tries=0;
  function go(){
    if(!d)return !1;
    var names=d.getAnimationNames?d.getAnimationNames(d.armatureName):null;
    // 新英雄包带 stand（站立 POSE），优先于原 idle；旧英雄包无 stand/skill* 时自动降级
    if(names&&names.length){
      if(anim==="idle"&&names.indexOf("stand")>=0)anim="stand";
      if(names.indexOf(anim)<0){
        var fb=["stand","idle","pose"];
        for(var fi=0;fi<fb.length;fi++)if(names.indexOf(fb[fi])>=0){anim=fb[fi];break}
        if(names.indexOf(anim)<0)anim=names[0]
      }
    }
    if(d._armature&&(!names||names.indexOf(anim)>=0)){
      try{
        var clock=d._factory&&d._factory._dragonBones&&d._factory._dragonBones.clock;
        if(clock&&clock.add)clock.add(d._armature);
        d.playAnimation(anim,void 0===times?0:times);
        return !0
      }catch(err){console.warn("[DB-PLAY]",anim,err);return !1}
    }
    if(d.node&&"function"===typeof setTimeout&&++tries<40)return setTimeout(go,50),!1;
    try{d.playAnimation(anim,void 0===times?0:times)}catch(err){console.warn("[DB-PLAY]",anim,err)}
    return !1
  }
  return go()
}
GameGlobal.__hcPlayReady=hcPlayReady;
function hcAttachHero(e,o){
  var disp=(HC_MAN.heroes&&HC_MAN.heroes[o.heroId]&&HC_MAN.heroes[o.heroId].display)||{},
    sc=disp.scale||0.128,dx=void 0===disp.x?12:disp.x,dy=void 0===disp.y?77.8:disp.y;
  if(o.engine==="spine"&&o.spineData){
    var CC0=GameGlobal.__wjCC||{},SP=CC0.sp||(o&&o.sp)||null;
    if(!SP||!SP.Skeleton||!SP.SkeletonData)throw new Error("spine runtime unavailable");
    var sn=new a("SpineHero");e.root.addChild(sn);
    sn.addComponent(r).setContentSize(77,135);
    var sk=sn.addComponent(SP.Skeleton);
    sk.skeletonData=o.spineData;
    sn.setPosition(dx,dy,0),sn.setScale(sc,sc,1),sn.angle=disp.angle||0;
    try{sk.setAnimation(0,"idle",!0)}catch(err){console.warn("[SP-ANIM]",err)}
    Object.keys(e.nodes).forEach(function(k){k!==s.RoleRoot&&k!==s.HandSocket&&(e.nodes[k].active=!1)});
    e.root.active=!0;
    return{display:sk,socketNode:null,spineNode:sn}
  }
  var n=new a("DragonBonesHero");e.root.addChild(n),
  n.addComponent(r).setContentSize(77,135);
  var d=n.addComponent(t.ArmatureDisplay);
  d.dragonAsset=o.ske,d.dragonAtlasAsset=o.atlas,d.armatureName=o.armatureName||i,
  n.setPosition(dx,dy,0),n.setScale(sc,sc,1),n.angle=disp.angle||0,hcPlayReady(d,"idle",0);
  var c=null,l=(d.querySocketPathByName("HandSocket")||[]).concat(d.querySocketPathByName("youshou2")||[]);
  if(l.length>0){c=new a("DB_HandSocket"),n.addChild(c),c.addComponent(r).setContentSize(1,1);
  var u=new t.DragonBoneSocket;u.path=l[0],u.target=c,d.sockets=[u]}
  Object.keys(e.nodes).forEach((function(o){o!==s.RoleRoot&&o!==s.HandSocket&&(e.nodes[o].active=!1)}));
  // 无论此前是否因加载期隐藏过占位，挂载真实骨骼后必须恢复 RoleRoot 可见
  e.root.active=!0;
  return{display:d,socketNode:c}
}
function hcClone(o){if(!o)return o;return Object.assign(Object.create(Object.getPrototypeOf(o)),o)}
function hcFs(){return HC_FS||(HC_FS=wx.getFileSystemManager())}
function hcRoot(){return wx.env.USER_DATA_PATH+"/hero_assets/"}
function hcMkdir(dir){try{hcFs().mkdirSync(dir,!0)}catch(_){}}
function hcIndex(){try{return JSON.parse(hcFs().readFileSync(hcRoot()+"index.json","utf8"))||{}}catch(_){return {}}}
function hcSaveIndex(idx){hcMkdir(hcRoot());try{hcFs().writeFileSync(hcRoot()+"index.json",JSON.stringify(idx),"utf8")}catch(_){}}
function hcRm(dir){var F=hcFs();try{F.rmdirSync(dir,{recursive:!0});return !0}catch(_){}try{var es=F.readdirSync(dir);for(var k=0;k<es.length;k++){var p=dir+"/"+es[k];try{F.statSync(p).isDirectory()?hcRm(p):F.unlinkSync(p)}catch(_){}}F.rmdirSync(dir);return !0}catch(_){return !1}}
function hcDir(hero){return hcRoot()+hero+"_"+HC_CFG.tag+"/"}
function hcPrune(hero){
  var F=hcFs(),R=hcRoot(),idx=hcIndex(),changed=!1,names=[];
  try{names=F.readdirSync(R)}catch(_){return idx}
  for(var i=0;i<names.length;i++){
    var nm=names[i],full=R+nm;
    try{if(!F.statSync(full).isDirectory())continue}catch(_){continue}
    var suffix="_"+HC_CFG.tag;
    if(nm===hero+suffix)continue;
    // 只清旧 cacheTag 目录；同 tag 目录一律交给下方 LRU 处理，避免并行加载时误删
    if(nm.slice(-suffix.length)!==suffix){
      hcRm(full);delete idx[nm];changed=!0;
    }
  }
  var live=Object.keys(idx).filter(function(k){return k!==hero+"_"+HC_CFG.tag});
  var total=0;
  for(var j=0;j<live.length;j++)total+=Number(idx[live[j]].bytes||0);
  live.sort(function(a,b){return Number(idx[a].used||0)-Number(idx[b].used||0)});
  while((live.length>=HC_CFG.maxHeroes||total>HC_CFG.maxBytes)&&live.length>0){
    var old=live.shift(),sz=Number(idx[old].bytes||0);
    if(hcRm(R+old)){delete idx[old];total-=sz;changed=!0}
  }
  if(changed)hcSaveIndex(idx);
  return idx;
}
function hcFetch(hero,name,dir){
  var F=hcFs(),dest=dir+name;
  try{F.accessSync(dest);return Promise.resolve({path:dest,cached:!0,source:"cache"})}
  catch(_){}
  // 首屏保底角色三件套随代码包下发，走与 assets/battle_bg.jpg 完全一致的链路：
  // 真机不依赖云凭证、downloadFile 合法域名或 USER_DATA_PATH，彻底消除占位方框人。
  if((HC_CFG.bundleHeroes||[]).indexOf(hero)>=0){
    try{
      var bd=F.readFileSync(HC_CFG.bundleDir+name);
      return Promise.resolve({path:HC_CFG.bundleDir+name,cached:!1,saved:!0,source:"bundle",size:bd.byteLength})
    }catch(_){}
  }
  var def=HC_MAN.heroes&&HC_MAN.heroes[hero],urlBase=def&&def.urlBase,skeUrl=def&&def.skeUrl;
  var overSke=name==="ske.json"&&skeUrl;
  var id=HC_CFG.fileIdRoot+hero+"/"+name,url=(urlBase||HC_CFG.publicRoot+hero+"/")+name;
  // PG 模式桶的 cloud:// fileID 在真机 wx.cloud.downloadFile 会报 -403003 empty download url；
  // 真机优先走已配置的公网网关（同一云存储、HTTP 200），云主路仅作兜底。
  var steps=urlBase?[1]:[1,0];
  if(overSke&&steps.indexOf(2)<0)steps.push(2);
  function persist(tmp){
    // wx.downloadFile 在 PC/部分基础库返回 http://tmp/<hash> 虚拟临时路径，
    // saveFile 对其可能失败并消耗临时文件；优先 readFileSync+writeFileSync 直写落盘。
    // 绝不返回不可读的临时路径，否则后续 readFileSync 会报 not found。
    try{
      var data=F.readFileSync(tmp);
      F.writeFileSync(dest,data);
      return Promise.resolve({path:dest,cached:!1,saved:!0});
    }catch(e1){
      return new Promise(function(R,J){
        F.saveFile({tempFilePath:tmp,filePath:dest,success:function(){R({path:dest,cached:!1,saved:!0})},fail:function(e2){J(e2||e1)}})
      }).catch(function(e2){
        try{F.accessSync(dest);return{path:dest,cached:!1,saved:!0}}
        catch(_){throw e2}
      });
    }
  }
  function step(k){
    if(k>=steps.length)return Promise.reject(new Error("cloud fetch failed: "+hero+"/"+name));
    var i=steps[k];
    return new Promise(function(R,J){
      var settled=!1,tm=null;
      function clr(){if(tm&&typeof clearTimeout==="function")clearTimeout(tm)}
      function ok(v){if(!settled){settled=!0;clr();R(v)}}
      function no(e){if(!settled){settled=!0;clr();J(e)}}
      tm=typeof setTimeout==="function"?setTimeout(function(){no(new Error("download timeout 15s: "+hero+"/"+name))},15000):null;
      try{
        if(i===0){if(wx.cloud&&wx.cloud.downloadFile)wx.cloud.downloadFile({fileID:id,success:function(r){ok(r.tempFilePath)},fail:no});else no(new Error("no wx.cloud"))}
        else wx.downloadFile({url:(i===2?skeUrl:url),success:function(r){ok(r.tempFilePath)},fail:no})
      }catch(e){no(e)}
    }).then(persist)
      .then(function(o){o.source=i===0?"cloud":(i===2?"cdn":"http");return o})
      .catch(function(err){
        var m=err&&(err.errMsg||err.message||err);
        GameGlobal.__hcLastErr={hero:hero,name:name,step:i,err:m};
        var lg=GameGlobal.__hcErrLog||(GameGlobal.__hcErrLog=[]);
        lg.push({hero:hero,name:name,step:i,err:m,url:(i===0?id:(i===2?skeUrl:url))});
        if(lg.length>24)lg.shift();
        console.warn("[DB-CLOUD-RETRY]",hero,name,i,m);
        return step(k+1)
      })
  }
  return step(0)
}
function hcLoad(hero,retry){
  var heroId=hero||"wanjie_hero",F=hcFs(),dir=hcDir(heroId);
  hcMkdir(hcRoot());
  hcMkdir(dir);
  var idx=hcPrune(heroId);
  try{if(wx.cloud&&wx.cloud.init)wx.cloud.init({env:wx.cloud.DYNAMIC_CURRENT_ENV,traceUser:!0})}
  catch(e){console.warn("[DB-CLOUD-INIT]",e&&(e.errMsg||e.message||e))}
  // 串行下载三件套，避免并发临时文件竞争；失败立即进入下一下载源
  return hcFetch(heroId,"ske.json",dir)
    .then(function(a){return hcFetch(heroId,"tex.json",dir).then(function(b){return[a,b]})})
    .then(function(ab){return hcFetch(heroId,"tex.png",dir).then(function(c){return[ab[0],ab[1],c]})})
    .then(function(res){
      var bytes=0;
      for(var q=0;q<res.length;q++){
        if(res[q].size){bytes+=res[q].size;continue}
        try{bytes+=F.statSync(res[q].path).size}catch(_){}
      }
      var hit=res.every(function(x){return x.cached});
      var meta={hit:hit,source:res.map(function(x){return x.source}).join(","),bytes:bytes,paths:[res[0].path,res[1].path,res[2].path]};
      if(res.every(function(x){return x.cached||x.saved}))idx[heroId+"_"+HC_CFG.tag]={hero:heroId,tag:HC_CFG.tag,used:Date.now(),bytes:bytes};
      else delete idx[heroId+"_"+HC_CFG.tag];
      hcSaveIndex(idx);
      return meta;
    })
    .then(function(meta){
      var SK=F.readFileSync(meta.paths[0],"utf8"),AK=F.readFileSync(meta.paths[1],"utf8");
      // 旧坏缓存（空图集 / 占位三件套）会让两个角色都渲染为空；命中缓存时自检一次并自愈重下
      if(meta.hit&&!retry&&!/"SubTexture"\\s*:\\s*\\[\\s*\\{/.test(AK)){
        console.warn("[DB-CLOUD] 检测到空图集缓存，清理后重下:",heroId);
        try{hcRm(dir)}catch(_){}
        return hcLoad(heroId,1)
      }
      return new Promise(function(R,J){
        var im=wx.createImage(),done=!1,step=-1;
        var dest=meta.paths[2],def=HC_MAN.heroes&&HC_MAN.heroes[heroId];
        var pngUrl=(def&&def.urlBase?def.urlBase:HC_CFG.publicRoot+heroId+"/")+"tex.png";
        var bundlePng=(HC_CFG.bundleHeroes||[]).indexOf(heroId)>=0?HC_CFG.bundleDir+"tex.png":null;
        function fail(err){if(!done){done=!0;if(imTm&&typeof clearTimeout==="function")clearTimeout(imTm);J(err)}}
        var imTm=typeof setTimeout==="function"?setTimeout(function(){next(new Error("tex.png load timeout 15s"))},15000):null;
        im.onload=function(){
          if(done)return;
          done=!0;if(imTm&&typeof clearTimeout==="function")clearTimeout(imTm);
          if(im.width<64||im.height<64){
            if(meta.hit&&!retry){
              console.warn("[DB-CLOUD] 检测到损坏纹理缓存，清理后重下:",heroId,im.width,im.height);
              try{hcRm(dir)}catch(_){}
              return hcLoad(heroId,1).then(R,J)
            }
            return fail(new Error("tex.png 尺寸异常: "+im.width+"x"+im.height))
          }
          // 与 Q 版背景一致：新建 Texture2D/ImageAsset，避免复用 Cocos 反序列化模板纹理导致 GPU 侧无图
          var CC=GameGlobal.__wjCC||{};
          var ia=new (CC.ImageAsset||t.ImageAsset)();
          ia._nativeData=im;ia._width=im.width;ia._height=im.height;
          var tex=new (CC.Texture2D||o.Texture2D)();
          tex.mipmaps=[ia];
          // Spine 3.8.84 无损素材分支：引擎已内置 cc.sp，直接构造 SkeletonData，主包零美术
          // 清单未显式声明 engine 时按骨架 JSON 结构自动识别，避免把 Spine 数据喂给 DragonBones 解析而卡死
          var spDef=(HC_MAN.heroes&&HC_MAN.heroes[heroId])||{};
          var isSpine=spDef.engine==="spine"||(!spDef.engine&&/"skeleton"\\s*:\\s*\\{[\\s\\S]*"spine"\\s*:/.test(SK));
          if(isSpine){
            var SP=CC.sp||(o&&o.sp)||null;
            if(!SP||!SP.SkeletonData||!SP.Skeleton)return fail(new Error("spine runtime unavailable"));
            try{
              var sd=new SP.SkeletonData();
              sd._skeletonJson=JSON.parse(SK);
              sd._atlasText=AK;
              sd.textures=[tex];
              sd.textureNames=[AK.split("\\n")[0].trim()];
              sd.scale=1;sd.name=heroId;
              sd._uuid="sp_ske_"+heroId+"_"+HC_CFG.tag;
              console.log("[SP-CLOUD]",heroId,SK.length,im.width,im.height,meta.hit?"cache":"download",meta.source);
              R({spineData:sd,engine:"spine",heroId:heroId,cacheHit:meta.hit});
            }catch(err){fail(err)}
            return
          }
          // 沿用已验收的 resources.load 实例化路径，避免微信端紧凑反序列化 field 为空
          var d="dragonbones/wanjie_hero";
          n.load(d+"/wanjie_hero_ske",t.DragonBonesAsset,function(err0,ske0){
            if(err0||!ske0)return fail(err0||new Error("ske load failed"));
            n.load(d+"/wanjie_hero_tex",t.DragonBonesAtlasAsset,function(err1,atlas0){
              if(err1||!atlas0)return fail(err1||new Error("atlas load failed"));
              try{
                var ske=hcClone(ske0),atlas=hcClone(atlas0);
                atlas._texture=tex;
                ske.dragonBonesJson=SK;
                ske._uuid="db_ske_"+heroId+"_"+HC_CFG.tag;
                atlas._atlasJson=AK;
                atlas._atlasJsonData=JSON.parse(AK);
                atlas._uuid="db_atlas_"+heroId+"_"+HC_CFG.tag;
                var subs=(atlas._atlasJsonData.SubTexture||[]).length;
                console.log("[DB-CLOUD]",heroId,SK.length,subs,im.width,im.height,meta.hit?"cache":"download",meta.source);
                R({ske:ske,atlas:atlas,armatureName:heroId,heroId:heroId,cacheHit:meta.hit});
              }catch(err){fail(err)}
            })
          })
        };
        // 纹理来源按真机兼容性排序：代码包 assets/hero/tex.png（与背景图同链路） ->
        // USER_DATA_PATH 缓存 -> wx.downloadFile 临时路径 -> base64 data URI
        var acts=[];
        if(bundlePng)acts.push(function(){im.src=bundlePng});
        if(dest!==bundlePng)acts.push(function(){im.src=dest});
        acts.push(function(){wx.downloadFile({url:pngUrl,success:function(r){im.src=r.tempFilePath},fail:next})});
        acts.push(function(){
          if(!wx.arrayBufferToBase64)return fail(new Error("tex.png image load failed"));
          try{
            var b=F.readFileSync(bundlePng||dest),ab=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
            im.src="data:image/png;base64,"+wx.arrayBufferToBase64(ab)
          }catch(e){fail(e)}
        });
        function next(err){
          if(done)return;
          console.warn("[DB-IMG-RETRY]",heroId,step,err&&(err.errMsg||err.message||err));
          step++;
          if(step>=acts.length)return fail(new Error("tex.png image load failed: "+(err&&(err.errMsg||err.message||err))));
          try{acts[step]()}catch(e){next(e)}
        }
        im.onerror=next;
        acts[++step]();
      })
    })
}
function hcLoadHeroAssets(heroId,otherHeroId){
  var known=(HC_MAN.heroes||{}),def=known.defaultHero||"wanjie_hero";
  if(heroId&&typeof heroId==="object"){
    otherHeroId=heroId.player||heroId.playerHero;
    heroId=heroId.enemy||heroId.enemyHero;
  }
  heroId=heroId||def;
  if(otherHeroId)return Promise.all([hcLoad(heroId),hcLoad(otherHeroId)]).then(function(p){return{enemy:p[0],player:p[1]}});
  return hcLoad(heroId)
}
e({attachHero:hcAttachHero,loadHeroAssets:hcLoadHeroAssets}),`;
}

/**
 * BattleWorld.loadDragonBones 的替换体：
 * 加载敌我两个可配置 hero_id（默认均取 manifest.defaultHero），并暴露 GameGlobal.wanjieHeroLoader
 * 便于真机/自动化测试切换两个不同 hero_id 且独立显示。
 */
function buildBattleLoadBody(defaultHero) {
  return [
    'o.loadDragonBones=function(){' +
    'function hcStatus(world,msg,isErr){',
    '  try{',
    '    var root=world&&world.uiRoot;if(!root)return;',
    '    var node=world.__heroStatusNode;',
    '    if(!node){',
    '      node=new a("HeroLoadStatus");root.addChild(node);',
    '      node.addComponent(n).setContentSize(520,60);',
    '      node.setPosition(0,260,0);',
    '      var lb=node.addComponent(h);',
    '      lb.fontSize=13;lb.lineHeight=18;lb.horizontalAlign=h.HorizontalAlign.CENTER;',
    '      try{lb.overflow=h.Overflow.WRAP}catch(_){}',
    '      try{lb.enableOutline=!0;lb.outlineColor=new i(0,0,0,220);lb.outlineWidth=2}catch(_){}',
    '      world.__heroStatusLabel=lb;world.__heroStatusNode=node',
    '    }',
    '    world.__heroStatusLabel.string=msg||"";',
    '    world.__heroStatusLabel.color=isErr?new i(255,150,130,255):new i(255,245,220,255)',
    '  }catch(err){console.warn("[DB-STATUS]",err)}',
    '}',
    'function hcBrief(s){',
    '  s=String(s||"");',
    '  if(s.indexOf("domain list")>=0||s.indexOf("url not in")>=0)return "合法域名未配置";',
    '  if(s.indexOf("403003")>=0||s.indexOf("empty download")>=0)return "PG桶无fileID(-403003)";',
    '  if(s.indexOf("501000")>=0||s.indexOf("bucket")>=0)return "存储桶不存在";',
    '  if(s.indexOf("access_token")>=0||s.indexOf("expired")>=0)return "云凭证过期";',
    '  if(s.indexOf("403")>=0||s.indexOf("permission")>=0||s.indexOf("denied")>=0)return "无权限";',
    '  if(s.indexOf("timeout")>=0||s.indexOf("TIMEOUT")>=0)return "超时";',
    '  if(s.indexOf("cloud fetch failed")>=0)return "下载失败";',
    '  return s.slice(0,30)||"失败"',
    '}',
    'function hcHost(u){var m=String(u||"").match(/^https?:\\/\\/([^\\/]+)/);return m?m[1]:""}',
    'function hcErrText(err){',
    '  var logs=GameGlobal.__hcErrLog||[],c="",h="",hu="",raw="";',
    '  for(var i=0;i<logs.length;i++){',
    '    if(logs[i].step===0&&!c)c=hcBrief(logs[i].err);',
    '    if(logs[i].step===1&&!h){h=hcBrief(logs[i].err);hu=hcHost(logs[i].url);raw=String(logs[i].err||"")}',
    '  }',
    '  var parts=[];',
    '  if(h)parts.push("公网:"+h);',
    '  if(c)parts.push("云:"+c);',
    '  if(h.indexOf("合法域名")>=0)parts.push("请求:"+(hu||"?").slice(0,46));',
    '  else if(!h&&!c&&raw)parts.push("原始:"+raw.slice(0,46));',
    '  return parts.join("\\n")||hcBrief(err&&(err.errMsg||err.message||err))||"未知错误"',
    '}',
    'var t=e((function*(){try{',
    'var H=GameGlobal.wanjieHeroLoader,ids=H.heroPair();' +
    // 云下载期间只隐藏 RoleView 的占位部件，绝不能关掉 RoleRoot 本身（真实骨骼挂在其下）
    'try{[this.enemyRole,this.playerRole].forEach(function(v){var ns=v&&v.nodes;if(ns)Object.keys(ns).forEach(function(k){if(k!=="RoleRoot"&&k!=="HandSocket"&&ns[k])ns[k].active=!1})})}catch(_){}' +
    'hcStatus(this,"正在加载角色资源…",!1);' +
    'if(this.subTitle)this.subTitle.string="正在加载角色资源…";' +
    'var pair;' +
    'try{pair=yield w(ids.enemy,ids.player)}catch(e1){' +
    'console.warn("[DB-CLOUD] 首次云加载失败，自动重试一次:",e1);' +
    'hcStatus(this,"云端加载失败，重试中…",!1);' +
    'pair=yield w(ids.enemy,ids.player)}' +
    'var ed=C(this.enemyRole,pair.enemy),pd=C(this.playerRole,pair.player);' +
    'this.heroAssets=pair.player,' +
    'this.dbEnemySocket=ed.socketNode,this.dbPlayerSocket=pd.socketNode,' +
    'this.dbEnemyDisplay=ed.display,this.dbPlayerDisplay=pd.display,' +
    'H.bind(this,pair),' +
    'hcStatus(this,"",!1);' +
    'this.subTitle&&(this.subTitle.string="DEMO 0.1.0 · DragonBones 骨骼人物 · 回合战斗 · 挂点换装")' +
    '}catch(t){console.warn("[DragonBones] 骨骼人物加载失败:",t);' +
    'var reason=hcErrText(t);' +
    'hcStatus(this,"角色资源加载失败："+reason,!0);' +
    'if(this.subTitle)this.subTitle.string="角色资源加载失败："+reason}}));' +
    'return function(){return t.apply(this,arguments)}}(),'
  ].join('');
}

/** 注入 GameGlobal.wanjieHeroLoader 到 System.register 全局 hooks */
function buildGlobalLoaderBridge(defaultHero) {
  return 'GameGlobal.wanjieHeroLoader={' +
    'defaultHero:' + JSON.stringify(defaultHero) + ',' +
    'heroPair:function(){try{var s=wx.getStorageSync("wanjie_hero_pair");if(s&&s.enemy&&s.player)return s}catch(_){}var M=GameGlobal.__heroManifest;return (M&&M.pair)||{enemy:this.defaultHero,player:this.defaultHero}},' +
    'savePair:function(enemy,player){try{wx.setStorageSync("wanjie_hero_pair",{enemy:enemy,player:player})}catch(_){}},' +
    'load:function(id){return loadHeroAssets(id)},' +
    'play:function(d,anim,times){return (GameGlobal.__hcPlayReady||function(x,a,t){x&&x.playAnimation(a,void 0===t?0:t)})(d,anim,times)},' +
    'cacheInfo:function(){try{var F=wx.getFileSystemManager(),R=wx.env.USER_DATA_PATH+"/hero_assets/";return{dirs:F.readdirSync(R),index:JSON.parse(F.readFileSync(R+"index.json","utf8")||"{}")}}catch(_){return{dirs:[],index:{}}}},' +
    'bind:function(world,pair){var H=this;H.world=world;H.pair=pair;' +
    'H.enemyDisplay=world.dbEnemyDisplay||null,H.playerDisplay=world.dbPlayerDisplay||null;' +
    'H.switchPair=function(enemy,player){' +
    'enemy=enemy||H.defaultHero;player=player||H.defaultHero;' +
    'return loadHeroAssets(enemy,player).then(function(p){' +
    'var e=C(world.enemyRole,p.enemy),pl=C(world.playerRole,p.player);' +
    'world.dbEnemySocket=e.socketNode,world.dbPlayerSocket=pl.socketNode,' +
    'world.dbEnemyDisplay=e.display,world.dbPlayerDisplay=pl.display,world.heroAssets=p.player;' +
    'H.enemyDisplay=e.display,H.playerDisplay=pl.display;' +
    'H.pair=p;H.savePair(enemy,player);' +
    'console.log("[DB-SWITCH]",enemy,player);' +
    'return p})}}' +
    '};';
}

/**
 * 对 assets/main/index.js 应用清单驱动加载器替换（幂等）。
 * 返回替换后的源码；若找不到预期锚点则抛错，避免静默产出损坏包。
 */
function patchMainJs(source, options = {}) {
  const defaultHero = options.defaultHero || 'wanjie_hero';
  let out = source;

  // 幂等：先去掉上一轮注入的全局 bridge（若存在）
  const bridgeStart = out.indexOf('GameGlobal.wanjieHeroLoader={');
  if (bridgeStart >= 0) {
    const bridgeEnd = out.indexOf('};', bridgeStart);
    if (bridgeEnd > bridgeStart) out = out.slice(0, bridgeStart) + out.slice(bridgeEnd + 2);
  }

  // 替换 DragonBonesHero 模块的 execute 体（保持末尾 o._RF.push 及后续不变）
  const dbReg = out.indexOf('System.register("chunks:///_virtual/DragonBonesHero.ts"');
  if (dbReg < 0) throw new Error('未找到 DragonBonesHero 模块注册锚点');
  const dbExec = out.indexOf('execute:function(){', dbReg);
  const rfIdx = out.indexOf('o._RF.push({},"0ee3bryz', dbExec);
  if (dbExec < 0 || rfIdx < 0) throw new Error('未找到 DragonBonesHero execute / _RF.push 锚点');
  const execHead = dbExec + 'execute:function(){'.length;
  out = out.slice(0, execHead) + buildHeroLoaderSource() + out.slice(rfIdx);

  // BattleWorld.loadDragonBones 锚点（存在才补双角色与切换 API）
  const bStart = out.indexOf('o.loadDragonBones=function(){');
  if (bStart >= 0) {
    const bEnd = out.indexOf('o.applySave=function(', bStart);
    if (bEnd < 0) throw new Error('未找到 BattleWorld.loadDragonBones 结束锚点');
    out = out.slice(0, bStart) + buildBattleLoadBody(defaultHero) + out.slice(bEnd);
    // 注入全局桥：放在 BattleWorld 模块 execute 开始处
    const bwReg = out.indexOf('System.register("chunks:///_virtual/BattleWorld.ts"');
    if (bwReg >= 0) {
      const execIdx = out.indexOf('execute:function(){', bwReg);
      if (execIdx >= 0) {
        const ins = execIdx + 'execute:function(){'.length;
        out = out.slice(0, ins) + buildGlobalLoaderBridge(defaultHero) + out.slice(ins);
      }
    }
  }
  return out;
}

module.exports = {
  loadInputs,
  buildHeroLoaderSource,
  buildBattleLoadBody,
  buildGlobalLoaderBridge,
  patchMainJs,
};
