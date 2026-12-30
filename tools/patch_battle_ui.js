// 《昆仑道友》战斗界面「水墨仙侠 · 上下对峙」皮肤补丁
// 目标：assets/main/index.js 中的 BattleWorld.ts 编译产物（微信小游戏真源运行包）
// 设计：540x960 竖屏，敌人在上、我方在下；保留全部战斗逻辑、骨骼人物与按钮命中映射。
// 用法：node tools/patch_battle_ui.js        （就地幂等补丁）
//      node tools/rebuild_game_bundle.js    （从 HEAD 还原后重放 loader + UI 皮肤）
//
// 真源同步：布局与配色常量定义在 js/config/layout.js 的 uiSkin，原生 Canvas 渲染器
// js/render/renderer.js 与本补丁使用同一套视觉规格。

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const MAIN_JS = path.join(ROOT, 'assets', 'main', 'index.js');
const MARK = '/*WANJIE_UI_SKIN_V1*/';

const UI_SKIN = [
  'var INK=C(43,42,38), SK=INK, GOLD=C(248,228,178), PAPER=C(246,236,214),',
  '    HP_A=C(224,86,52), HP_B=C(243,143,70), MP_A=C(58,132,206), MP_B=C(109,181,232),',
  '    BORDER=C(126,106,79), DIM=C(120,116,108);',
  'function C(r,g,b,a){return new i(r,g,b,void 0===a?255:a)}',
  'function grad(G,x,y,w,h,c0,c1,steps){var n=steps||8,k;for(k=0;k<n;k++){G.fillColor=C(Math.round(c0.r+(c1.r-c0.r)*k/(n-1)),Math.round(c0.g+(c1.g-c0.g)*k/(n-1)),Math.round(c0.b+(c1.b-c0.b)*k/(n-1)),Math.round(c0.a+(c1.a-c0.a)*k/(n-1)));G.fillRect(x,y+h*k/n,w,h/n+0.6)}}',
  'function poly(G,pts,col,strokeCol,lw){var k;G.fillColor=col;G.moveTo(pts[0][0],pts[0][1]);for(k=1;k<pts.length;k++)G.lineTo(pts[k][0],pts[k][1]);G.close();G.fill();if(strokeCol){G.strokeColor=strokeCol;G.lineWidth=lw||1;G.moveTo(pts[0][0],pts[0][1]);for(k=1;k<pts.length;k++)G.lineTo(pts[k][0],pts[k][1]);G.close();G.stroke()}}',
  'function oval(G,cx,cy,rx,ry,col){var k,a,pts=[];for(k=0;k<20;k++){a=Math.PI*2*k/20;pts.push([cx+Math.cos(a)*rx,cy+Math.sin(a)*ry])}G.strokeColor=col;G.lineWidth=1;for(k=0;k<pts.length;k++){if(k===0)G.moveTo(pts[k][0],pts[k][1]);else G.lineTo(pts[k][0],pts[k][1])}G.close();G.stroke()}',
  'function cloud(G,cx,cy,rx,ry,col){var k,x,y,rr;for(k=-3;k<=3;k++){x=cx+k*rx*0.28;y=cy+Math.abs(k)*ry*0.12;rr=ry*(1-Math.abs(k)*0.15);G.fillColor=col;G.circle(x,y,rr);G.fill()}G.fillRect(cx-rx*0.9,cy-ry*0.55,rx*1.8,ry*0.9)}',
  'function tower(G,x,y,s,col){G.strokeColor=col;G.lineWidth=1.2;G.moveTo(x-14*s,y);G.lineTo(x+14*s,y);G.moveTo(x-10*s,y);G.lineTo(x-10*s,y-18*s);G.lineTo(x+10*s,y-18*s);G.lineTo(x+10*s,y);G.moveTo(x-16*s,y-18*s);G.lineTo(x,y-28*s);G.lineTo(x+16*s,y-18*s);G.moveTo(x-12*s,y-36*s);G.lineTo(x,y-44*s);G.lineTo(x+12*s,y-36*s);G.lineTo(x-12*s,y-36*s);G.moveTo(x-7*s,y-36*s);G.lineTo(x-7*s,y-28*s);G.moveTo(x+7*s,y-36*s);G.lineTo(x+7*s,y-28*s);G.stroke()}',
  'var UI={\n' +
  '  roundY:54,roundSubY:82,\n' +
  '  enemy:{nameY:404,hpY:414,mpY:432,buffY:446,barX:124,barW:292,buffX:194},\n' +
  '  player:{nameY:738,hpY:748,mpY:766,buffY:780,barX:124,barW:292,buffX:194},\n' +
  '  report:{x:22,y:460,w:496,h:46},\n' +
  '  orb:{x:438,y:866,r:62}\n' +
  '};'
].join('\n');

const ACT_METHODS = `
// 补齐 Cocos 构建包 BattleWorld.ts 缺失的 playerAct / enemyAct：
// 原 handleAction 直接调用 this.playerAct（未定义），update 调用 this.enemyAct（未定义），
// 导致点击技能与敌方回合无法触发战斗事件和 DragonBones 攻击动作。
o.playerAct=function(skillId){
  if(this.busy||this.battle.state!==R.PLAYER_TURN)return !1;
  var ev=this.battle.playerAct(skillId),dmg=null,k;
  for(k=0;k<ev.length;k++)if("damage"===ev[k].type){dmg=ev[k];break}
  if(!dmg){this.refreshUI();return !1}
  this.pendingDamage=dmg;
  var self=this,anim=dmg.anim||this.playerRole.actionSet.attack;
  this.playAttack(this.playerRole,this.enemyRole,"enemy",anim,function(){
    if(self.battle.state===R.VICTORY&&!self.victorySaved){
      self.victorySaved=!0;
      var sv=self.save.load();
      self.save.save({wins:(sv.wins||0)+1,stageIndex:Math.min(self.stageIndex+1,self.cfg.battle.stages.length-1)})
    }
    self.refreshUI()
  });
  this.refreshUI();
  return !0
},
o.enemyAct=function(){
  if(this.busy||this.battle.state!==R.ENEMY_TURN)return !1;
  var ev=this.battle.enemyAct(),dmg=null,k;
  for(k=0;k<ev.length;k++)if("damage"===ev[k].type){dmg=ev[k];break}
  if(!dmg){this.refreshUI();return !1}
  this.pendingDamage=dmg;
  var self=this,anim=dmg.anim||"attack";
  this.playAttack(this.enemyRole,this.playerRole,"player",anim,function(){self.refreshUI()});
  this.refreshUI();
  return !0
},
`;

