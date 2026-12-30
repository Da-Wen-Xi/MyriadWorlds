#!/usr/bin/env node
/**
 * 注入《昆仑道友》首页（历练 - 青茅山脚）到 Cocos 运行包 BattleWorld.ts 编译产物。
 * 首页按用户参考图 1:1 布局：顶部角色状态、气血/真元、寿元/元石、历练地图节点、
 * 历练所得、目标横幅、底部六宫格导航；点击「战斗」隐藏首页并进入当前战斗页面。
 *
 * 用法：node tools/patch_home_screen.js    （就地幂等补丁）
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const MAIN_JS = path.join(ROOT, 'assets', 'main', 'index.js');
const MARK = '/*WANJIE_HOME_SCREEN_V3*/';
const BOOT_MARK = '/*HOME_BOOT_V5*/';

const HOME_SKIN = MARK + `
o.buildHomeScreen=function(){
function H_C(r,g,b,a){return new i(r,g,b,void 0===a?255:a)}
function H_box(parent,x,y,w,h,fill,stroke,strokeW){
  var nd=new a("HBox");parent.addChild(nd),nd.addComponent(n).setContentSize(w,h);
  var G=nd.addComponent(s);G.clear();
  if(fill){G.fillColor=fill;G.fillRect(-w/2,-h/2,w,h)}
  if(stroke){G.strokeColor=stroke;G.lineWidth=strokeW||1;G.rect(-w/2,-h/2,w,h);G.stroke()}
  var q=g(x,y);nd.setPosition(q.x,q.y);
  return{node:nd,g:G}
}
function H_pill(parent,x,y,w,h,fill,stroke){
  var nd=new a("HPill");parent.addChild(nd),nd.addComponent(n).setContentSize(w,h);
  var G=nd.addComponent(s),r=h/2;G.clear();G.fillColor=fill;
  G.moveTo(-w/2+r,-h/2),G.lineTo(w/2-r,-h/2);
  for(var k=0;k<=8;k++){var ang=-Math.PI/2+Math.PI*k/8;G.lineTo(w/2-r+Math.cos(ang)*r,-h/2+r+Math.sin(ang)*r)}
  G.lineTo(-w/2+r,h/2);
  for(var k=0;k<=8;k++){var ang=Math.PI/2+Math.PI*k/8;G.lineTo(-w/2+r+Math.cos(ang)*r,h/2-r+Math.sin(ang)*r)}
  G.close(),G.fill();
  if(stroke){G.strokeColor=stroke;G.lineWidth=1.2;G.stroke()}
  var q=g(x,y);nd.setPosition(q.x,q.y);return nd
}
function H_label(parent,txt,x,y,size,color,bold,align){
    var nd=new a("HLabel");parent.addChild(nd);
    var ut=nd.addComponent(n);ut.setContentSize(1,1);
    ut.setAnchorPoint(new d("left"===align?0:"right"===align?1:.5,.5));
    var L=nd.addComponent(h);L.string=txt,L.fontSize=size,L.lineHeight=size+3,L.color=color,
  L.overflow=h.Overflow.NONE,L.horizontalAlign="right"===align?h.HorizontalAlign.RIGHT:"left"===align?h.HorizontalAlign.LEFT:h.HorizontalAlign.CENTER,
  bold&&(L.isBold=!0);
  var q=g(x,y);nd.setPosition(q.x,q.y);return L
}
function H_circle(parent,x,y,r,fill,stroke,lw){
  var nd=new a("HCircle");parent.addChild(nd),nd.addComponent(n).setContentSize(r*2,r*2);
  var G=nd.addComponent(s);G.clear();
  if(fill){G.fillColor=fill;G.circle(0,0,r);G.fill()}
  if(stroke){G.strokeColor=stroke;G.lineWidth=lw||1.4;G.circle(0,0,r);G.stroke()}
  var q=g(x,y);nd.setPosition(q.x,q.y);return nd
}
function H_dash(parent,x1,y1,x2,y2,col){
  var nd=new a("HDash");parent.addChild(nd),nd.addComponent(n).setContentSize(1,1);
  var G=nd.addComponent(s);G.clear();G.strokeColor=col;G.lineWidth=1.5;
    var q1=g(x1,y1),q2=g(x2,y2),dx=q2.x-q1.x,dy=q2.y-q1.y,len=Math.sqrt(dx*dx+dy*dy)||1,seg=Math.floor(len/10);
  for(var k=0;k<seg;k++){
    var t0=k*10/len,t1=(k*10+5)/len;
    G.moveTo(q1.x+dx*t0,q1.y+dy*t0),G.lineTo(q1.x+dx*t1,q1.y+dy*t1)
  }
  G.stroke();return nd
}
  if(this.homeRoot){this.homeRoot.destroy();this.homeRoot=null}
  var root=new a("WanjieHomeScreen"),sc=this.uiRoot.parent||this.uiRoot;
  sc.addChild(root);root.setSiblingIndex(sc.children.length-1);root.addComponent(n).setContentSize(p,f);
  this.homeRoot=root;
  var PAPER=H_C(250,246,236,246),PAPER2=H_C(246,241,228,238),INK=H_C(47,45,40),SUB=H_C(105,100,90),
      TEAL=H_C(78,158,146),TEAL_L=H_C(220,240,232),GOLD=H_C(184,142,68),RED=H_C(214,86,62),
      BLUE=H_C(74,142,208),BORDER=H_C(166,148,116),WHITE=H_C(255,255,255);
  // 背景：水墨青绿山水（assets/home_bg.jpg），加载成功后置于最底层
  var CC=o.Sprite?o:(GameGlobal.__wjCC||o),bgn=new a("HomeBg");
  root.addChild(bgn),bgn.addComponent(n).setContentSize(p,f);
  var sp=bgn.addComponent(CC.Sprite);
  (function(H,SP){try{
    var im=wx.createImage();im.onload=function(){try{
      var tx=new CC.Texture2D(),ia=new CC.ImageAsset();ia._nativeData=im,ia._width=im.width,ia._height=im.height,tx.mipmaps=[ia];
      var sf=new CC.SpriteFrame();sf.texture=tx,SP.spriteFrame=sf,bgn.setSiblingIndex(0);
      console.log("[HOME-BG] loaded",im.width,im.height)
    }catch(err){console.warn("[HOME-BG] attach failed",err)}};
    im.onerror=function(err){console.warn("[HOME-BG] load failed",err)};im.src="assets/home_bg.jpg"
  }catch(err){console.warn("[HOME-BG]",err)}})(this,sp);
  H_box(root,270,90,508,150,PAPER,BORDER,1.2);
  H_label(root,"古月青山",28,42,22,INK,!0,"left");
  H_pill(root,183,43,74,22,TEAL_L,TEAL);
  H_label(root,"一转初阶",183,43,11,TEAL,!0,"center");
  H_label(root,"修为 232/2250",235,43,11,SUB,!1,"left");
  H_box(root,235,60,230,7,H_C(222,222,214),null);
  H_box(root,246,60,11,7,TEAL,null);
  H_circle(root,494,45,13,PAPER2,BORDER,1.2);
  H_label(root,"刷新",494,45,14,SUB,!0,"center");
  // 参考图：气血/真元文字在条上方，图标在左；两段各占半宽，互不重叠
  H_circle(root,34,78,4.5,RED,null);
  H_label(root,"气血 100/100",46,78,11,INK,!0,"left");
  H_box(root,146,95,226,8,H_C(238,222,216),null),H_box(root,146,95,226,8,RED,null);
  H_circle(root,284,78,4.5,BLUE,null);
  H_label(root,"真元 85/85",296,78,11,INK,!0,"left");
  H_box(root,396,95,226,8,H_C(220,230,240),null),H_box(root,396,95,226,8,BLUE,null);
  H_label(root,"寿元 85年",28,128,12,INK,!0,"left");
  H_label(root,"15岁 · 春 · 三月初二",148,128,12,INK,!1,"left");
  H_label(root,"元石 6",348,128,12,INK,!1,"left");
  H_pill(root,472,128,78,26,PAPER2,TEAL);
  H_label(root,"休息",472,128,12,TEAL,!0,"center");
  H_label(root,"历练 - 青茅山脚",24,190,22,INK,!0,"left");
  H_label(root,"已通关 2/8  ★ 2/24",516,188,11,TEAL,!1,"right");
  H_pill(root,472,218,88,22,PAPER2,BORDER);
  H_label(root,"< 返回地区",472,218,11,SUB,!1,"center");
  // 历练路径与节点
  H_dash(root,115,618,215,540,H_C(96,158,142,190)),H_dash(root,215,540,315,466,H_C(96,158,142,190)),H_dash(root,315,466,410,395,H_C(96,158,142,190));
  H_circle(root,115,618,17,TEAL_L,TEAL,1.6),H_label(root,"对",115,618,15,TEAL,!0,"center");
  H_label(root,"1",95,595,10,INK,!0,"center");
  H_pill(root,148,655,74,20,PAPER,BORDER);
  H_label(root,"山虞草甸",148,655,10,INK,!0,"center");
  H_circle(root,215,540,14,H_C(230,164,88),H_C(160,104,48),1.4),H_label(root,"2",215,540,12,WHITE,!0,"center");
  H_pill(root,248,578,76,20,PAPER,BORDER);
  H_label(root,"山溪瀑布",248,578,10,INK,!0,"center");
  H_circle(root,315,466,14,H_C(230,164,88),H_C(160,104,48),1.4),H_label(root,"3",315,466,12,WHITE,!0,"center");
  H_pill(root,352,505,76,20,PAPER,BORDER);
  H_label(root,"月下竹林",352,505,10,INK,!0,"center");
  H_circle(root,410,395,15,H_C(222,218,208),BORDER,1.4),H_label(root,"锁",410,395,12,SUB,!0,"center");
  H_label(root,"4",390,372,10,INK,!0,"center");
  H_pill(root,440,435,78,20,PAPER,BORDER);
  H_label(root,"猿群石林",440,435,10,INK,!0,"center");
  // 当前角色标记（可点击进战斗）
  var marker=H_circle(root,278,488,22,H_C(238,176,74),H_C(168,110,36),2);
  H_label(root,"行",278,488,16,WHITE,!0,"center");
  marker.on("touchend",(function(H){return function(e){e.stopPropagation(),Date.now()<H.__homeReadyAt||H.enterBattle()}})(this));
  H_circle(root,20,560,13,PAPER2,BORDER,1.2),H_label(root,"<",20,560,15,SUB,!0,"center");
  H_circle(root,520,470,13,PAPER2,BORDER,1.2),H_label(root,">",520,470,15,SUB,!0,"center");
  // 历练所得
  H_box(root,270,752,508,62,PAPER2,BORDER,1.1);
  H_circle(root,54,752,19,H_C(226,204,166),GOLD,1.2);
  H_label(root,"袋",54,752,14,GOLD,!0,"center");
  H_label(root,"历练所得",92,738,14,INK,!0,"left");
  H_label(root,"已累计 12 时辰",92,766,11,SUB,!1,"left");
  H_pill(root,472,752,82,25,PAPER2,TEAL);
  H_label(root,"可领取 >",472,752,11,TEAL,!0,"center");
  // 目标横幅 + 战斗入口
  H_box(root,270,814,508,44,H_C(250,240,214,245),H_C(218,198,158),1.1);
  H_label(root,"旗",30,814,15,GOLD,!0,"center");
  H_label(root,"目标：探索月下竹林，探道后首领现身",44,814,12,H_C(132,104,62),!1,"left");
  var btn=H_pill(root,468,814,92,32,H_C(226,126,72),H_C(158,78,38));
  H_label(root,"战斗",468,814,15,WHITE,!0,"center");
  btn.on("touchend",(function(H){return function(e){e.stopPropagation(),Date.now()<H.__homeReadyAt||H.enterBattle()}})(this));
  // 微信原生 touch 兜底：Cocos 覆盖层节点命中在当前运行包中未派发，仅按「战斗」按钮设计坐标判定。
  // 严禁把地图「行」节点等大面积中央区域纳入全局兜底，否则进入游戏时的残留触摸会直接跳进战斗页；
  // 并加 600ms 启动保护期，避开打开小程序/授权弹窗的抬手事件。
  // PC 适配：PC 微信把鼠标左键映射为 Touch，故沿用兜底；窗口缩放/全屏时实时重算缩放与偏移，
  // 并补 Enter/Space 进战斗、Esc 返回首页、wx.onWindowStateChange 重设设计分辨率。
  (function(H){
    var homeMetrics=function(){
      var wi=wx.getWindowInfo?wx.getWindowInfo():wx.getSystemInfoSync();
      var sc=Math.min(wi.windowWidth/p,wi.windowHeight/f);
      return{sc:sc,ox:(wi.windowWidth-p*sc)/2,oy:(wi.windowHeight-f*sc)/2}
    };
    H.__homeReadyAt=Date.now()+600;
    H.__homeTouch=function(e){
      if(!H.homeRoot||Date.now()<H.__homeReadyAt)return;
      var t=e&&e.changedTouches&&e.changedTouches[0];if(!t)return;
      var m=homeMetrics(),dx=(t.clientX-m.ox)/m.sc,dy=(t.clientY-m.oy)/m.sc;
      if(dx>=420&&dx<=516&&dy>=794&&dy<=834){
        console.log("[HOME-BTN] hit",Math.round(dx),Math.round(dy)),H.enterBattle()
      }
    };
    wx.onTouchEnd(H.__homeTouch);
    H.__homeKey=function(e){
      var k=e&&(e.key||"");
      if((k==="Enter"||k===" "||k==="Spacebar")&&H.homeRoot&&Date.now()>=H.__homeReadyAt){
        console.log("[HOME-KEY] enter"),H.enterBattle()
      }
    };
    H.__battleEsc=function(e){
      var k=e&&(e.key||"");
      if((k==="Escape"||k==="Esc")&&!H.homeRoot){console.log("[HOME-KEY] esc"),H.buildHomeScreen()}
    };
    if(typeof wx.onKeyDown==="function")wx.onKeyDown(H.__homeKey);
    if(typeof wx.onKeyDown==="function")wx.onKeyDown(H.__battleEsc);
    H.__pcResize=function(){
      try{
        var CC=GameGlobal.__wjCC;
        if(CC&&CC.view&&CC.ResolutionPolicy)CC.view.setDesignResolutionSize(p,f,CC.ResolutionPolicy.SHOW_ALL)
      }catch(err){console.warn("[PC-RESIZE]",err)}
    };
    if(typeof wx.onWindowResize==="function")wx.onWindowResize(H.__pcResize);
    if(typeof wx.onWindowStateChange==="function")wx.onWindowStateChange(H.__pcResize);
  })(this);
  // 底部六宫格导航
  H_box(root,270,916,540,88,PAPER,BORDER,1.1);
  var tabs=["据点","历练","空窍","炼蛊","行囊","人物"];
  for(var t=0;t<tabs.length;t++){
    var tx=45+t*90;
    if(t===1){H_box(root,tx,912,76,62,TEAL_L,TEAL,1)}
    H_circle(root,tx,896,13,t===1?TEAL:H_C(226,220,206),null);
    H_label(root,tabs[t],tx,930,12,t===1?TEAL:INK,t===1,"center")
  }
  root.on("touchend",function(e){e.stopPropagation()});
  console.log("[HOME-SCREEN] ready v4")
},
o.enterBattle=function(){console.log("[HOME-ENTER-BATTLE]");
  if(this.__homeTouch){try{wx.offTouchEnd(this.__homeTouch)}catch(err){}this.__homeTouch=null}
  if(this.__homeKey){try{wx.offKeyDown(this.__homeKey)}catch(err){}this.__homeKey=null}
  if(this.homeRoot){this.homeRoot.active=!1;this.homeRoot.destroy();this.homeRoot=null}
  this.refreshUI()
},
`;

