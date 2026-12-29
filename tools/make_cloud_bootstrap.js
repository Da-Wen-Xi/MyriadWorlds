#!/usr/bin/env node
/**
 * 一次性云存储引导上传：把 tools/hero_packs/<hero_id>/ 的三个文件编码进
 * 临时脚本 cloud_bootstrap.js，由已登录微信云开发的模拟器执行 wx.cloud.uploadFile。
 * 上传成功后从控制台日志取 [UPLOAD-CLOUD] fileID，运行 set_cloud_prefix.js
 * 并删除 cloud_bootstrap.js、重跑 import_cocos_to_game.js 还原入口。
 *
 * 用法：node tools/make_cloud_bootstrap.js [hero_id]
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const CLOUD_CFG = JSON.parse(fs.readFileSync(path.join(__dirname, 'hero_cloud_config.json'), 'utf8'));
const heroId = process.argv[2] || 'wanjie_hero';
const packDir = path.join(__dirname, 'hero_packs', heroId);
const files = ['ske.json', 'tex.json', 'tex.png'];

function main() {
  const items = files.map(name => {
    const buf = fs.readFileSync(path.join(packDir, name));
    return `    ['${name}', '${buf.toString('base64')}']`;
  }).join(',\n');

  const code = `/* 临时引导上传脚本，上传完成后删除 */
(function(){
  if(typeof wx==='undefined'||!wx.cloud||!wx.cloud.uploadFile){console.error('[UPLOAD-CLOUD-FAIL] no wx.cloud');return;}
  wx.cloud.init({env:wx.cloud.DYNAMIC_CURRENT_ENV,traceUser:true});
  var FS=wx.getFileSystemManager(),DIR=wx.env.USER_DATA_PATH+'/_mw_upload/';
  try{FS.mkdirSync(DIR,true);}catch(e){}
  var ITEMS=[
${items}
  ];
  var ENV='${CLOUD_CFG.env || ''}',PREFIXES=[
    '6d79-myriadworlds-d1gnipk9f3da94280-1586456366/heroes/${heroId}/',
    'default/heroes/${heroId}/',
    'heroes/${heroId}/',
    ENV+'/heroes/${heroId}/'
  ];
  function tryUpload(name,p,prefix,i,R,J){
    if(i>=PREFIXES.length)return J(new Error('all cloudPath prefixes failed for '+name));
    var cp=prefix+name;
    wx.cloud.uploadFile({
      cloudPath:cp,
      filePath:p,
      success:function(r){console.log('[UPLOAD-CLOUD]',name,cp,r.fileID);R(r.fileID);},
      fail:function(e){
        console.warn('[UPLOAD-CLOUD-TRY]',cp,e&&e.errCode,e&&e.errMsg);
        tryUpload(name,p,prefix,i+1,R,J);
      }
    });
  }
  function one(name,b64){
    var p=DIR+name;
    FS.writeFileSync(p,b64,'base64');
    return new Promise(function(R,J){tryUpload(name,p,PREFIXES[0],0,R,J);});
  }
  Promise.all(ITEMS.map(function(it){return one(it[0],it[1]);}))
    .then(function(ids){
      console.log('[UPLOAD-CLOUD-DONE]',JSON.stringify(ids));
      try{wx.request({url:'http://127.0.0.1:18768/cloud-uploaded',method:'POST',data:{ids:ids},success:function(){},fail:function(){}});}catch(e){}
    })
    .catch(function(e){console.error('[UPLOAD-CLOUD-ABORT]',String(e));});
})();
`;
  const bootPath = path.join(ROOT, 'cloud_bootstrap.js');
  fs.writeFileSync(bootPath, code);

  const gamePath = path.join(ROOT, 'game.js');
  const game = fs.readFileSync(gamePath, 'utf8');
  if (!game.includes("require('./cloud_bootstrap.js')")) {
    fs.writeFileSync(gamePath, game + "\nrequire('./cloud_bootstrap.js');\n");
  }
  console.log('BOOTSTRAP READY', bootPath, fs.statSync(bootPath).size, 'bytes');
}

main();