const BUILD_UI = MARK + `
o.buildUI=function(){
  ${UI_SKIN}
  var t=this.uiRoot,e=this.cfg.layout;
  // 与 js/config/layout.js 真源一致：2 行 × 3 列技能格 + 挂点开关
  e.buttons={skill_attack:{x:14,y:800,w:96,h:58},skill_sword_slash:{x:118,y:800,w:96,h:58},skill_spirit_bolt:{x:222,y:800,w:96,h:58},equip:{x:14,y:866,w:96,h:58},restart:{x:118,y:866,w:96,h:58},next:{x:222,y:866,w:96,h:58},anchor:{x:14,y:932,w:304,h:20}};
  e.enemy.y=347;
  // 我方人物整体下移，避免战报面板底边压住头顶/发冠；名字与血条同步微降留出脚下间距
  e.player.y=705;
  // 伤害飘字避让角色面部：敌人飘在头顶上方，我方飘在脚下血条上方
  e.floater={enemy:{x:270,y:115},player:{x:270,y:712}};
  var bg=new a("Background");t.addChild(bg);bg.addComponent(n).setContentSize(p,f);
  this.bgNode=bg;this.bg=bg.addComponent(s);this.drawBackground();
  // Q 版仙侠战斗背景：加载包内 assets/battle_bg.jpg，成功后隐藏程序化水墨底图
  var CC=o.Sprite?o:(GameGlobal.__wjCC||o),qbg=new a("QStyleBackground");t.addChild(qbg);
  qbg.addComponent(n).setContentSize(p,f);var qsp=qbg.addComponent(CC.Sprite);
  this.qBg=qbg;this.qBgSprite=qsp;
  (function(H,SP){try{var im=wx.createImage();im.onload=function(){try{
    var tx=new CC.Texture2D(),ia=new CC.ImageAsset();ia._nativeData=im;ia._width=im.width;ia._height=im.height;tx.mipmaps=[ia];
    var sf=new CC.SpriteFrame();sf.texture=tx;SP.spriteFrame=sf;qbg.setSiblingIndex(0);(H.bgNode||H.bg.node).active=!1;
    console.log("[QSTYLE-BG] loaded",im.width,im.height)
  }catch(err){console.warn("[QSTYLE-BG] attach failed",err)}};im.onerror=function(err){console.warn("[QSTYLE-BG] load failed",err)};im.src="assets/battle_bg.jpg"}catch(err){console.warn("[QSTYLE-BG]",err)}})(this,qsp);
  // 回合标题（悬浮在水墨天空上，参考图「第 1 回合」）
  var round=new a("RoundBanner");t.addChild(round);
  var rg=round.addComponent(s);rg.clear();
  grad(rg,-p/2,g(0,96).y,p,g(0,0).y-g(0,96).y,C(182,208,220,150),C(230,232,220,0),24);
  this.roundLabel=S(round,"RoundTitle","第 1 回合",28,C(112,78,34),"center",p/2,UI.roundY,!0).label;
  this.roundLabel.outlineWidth=2;this.roundLabel.outlineColor=C(250,246,234);
  this.roundSub=S(round,"RoundSub","晴天回合 · 请选择行动",12,C(74,68,58),"center",p/2,UI.roundSubY).label;
  this.roundSub.outlineWidth=1;this.roundSub.outlineColor=C(250,246,234);
  S(round,"Brand","昆仑道友",12,C(70,68,60),"left",18,18,!0);
  this.headerStage=S(round,"Stage","",11,C(70,68,60),"right",p-18,16).label;
  this.headerCloud=S(round,"Cloud","云开发：未连接",9,C(116,110,98),"right",p-18,30).label;
  this.roleLayer=new a("Roles");t.addChild(this.roleLayer);
  var h=g(e.enemy.x,e.enemy.y),d=g(e.player.x,e.player.y);
  this.enemyRole=new m(this.cfg,this.roleLayer,{isEnemy:!0,x:h.x,y:h.y,scale:e.enemy.scale,mirror:e.enemy.mirror});
  this.playerRole=new m(this.cfg,this.roleLayer,{x:d.x,y:d.y,scale:e.player.scale,mirror:e.player.mirror});
  // 战报面板：米色底 + 「看墙/结果」双标签 + 红字伤害播报
  var rp=UI.report,panel=new a("BattleReport");t.addChild(panel);
  var pg=panel.addComponent(s),pl=g(rp.x,rp.y);
  pg.clear();pg.fillColor=C(246,236,214,232);pg.fillRect(pl.x,pl.y-rp.h,rp.w,rp.h);
  pg.strokeColor=BORDER;pg.lineWidth=1.4;pg.rect(pl.x,pl.y-rp.h,rp.w,rp.h);pg.stroke();
  pg.fillColor=C(72,128,104);pg.fillRect(pl.x,pl.y+2,42,16);
  pg.fillColor=C(246,236,214);pg.fillRect(pl.x+46,pl.y+2,40,16);
  S(panel,"TabA","看墙",10,C(255,255,255),"center",rp.x+21,rp.y+10,!0);
  S(panel,"TabB","结果",10,C(72,128,104),"center",rp.x+66,rp.y+10,!0);
  this.statusLabel=S(panel,"Status","",10,C(184,58,58),"right",rp.x+rp.w-10,rp.y+10,!0).label;
  this.logLabels=[];
  for(var c=0;c<e.logMax;c++)this.logLabels.push(S(panel,"Log"+c,"",10,C(184,58,58),"left",rp.x+10,rp.y+23+c*13).label);
  this.buildUnitBar("ENEMY",UI.enemy);
  this.buildUnitBar("PLAYER",UI.player);
  this.buildOrb();
  this.floaterLayer=new a("Floaters");t.addChild(this.floaterLayer);
  this.floaterLayer.addComponent(n).setContentSize(p,f);
  this.buttonLayer=new a("Buttons");t.addChild(this.buttonLayer);
  for(var u=0,y=Object.keys(e.buttons);u<y.length;u++){var v=y[u];this.buildButton(v,e.buttons[v])}
  this.anchorLayer=new a("AnchorOverlay");t.addChild(this.anchorLayer);
  this.anchorLayer.addComponent(n).setContentSize(p,f);
  this.anchorG=this.anchorLayer.addComponent(s);
  this.anchorLabelA=S(this.anchorLayer,"AnchorLabelEnemy","HandSocket",10,x,"center",0,0).label;
  this.anchorLabelB=S(this.anchorLayer,"AnchorLabelPlayer","HandSocket",10,x,"center",0,0).label;
  // 挂点调试标签与开关按钮在正式战斗画面中隐藏，避免遮挡角色面部
  if(this.anchorLabelA&&this.anchorLabelA.node)this.anchorLabelA.node.active=!1;
  if(this.anchorLabelB&&this.anchorLabelB.node)this.anchorLabelB.node.active=!1;
  if(this.buttons.anchor&&this.buttons.anchor.node)this.buttons.anchor.node.active=!1;
  this.bindKeyboard()
},
o.drawBackground=function(){
  ${UI_SKIN}
  var G=this.bg,farY=g(0,360).y,groundY=g(0,374).y;
  G.clear();
  // 淡青天空 → 米白雾霭
  grad(G,-p/2,-f/2,p,f,C(176,208,224),C(232,232,218),32);
  // 远山三层（水墨剪影）
  poly(G,[[-p/2,farY],[g(0,250).x,g(0,250).y],[g(70,215).x,g(0,215).y],[g(140,268).x,g(0,268).y],[g(210,190).x,g(0,190).y],[g(290,258).x,g(0,258).y],[g(370,205).x,g(0,205).y],[g(450,262).x,g(0,262).y],[p/2,farY]],C(152,171,180),C(134,153,164),1);
  poly(G,[[-p/2,farY],[g(0,300).x,g(0,300).y],[g(58,268).x,g(0,268).y],[g(120,315).x,g(0,315).y],[g(196,238).x,g(0,238).y],[g(268,308).x,g(0,308).y],[g(340,255).x,g(0,255).y],[g(420,305).x,g(0,305).y],[g(490,262).x,g(0,262).y],[p/2,farY]],C(121,142,153),C(104,126,138),1);
  poly(G,[[-p/2,farY],[g(40,320).x,g(0,320).y],[g(100,302).x,g(0,302).y],[g(160,330).x,g(0,330).y],[g(250,296).x,g(0,296).y],[g(330,328).x,g(0,328).y],[g(410,300).x,g(0,300).y],[g(480,326).x,g(0,326).y],[p/2,farY]],C(97,119,130),null,0);
  // 云雾带
  cloud(G,g(88,0).x,g(0,332).y,70,13,C(238,240,232,175));
  cloud(G,g(270,0).x,g(0,348).y,90,11,C(244,244,236,190));
  cloud(G,g(454,0).x,g(0,330).y,75,12,C(238,240,232,170));
  // 山间楼阁
  tower(G,g(74,304).x,g(0,304).y,0.85,C(88,103,110,175));
  tower(G,g(456,292).x,g(0,292).y,1.05,C(88,103,110,180));
  tower(G,g(328,318).x,g(0,318).y,0.6,C(96,110,116,150));
  // 地面：土黄 → 深褐墨绿
  grad(G,-p/2,-f/2,p,groundY+f/2,C(196,186,158),C(126,126,106),28);
  G.strokeColor=C(150,142,120);G.lineWidth=1.2;
  G.moveTo(-p/2,groundY);G.lineTo(p/2,groundY);G.stroke();
  // 地面石板与草痕
  var stones=[[70,520,38,9],[218,566,26,7],[430,545,34,8],[110,690,42,10],[370,712,30,8],[262,610,22,6]],k;
  for(k=0;k<stones.length;k++){var st=stones[k],sp=g(st[0],st[1]);oval(G,sp.x,sp.y,st[2],st[3],C(146,138,116,140))}
  // 上下对峙分界雾线
  var mid=g(0,490).y;G.fillColor=C(236,236,224,85);G.fillRect(-p/2,mid-9,p,18)
},
o.buildUnitBar=function(side,e){
  ${UI_SKIN}
  var H=this,name=S(this.uiRoot,side+"Name","",13,INK,"left",e.barX,e.nameY,!0).label;
  var sub=S(this.uiRoot,side+"Sub","",10,C(92,86,76),"right",e.barX+e.barW,e.nameY).label;
  var mk=function(tag,y,h){var node=new a(side+tag);H.uiRoot.addChild(node);node.addComponent(n).setContentSize(e.barW,h);var gfx=node.addComponent(s),pos=g(e.barX,y);node.setPosition(pos.x+e.barW/2,pos.y-h/2);var lab=S(node,side+tag+"Text","",10,C(255,255,255),"center",e.barX+e.barW/2,y+h-2,!0);lab.node.setPosition(0,-h/2+2);return{g:gfx,label:lab.label,w:e.barW,h:h}};
  // buff 图标行（参考图血条下方一排状态小图标）
  var buff=new a(side+"Buffs");H.uiRoot.addChild(buff);buff.addComponent(n).setContentSize(e.barW,20);
  var bg=buff.addComponent(s),bp=g(e.buffX,e.buffY);
  var cols=[C(226,96,52),C(88,170,108),C(72,142,210),C(186,128,54),C(154,92,178)];
  for(var k=0;k<5;k++){var bx=bp.x+k*22;bg.fillColor=cols[k];bg.fillRect(bx,bp.y-16,17,17);bg.strokeColor=C(248,240,222);bg.lineWidth=1;bg.rect(bx,bp.y-16,17,17);bg.stroke()}
  this.bars[side]={name:name,sub:sub,hp:mk("Hp",e.hpY,13),mp:mk("Mp",e.mpY,9)}
},
o.buildOrb=function(){
  ${UI_SKIN}
  var o=UI.orb,node=new a("SpiritOrb");this.uiRoot.addChild(node);
  var G=node.addComponent(s),c=g(o.x,o.y);node.setPosition(c.x,c.y);
  this.orbG=G;
  this.orbValue=S(node,"OrbValue","",25,INK,"center",o.x,o.y-4,!0);
  this.orbValue.node.setPosition(0,-5);
  this.orbMax=S(node,"OrbMax","",11,C(110,96,74),"center",o.x,o.y+20);
  this.orbMax.node.setPosition(0,-22);
  this.orbName=S(node,"OrbName","灵气池",11,C(250,236,200),"center",o.x,o.y+o.r+13,!0);
  this.orbName.node.setPosition(0,-o.r-13);
  S(node,"OrbTab1","看墙",10,C(255,255,255),"center",o.x-36,o.y-o.r-8,!0).node.setPosition(-36,o.r+8);
  S(node,"OrbTab2","结果",10,C(72,128,104),"center",o.x+36,o.y-o.r-8,!0).node.setPosition(36,o.r+8);
},
o.drawOrb=function(mp,maxMp){
  ${UI_SKIN}
  var o=UI.orb,G=this.orbG,r=o.r,k,a0,px,py;
  G.clear();G.fillColor=C(120,98,70,235);G.circle(0,0,r);G.fill();
  G.strokeColor=C(196,166,112);G.lineWidth=3;G.circle(0,0,r);G.stroke();
  G.fillColor=C(88,72,54,240);G.circle(0,0,r-7);G.fill();
  var ratio=maxMp>0?Math.max(0,Math.min(1,mp/maxMp)):0;
  for(k=0;k<12;k++){a0=Math.PI*2*k/12;px=Math.cos(a0)*(r-17);py=Math.sin(a0)*(r-17);G.fillColor=k/12<ratio?C(242,178,86):C(64,56,46);G.circle(px,py,5.5);G.fill();G.strokeColor=C(214,186,136);G.lineWidth=0.8;G.circle(px,py,5.5);G.stroke()}
  G.fillColor=PAPER;G.circle(0,0,29);G.fill();G.strokeColor=BORDER;G.lineWidth=1.5;G.circle(0,0,29);G.stroke();
  this.orbValue.label.string=""+mp;this.orbMax.label.string="/"+(maxMp||0)
},
o.buildButton=function(key,e){
  ${UI_SKIN}
  var H=this,node=new a("Btn_"+key);this.buttonLayer.addChild(node);
  node.addComponent(n).setContentSize(e.w,e.h);
  var pos=g(e.x+e.w/2,e.y+e.h/2);node.setPosition(pos.x,pos.y);
  var G=node.addComponent(s);
  var compact=e.h<40;
  var num={skill_attack:"1",skill_sword_slash:"2",skill_spirit_bolt:"3",equip:"Q",restart:"R",next:"N",anchor:"A"}[key]||"";
  var ns=S(node,"Num","",9,GOLD,"left",e.x+6,e.y+13,!0);ns.node.setPosition(-e.w/2+5,e.h/2-11);
  var ts=S(node,"Title","",compact?10:11,C(255,248,232),"center",e.x+e.w/2,e.y+e.h-17,!0);ts.node.setPosition(0,compact?0:-8);
  var ss=S(node,"Sub","",8,C(228,214,186),"center",e.x+e.w/2,e.y+9);ss.node.setPosition(0,-e.h/2+7);
  if(compact){ns.node.active=!1;ss.node.active=!1}
  var btn={key:key,node:node,g:G,num:ns.label,title:ts.label,sub:ss.label,w:e.w,h:e.h,compact:compact};
  this.buttons[key]=btn;this.drawButton(btn,!0,"","",num,"neutral");
  var hdl=function(){return H.handleAction(key)};
  node.on(a.EventType.TOUCH_END,hdl,this);
  this.destroyListeners.push(function(){return node.off(a.EventType.TOUCH_END,hdl,H)})
},
o.drawButton=function(btn,enabled,title,sub,num,kind){
  ${UI_SKIN}
  var G=btn.g,w=btn.w,h=btn.h,cx=0,cy=0,k,ang,ix,iy;
  var tint={attack:C(232,110,48),sword:C(242,184,74),spirit:C(96,178,224),equip:C(178,124,204),restart:C(160,152,140),next:C(112,186,124),anchor:C(140,168,186)}[kind]||C(216,162,92);
  G.clear();
  G.fillColor=enabled?C(44,50,52,238):C(38,40,40,200);
  G.fillRect(-w/2,-h/2,w,h);
  G.strokeColor=enabled?C(196,158,96):C(96,92,84);
  G.lineWidth=enabled?1.6:1;G.rect(-w/2,-h/2,w,h);G.stroke();
  if(!btn.compact){
    // 技能图标：暖色魔法圆 + 放射纹
    ix=w/2-16;iy=h/2-17;
    G.fillColor=enabled?tint:C(92,88,82);G.circle(ix,iy,9);G.fill();
    G.strokeColor=enabled?C(255,232,176):C(130,124,116);G.lineWidth=1;G.circle(ix,iy,9);G.stroke();
    if(enabled){for(k=0;k<6;k++){ang=Math.PI*2*k/6;G.moveTo(ix+Math.cos(ang)*2.5,iy+Math.sin(ang)*2.5);G.lineTo(ix+Math.cos(ang)*6.8,iy+Math.sin(ang)*6.8)}G.stroke()}
    btn.num.string=num||"";btn.num.color=enabled?GOLD:DIM;
    btn.sub.string=sub||"";btn.sub.color=enabled?C(224,208,178):DIM;
    btn.title.string=title;btn.title.color=enabled?C(255,248,232):DIM
  }else{
    btn.title.string=title+(sub?" · "+sub:"");btn.title.color=enabled?C(214,204,184):DIM
  }
},
`;