function strip(source) {
  let out = source;
  for (const m of ['/*WANJIE_HOME_SCREEN_V1*/', '/*WANJIE_HOME_SCREEN_V2*/', '/*WANJIE_HOME_SCREEN_V3*/']) {
    const s = out.indexOf(m);
    if (s < 0) continue;
    const e = out.indexOf('o.update=function(t){this.playerRole.update(t)', s);
    if (e < 0) throw new Error('未找到首页补丁结束锚点');
    out = out.slice(0, s) + out.slice(e);
  }
  return out.replace(/this\.loadDragonBones\(\);this\.buildHomeScreen\(\)/g, 'this.loadDragonBones()');
}

// 启动解耦：云存档请求在真机可能一直 pending（画面停在初始文案「云开发：未连接」），
// 不能让它串行阻塞首页构建与骨骼加载。首页与骨骼先起来，云存档 2.5s 超时转本地离线，
// 且首页/骨骼各自 try/catch 隔离，任一失败不影响另一条。
const BOOT_RE = /this\.buildUI\(\),yield this\.save\.init\(\),[\s\S]{0,600}?this\.loadDragonBones\(\)(?:;this\.buildHomeScreen\(\))?/;
const BOOT_NEW =
  'this.buildUI();' + BOOT_MARK +
  'try{this.buildHomeScreen()}catch(err){console.warn("[HOME-SCREEN] boot failed",err)};' +
  'try{this.loadDragonBones()}catch(err){console.warn("[DB-INIT] boot failed",err)};' +
  'yield new Promise(function(R){var done=!1,fin=function(){if(!done){done=!0;R()}},self=this;' +
  'try{Promise.resolve(self.save.init()).then(fin,fin)}catch(_){fin()}' +
  'setTimeout(function(){if(!done){try{self.save.status="offline",self.save.statusText="离线存档·本地可用"}catch(_){}fin()}},2500)' +
  '}.bind(this)),this.applySave(this.save.load()),' +
  'this.headerCloud.string="云开发："+this.save.statusText,' +
  'this.headerCloud.color="cloud"===this.save.status?x:T';

function patch(source) {
  source = strip(source);
  let out = source;
  if (out.indexOf(BOOT_MARK) < 0) {
    const matches = out.match(BOOT_RE) || [];
    if (matches.length !== 1) throw new Error('启动流程锚点不唯一: ' + matches.length);
    out = out.replace(BOOT_RE, BOOT_NEW);
  }
  // 锚点必须在所有前置替换完成后再定位，否则字符偏移会把首页块插进 refreshUI 中间
  const start = out.indexOf('o.update=function(t){this.playerRole.update(t)');
  if (start < 0) throw new Error('未找到 BattleWorld.update 锚点');
  // 在 BattleWorld execute 体内追加首页方法（紧邻 buildUI 之前）
  if (out.indexOf(MARK) < 0) out = out.slice(0, start) + HOME_SKIN + out.slice(start);
  return out;
}

if (require.main === module) {
  const src = fs.readFileSync(MAIN_JS, 'utf8');
  const patched = patch(src);
  if (patched === src) console.log('首页皮肤已注入，跳过');
  else {
    fs.writeFileSync(MAIN_JS, patched, 'utf8');
    console.log('PATCHED home screen -> assets/main/index.js');
  }
}

module.exports = { patch, MARK, MAIN_JS };