const UPDATE_BAR = MARK + `
o.updateBar=function(t,e,o,txt){
  ${UI_SKIN}
  var ratio=Math.max(0,Math.min(1,o>0?e/o:0)),x=-t.w/2,y=-t.h/2;
  t.g.clear();
  t.g.fillColor=C(46,36,30,220);t.g.fillRect(x,y,t.w,t.h);
  var isHp=t===this.bars.ENEMY.hp||t===this.bars.PLAYER.hp;
  if(ratio>0)grad(t.g,x+1,y+1,(t.w-2)*ratio,t.h-2,isHp?HP_A:MP_A,isHp?HP_B:MP_B,6);
  t.g.strokeColor=isHp?C(132,58,38):C(46,96,142);t.g.lineWidth=1;t.g.rect(x,y,t.w,t.h);t.g.stroke();
  t.label.string=txt
},
`;

const EQUIP_ANIM = MARK + `
o.equip=function(t,e){
  var o=this,i=this.playerRole.equip(t);
  i&&(this.battle.setWeaponType(i.weaponType),this.save.save({weaponId:i.id}),
  e&&(this.dbPlay("player","staff"===i.weaponType?"skill4":"skill0",1),this.playerRole.playAction("attack",{loop:!1,onComplete:function(){return o.playerRole.playAction("idle",{loop:!0})}})))
},
`;

const START_STAGE_ANIM = MARK + `
o.startStage=function(t){
  this.stageIndex=Math.max(0,Math.min(t,this.cfg.battle.stages.length-1)),
  this.battle.start(this.stageIndex),this.battle.setWeaponType(this.playerRole.weaponType),
  this.clearFloaters(),this.busy=!1,this.enemyDelay=0,this.victorySaved=!1,
  this.playerRole.playAction("idle",{loop:!0}),this.enemyRole.playAction("idle",{loop:!0}),
  this.dbPlay("player","idle",0),this.dbPlay("enemy","idle",0),
  this.battle.state===R.ENEMY_TURN&&(this.enemyDelay=.5),
  this.save.save({stageIndex:this.stageIndex}),this.refreshUI()
},
`;

const ATTACK_ANIM = MARK + `
o.dbHasAnim=function(name){
  var list=["player","enemy"],k,d,names;
  for(k=0;k<list.length;k++){
    d="player"===list[k]?this.dbPlayerDisplay:this.dbEnemyDisplay;
    if(d&&"function"===typeof d.getAnimationNames){
      names=d.getAnimationNames(d.armatureName);
      if(names&&names.indexOf(name)>=0)return !0
    }
  }
  return !1
},
o.dbAttackAnim=function(anim){
  // 仅保留基础站姿 POSE，斩妖剑诀不再播放拔剑/挥剑动画
  return "idle"
},
o.dbPlay=function(side,anim,times){
  var d="player"===side?this.dbPlayerDisplay:this.dbEnemyDisplay;
  if(!d||"function"!==typeof d.playAnimation)return !1;
  var names="function"===typeof d.getAnimationNames?d.getAnimationNames(d.armatureName):["idle"];
  var stand=names&&names.indexOf("idle")>=0?"idle":(names&&names.indexOf("pose")>=0?"pose":null);
  if(!stand)return !1;
  // 所有动作统一锁定基础站姿 POSE（由 hcPlayReady 映射到 stand/idle/pose），无限循环
  this.dbAnimState=this.dbAnimState||{};
  var last=d._armature&&d._armature.animation&&d._armature.animation.lastAnimationName;
  if(this.dbAnimState[side]===stand&&last===stand)return !0;
  this.dbAnimState[side]=stand;
  try{
    var H=GameGlobal.wanjieHeroLoader;
    if(H&&"function"===typeof H.play)H.play(d,stand,0);
    else d.playAnimation(stand,0);
    return !0
  }catch(err){console.warn("[DB-ANIM]",side,stand,err);return !1}
},
o.playAttack=function(t,e,o,i,a){
  var n=this,from=t===this.playerRole?"player":"enemy",to="player"===from?"enemy":"player";
  this.cfg.animations.clips[i]?(this.busy=!0,this.dbPlay(from,this.dbAttackAnim(i),1),
  t.playAction(i,{loop:!1,onHit:function(){
    n.pendingDamage&&n.spawnFloater(o,n.pendingDamage.value||0,!!n.pendingDamage.isCrit),
    n.dbPlay(to,"hurt0",1),
    e.playAction("hurt",{loop:!1,onComplete:function(){return e.playAction("idle",{loop:!0})}})
  },onComplete:function(){t.playAction("idle",{loop:!0}),n.busy=!1,a&&a()}})):a&&a()
},
`;

/** P3.3 技能特效第一版：程序化 Graphics 独立特效层，onHit 触发、按寿命自清，不触碰骨骼与 POSE */
const FX_V1 = MARK + `
o.spawnSkillFx=function(skill,side){
  ${UI_SKIN}
  if(!this.fxLayer)return null;
  var kind=/(sword|slash)/i.test(skill||"")?"sword":(/staff|spirit|bolt/i.test(skill||"")?"spirit":"attack");
  var pos=g(270,"enemy"===side?316:656);
  var node=new a("Fx_"+kind);this.fxLayer.addChild(node);
  node.addComponent(n).setContentSize(p,f);
  var G=node.addComponent(s);
  var item={node:node,g:G,kind:kind,cx:pos.x,cy:pos.y,life:0.55,maxLife:0.55};
  this.fxItems=this.fxItems||[];this.fxItems.push(item);
  this.drawFxItem(item);
  return item
},
o.drawFxItem=function(it){
  ${UI_SKIN}
  var G=it.g,t=1-Math.max(0,it.life)/it.maxLife,k=it.kind,cx=it.cx,cy=it.cy,r,ang,j,x,y,alpha=Math.round(235*(1-t*t));
  G.clear();
  if("sword"===k){
    r=42+62*t;
    G.strokeColor=C(255,224,140,alpha);G.lineWidth=4*(1-t)+1;
    for(j=0;j<11;j++){ang=-1.15+2.3*j/10;x=cx+Math.cos(ang)*r;y=cy+Math.sin(ang)*r*0.72;j===0?G.moveTo(x,y):G.lineTo(x,y)}
    G.stroke();
    G.strokeColor=C(255,252,230,alpha);G.lineWidth=2;
    for(j=0;j<2;j++){ang=-0.55+j*1.1;G.moveTo(cx+Math.cos(ang)*(r-24),cy+Math.sin(ang)*(r-24)*0.72);G.lineTo(cx+Math.cos(ang)*(r+16),cy+Math.sin(ang)*(r+16)*0.72)}
    G.stroke();
    G.fillColor=C(255,238,176,alpha);
    for(j=0;j<6;j++){ang=-1.2+2.4*j/5;x=cx+Math.cos(ang)*(r+10);y=cy+Math.sin(ang)*(r+10)*0.72;G.circle(x,y,2.4*(1-t)+0.6);G.fill()}
  }else if("spirit"===k){
    r=24+70*t;
    G.strokeColor=C(126,214,250,alpha);G.lineWidth=3*(1-t)+1;G.circle(cx,cy,r);G.stroke();
    G.strokeColor=C(228,248,255,alpha);G.lineWidth=1.6;G.circle(cx,cy,r*0.62);G.stroke();
    G.fillColor=C(180,236,255,alpha);
    for(j=0;j<8;j++){ang=Math.PI*2*j/8+t*1.2;x=cx+Math.cos(ang)*r*0.82;y=cy+Math.sin(ang)*r*0.82;G.circle(x,y,2.2*(1-t)+0.6);G.fill()}
  }else{
    r=26+44*t;
    G.strokeColor=C(255,244,220,alpha);G.lineWidth=2.6*(1-t)+0.8;
    for(j=0;j<7;j++){ang=-0.85+1.7*j/6;x=cx+Math.cos(ang)*r;y=cy+Math.sin(ang)*r*0.7;j===0?G.moveTo(x,y):G.lineTo(x,y)}
    G.stroke();
    G.fillColor=C(255,226,168,alpha);
    for(j=0;j<3;j++){ang=-0.5+j*0.5;G.circle(cx+Math.cos(ang)*(r+6),cy+Math.sin(ang)*(r+6)*0.7,1.8*(1-t)+0.5);G.fill()}
  }
},
o.updateFx=function(dt){
  var arr=this.fxItems||[],i,it;
  for(i=arr.length-1;i>=0;i--){it=arr[i];it.life-=dt;if(it.life<=0){it.node.destroy();arr.splice(i,1)}else this.drawFxItem(it)}
},
o.clearFx=function(){
  var arr=this.fxItems||[],i;
  for(i=0;i<arr.length;i++)arr[i].node.destroy();
  this.fxItems=[]
},
`;

const REFRESH_UI = MARK + `
o.refreshUI=function(){
  ${UI_SKIN}
  var H=this,b=this.battle,L=this.cfg.layout,st=b.stage,round=b.round;
  this.roundLabel.string="第 "+round+" 回合";
  this.roundSub.string=(b.state===R.ENEMY_TURN?"敌方回合 · 蓄势待发":b.state===R.VICTORY?"历练通过 · 继续前行":b.state===R.DEFEAT?"气血耗尽 · 重整旗鼓":"晴天回合 · 请选择行动");
  this.headerStage.string=(st?st.name:"")+"  R"+round;
  var ee=b.enemy,pp=b.player,eb=this.bars.ENEMY,pb=this.bars.PLAYER;
  if(ee&&pp){
    eb.name.string=ee.name;eb.sub.string=ee.title;
    this.updateBar(eb.hp,ee.hp,ee.maxHp,"气血 "+ee.hp+"/"+ee.maxHp);
    this.updateBar(eb.mp,ee.mp,ee.maxMp,"灵力 "+ee.mp+"/"+ee.maxMp);
    pb.name.string=pp.name+" · 我方";pb.sub.string=pp.title+" · "+(this.playerRole.item?this.playerRole.item.name:"");
    this.updateBar(pb.hp,pp.hp,pp.maxHp,"气血 "+pp.hp+"/"+pp.maxHp);
    this.updateBar(pb.mp,pp.mp,pp.maxMp,"灵力 "+pp.mp+"/"+pp.maxMp);
    this.drawOrb(pp.mp,pp.maxMp)
  }
  var status="";
  status=b.state===R.VICTORY?"历练通过 · 按 N 或点「下一关」":b.state===R.DEFEAT?"气血耗尽 · 按 R 或点「重开」":this.busy?"行动结算中…":b.state===R.ENEMY_TURN?"敌方回合…":"我方回合 · 1/2/3 招式 · Q 换装";
  this.statusLabel.string=status;
  var lines=b.logs.slice(-L.logMax);
  for(var h=0;h<this.logLabels.length;h++){var txt=lines[h]||"";this.logLabels[h].string=txt.length>30?txt.slice(0,29)+"…":txt}
  var skills=b.getPlayerSkills(),labels={skill_attack:["普攻","0 灵力","attack"],skill_sword_slash:["斩妖剑诀","12 灵力","sword"],skill_spirit_bolt:["灵光咒","15 灵力","spirit"]};
  skills.forEach(function(s){var key="skill_"+s.id,btn=H.buttons[key];if(btn){var on=s.ok&&b.state===R.PLAYER_TURN&&!H.busy;H.drawButton(btn,on,labels[key][0],on?labels[key][1]:s.reason,{skill_attack:"1",skill_sword_slash:"2",skill_spirit_bolt:"3"}[key],labels[key][2])}});
  var item=this.playerRole.item,f=item?item.name+"·"+("sword"===item.weaponType?"剑":"杖"):"";
  this.drawButton(this.buttons.equip,!this.busy,"换装",f,"Q","equip");
  this.drawButton(this.buttons.restart,!this.busy,"重开","重置本关","R","restart");
  var canNext=b.state===R.VICTORY;
  this.drawButton(this.buttons.next,canNext&&!this.busy,"下一关",canNext?"继续历练":"通关解锁","N","next");
  this.drawButton(this.buttons.anchor,!0,this.showAnchor?"挂点：开":"挂点：关","","A","anchor")
},
`;

const ANCHOR_OFF = MARK + `
o.drawAnchorOverlay=function(){
  // 开发期挂点十字与 HandSocket 标签常驻隐藏，避免遮挡角色面部
  this.anchorG&&this.anchorG.clear();
  if(this.anchorLabelA&&this.anchorLabelA.node)this.anchorLabelA.node.active=!1;
  if(this.anchorLabelB&&this.anchorLabelB.node)this.anchorLabelB.node.active=!1
},
`;

/** P3.1 战斗反馈增强：回合切换光带 / 受击暖红波纹 / 胜负横光，不移动角色、不改布局与 POSE */
const FEEDBACK_V1 = MARK + `
o.spawnFeedback=function(kind,side){
  ${UI_SKIN}
  if(!this.feedbackG)return null;
  var life="round"===kind?0.55:("victory"===kind||"defeat"===kind?0.85:0.28);
  var it={kind:kind,side:side,cx:270,cy:"enemy"===side?316:656,life:life,maxLife:life};
  this.fbItems=this.fbItems||[];this.fbItems.push(it);
  if("round"===kind&&this.roundLabel)this.roundLabel.color=GOLD;
  if("victory"===kind&&this.statusLabel)this.statusLabel.color=C(156,104,24);
  if("defeat"===kind&&this.statusLabel)this.statusLabel.color=C(140,32,32);
  this.drawFeedback();
  return it
},
o._drawFeedbackItem=function(G,it){
  ${UI_SKIN}
  var t=1-Math.max(0,it.life)/it.maxLife,pos=g(it.cx,it.cy),alpha,r,w,q;
  if("hurt"===it.kind){
    G.fillColor=C(224,86,52,Math.round(26*(1-t)));G.fillRect(-p/2,-f/2,p,f);
    r=16+48*t;alpha=Math.round(64*(1-t));
    G.strokeColor=C(255,196,140,alpha);G.lineWidth=2.2*(1-t)+0.6;G.circle(pos.x,pos.y,r);G.stroke();
    G.strokeColor=C(255,240,214,Math.round(alpha*0.7));G.lineWidth=1.2;G.circle(pos.x,pos.y,r*0.62);G.stroke()
  }else if("round"===it.kind){
    alpha=Math.round(220*(1-t*t));w=300*Math.min(1,t*3);q=g(270,102);
    G.strokeColor=C(220,178,102,alpha);G.lineWidth=2;G.moveTo(q.x-w/2,q.y);G.lineTo(q.x+w/2,q.y);G.stroke()
  }else{
    alpha=Math.round(220*(1-t*t));w=496*Math.min(1,t*3);q=g(270,462);
    G.strokeColor="victory"===it.kind?C(232,184,86,alpha):C(184,64,64,alpha);
    G.lineWidth=2.5;G.moveTo(q.x-w/2,q.y);G.lineTo(q.x+w/2,q.y);G.stroke()
  }
},
o.drawFeedback=function(){
  ${UI_SKIN}
  var G=this.feedbackG,arr=this.fbItems||[],k;
  if(!G)return;
  G.clear();
  for(k=0;k<arr.length;k++)this._drawFeedbackItem(G,arr[k])
},
o.updateFeedback=function(dt){
  ${UI_SKIN}
  var arr=this.fbItems||[],k,it,done={};
  for(k=arr.length-1;k>=0;k--){it=arr[k];it.life-=dt;if(it.life<=0){done[it.kind]=!0;arr.splice(k,1)}}
  if(done.round&&this.roundLabel)this.roundLabel.color=C(112,78,34);
  if((done.victory||done.defeat)&&this.statusLabel)this.statusLabel.color=C(184,58,58);
  this.drawFeedback()
},
o.clearFeedback=function(){
  ${UI_SKIN}
  this.fbItems=[];
  this.feedbackG&&this.feedbackG.clear();
  if(this.roundLabel)this.roundLabel.color=C(112,78,34);
  if(this.statusLabel)this.statusLabel.color=C(184,58,58)
},
`;

/** P3.1 战斗反馈增强：幂等定向注入（须在 HOME_SKIN 剥离锚点之前完成） */
function injectFeedback(out) {
  const fbSteps = [
    ['this.buttonLayer=new a("Buttons");',
     'this.feedbackLayer=new a("BattleFeedback");t.addChild(this.feedbackLayer);this.feedbackLayer.addComponent(n).setContentSize(p,f);this.feedbackG=this.feedbackLayer.addComponent(s);this.fbItems=[];this.buttonLayer=new a("Buttons");',
     'this.feedbackLayer=new a("BattleFeedback")'],
    ['n.spawnSkillFx&&n.spawnSkillFx(i,to),',
     'n.spawnSkillFx&&n.spawnSkillFx(i,to),n.spawnFeedback&&n.spawnFeedback("hurt",to),',
     'n.spawnFeedback&&n.spawnFeedback("hurt",to)'],
    ['this.dbPlay("enemy","idle",0),',
     'this.dbPlay("enemy","idle",0),this.spawnFeedback&&this.spawnFeedback("round"),',
     'this.spawnFeedback&&this.spawnFeedback("round")'],
    ['this.clearFx&&this.clearFx(),this.busy=!1,',
     'this.clearFx&&this.clearFx(),this.clearFeedback&&this.clearFeedback(),this.busy=!1,',
     'this.clearFeedback&&this.clearFeedback()'],
    ['this.updateFx&&this.updateFx(t);',
     'this.updateFx&&this.updateFx(t);this.updateFeedback&&this.updateFeedback(t);',
     'this.updateFeedback&&this.updateFeedback(t)'],
    ['this.drawButton(this.buttons.anchor,!0,this.showAnchor?"挂点：开":"挂点：关","","A","anchor")',
     'this.drawButton(this.buttons.anchor,!0,this.showAnchor?"挂点：开":"挂点：关","","A","anchor");' +
     'if(b.state!==this.fbLastState){this.fbLastState=b.state;if(b.state===R.VICTORY)this.spawnFeedback&&this.spawnFeedback("victory");else if(b.state===R.DEFEAT)this.spawnFeedback&&this.spawnFeedback("defeat")}',
     'this.fbLastState'],
    ['o.spawnSkillFx=function(skill,side){', FEEDBACK_V1 + 'o.spawnSkillFx=function(skill,side){', 'o.spawnFeedback=function'],
  ];
  for (const [anchor, replacement, guard] of fbSteps) {
    if (out.indexOf(guard) >= 0) continue;
    const at = out.indexOf(anchor);
    if (at < 0) throw new Error('战斗反馈注入锚点缺失: ' + anchor);
    out = out.slice(0, at) + replacement + out.slice(at + anchor.length);
  }
  return out;
}

/** P3.3 技能特效独立层：幂等定向注入，HEAD 重放与已打补丁包均适用 */
function injectFx(out) {
  const fxSteps = [
    ['this.floaterLayer=new a("Floaters");',
     'this.fxLayer=new a("SkillFx");t.addChild(this.fxLayer);this.fxLayer.addComponent(n).setContentSize(p,f);this.fxItems=[];this.floaterLayer=new a("Floaters");',
     'this.fxLayer=new a("SkillFx")'],
    ['n.dbPlay(to,"hurt0",1),',
     'n.dbPlay(to,"hurt0",1),n.spawnSkillFx&&n.spawnSkillFx(i,to),',
     'n.spawnSkillFx&&n.spawnSkillFx(i,to)'],
    ['this.clearFloaters(),this.busy=!1,',
     'this.clearFloaters(),this.clearFx&&this.clearFx(),this.busy=!1,',
     'this.clearFx&&this.clearFx()'],
    // FX_V1 必须落在 HOME_SKIN 标记之前，避免被 patch_home_screen.strip 一并剥除
    ['o.drawAnchorOverlay=function(){', FX_V1 + 'o.drawAnchorOverlay=function(){', 'o.spawnSkillFx=function'],
    ['this.enemyRole.update(t);', 'this.enemyRole.update(t);this.updateFx&&this.updateFx(t);', 'this.updateFx&&this.updateFx(t)'],
  ];
  for (const [anchor, replacement, guard] of fxSteps) {
    if (out.indexOf(guard) >= 0) continue;
    const at = out.indexOf(anchor);
    if (at < 0) throw new Error('技能特效注入锚点缺失: ' + anchor);
    out = out.slice(0, at) + replacement + out.slice(at + anchor.length);
  }
  return out;
}

function patch(source) {
  // HEAD 基线可能已含 V1 皮肤；先定向更新骨骼动画段（dbAttackAnim / dbPlay），再走原幂等逻辑
  const oldAnimStart = 'o.dbAttackAnim=function(anim){';
  const oldAnimEnd = 'o.playAttack=function(';
  const newAnimStart = ATTACK_ANIM.indexOf(oldAnimStart);
  const newAnimEnd = ATTACK_ANIM.indexOf(oldAnimEnd);
  if (newAnimStart >= 0 && newAnimEnd > newAnimStart) {
    const s0 = source.indexOf(oldAnimStart);
    const s1 = s0 >= 0 ? source.indexOf(oldAnimEnd, s0) : -1;
    if (s0 >= 0 && s1 > s0) {
      const replacement = ATTACK_ANIM.slice(newAnimStart, newAnimEnd);
      if (source.slice(s0, s1) !== replacement) {
        source = source.slice(0, s0) + replacement + source.slice(s1);
      }
    }
  }
  if (source.indexOf(MARK) >= 0) return injectFeedback(injectFx(source));
  const anchors = [
    ['o.equip=function(', 'o.cycleWeapon=function(){', EQUIP_ANIM],
    ['o.startStage=function(', 'o.handleAction=function(', START_STAGE_ANIM],
    ['o.buildUI=function(){', 'o.bindKeyboard=function(){', BUILD_UI],
    ['o.playAttack=function(', 'o.updateBar=function(', ACT_METHODS + ATTACK_ANIM],
    ['o.updateBar=function(', 'o.refreshUI=function(){', UPDATE_BAR],
    ['o.refreshUI=function(){', 'o.drawAnchorOverlay=function(){', REFRESH_UI],
    ['o.drawAnchorOverlay=function(){', 'o.update=function(t){', ANCHOR_OFF],
  ].filter(x => x[2]);
  let out = source;
  for (let i = anchors.length - 1; i >= 0; i--) {
    const [startMark, endMark, replacement] = anchors[i];
    const s0 = out.indexOf(startMark);
    if (s0 < 0) throw new Error('未找到锚点起点: ' + startMark);
    const s1 = out.indexOf(endMark, s0);
    if (s1 < 0) throw new Error('未找到锚点终点: ' + endMark);
    out = out.slice(0, s0) + replacement + out.slice(s1);
  }
  // 捕获完整 cc 命名空间，供 Q 版背景贴图使用（Sprite/SpriteFrame/Texture2D/ImageAsset）
  const bwStart = out.indexOf('System.register("chunks:///_virtual/BattleWorld.ts"');
  if (bwStart >= 0 && out.indexOf('GameGlobal.__wjCC=') < 0) {
    const bwEnd = out.indexOf('System.register(', bwStart + 10);
    const seg = out.slice(bwStart, bwEnd > 0 ? bwEnd : undefined);
    const from = 'function(t){o=t.cclegacy,i=t.Color';
    const to = 'function(t){GameGlobal.__wjCC=t,o=t.cclegacy,i=t.Color';
    if (seg.indexOf(from) >= 0) {
      out = out.slice(0, bwStart) + seg.replace(from, to) + out.slice(bwEnd > 0 ? bwEnd : out.length);
    }
  }
  return injectFeedback(injectFx(out));
}

if (require.main === module) {
  const src = fs.readFileSync(MAIN_JS, 'utf8');
  const patched = patch(src);
  if (patched === src) console.log('UI 皮肤已注入，跳过');
  else {
    fs.writeFileSync(MAIN_JS, patched, 'utf8');
    console.log('PATCHED battle UI skin -> assets/main/index.js');
  }
}

module.exports = { patch, MARK, MAIN_JS };
