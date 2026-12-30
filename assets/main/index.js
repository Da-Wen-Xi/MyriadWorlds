System.register("chunks:///_virtual/AlignContract.ts",["./rollupPluginModLoBabelHelpers.js","cc"],(function(n){var o,t,e,i,r,c;return{setters:[function(n){o=n.asyncToGenerator},function(n){t=n.cclegacy,e=n.view,i=n.ResolutionPolicy,r=n.resources,c=n.JsonAsset}],execute:function(){n({applyDesignResolution:function(){e.setDesignResolutionSize(u,a,i.SHOW_ALL)},loadAlignConfigs:function(){return l.apply(this,arguments)},toCanvas:function(n,o){return{x:n+u/2,y:a/2-o}},toCocos:function(n,o){return{x:n-u/2,y:a/2-o}}}),t._RF.push({},"414d487UGBEnLzvE1tPOzIM","AlignContract",void 0);var u=n("DESIGN_W",540),a=n("DESIGN_H",960);n("NODE",{RoleRoot:"RoleRoot",Cape:"Cape",ArmBack:"ArmBack",Body:"Body",Head:"Head",ArmFront:"ArmFront",HandSocket:"HandSocket",Weapon:"Weapon",Effect:"Effect"});function s(n){return new Promise((function(o,t){r.load("config/"+n,c,(function(e,i){if(e||!i)return t(e||new Error("missing config/"+n));o(i.json)}))}))}function l(){return(l=o((function*(){var n=yield Promise.all([s("battle_config"),s("animations"),s("equipment"),s("layout"),s("cloud_config")]),o=n[0],t=n[1],e=n[2],i=n[3],r=n[4];return{battle:o,animations:t,equipment:e,layout:i&&i.LAYOUT?Object.assign({},i.LAYOUT,{buttons:i.BUTTONS||i.LAYOUT.buttons}):i,cloud:r}}))).apply(this,arguments)}t._RF.pop()}}}));

System.register("chunks:///_virtual/BattleBootstrap.ts",["./rollupPluginModLoBabelHelpers.js","cc","./BattleWorld.ts"],(function(t){var r,o,n,e,a,s;return{setters:[function(t){r=t.inheritsLoose,o=t.asyncToGenerator},function(t){n=t.cclegacy,e=t._decorator,a=t.Component},function(t){s=t.BattleWorld}],execute:function(){var i;n._RF.push({},"fe2a1dQunhWva9uNvbCgF35","BattleBootstrap",void 0);var l=e.ccclass;t("BattleBootstrap",l("BattleBootstrap")(i=function(t){function n(){for(var r,o=arguments.length,n=new Array(o),e=0;e<o;e++)n[e]=arguments[e];return(r=t.call.apply(t,[this].concat(n))||this).world=null,r.ready=!1,r}r(n,t);var e=n.prototype;return e.start=function(){var t=o((function*(){var t=new s(this.node);this.world=t;try{yield t.init(),this.ready=!0}catch(t){console.error("[昆仑道友] 初始化失败",t)}}));return function(){return t.apply(this,arguments)}}(),e.update=function(t){this.ready&&this.world&&this.world.update(t)},e.onDestroy=function(){this.world&&this.world.destroy(),this.world=null,this.ready=!1},n}(a))||i);n._RF.pop()}}}));

System.register("chunks:///_virtual/BattleEngine.ts",["cc"],(function(t){var e;return{setters:[function(t){e=t.cclegacy}],execute:function(){e._RF.push({},"aa68ctUpLxOeJJCPTIrvVqv","BattleEngine",void 0);var s=t("STATE",{PLAYER_TURN:"PLAYER_TURN",ENEMY_TURN:"ENEMY_TURN",VICTORY:"VICTORY",DEFEAT:"DEFEAT"});function i(t){return{id:t.id,name:t.name,title:t.title||"",hp:t.hp,maxHp:t.hp,mp:t.mp,maxMp:t.mp,atk:t.atk,def:t.def,spd:t.spd,crit:t.crit,skills:t.skills.slice()}}t("Battle",function(){function t(t){this.config=void 0,this.rules=void 0,this.weaponType="sword",this.state=s.PLAYER_TURN,this.round=0,this.stage=null,this.player=null,this.enemy=null,this.logs=[],this.rng=Math.random,this.config=t,this.rules=t.rules}var e=t.prototype;return e.setRng=function(t){this.rng=t},e.setWeaponType=function(t){this.weaponType=t},e.log=function(t){var e="[R"+this.round+"] "+t;return this.logs.push(e),this.logs.length>40&&this.logs.shift(),{type:"log",text:e}},e.start=function(t){var e=this.config.stages,a=Math.max(0,Math.min(t||0,e.length-1));this.stage=e[a],this.player=i(this.config.actors.player),this.enemy=i(this.config.actors[this.stage.enemy]),this.round=1,this.logs=[];var n=[];n.push(this.log("进入 "+this.stage.name+"，对手："+this.enemy.name));var h=this.player.spd>=this.enemy.spd;return this.state=h?s.PLAYER_TURN:s.ENEMY_TURN,n.push(this.log(h?"我方先手，请下达指令":this.enemy.name+" 抢得先手")),n.push({type:"state",state:this.state}),n},e.getSkillStatus=function(t){var e=this.config.skills[t];return e?e.weaponType&&e.weaponType!==this.weaponType?{ok:!1,reason:"需装备"+("sword"===e.weaponType?"剑":"法杖")}:this.player&&this.player.mp<e.mpCost?{ok:!1,reason:"灵力不足"}:{ok:!0,reason:""}:{ok:!1,reason:"未知技能"}},e.getPlayerSkills=function(){var t=this;return this.player?this.player.skills.map((function(e){var s=t.config.skills[e],i=t.getSkillStatus(e);return{id:e,name:s.name,mpCost:s.mpCost,desc:s.desc,ok:i.ok,reason:i.reason}})):[]},e.computeDamage=function(t,e,s){var i=this.rules,a=t.atk*s.power-e.def*i.defenseFactor,n=this.rng()<t.crit;return{value:Math.max(i.minDamage,Math.round(a*(n?i.critMultiplier:1))),isCrit:n}},e.applySkill=function(t,e,s,i){var a=this.config.skills[s];t.mp=Math.max(0,t.mp-a.mpCost),i.push({type:"mp",target:t.id,value:t.mp});var n=this.computeDamage(t,e,a),h=n.value,r=n.isCrit;e.hp=Math.max(0,e.hp-h),i.push({type:"damage",attacker:t.id,target:e.id,skillId:s,skillName:a.name,anim:a.anim,value:h,isCrit:r,hpAfter:e.hp}),i.push(this.log(t.name+" 施展「"+a.name+"」，对 "+e.name+" 造成 "+h+" 点伤害"+(r?"（暴击）":"")+"，剩余气血 "+e.hp))},e.playerAct=function(t){if(this.state!==s.PLAYER_TURN||!this.player||!this.enemy||!this.stage)return[];var e=this.getSkillStatus(t);if(!e.ok)return[this.log("无法施展："+e.reason),{type:"state",state:this.state}];var i=[];return this.applySkill(this.player,this.enemy,t,i),this.enemy.hp<=0?(this.state=s.VICTORY,i.push(this.log(this.enemy.name+" 败退，"+this.stage.name+" 通过（修为 +"+this.stage.rewardExp+"）"))):this.state=s.ENEMY_TURN,i.push({type:"state",state:this.state}),i},e.enemyAct=function(){var t=this;if(this.state!==s.ENEMY_TURN||!this.player||!this.enemy)return[];var e=[],i=this.enemy.skills.find((function(e){return"attack"!==e&&t.config.skills[e].mpCost<=t.enemy.mp})),a=this.round%2==0&&i?i:"attack";if(this.applySkill(this.enemy,this.player,a,e),this.player.hp<=0)this.state=s.DEFEAT,e.push(this.log("气血耗尽，本轮历练中止"));else{this.round+=1;var n=this.rules.mpRegenPerRound;this.player.mp=Math.min(this.player.maxMp,this.player.mp+n),this.enemy.mp=Math.min(this.enemy.maxMp,this.enemy.mp+n),e.push({type:"mp",target:"player",value:this.player.mp});var h=this.player.spd>=this.enemy.spd;this.state=h?s.PLAYER_TURN:s.ENEMY_TURN,e.push(this.log("回合结算：灵力回复 +"+n)),h||e.push(this.log(this.enemy.name+" 抢得先手"))}return e.push({type:"state",state:this.state}),e},t}());e._RF.pop()}}}));

System.register("chunks:///_virtual/BattleWorld.ts",["./rollupPluginModLoBabelHelpers.js","cc","./AlignContract.ts","./RoleView.ts","./DragonBonesHero.ts","./BattleEngine.ts","./SaveBridge.ts"],(function(t){var e,o,i,a,n,s,r,l,h,d,c,u,y,p,f,g,v,b,m,w,C,R,A,k;return{setters:[function(t){e=t.asyncToGenerator},function(t){GameGlobal.__wjCC=t,o=t.cclegacy,i=t.Color,a=t.Node,n=t.UITransform,s=t.Graphics,r=t.input,l=t.Input,h=t.Label,d=t.Vec2,c=t.KeyCode,u=t.Vec3,y=t.Widget},function(t){p=t.DESIGN_W,f=t.DESIGN_H,g=t.toCocos,v=t.applyDesignResolution,b=t.loadAlignConfigs},function(t){m=t.RoleView},function(t){w=t.loadHeroAssets,C=t.attachHero},function(t){R=t.STATE,A=t.Battle},function(t){k=t.SaveBridge}],execute:function(){GameGlobal.wanjieHeroLoader={defaultHero:"wanjie_hero",heroPair:function(){try{var s=wx.getStorageSync("wanjie_hero_pair");if(s&&s.enemy&&s.player)return s}catch(_){}var M=GameGlobal.__heroManifest;return (M&&M.pair)||{enemy:this.defaultHero,player:this.defaultHero}},savePair:function(enemy,player){try{wx.setStorageSync("wanjie_hero_pair",{enemy:enemy,player:player})}catch(_){}},load:function(id){return loadHeroAssets(id)},play:function(d,anim,times){return (GameGlobal.__hcPlayReady||function(x,a,t){x&&x.playAnimation(a,void 0===t?0:t)})(d,anim,times)},cacheInfo:function(){try{var F=wx.getFileSystemManager(),R=wx.env.USER_DATA_PATH+"/hero_assets/";return{dirs:F.readdirSync(R),index:JSON.parse(F.readFileSync(R+"index.json","utf8")||"{}")}}catch(_){return{dirs:[],index:{}}}},bind:function(world,pair){var H=this;H.world=world;H.pair=pair;H.enemyDisplay=world.dbEnemyDisplay||null,H.playerDisplay=world.dbPlayerDisplay||null;H.switchPair=function(enemy,player){enemy=enemy||H.defaultHero;player=player||H.defaultHero;return loadHeroAssets(enemy,player).then(function(p){var e=C(world.enemyRole,p.enemy),pl=C(world.playerRole,p.player);world.dbEnemySocket=e.socketNode,world.dbPlayerSocket=pl.socketNode,world.dbEnemyDisplay=e.display,world.dbPlayerDisplay=pl.display,world.heroAssets=p.player;H.enemyDisplay=e.display,H.playerDisplay=pl.display;H.pair=p;H.savePair(enemy,player);console.log("[DB-SWITCH]",enemy,player);return p})}}};o._RF.push({},"7772fzqsl1cLqoJeZRloaCv","BattleWorld",void 0);var x=new i(255,255,255,255),T=new i(170,170,170,255),L=new i(120,120,120,255),E=new i(0,0,0,255);function S(t,e,o,i,s,r,l,c,u){void 0===u&&(u=!1);var y=new a(e);t.addChild(y);var p=y.addComponent(n);p.setContentSize(1,1),p.setAnchorPoint(new d("left"===r?0:"right"===r?1:.5,.5));var f=y.addComponent(h);return f.string=o,f.fontSize=i,f.lineHeight=i+2,f.color=s,f.overflow=h.Overflow.NONE,f.horizontalAlign="left"===r?h.HorizontalAlign.LEFT:"right"===r?h.HorizontalAlign.RIGHT:h.HorizontalAlign.CENTER,y.setPosition(g(l,c-.35*i).x,g(l,c-.35*i).y),u&&(f.isBold=!0),{node:y,label:f}}t("BattleWorld",function(){function t(t){var e=this;this.cfg=void 0,this.save=void 0,this.battle=void 0,this.uiRoot=void 0,this.bg=void 0,this.roleLayer=void 0,this.anchorLayer=void 0,this.anchorG=void 0,this.anchorLabelA=void 0,this.anchorLabelB=void 0,this.floaterLayer=void 0,this.buttonLayer=void 0,this.headerStage=void 0,this.headerCloud=void 0,this.statusLabel=void 0,this.logLabels=[],this.bars={},this.buttons={},this.playerRole=void 0,this.enemyRole=void 0,this.floaters=[],this.pendingDamage=null,this.busy=!1,this.enemyDelay=0,this.stageIndex=0,this.showAnchor=!0,this.victorySaved=!1,this.heroAssets=null,this.dbEnemySocket=null,this.dbPlayerSocket=null,this.subTitle=null,this.destroyListeners=[],this.uiRoot=t,this.save=new k("player_save",300),this.save.onRemoteApply=function(t){return e.applySave(t)}}var o=t.prototype;return o.init=function(){var t=e((function*(){v();var t=this.uiRoot.parent;if(t){var e=t.getComponent(y);e&&(e.enabled=!1);var o=t.getComponent(n);o&&o.setContentSize(p,f),t.setPosition(0,0,0)}this.cfg=yield b(),this.battle=new A(this.cfg.battle),this.buildUI();/*HOME_BOOT_V5*/try{this.buildHomeScreen()}catch(err){console.warn("[HOME-SCREEN] boot failed",err)};try{this.loadDragonBones()}catch(err){console.warn("[DB-INIT] boot failed",err)};yield new Promise(function(R){var done=!1,fin=function(){if(!done){done=!0;R()}},self=this;try{Promise.resolve(self.save.init()).then(fin,fin)}catch(_){fin()}setTimeout(function(){if(!done){try{self.save.status="offline",self.save.statusText="离线存档·本地可用"}catch(_){}fin()}},2500)}.bind(this)),this.applySave(this.save.load()),this.headerCloud.string="云开发："+this.save.statusText,this.headerCloud.color="cloud"===this.save.status?x:T}));return function(){return t.apply(this,arguments)}}(),o.loadDragonBones=function(){function hcStatus(world,msg,isErr){  try{    var root=world&&world.uiRoot;if(!root)return;    var node=world.__heroStatusNode;    if(!node){      node=new a("HeroLoadStatus");root.addChild(node);      node.addComponent(n).setContentSize(520,60);      node.setPosition(0,260,0);      var lb=node.addComponent(h);      lb.fontSize=13;lb.lineHeight=18;lb.horizontalAlign=h.HorizontalAlign.CENTER;      try{lb.overflow=h.Overflow.WRAP}catch(_){}      try{lb.enableOutline=!0;lb.outlineColor=new i(0,0,0,220);lb.outlineWidth=2}catch(_){}      world.__heroStatusLabel=lb;world.__heroStatusNode=node    }    world.__heroStatusLabel.string=msg||"";    world.__heroStatusLabel.color=isErr?new i(255,150,130,255):new i(255,245,220,255)  }catch(err){console.warn("[DB-STATUS]",err)}}function hcBrief(s){  s=String(s||"");  if(s.indexOf("domain list")>=0||s.indexOf("url not in")>=0)return "合法域名未配置";  if(s.indexOf("403003")>=0||s.indexOf("empty download")>=0)return "PG桶无fileID(-403003)";  if(s.indexOf("501000")>=0||s.indexOf("bucket")>=0)return "存储桶不存在";  if(s.indexOf("access_token")>=0||s.indexOf("expired")>=0)return "云凭证过期";  if(s.indexOf("403")>=0||s.indexOf("permission")>=0||s.indexOf("denied")>=0)return "无权限";  if(s.indexOf("timeout")>=0||s.indexOf("TIMEOUT")>=0)return "超时";  if(s.indexOf("cloud fetch failed")>=0)return "下载失败";  return s.slice(0,30)||"失败"}function hcHost(u){var m=String(u||"").match(/^https?:\/\/([^\/]+)/);return m?m[1]:""}function hcErrText(err){  var logs=GameGlobal.__hcErrLog||[],c="",h="",hu="",raw="";  for(var i=0;i<logs.length;i++){    if(logs[i].step===0&&!c)c=hcBrief(logs[i].err);    if(logs[i].step===1&&!h){h=hcBrief(logs[i].err);hu=hcHost(logs[i].url);raw=String(logs[i].err||"")}  }  var parts=[];  if(h)parts.push("公网:"+h);  if(c)parts.push("云:"+c);  if(h.indexOf("合法域名")>=0)parts.push("请求:"+(hu||"?").slice(0,46));  else if(!h&&!c&&raw)parts.push("原始:"+raw.slice(0,46));  return parts.join("\n")||hcBrief(err&&(err.errMsg||err.message||err))||"未知错误"}var t=e((function*(){try{var H=GameGlobal.wanjieHeroLoader,ids=H.heroPair();try{[this.enemyRole,this.playerRole].forEach(function(v){var ns=v&&v.nodes;if(ns)Object.keys(ns).forEach(function(k){if(k!=="RoleRoot"&&k!=="HandSocket"&&ns[k])ns[k].active=!1})})}catch(_){}hcStatus(this,"正在加载角色资源…",!1);if(this.subTitle)this.subTitle.string="正在加载角色资源…";var pair;try{pair=yield w(ids.enemy,ids.player)}catch(e1){console.warn("[DB-CLOUD] 首次云加载失败，自动重试一次:",e1);hcStatus(this,"云端加载失败，重试中…",!1);pair=yield w(ids.enemy,ids.player)}var ed=C(this.enemyRole,pair.enemy),pd=C(this.playerRole,pair.player);this.heroAssets=pair.player,this.dbEnemySocket=ed.socketNode,this.dbPlayerSocket=pd.socketNode,this.dbEnemyDisplay=ed.display,this.dbPlayerDisplay=pd.display,H.bind(this,pair),hcStatus(this,"",!1);this.subTitle&&(this.subTitle.string="DEMO 0.1.0 · DragonBones 骨骼人物 · 回合战斗 · 挂点换装")}catch(t){console.warn("[DragonBones] 骨骼人物加载失败:",t);var reason=hcErrText(t);hcStatus(this,"角色资源加载失败："+reason,!0);if(this.subTitle)this.subTitle.string="角色资源加载失败："+reason}}));return function(){return t.apply(this,arguments)}}(),o.applySave=function(t){this.showAnchor=!1!==t.showAnchor,this.stageIndex=Math.max(0,Math.min(t.stageIndex||0,this.cfg.battle.stages.length-1)),this.equip(t.weaponId||this.cfg.battle.actors.player.defaultWeapon,!1),this.startStage(this.stageIndex)},/*WANJIE_UI_SKIN_V1*/
o.buildUI=function(){
  var INK=C(43,42,38), SK=INK, GOLD=C(248,228,178), PAPER=C(246,236,214),
    HP_A=C(224,86,52), HP_B=C(243,143,70), MP_A=C(58,132,206), MP_B=C(109,181,232),
    BORDER=C(126,106,79), DIM=C(120,116,108);
function C(r,g,b,a){return new i(r,g,b,void 0===a?255:a)}
function grad(G,x,y,w,h,c0,c1,steps){var n=steps||8,k;for(k=0;k<n;k++){G.fillColor=C(Math.round(c0.r+(c1.r-c0.r)*k/(n-1)),Math.round(c0.g+(c1.g-c0.g)*k/(n-1)),Math.round(c0.b+(c1.b-c0.b)*k/(n-1)),Math.round(c0.a+(c1.a-c0.a)*k/(n-1)));G.fillRect(x,y+h*k/n,w,h/n+0.6)}}
function poly(G,pts,col,strokeCol,lw){var k;G.fillColor=col;G.moveTo(pts[0][0],pts[0][1]);for(k=1;k<pts.length;k++)G.lineTo(pts[k][0],pts[k][1]);G.close();G.fill();if(strokeCol){G.strokeColor=strokeCol;G.lineWidth=lw||1;G.moveTo(pts[0][0],pts[0][1]);for(k=1;k<pts.length;k++)G.lineTo(pts[k][0],pts[k][1]);G.close();G.stroke()}}
function oval(G,cx,cy,rx,ry,col){var k,a,pts=[];for(k=0;k<20;k++){a=Math.PI*2*k/20;pts.push([cx+Math.cos(a)*rx,cy+Math.sin(a)*ry])}G.strokeColor=col;G.lineWidth=1;for(k=0;k<pts.length;k++){if(k===0)G.moveTo(pts[k][0],pts[k][1]);else G.lineTo(pts[k][0],pts[k][1])}G.close();G.stroke()}
function cloud(G,cx,cy,rx,ry,col){var k,x,y,rr;for(k=-3;k<=3;k++){x=cx+k*rx*0.28;y=cy+Math.abs(k)*ry*0.12;rr=ry*(1-Math.abs(k)*0.15);G.fillColor=col;G.circle(x,y,rr);G.fill()}G.fillRect(cx-rx*0.9,cy-ry*0.55,rx*1.8,ry*0.9)}
function tower(G,x,y,s,col){G.strokeColor=col;G.lineWidth=1.2;G.moveTo(x-14*s,y);G.lineTo(x+14*s,y);G.moveTo(x-10*s,y);G.lineTo(x-10*s,y-18*s);G.lineTo(x+10*s,y-18*s);G.lineTo(x+10*s,y);G.moveTo(x-16*s,y-18*s);G.lineTo(x,y-28*s);G.lineTo(x+16*s,y-18*s);G.moveTo(x-12*s,y-36*s);G.lineTo(x,y-44*s);G.lineTo(x+12*s,y-36*s);G.lineTo(x-12*s,y-36*s);G.moveTo(x-7*s,y-36*s);G.lineTo(x-7*s,y-28*s);G.moveTo(x+7*s,y-36*s);G.lineTo(x+7*s,y-28*s);G.stroke()}
var UI={
  roundY:54,roundSubY:82,
  enemy:{nameY:404,hpY:414,mpY:432,buffY:446,barX:124,barW:292,buffX:194},
  player:{nameY:738,hpY:748,mpY:766,buffY:780,barX:124,barW:292,buffX:194},
  report:{x:22,y:460,w:496,h:46},
  orb:{x:438,y:866,r:62}
};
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
  this.fxLayer=new a("SkillFx");t.addChild(this.fxLayer);this.fxLayer.addComponent(n).setContentSize(p,f);this.fxItems=[];this.floaterLayer=new a("Floaters");t.addChild(this.floaterLayer);
  this.floaterLayer.addComponent(n).setContentSize(p,f);
  this.feedbackLayer=new a("BattleFeedback");t.addChild(this.feedbackLayer);this.feedbackLayer.addComponent(n).setContentSize(p,f);this.feedbackG=this.feedbackLayer.addComponent(s);this.fbItems=[];this.buttonLayer=new a("Buttons");t.addChild(this.buttonLayer);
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
  var INK=C(43,42,38), SK=INK, GOLD=C(248,228,178), PAPER=C(246,236,214),
    HP_A=C(224,86,52), HP_B=C(243,143,70), MP_A=C(58,132,206), MP_B=C(109,181,232),
    BORDER=C(126,106,79), DIM=C(120,116,108);
function C(r,g,b,a){return new i(r,g,b,void 0===a?255:a)}
function grad(G,x,y,w,h,c0,c1,steps){var n=steps||8,k;for(k=0;k<n;k++){G.fillColor=C(Math.round(c0.r+(c1.r-c0.r)*k/(n-1)),Math.round(c0.g+(c1.g-c0.g)*k/(n-1)),Math.round(c0.b+(c1.b-c0.b)*k/(n-1)),Math.round(c0.a+(c1.a-c0.a)*k/(n-1)));G.fillRect(x,y+h*k/n,w,h/n+0.6)}}
function poly(G,pts,col,strokeCol,lw){var k;G.fillColor=col;G.moveTo(pts[0][0],pts[0][1]);for(k=1;k<pts.length;k++)G.lineTo(pts[k][0],pts[k][1]);G.close();G.fill();if(strokeCol){G.strokeColor=strokeCol;G.lineWidth=lw||1;G.moveTo(pts[0][0],pts[0][1]);for(k=1;k<pts.length;k++)G.lineTo(pts[k][0],pts[k][1]);G.close();G.stroke()}}
function oval(G,cx,cy,rx,ry,col){var k,a,pts=[];for(k=0;k<20;k++){a=Math.PI*2*k/20;pts.push([cx+Math.cos(a)*rx,cy+Math.sin(a)*ry])}G.strokeColor=col;G.lineWidth=1;for(k=0;k<pts.length;k++){if(k===0)G.moveTo(pts[k][0],pts[k][1]);else G.lineTo(pts[k][0],pts[k][1])}G.close();G.stroke()}
function cloud(G,cx,cy,rx,ry,col){var k,x,y,rr;for(k=-3;k<=3;k++){x=cx+k*rx*0.28;y=cy+Math.abs(k)*ry*0.12;rr=ry*(1-Math.abs(k)*0.15);G.fillColor=col;G.circle(x,y,rr);G.fill()}G.fillRect(cx-rx*0.9,cy-ry*0.55,rx*1.8,ry*0.9)}
function tower(G,x,y,s,col){G.strokeColor=col;G.lineWidth=1.2;G.moveTo(x-14*s,y);G.lineTo(x+14*s,y);G.moveTo(x-10*s,y);G.lineTo(x-10*s,y-18*s);G.lineTo(x+10*s,y-18*s);G.lineTo(x+10*s,y);G.moveTo(x-16*s,y-18*s);G.lineTo(x,y-28*s);G.lineTo(x+16*s,y-18*s);G.moveTo(x-12*s,y-36*s);G.lineTo(x,y-44*s);G.lineTo(x+12*s,y-36*s);G.lineTo(x-12*s,y-36*s);G.moveTo(x-7*s,y-36*s);G.lineTo(x-7*s,y-28*s);G.moveTo(x+7*s,y-36*s);G.lineTo(x+7*s,y-28*s);G.stroke()}
var UI={
  roundY:54,roundSubY:82,
  enemy:{nameY:404,hpY:414,mpY:432,buffY:446,barX:124,barW:292,buffX:194},
  player:{nameY:738,hpY:748,mpY:766,buffY:780,barX:124,barW:292,buffX:194},
  report:{x:22,y:460,w:496,h:46},
  orb:{x:438,y:866,r:62}
};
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
  var INK=C(43,42,38), SK=INK, GOLD=C(248,228,178), PAPER=C(246,236,214),
    HP_A=C(224,86,52), HP_B=C(243,143,70), MP_A=C(58,132,206), MP_B=C(109,181,232),
    BORDER=C(126,106,79), DIM=C(120,116,108);
function C(r,g,b,a){return new i(r,g,b,void 0===a?255:a)}
function grad(G,x,y,w,h,c0,c1,steps){var n=steps||8,k;for(k=0;k<n;k++){G.fillColor=C(Math.round(c0.r+(c1.r-c0.r)*k/(n-1)),Math.round(c0.g+(c1.g-c0.g)*k/(n-1)),Math.round(c0.b+(c1.b-c0.b)*k/(n-1)),Math.round(c0.a+(c1.a-c0.a)*k/(n-1)));G.fillRect(x,y+h*k/n,w,h/n+0.6)}}
function poly(G,pts,col,strokeCol,lw){var k;G.fillColor=col;G.moveTo(pts[0][0],pts[0][1]);for(k=1;k<pts.length;k++)G.lineTo(pts[k][0],pts[k][1]);G.close();G.fill();if(strokeCol){G.strokeColor=strokeCol;G.lineWidth=lw||1;G.moveTo(pts[0][0],pts[0][1]);for(k=1;k<pts.length;k++)G.lineTo(pts[k][0],pts[k][1]);G.close();G.stroke()}}
function oval(G,cx,cy,rx,ry,col){var k,a,pts=[];for(k=0;k<20;k++){a=Math.PI*2*k/20;pts.push([cx+Math.cos(a)*rx,cy+Math.sin(a)*ry])}G.strokeColor=col;G.lineWidth=1;for(k=0;k<pts.length;k++){if(k===0)G.moveTo(pts[k][0],pts[k][1]);else G.lineTo(pts[k][0],pts[k][1])}G.close();G.stroke()}
function cloud(G,cx,cy,rx,ry,col){var k,x,y,rr;for(k=-3;k<=3;k++){x=cx+k*rx*0.28;y=cy+Math.abs(k)*ry*0.12;rr=ry*(1-Math.abs(k)*0.15);G.fillColor=col;G.circle(x,y,rr);G.fill()}G.fillRect(cx-rx*0.9,cy-ry*0.55,rx*1.8,ry*0.9)}
function tower(G,x,y,s,col){G.strokeColor=col;G.lineWidth=1.2;G.moveTo(x-14*s,y);G.lineTo(x+14*s,y);G.moveTo(x-10*s,y);G.lineTo(x-10*s,y-18*s);G.lineTo(x+10*s,y-18*s);G.lineTo(x+10*s,y);G.moveTo(x-16*s,y-18*s);G.lineTo(x,y-28*s);G.lineTo(x+16*s,y-18*s);G.moveTo(x-12*s,y-36*s);G.lineTo(x,y-44*s);G.lineTo(x+12*s,y-36*s);G.lineTo(x-12*s,y-36*s);G.moveTo(x-7*s,y-36*s);G.lineTo(x-7*s,y-28*s);G.moveTo(x+7*s,y-36*s);G.lineTo(x+7*s,y-28*s);G.stroke()}
var UI={
  roundY:54,roundSubY:82,
  enemy:{nameY:404,hpY:414,mpY:432,buffY:446,barX:124,barW:292,buffX:194},
  player:{nameY:738,hpY:748,mpY:766,buffY:780,barX:124,barW:292,buffX:194},
  report:{x:22,y:460,w:496,h:46},
  orb:{x:438,y:866,r:62}
};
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
  var INK=C(43,42,38), SK=INK, GOLD=C(248,228,178), PAPER=C(246,236,214),
    HP_A=C(224,86,52), HP_B=C(243,143,70), MP_A=C(58,132,206), MP_B=C(109,181,232),
    BORDER=C(126,106,79), DIM=C(120,116,108);
function C(r,g,b,a){return new i(r,g,b,void 0===a?255:a)}
function grad(G,x,y,w,h,c0,c1,steps){var n=steps||8,k;for(k=0;k<n;k++){G.fillColor=C(Math.round(c0.r+(c1.r-c0.r)*k/(n-1)),Math.round(c0.g+(c1.g-c0.g)*k/(n-1)),Math.round(c0.b+(c1.b-c0.b)*k/(n-1)),Math.round(c0.a+(c1.a-c0.a)*k/(n-1)));G.fillRect(x,y+h*k/n,w,h/n+0.6)}}
function poly(G,pts,col,strokeCol,lw){var k;G.fillColor=col;G.moveTo(pts[0][0],pts[0][1]);for(k=1;k<pts.length;k++)G.lineTo(pts[k][0],pts[k][1]);G.close();G.fill();if(strokeCol){G.strokeColor=strokeCol;G.lineWidth=lw||1;G.moveTo(pts[0][0],pts[0][1]);for(k=1;k<pts.length;k++)G.lineTo(pts[k][0],pts[k][1]);G.close();G.stroke()}}
function oval(G,cx,cy,rx,ry,col){var k,a,pts=[];for(k=0;k<20;k++){a=Math.PI*2*k/20;pts.push([cx+Math.cos(a)*rx,cy+Math.sin(a)*ry])}G.strokeColor=col;G.lineWidth=1;for(k=0;k<pts.length;k++){if(k===0)G.moveTo(pts[k][0],pts[k][1]);else G.lineTo(pts[k][0],pts[k][1])}G.close();G.stroke()}
function cloud(G,cx,cy,rx,ry,col){var k,x,y,rr;for(k=-3;k<=3;k++){x=cx+k*rx*0.28;y=cy+Math.abs(k)*ry*0.12;rr=ry*(1-Math.abs(k)*0.15);G.fillColor=col;G.circle(x,y,rr);G.fill()}G.fillRect(cx-rx*0.9,cy-ry*0.55,rx*1.8,ry*0.9)}
function tower(G,x,y,s,col){G.strokeColor=col;G.lineWidth=1.2;G.moveTo(x-14*s,y);G.lineTo(x+14*s,y);G.moveTo(x-10*s,y);G.lineTo(x-10*s,y-18*s);G.lineTo(x+10*s,y-18*s);G.lineTo(x+10*s,y);G.moveTo(x-16*s,y-18*s);G.lineTo(x,y-28*s);G.lineTo(x+16*s,y-18*s);G.moveTo(x-12*s,y-36*s);G.lineTo(x,y-44*s);G.lineTo(x+12*s,y-36*s);G.lineTo(x-12*s,y-36*s);G.moveTo(x-7*s,y-36*s);G.lineTo(x-7*s,y-28*s);G.moveTo(x+7*s,y-36*s);G.lineTo(x+7*s,y-28*s);G.stroke()}
var UI={
  roundY:54,roundSubY:82,
  enemy:{nameY:404,hpY:414,mpY:432,buffY:446,barX:124,barW:292,buffX:194},
  player:{nameY:738,hpY:748,mpY:766,buffY:780,barX:124,barW:292,buffX:194},
  report:{x:22,y:460,w:496,h:46},
  orb:{x:438,y:866,r:62}
};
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
  var INK=C(43,42,38), SK=INK, GOLD=C(248,228,178), PAPER=C(246,236,214),
    HP_A=C(224,86,52), HP_B=C(243,143,70), MP_A=C(58,132,206), MP_B=C(109,181,232),
    BORDER=C(126,106,79), DIM=C(120,116,108);
function C(r,g,b,a){return new i(r,g,b,void 0===a?255:a)}
function grad(G,x,y,w,h,c0,c1,steps){var n=steps||8,k;for(k=0;k<n;k++){G.fillColor=C(Math.round(c0.r+(c1.r-c0.r)*k/(n-1)),Math.round(c0.g+(c1.g-c0.g)*k/(n-1)),Math.round(c0.b+(c1.b-c0.b)*k/(n-1)),Math.round(c0.a+(c1.a-c0.a)*k/(n-1)));G.fillRect(x,y+h*k/n,w,h/n+0.6)}}
function poly(G,pts,col,strokeCol,lw){var k;G.fillColor=col;G.moveTo(pts[0][0],pts[0][1]);for(k=1;k<pts.length;k++)G.lineTo(pts[k][0],pts[k][1]);G.close();G.fill();if(strokeCol){G.strokeColor=strokeCol;G.lineWidth=lw||1;G.moveTo(pts[0][0],pts[0][1]);for(k=1;k<pts.length;k++)G.lineTo(pts[k][0],pts[k][1]);G.close();G.stroke()}}
function oval(G,cx,cy,rx,ry,col){var k,a,pts=[];for(k=0;k<20;k++){a=Math.PI*2*k/20;pts.push([cx+Math.cos(a)*rx,cy+Math.sin(a)*ry])}G.strokeColor=col;G.lineWidth=1;for(k=0;k<pts.length;k++){if(k===0)G.moveTo(pts[k][0],pts[k][1]);else G.lineTo(pts[k][0],pts[k][1])}G.close();G.stroke()}
function cloud(G,cx,cy,rx,ry,col){var k,x,y,rr;for(k=-3;k<=3;k++){x=cx+k*rx*0.28;y=cy+Math.abs(k)*ry*0.12;rr=ry*(1-Math.abs(k)*0.15);G.fillColor=col;G.circle(x,y,rr);G.fill()}G.fillRect(cx-rx*0.9,cy-ry*0.55,rx*1.8,ry*0.9)}
function tower(G,x,y,s,col){G.strokeColor=col;G.lineWidth=1.2;G.moveTo(x-14*s,y);G.lineTo(x+14*s,y);G.moveTo(x-10*s,y);G.lineTo(x-10*s,y-18*s);G.lineTo(x+10*s,y-18*s);G.lineTo(x+10*s,y);G.moveTo(x-16*s,y-18*s);G.lineTo(x,y-28*s);G.lineTo(x+16*s,y-18*s);G.moveTo(x-12*s,y-36*s);G.lineTo(x,y-44*s);G.lineTo(x+12*s,y-36*s);G.lineTo(x-12*s,y-36*s);G.moveTo(x-7*s,y-36*s);G.lineTo(x-7*s,y-28*s);G.moveTo(x+7*s,y-36*s);G.lineTo(x+7*s,y-28*s);G.stroke()}
var UI={
  roundY:54,roundSubY:82,
  enemy:{nameY:404,hpY:414,mpY:432,buffY:446,barX:124,barW:292,buffX:194},
  player:{nameY:738,hpY:748,mpY:766,buffY:780,barX:124,barW:292,buffX:194},
  report:{x:22,y:460,w:496,h:46},
  orb:{x:438,y:866,r:62}
};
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
  var INK=C(43,42,38), SK=INK, GOLD=C(248,228,178), PAPER=C(246,236,214),
    HP_A=C(224,86,52), HP_B=C(243,143,70), MP_A=C(58,132,206), MP_B=C(109,181,232),
    BORDER=C(126,106,79), DIM=C(120,116,108);
function C(r,g,b,a){return new i(r,g,b,void 0===a?255:a)}
function grad(G,x,y,w,h,c0,c1,steps){var n=steps||8,k;for(k=0;k<n;k++){G.fillColor=C(Math.round(c0.r+(c1.r-c0.r)*k/(n-1)),Math.round(c0.g+(c1.g-c0.g)*k/(n-1)),Math.round(c0.b+(c1.b-c0.b)*k/(n-1)),Math.round(c0.a+(c1.a-c0.a)*k/(n-1)));G.fillRect(x,y+h*k/n,w,h/n+0.6)}}
function poly(G,pts,col,strokeCol,lw){var k;G.fillColor=col;G.moveTo(pts[0][0],pts[0][1]);for(k=1;k<pts.length;k++)G.lineTo(pts[k][0],pts[k][1]);G.close();G.fill();if(strokeCol){G.strokeColor=strokeCol;G.lineWidth=lw||1;G.moveTo(pts[0][0],pts[0][1]);for(k=1;k<pts.length;k++)G.lineTo(pts[k][0],pts[k][1]);G.close();G.stroke()}}
function oval(G,cx,cy,rx,ry,col){var k,a,pts=[];for(k=0;k<20;k++){a=Math.PI*2*k/20;pts.push([cx+Math.cos(a)*rx,cy+Math.sin(a)*ry])}G.strokeColor=col;G.lineWidth=1;for(k=0;k<pts.length;k++){if(k===0)G.moveTo(pts[k][0],pts[k][1]);else G.lineTo(pts[k][0],pts[k][1])}G.close();G.stroke()}
function cloud(G,cx,cy,rx,ry,col){var k,x,y,rr;for(k=-3;k<=3;k++){x=cx+k*rx*0.28;y=cy+Math.abs(k)*ry*0.12;rr=ry*(1-Math.abs(k)*0.15);G.fillColor=col;G.circle(x,y,rr);G.fill()}G.fillRect(cx-rx*0.9,cy-ry*0.55,rx*1.8,ry*0.9)}
function tower(G,x,y,s,col){G.strokeColor=col;G.lineWidth=1.2;G.moveTo(x-14*s,y);G.lineTo(x+14*s,y);G.moveTo(x-10*s,y);G.lineTo(x-10*s,y-18*s);G.lineTo(x+10*s,y-18*s);G.lineTo(x+10*s,y);G.moveTo(x-16*s,y-18*s);G.lineTo(x,y-28*s);G.lineTo(x+16*s,y-18*s);G.moveTo(x-12*s,y-36*s);G.lineTo(x,y-44*s);G.lineTo(x+12*s,y-36*s);G.lineTo(x-12*s,y-36*s);G.moveTo(x-7*s,y-36*s);G.lineTo(x-7*s,y-28*s);G.moveTo(x+7*s,y-36*s);G.lineTo(x+7*s,y-28*s);G.stroke()}
var UI={
  roundY:54,roundSubY:82,
  enemy:{nameY:404,hpY:414,mpY:432,buffY:446,barX:124,barW:292,buffX:194},
  player:{nameY:738,hpY:748,mpY:766,buffY:780,barX:124,barW:292,buffX:194},
  report:{x:22,y:460,w:496,h:46},
  orb:{x:438,y:866,r:62}
};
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
  var INK=C(43,42,38), SK=INK, GOLD=C(248,228,178), PAPER=C(246,236,214),
    HP_A=C(224,86,52), HP_B=C(243,143,70), MP_A=C(58,132,206), MP_B=C(109,181,232),
    BORDER=C(126,106,79), DIM=C(120,116,108);
function C(r,g,b,a){return new i(r,g,b,void 0===a?255:a)}
function grad(G,x,y,w,h,c0,c1,steps){var n=steps||8,k;for(k=0;k<n;k++){G.fillColor=C(Math.round(c0.r+(c1.r-c0.r)*k/(n-1)),Math.round(c0.g+(c1.g-c0.g)*k/(n-1)),Math.round(c0.b+(c1.b-c0.b)*k/(n-1)),Math.round(c0.a+(c1.a-c0.a)*k/(n-1)));G.fillRect(x,y+h*k/n,w,h/n+0.6)}}
function poly(G,pts,col,strokeCol,lw){var k;G.fillColor=col;G.moveTo(pts[0][0],pts[0][1]);for(k=1;k<pts.length;k++)G.lineTo(pts[k][0],pts[k][1]);G.close();G.fill();if(strokeCol){G.strokeColor=strokeCol;G.lineWidth=lw||1;G.moveTo(pts[0][0],pts[0][1]);for(k=1;k<pts.length;k++)G.lineTo(pts[k][0],pts[k][1]);G.close();G.stroke()}}
function oval(G,cx,cy,rx,ry,col){var k,a,pts=[];for(k=0;k<20;k++){a=Math.PI*2*k/20;pts.push([cx+Math.cos(a)*rx,cy+Math.sin(a)*ry])}G.strokeColor=col;G.lineWidth=1;for(k=0;k<pts.length;k++){if(k===0)G.moveTo(pts[k][0],pts[k][1]);else G.lineTo(pts[k][0],pts[k][1])}G.close();G.stroke()}
function cloud(G,cx,cy,rx,ry,col){var k,x,y,rr;for(k=-3;k<=3;k++){x=cx+k*rx*0.28;y=cy+Math.abs(k)*ry*0.12;rr=ry*(1-Math.abs(k)*0.15);G.fillColor=col;G.circle(x,y,rr);G.fill()}G.fillRect(cx-rx*0.9,cy-ry*0.55,rx*1.8,ry*0.9)}
function tower(G,x,y,s,col){G.strokeColor=col;G.lineWidth=1.2;G.moveTo(x-14*s,y);G.lineTo(x+14*s,y);G.moveTo(x-10*s,y);G.lineTo(x-10*s,y-18*s);G.lineTo(x+10*s,y-18*s);G.lineTo(x+10*s,y);G.moveTo(x-16*s,y-18*s);G.lineTo(x,y-28*s);G.lineTo(x+16*s,y-18*s);G.moveTo(x-12*s,y-36*s);G.lineTo(x,y-44*s);G.lineTo(x+12*s,y-36*s);G.lineTo(x-12*s,y-36*s);G.moveTo(x-7*s,y-36*s);G.lineTo(x-7*s,y-28*s);G.moveTo(x+7*s,y-36*s);G.lineTo(x+7*s,y-28*s);G.stroke()}
var UI={
  roundY:54,roundSubY:82,
  enemy:{nameY:404,hpY:414,mpY:432,buffY:446,barX:124,barW:292,buffX:194},
  player:{nameY:738,hpY:748,mpY:766,buffY:780,barX:124,barW:292,buffX:194},
  report:{x:22,y:460,w:496,h:46},
  orb:{x:438,y:866,r:62}
};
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
o.bindKeyboard=function(){var t=this,e=function(e){var o,i=((o={})[c.DIGIT_1]="skill_attack",o[c.DIGIT_2]="skill_sword_slash",o[c.DIGIT_3]="skill_spirit_bolt",o[c.KEY_Q]="equip",o[c.KEY_R]="restart",o[c.KEY_N]="next",o[c.KEY_A]="anchor",o)[e.keyCode];i&&t.handleAction(i)};r.on(l.EventType.KEY_DOWN,e,this),this.destroyListeners.push((function(){return r.off(l.EventType.KEY_DOWN,e,t)}))},o.destroy=function(){this.destroyListeners.forEach((function(t){return t()})),this.destroyListeners=[]},/*WANJIE_UI_SKIN_V1*/
o.equip=function(t,e){
  var o=this,i=this.playerRole.equip(t);
  i&&(this.battle.setWeaponType(i.weaponType),this.save.save({weaponId:i.id}),
  e&&(this.dbPlay("player","staff"===i.weaponType?"skill4":"skill0",1),this.playerRole.playAction("attack",{loop:!1,onComplete:function(){return o.playerRole.playAction("idle",{loop:!0})}})))
},
o.cycleWeapon=function(){if(!this.busy){var t=Object.keys(this.cfg.equipment.items),e=this.playerRole.item?this.playerRole.item.id:t[0],o=t.indexOf(e);this.equip(t[(o+1)%t.length],!0)}},/*WANJIE_UI_SKIN_V1*/
o.startStage=function(t){
  this.stageIndex=Math.max(0,Math.min(t,this.cfg.battle.stages.length-1)),
  this.battle.start(this.stageIndex),this.battle.setWeaponType(this.playerRole.weaponType),
  this.clearFloaters(),this.clearFx&&this.clearFx(),this.clearFeedback&&this.clearFeedback(),this.busy=!1,this.enemyDelay=0,this.victorySaved=!1,
  this.playerRole.playAction("idle",{loop:!0}),this.enemyRole.playAction("idle",{loop:!0}),
  this.dbPlay("player","idle",0),this.dbPlay("enemy","idle",0),this.spawnFeedback&&this.spawnFeedback("round"),
  this.battle.state===R.ENEMY_TURN&&(this.enemyDelay=.5),
  this.save.save({stageIndex:this.stageIndex}),this.refreshUI()
},
o.handleAction=function(t){return"skill_attack"===t?this.playerAct("attack"):"skill_sword_slash"===t?this.playerAct("sword_slash"):"skill_spirit_bolt"===t?this.playerAct("spirit_bolt"):"equip"===t?(this.cycleWeapon(),!0):"restart"===t?(this.startStage(this.stageIndex),!0):"next"===t?this.battle.state===R.VICTORY&&!this.busy&&(this.startStage((this.stageIndex+1)%this.cfg.battle.stages.length),!0):"anchor"===t&&(this.showAnchor=!this.showAnchor,this.save.save({showAnchor:this.showAnchor}),this.refreshUI(),!0)},o.spawnFloater=function(t,e,o){var i=this.cfg.layout.floater[t]||this.cfg.layout.floater.enemy,s=new a("Floater");this.floaterLayer.addChild(s),s.addComponent(n).setContentSize(1,1);var r=s.addComponent(h);r.string="-"+e+(o?" 暴击!":""),r.fontSize=o?28:22,r.color=x,r.overflow=h.Overflow.NONE,r.horizontalAlign=h.HorizontalAlign.CENTER;var l=g(i.x,i.y);s.setPosition(l.x,l.y),this.floaters.push({node:s,label:r,life:1.1,maxLife:1.1})},o.clearFloaters=function(){this.floaters.forEach((function(t){return t.node.destroy()})),this.floaters=[]},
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
/*WANJIE_UI_SKIN_V1*/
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
    n.dbPlay(to,"hurt0",1),n.spawnSkillFx&&n.spawnSkillFx(i,to),n.spawnFeedback&&n.spawnFeedback("hurt",to),
    e.playAction("hurt",{loop:!1,onComplete:function(){return e.playAction("idle",{loop:!0})}})
  },onComplete:function(){t.playAction("idle",{loop:!0}),n.busy=!1,a&&a()}})):a&&a()
},
o.updateBar=function(t,e,o,txt){
  var INK=C(43,42,38), SK=INK, GOLD=C(248,228,178), PAPER=C(246,236,214),
    HP_A=C(224,86,52), HP_B=C(243,143,70), MP_A=C(58,132,206), MP_B=C(109,181,232),
    BORDER=C(126,106,79), DIM=C(120,116,108);
function C(r,g,b,a){return new i(r,g,b,void 0===a?255:a)}
function grad(G,x,y,w,h,c0,c1,steps){var n=steps||8,k;for(k=0;k<n;k++){G.fillColor=C(Math.round(c0.r+(c1.r-c0.r)*k/(n-1)),Math.round(c0.g+(c1.g-c0.g)*k/(n-1)),Math.round(c0.b+(c1.b-c0.b)*k/(n-1)),Math.round(c0.a+(c1.a-c0.a)*k/(n-1)));G.fillRect(x,y+h*k/n,w,h/n+0.6)}}
function poly(G,pts,col,strokeCol,lw){var k;G.fillColor=col;G.moveTo(pts[0][0],pts[0][1]);for(k=1;k<pts.length;k++)G.lineTo(pts[k][0],pts[k][1]);G.close();G.fill();if(strokeCol){G.strokeColor=strokeCol;G.lineWidth=lw||1;G.moveTo(pts[0][0],pts[0][1]);for(k=1;k<pts.length;k++)G.lineTo(pts[k][0],pts[k][1]);G.close();G.stroke()}}
function oval(G,cx,cy,rx,ry,col){var k,a,pts=[];for(k=0;k<20;k++){a=Math.PI*2*k/20;pts.push([cx+Math.cos(a)*rx,cy+Math.sin(a)*ry])}G.strokeColor=col;G.lineWidth=1;for(k=0;k<pts.length;k++){if(k===0)G.moveTo(pts[k][0],pts[k][1]);else G.lineTo(pts[k][0],pts[k][1])}G.close();G.stroke()}
function cloud(G,cx,cy,rx,ry,col){var k,x,y,rr;for(k=-3;k<=3;k++){x=cx+k*rx*0.28;y=cy+Math.abs(k)*ry*0.12;rr=ry*(1-Math.abs(k)*0.15);G.fillColor=col;G.circle(x,y,rr);G.fill()}G.fillRect(cx-rx*0.9,cy-ry*0.55,rx*1.8,ry*0.9)}
function tower(G,x,y,s,col){G.strokeColor=col;G.lineWidth=1.2;G.moveTo(x-14*s,y);G.lineTo(x+14*s,y);G.moveTo(x-10*s,y);G.lineTo(x-10*s,y-18*s);G.lineTo(x+10*s,y-18*s);G.lineTo(x+10*s,y);G.moveTo(x-16*s,y-18*s);G.lineTo(x,y-28*s);G.lineTo(x+16*s,y-18*s);G.moveTo(x-12*s,y-36*s);G.lineTo(x,y-44*s);G.lineTo(x+12*s,y-36*s);G.lineTo(x-12*s,y-36*s);G.moveTo(x-7*s,y-36*s);G.lineTo(x-7*s,y-28*s);G.moveTo(x+7*s,y-36*s);G.lineTo(x+7*s,y-28*s);G.stroke()}
var UI={
  roundY:54,roundSubY:82,
  enemy:{nameY:404,hpY:414,mpY:432,buffY:446,barX:124,barW:292,buffX:194},
  player:{nameY:738,hpY:748,mpY:766,buffY:780,barX:124,barW:292,buffX:194},
  report:{x:22,y:460,w:496,h:46},
  orb:{x:438,y:866,r:62}
};
  var ratio=Math.max(0,Math.min(1,o>0?e/o:0)),x=-t.w/2,y=-t.h/2;
  t.g.clear();
  t.g.fillColor=C(46,36,30,220);t.g.fillRect(x,y,t.w,t.h);
  var isHp=t===this.bars.ENEMY.hp||t===this.bars.PLAYER.hp;
  if(ratio>0)grad(t.g,x+1,y+1,(t.w-2)*ratio,t.h-2,isHp?HP_A:MP_A,isHp?HP_B:MP_B,6);
  t.g.strokeColor=isHp?C(132,58,38):C(46,96,142);t.g.lineWidth=1;t.g.rect(x,y,t.w,t.h);t.g.stroke();
  t.label.string=txt
},
o.refreshUI=function(){
  var INK=C(43,42,38), SK=INK, GOLD=C(248,228,178), PAPER=C(246,236,214),
    HP_A=C(224,86,52), HP_B=C(243,143,70), MP_A=C(58,132,206), MP_B=C(109,181,232),
    BORDER=C(126,106,79), DIM=C(120,116,108);
function C(r,g,b,a){return new i(r,g,b,void 0===a?255:a)}
function grad(G,x,y,w,h,c0,c1,steps){var n=steps||8,k;for(k=0;k<n;k++){G.fillColor=C(Math.round(c0.r+(c1.r-c0.r)*k/(n-1)),Math.round(c0.g+(c1.g-c0.g)*k/(n-1)),Math.round(c0.b+(c1.b-c0.b)*k/(n-1)),Math.round(c0.a+(c1.a-c0.a)*k/(n-1)));G.fillRect(x,y+h*k/n,w,h/n+0.6)}}
function poly(G,pts,col,strokeCol,lw){var k;G.fillColor=col;G.moveTo(pts[0][0],pts[0][1]);for(k=1;k<pts.length;k++)G.lineTo(pts[k][0],pts[k][1]);G.close();G.fill();if(strokeCol){G.strokeColor=strokeCol;G.lineWidth=lw||1;G.moveTo(pts[0][0],pts[0][1]);for(k=1;k<pts.length;k++)G.lineTo(pts[k][0],pts[k][1]);G.close();G.stroke()}}
function oval(G,cx,cy,rx,ry,col){var k,a,pts=[];for(k=0;k<20;k++){a=Math.PI*2*k/20;pts.push([cx+Math.cos(a)*rx,cy+Math.sin(a)*ry])}G.strokeColor=col;G.lineWidth=1;for(k=0;k<pts.length;k++){if(k===0)G.moveTo(pts[k][0],pts[k][1]);else G.lineTo(pts[k][0],pts[k][1])}G.close();G.stroke()}
function cloud(G,cx,cy,rx,ry,col){var k,x,y,rr;for(k=-3;k<=3;k++){x=cx+k*rx*0.28;y=cy+Math.abs(k)*ry*0.12;rr=ry*(1-Math.abs(k)*0.15);G.fillColor=col;G.circle(x,y,rr);G.fill()}G.fillRect(cx-rx*0.9,cy-ry*0.55,rx*1.8,ry*0.9)}
function tower(G,x,y,s,col){G.strokeColor=col;G.lineWidth=1.2;G.moveTo(x-14*s,y);G.lineTo(x+14*s,y);G.moveTo(x-10*s,y);G.lineTo(x-10*s,y-18*s);G.lineTo(x+10*s,y-18*s);G.lineTo(x+10*s,y);G.moveTo(x-16*s,y-18*s);G.lineTo(x,y-28*s);G.lineTo(x+16*s,y-18*s);G.moveTo(x-12*s,y-36*s);G.lineTo(x,y-44*s);G.lineTo(x+12*s,y-36*s);G.lineTo(x-12*s,y-36*s);G.moveTo(x-7*s,y-36*s);G.lineTo(x-7*s,y-28*s);G.moveTo(x+7*s,y-36*s);G.lineTo(x+7*s,y-28*s);G.stroke()}
var UI={
  roundY:54,roundSubY:82,
  enemy:{nameY:404,hpY:414,mpY:432,buffY:446,barX:124,barW:292,buffX:194},
  player:{nameY:738,hpY:748,mpY:766,buffY:780,barX:124,barW:292,buffX:194},
  report:{x:22,y:460,w:496,h:46},
  orb:{x:438,y:866,r:62}
};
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
  this.drawButton(this.buttons.anchor,!0,this.showAnchor?"挂点：开":"挂点：关","","A","anchor");if(b.state!==this.fbLastState){this.fbLastState=b.state;if(b.state===R.VICTORY)this.spawnFeedback&&this.spawnFeedback("victory");else if(b.state===R.DEFEAT)this.spawnFeedback&&this.spawnFeedback("defeat")}
},
/*WANJIE_UI_SKIN_V1*/
/*WANJIE_UI_SKIN_V1*/
o.spawnFeedback=function(kind,side){
  var INK=C(43,42,38), SK=INK, GOLD=C(248,228,178), PAPER=C(246,236,214),
    HP_A=C(224,86,52), HP_B=C(243,143,70), MP_A=C(58,132,206), MP_B=C(109,181,232),
    BORDER=C(126,106,79), DIM=C(120,116,108);
function C(r,g,b,a){return new i(r,g,b,void 0===a?255:a)}
function grad(G,x,y,w,h,c0,c1,steps){var n=steps||8,k;for(k=0;k<n;k++){G.fillColor=C(Math.round(c0.r+(c1.r-c0.r)*k/(n-1)),Math.round(c0.g+(c1.g-c0.g)*k/(n-1)),Math.round(c0.b+(c1.b-c0.b)*k/(n-1)),Math.round(c0.a+(c1.a-c0.a)*k/(n-1)));G.fillRect(x,y+h*k/n,w,h/n+0.6)}}
function poly(G,pts,col,strokeCol,lw){var k;G.fillColor=col;G.moveTo(pts[0][0],pts[0][1]);for(k=1;k<pts.length;k++)G.lineTo(pts[k][0],pts[k][1]);G.close();G.fill();if(strokeCol){G.strokeColor=strokeCol;G.lineWidth=lw||1;G.moveTo(pts[0][0],pts[0][1]);for(k=1;k<pts.length;k++)G.lineTo(pts[k][0],pts[k][1]);G.close();G.stroke()}}
function oval(G,cx,cy,rx,ry,col){var k,a,pts=[];for(k=0;k<20;k++){a=Math.PI*2*k/20;pts.push([cx+Math.cos(a)*rx,cy+Math.sin(a)*ry])}G.strokeColor=col;G.lineWidth=1;for(k=0;k<pts.length;k++){if(k===0)G.moveTo(pts[k][0],pts[k][1]);else G.lineTo(pts[k][0],pts[k][1])}G.close();G.stroke()}
function cloud(G,cx,cy,rx,ry,col){var k,x,y,rr;for(k=-3;k<=3;k++){x=cx+k*rx*0.28;y=cy+Math.abs(k)*ry*0.12;rr=ry*(1-Math.abs(k)*0.15);G.fillColor=col;G.circle(x,y,rr);G.fill()}G.fillRect(cx-rx*0.9,cy-ry*0.55,rx*1.8,ry*0.9)}
function tower(G,x,y,s,col){G.strokeColor=col;G.lineWidth=1.2;G.moveTo(x-14*s,y);G.lineTo(x+14*s,y);G.moveTo(x-10*s,y);G.lineTo(x-10*s,y-18*s);G.lineTo(x+10*s,y-18*s);G.lineTo(x+10*s,y);G.moveTo(x-16*s,y-18*s);G.lineTo(x,y-28*s);G.lineTo(x+16*s,y-18*s);G.moveTo(x-12*s,y-36*s);G.lineTo(x,y-44*s);G.lineTo(x+12*s,y-36*s);G.lineTo(x-12*s,y-36*s);G.moveTo(x-7*s,y-36*s);G.lineTo(x-7*s,y-28*s);G.moveTo(x+7*s,y-36*s);G.lineTo(x+7*s,y-28*s);G.stroke()}
var UI={
  roundY:54,roundSubY:82,
  enemy:{nameY:404,hpY:414,mpY:432,buffY:446,barX:124,barW:292,buffX:194},
  player:{nameY:738,hpY:748,mpY:766,buffY:780,barX:124,barW:292,buffX:194},
  report:{x:22,y:460,w:496,h:46},
  orb:{x:438,y:866,r:62}
};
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
  var INK=C(43,42,38), SK=INK, GOLD=C(248,228,178), PAPER=C(246,236,214),
    HP_A=C(224,86,52), HP_B=C(243,143,70), MP_A=C(58,132,206), MP_B=C(109,181,232),
    BORDER=C(126,106,79), DIM=C(120,116,108);
function C(r,g,b,a){return new i(r,g,b,void 0===a?255:a)}
function grad(G,x,y,w,h,c0,c1,steps){var n=steps||8,k;for(k=0;k<n;k++){G.fillColor=C(Math.round(c0.r+(c1.r-c0.r)*k/(n-1)),Math.round(c0.g+(c1.g-c0.g)*k/(n-1)),Math.round(c0.b+(c1.b-c0.b)*k/(n-1)),Math.round(c0.a+(c1.a-c0.a)*k/(n-1)));G.fillRect(x,y+h*k/n,w,h/n+0.6)}}
function poly(G,pts,col,strokeCol,lw){var k;G.fillColor=col;G.moveTo(pts[0][0],pts[0][1]);for(k=1;k<pts.length;k++)G.lineTo(pts[k][0],pts[k][1]);G.close();G.fill();if(strokeCol){G.strokeColor=strokeCol;G.lineWidth=lw||1;G.moveTo(pts[0][0],pts[0][1]);for(k=1;k<pts.length;k++)G.lineTo(pts[k][0],pts[k][1]);G.close();G.stroke()}}
function oval(G,cx,cy,rx,ry,col){var k,a,pts=[];for(k=0;k<20;k++){a=Math.PI*2*k/20;pts.push([cx+Math.cos(a)*rx,cy+Math.sin(a)*ry])}G.strokeColor=col;G.lineWidth=1;for(k=0;k<pts.length;k++){if(k===0)G.moveTo(pts[k][0],pts[k][1]);else G.lineTo(pts[k][0],pts[k][1])}G.close();G.stroke()}
function cloud(G,cx,cy,rx,ry,col){var k,x,y,rr;for(k=-3;k<=3;k++){x=cx+k*rx*0.28;y=cy+Math.abs(k)*ry*0.12;rr=ry*(1-Math.abs(k)*0.15);G.fillColor=col;G.circle(x,y,rr);G.fill()}G.fillRect(cx-rx*0.9,cy-ry*0.55,rx*1.8,ry*0.9)}
function tower(G,x,y,s,col){G.strokeColor=col;G.lineWidth=1.2;G.moveTo(x-14*s,y);G.lineTo(x+14*s,y);G.moveTo(x-10*s,y);G.lineTo(x-10*s,y-18*s);G.lineTo(x+10*s,y-18*s);G.lineTo(x+10*s,y);G.moveTo(x-16*s,y-18*s);G.lineTo(x,y-28*s);G.lineTo(x+16*s,y-18*s);G.moveTo(x-12*s,y-36*s);G.lineTo(x,y-44*s);G.lineTo(x+12*s,y-36*s);G.lineTo(x-12*s,y-36*s);G.moveTo(x-7*s,y-36*s);G.lineTo(x-7*s,y-28*s);G.moveTo(x+7*s,y-36*s);G.lineTo(x+7*s,y-28*s);G.stroke()}
var UI={
  roundY:54,roundSubY:82,
  enemy:{nameY:404,hpY:414,mpY:432,buffY:446,barX:124,barW:292,buffX:194},
  player:{nameY:738,hpY:748,mpY:766,buffY:780,barX:124,barW:292,buffX:194},
  report:{x:22,y:460,w:496,h:46},
  orb:{x:438,y:866,r:62}
};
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
  var INK=C(43,42,38), SK=INK, GOLD=C(248,228,178), PAPER=C(246,236,214),
    HP_A=C(224,86,52), HP_B=C(243,143,70), MP_A=C(58,132,206), MP_B=C(109,181,232),
    BORDER=C(126,106,79), DIM=C(120,116,108);
function C(r,g,b,a){return new i(r,g,b,void 0===a?255:a)}
function grad(G,x,y,w,h,c0,c1,steps){var n=steps||8,k;for(k=0;k<n;k++){G.fillColor=C(Math.round(c0.r+(c1.r-c0.r)*k/(n-1)),Math.round(c0.g+(c1.g-c0.g)*k/(n-1)),Math.round(c0.b+(c1.b-c0.b)*k/(n-1)),Math.round(c0.a+(c1.a-c0.a)*k/(n-1)));G.fillRect(x,y+h*k/n,w,h/n+0.6)}}
function poly(G,pts,col,strokeCol,lw){var k;G.fillColor=col;G.moveTo(pts[0][0],pts[0][1]);for(k=1;k<pts.length;k++)G.lineTo(pts[k][0],pts[k][1]);G.close();G.fill();if(strokeCol){G.strokeColor=strokeCol;G.lineWidth=lw||1;G.moveTo(pts[0][0],pts[0][1]);for(k=1;k<pts.length;k++)G.lineTo(pts[k][0],pts[k][1]);G.close();G.stroke()}}
function oval(G,cx,cy,rx,ry,col){var k,a,pts=[];for(k=0;k<20;k++){a=Math.PI*2*k/20;pts.push([cx+Math.cos(a)*rx,cy+Math.sin(a)*ry])}G.strokeColor=col;G.lineWidth=1;for(k=0;k<pts.length;k++){if(k===0)G.moveTo(pts[k][0],pts[k][1]);else G.lineTo(pts[k][0],pts[k][1])}G.close();G.stroke()}
function cloud(G,cx,cy,rx,ry,col){var k,x,y,rr;for(k=-3;k<=3;k++){x=cx+k*rx*0.28;y=cy+Math.abs(k)*ry*0.12;rr=ry*(1-Math.abs(k)*0.15);G.fillColor=col;G.circle(x,y,rr);G.fill()}G.fillRect(cx-rx*0.9,cy-ry*0.55,rx*1.8,ry*0.9)}
function tower(G,x,y,s,col){G.strokeColor=col;G.lineWidth=1.2;G.moveTo(x-14*s,y);G.lineTo(x+14*s,y);G.moveTo(x-10*s,y);G.lineTo(x-10*s,y-18*s);G.lineTo(x+10*s,y-18*s);G.lineTo(x+10*s,y);G.moveTo(x-16*s,y-18*s);G.lineTo(x,y-28*s);G.lineTo(x+16*s,y-18*s);G.moveTo(x-12*s,y-36*s);G.lineTo(x,y-44*s);G.lineTo(x+12*s,y-36*s);G.lineTo(x-12*s,y-36*s);G.moveTo(x-7*s,y-36*s);G.lineTo(x-7*s,y-28*s);G.moveTo(x+7*s,y-36*s);G.lineTo(x+7*s,y-28*s);G.stroke()}
var UI={
  roundY:54,roundSubY:82,
  enemy:{nameY:404,hpY:414,mpY:432,buffY:446,barX:124,barW:292,buffX:194},
  player:{nameY:738,hpY:748,mpY:766,buffY:780,barX:124,barW:292,buffX:194},
  report:{x:22,y:460,w:496,h:46},
  orb:{x:438,y:866,r:62}
};
  var G=this.feedbackG,arr=this.fbItems||[],k;
  if(!G)return;
  G.clear();
  for(k=0;k<arr.length;k++)this._drawFeedbackItem(G,arr[k])
},
o.updateFeedback=function(dt){
  var INK=C(43,42,38), SK=INK, GOLD=C(248,228,178), PAPER=C(246,236,214),
    HP_A=C(224,86,52), HP_B=C(243,143,70), MP_A=C(58,132,206), MP_B=C(109,181,232),
    BORDER=C(126,106,79), DIM=C(120,116,108);
function C(r,g,b,a){return new i(r,g,b,void 0===a?255:a)}
function grad(G,x,y,w,h,c0,c1,steps){var n=steps||8,k;for(k=0;k<n;k++){G.fillColor=C(Math.round(c0.r+(c1.r-c0.r)*k/(n-1)),Math.round(c0.g+(c1.g-c0.g)*k/(n-1)),Math.round(c0.b+(c1.b-c0.b)*k/(n-1)),Math.round(c0.a+(c1.a-c0.a)*k/(n-1)));G.fillRect(x,y+h*k/n,w,h/n+0.6)}}
function poly(G,pts,col,strokeCol,lw){var k;G.fillColor=col;G.moveTo(pts[0][0],pts[0][1]);for(k=1;k<pts.length;k++)G.lineTo(pts[k][0],pts[k][1]);G.close();G.fill();if(strokeCol){G.strokeColor=strokeCol;G.lineWidth=lw||1;G.moveTo(pts[0][0],pts[0][1]);for(k=1;k<pts.length;k++)G.lineTo(pts[k][0],pts[k][1]);G.close();G.stroke()}}
function oval(G,cx,cy,rx,ry,col){var k,a,pts=[];for(k=0;k<20;k++){a=Math.PI*2*k/20;pts.push([cx+Math.cos(a)*rx,cy+Math.sin(a)*ry])}G.strokeColor=col;G.lineWidth=1;for(k=0;k<pts.length;k++){if(k===0)G.moveTo(pts[k][0],pts[k][1]);else G.lineTo(pts[k][0],pts[k][1])}G.close();G.stroke()}
function cloud(G,cx,cy,rx,ry,col){var k,x,y,rr;for(k=-3;k<=3;k++){x=cx+k*rx*0.28;y=cy+Math.abs(k)*ry*0.12;rr=ry*(1-Math.abs(k)*0.15);G.fillColor=col;G.circle(x,y,rr);G.fill()}G.fillRect(cx-rx*0.9,cy-ry*0.55,rx*1.8,ry*0.9)}
function tower(G,x,y,s,col){G.strokeColor=col;G.lineWidth=1.2;G.moveTo(x-14*s,y);G.lineTo(x+14*s,y);G.moveTo(x-10*s,y);G.lineTo(x-10*s,y-18*s);G.lineTo(x+10*s,y-18*s);G.lineTo(x+10*s,y);G.moveTo(x-16*s,y-18*s);G.lineTo(x,y-28*s);G.lineTo(x+16*s,y-18*s);G.moveTo(x-12*s,y-36*s);G.lineTo(x,y-44*s);G.lineTo(x+12*s,y-36*s);G.lineTo(x-12*s,y-36*s);G.moveTo(x-7*s,y-36*s);G.lineTo(x-7*s,y-28*s);G.moveTo(x+7*s,y-36*s);G.lineTo(x+7*s,y-28*s);G.stroke()}
var UI={
  roundY:54,roundSubY:82,
  enemy:{nameY:404,hpY:414,mpY:432,buffY:446,barX:124,barW:292,buffX:194},
  player:{nameY:738,hpY:748,mpY:766,buffY:780,barX:124,barW:292,buffX:194},
  report:{x:22,y:460,w:496,h:46},
  orb:{x:438,y:866,r:62}
};
  var arr=this.fbItems||[],k,it,done={};
  for(k=arr.length-1;k>=0;k--){it=arr[k];it.life-=dt;if(it.life<=0){done[it.kind]=!0;arr.splice(k,1)}}
  if(done.round&&this.roundLabel)this.roundLabel.color=C(112,78,34);
  if((done.victory||done.defeat)&&this.statusLabel)this.statusLabel.color=C(184,58,58);
  this.drawFeedback()
},
o.clearFeedback=function(){
  var INK=C(43,42,38), SK=INK, GOLD=C(248,228,178), PAPER=C(246,236,214),
    HP_A=C(224,86,52), HP_B=C(243,143,70), MP_A=C(58,132,206), MP_B=C(109,181,232),
    BORDER=C(126,106,79), DIM=C(120,116,108);
function C(r,g,b,a){return new i(r,g,b,void 0===a?255:a)}
function grad(G,x,y,w,h,c0,c1,steps){var n=steps||8,k;for(k=0;k<n;k++){G.fillColor=C(Math.round(c0.r+(c1.r-c0.r)*k/(n-1)),Math.round(c0.g+(c1.g-c0.g)*k/(n-1)),Math.round(c0.b+(c1.b-c0.b)*k/(n-1)),Math.round(c0.a+(c1.a-c0.a)*k/(n-1)));G.fillRect(x,y+h*k/n,w,h/n+0.6)}}
function poly(G,pts,col,strokeCol,lw){var k;G.fillColor=col;G.moveTo(pts[0][0],pts[0][1]);for(k=1;k<pts.length;k++)G.lineTo(pts[k][0],pts[k][1]);G.close();G.fill();if(strokeCol){G.strokeColor=strokeCol;G.lineWidth=lw||1;G.moveTo(pts[0][0],pts[0][1]);for(k=1;k<pts.length;k++)G.lineTo(pts[k][0],pts[k][1]);G.close();G.stroke()}}
function oval(G,cx,cy,rx,ry,col){var k,a,pts=[];for(k=0;k<20;k++){a=Math.PI*2*k/20;pts.push([cx+Math.cos(a)*rx,cy+Math.sin(a)*ry])}G.strokeColor=col;G.lineWidth=1;for(k=0;k<pts.length;k++){if(k===0)G.moveTo(pts[k][0],pts[k][1]);else G.lineTo(pts[k][0],pts[k][1])}G.close();G.stroke()}
function cloud(G,cx,cy,rx,ry,col){var k,x,y,rr;for(k=-3;k<=3;k++){x=cx+k*rx*0.28;y=cy+Math.abs(k)*ry*0.12;rr=ry*(1-Math.abs(k)*0.15);G.fillColor=col;G.circle(x,y,rr);G.fill()}G.fillRect(cx-rx*0.9,cy-ry*0.55,rx*1.8,ry*0.9)}
function tower(G,x,y,s,col){G.strokeColor=col;G.lineWidth=1.2;G.moveTo(x-14*s,y);G.lineTo(x+14*s,y);G.moveTo(x-10*s,y);G.lineTo(x-10*s,y-18*s);G.lineTo(x+10*s,y-18*s);G.lineTo(x+10*s,y);G.moveTo(x-16*s,y-18*s);G.lineTo(x,y-28*s);G.lineTo(x+16*s,y-18*s);G.moveTo(x-12*s,y-36*s);G.lineTo(x,y-44*s);G.lineTo(x+12*s,y-36*s);G.lineTo(x-12*s,y-36*s);G.moveTo(x-7*s,y-36*s);G.lineTo(x-7*s,y-28*s);G.moveTo(x+7*s,y-36*s);G.lineTo(x+7*s,y-28*s);G.stroke()}
var UI={
  roundY:54,roundSubY:82,
  enemy:{nameY:404,hpY:414,mpY:432,buffY:446,barX:124,barW:292,buffX:194},
  player:{nameY:738,hpY:748,mpY:766,buffY:780,barX:124,barW:292,buffX:194},
  report:{x:22,y:460,w:496,h:46},
  orb:{x:438,y:866,r:62}
};
  this.fbItems=[];
  this.feedbackG&&this.feedbackG.clear();
  if(this.roundLabel)this.roundLabel.color=C(112,78,34);
  if(this.statusLabel)this.statusLabel.color=C(184,58,58)
},
o.spawnSkillFx=function(skill,side){
  var INK=C(43,42,38), SK=INK, GOLD=C(248,228,178), PAPER=C(246,236,214),
    HP_A=C(224,86,52), HP_B=C(243,143,70), MP_A=C(58,132,206), MP_B=C(109,181,232),
    BORDER=C(126,106,79), DIM=C(120,116,108);
function C(r,g,b,a){return new i(r,g,b,void 0===a?255:a)}
function grad(G,x,y,w,h,c0,c1,steps){var n=steps||8,k;for(k=0;k<n;k++){G.fillColor=C(Math.round(c0.r+(c1.r-c0.r)*k/(n-1)),Math.round(c0.g+(c1.g-c0.g)*k/(n-1)),Math.round(c0.b+(c1.b-c0.b)*k/(n-1)),Math.round(c0.a+(c1.a-c0.a)*k/(n-1)));G.fillRect(x,y+h*k/n,w,h/n+0.6)}}
function poly(G,pts,col,strokeCol,lw){var k;G.fillColor=col;G.moveTo(pts[0][0],pts[0][1]);for(k=1;k<pts.length;k++)G.lineTo(pts[k][0],pts[k][1]);G.close();G.fill();if(strokeCol){G.strokeColor=strokeCol;G.lineWidth=lw||1;G.moveTo(pts[0][0],pts[0][1]);for(k=1;k<pts.length;k++)G.lineTo(pts[k][0],pts[k][1]);G.close();G.stroke()}}
function oval(G,cx,cy,rx,ry,col){var k,a,pts=[];for(k=0;k<20;k++){a=Math.PI*2*k/20;pts.push([cx+Math.cos(a)*rx,cy+Math.sin(a)*ry])}G.strokeColor=col;G.lineWidth=1;for(k=0;k<pts.length;k++){if(k===0)G.moveTo(pts[k][0],pts[k][1]);else G.lineTo(pts[k][0],pts[k][1])}G.close();G.stroke()}
function cloud(G,cx,cy,rx,ry,col){var k,x,y,rr;for(k=-3;k<=3;k++){x=cx+k*rx*0.28;y=cy+Math.abs(k)*ry*0.12;rr=ry*(1-Math.abs(k)*0.15);G.fillColor=col;G.circle(x,y,rr);G.fill()}G.fillRect(cx-rx*0.9,cy-ry*0.55,rx*1.8,ry*0.9)}
function tower(G,x,y,s,col){G.strokeColor=col;G.lineWidth=1.2;G.moveTo(x-14*s,y);G.lineTo(x+14*s,y);G.moveTo(x-10*s,y);G.lineTo(x-10*s,y-18*s);G.lineTo(x+10*s,y-18*s);G.lineTo(x+10*s,y);G.moveTo(x-16*s,y-18*s);G.lineTo(x,y-28*s);G.lineTo(x+16*s,y-18*s);G.moveTo(x-12*s,y-36*s);G.lineTo(x,y-44*s);G.lineTo(x+12*s,y-36*s);G.lineTo(x-12*s,y-36*s);G.moveTo(x-7*s,y-36*s);G.lineTo(x-7*s,y-28*s);G.moveTo(x+7*s,y-36*s);G.lineTo(x+7*s,y-28*s);G.stroke()}
var UI={
  roundY:54,roundSubY:82,
  enemy:{nameY:404,hpY:414,mpY:432,buffY:446,barX:124,barW:292,buffX:194},
  player:{nameY:738,hpY:748,mpY:766,buffY:780,barX:124,barW:292,buffX:194},
  report:{x:22,y:460,w:496,h:46},
  orb:{x:438,y:866,r:62}
};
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
  var INK=C(43,42,38), SK=INK, GOLD=C(248,228,178), PAPER=C(246,236,214),
    HP_A=C(224,86,52), HP_B=C(243,143,70), MP_A=C(58,132,206), MP_B=C(109,181,232),
    BORDER=C(126,106,79), DIM=C(120,116,108);
function C(r,g,b,a){return new i(r,g,b,void 0===a?255:a)}
function grad(G,x,y,w,h,c0,c1,steps){var n=steps||8,k;for(k=0;k<n;k++){G.fillColor=C(Math.round(c0.r+(c1.r-c0.r)*k/(n-1)),Math.round(c0.g+(c1.g-c0.g)*k/(n-1)),Math.round(c0.b+(c1.b-c0.b)*k/(n-1)),Math.round(c0.a+(c1.a-c0.a)*k/(n-1)));G.fillRect(x,y+h*k/n,w,h/n+0.6)}}
function poly(G,pts,col,strokeCol,lw){var k;G.fillColor=col;G.moveTo(pts[0][0],pts[0][1]);for(k=1;k<pts.length;k++)G.lineTo(pts[k][0],pts[k][1]);G.close();G.fill();if(strokeCol){G.strokeColor=strokeCol;G.lineWidth=lw||1;G.moveTo(pts[0][0],pts[0][1]);for(k=1;k<pts.length;k++)G.lineTo(pts[k][0],pts[k][1]);G.close();G.stroke()}}
function oval(G,cx,cy,rx,ry,col){var k,a,pts=[];for(k=0;k<20;k++){a=Math.PI*2*k/20;pts.push([cx+Math.cos(a)*rx,cy+Math.sin(a)*ry])}G.strokeColor=col;G.lineWidth=1;for(k=0;k<pts.length;k++){if(k===0)G.moveTo(pts[k][0],pts[k][1]);else G.lineTo(pts[k][0],pts[k][1])}G.close();G.stroke()}
function cloud(G,cx,cy,rx,ry,col){var k,x,y,rr;for(k=-3;k<=3;k++){x=cx+k*rx*0.28;y=cy+Math.abs(k)*ry*0.12;rr=ry*(1-Math.abs(k)*0.15);G.fillColor=col;G.circle(x,y,rr);G.fill()}G.fillRect(cx-rx*0.9,cy-ry*0.55,rx*1.8,ry*0.9)}
function tower(G,x,y,s,col){G.strokeColor=col;G.lineWidth=1.2;G.moveTo(x-14*s,y);G.lineTo(x+14*s,y);G.moveTo(x-10*s,y);G.lineTo(x-10*s,y-18*s);G.lineTo(x+10*s,y-18*s);G.lineTo(x+10*s,y);G.moveTo(x-16*s,y-18*s);G.lineTo(x,y-28*s);G.lineTo(x+16*s,y-18*s);G.moveTo(x-12*s,y-36*s);G.lineTo(x,y-44*s);G.lineTo(x+12*s,y-36*s);G.lineTo(x-12*s,y-36*s);G.moveTo(x-7*s,y-36*s);G.lineTo(x-7*s,y-28*s);G.moveTo(x+7*s,y-36*s);G.lineTo(x+7*s,y-28*s);G.stroke()}
var UI={
  roundY:54,roundSubY:82,
  enemy:{nameY:404,hpY:414,mpY:432,buffY:446,barX:124,barW:292,buffX:194},
  player:{nameY:738,hpY:748,mpY:766,buffY:780,barX:124,barW:292,buffX:194},
  report:{x:22,y:460,w:496,h:46},
  orb:{x:438,y:866,r:62}
};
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
o.drawAnchorOverlay=function(){
  // 开发期挂点十字与 HandSocket 标签常驻隐藏，避免遮挡角色面部
  this.anchorG&&this.anchorG.clear();
  if(this.anchorLabelA&&this.anchorLabelA.node)this.anchorLabelA.node.active=!1;
  if(this.anchorLabelB&&this.anchorLabelB.node)this.anchorLabelB.node.active=!1
},
/*WANJIE_HOME_SCREEN_V3*/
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
o.update=function(t){this.playerRole.update(t),this.enemyRole.update(t);this.updateFx&&this.updateFx(t);this.updateFeedback&&this.updateFeedback(t);for(var e=this.floaters.length-1;e>=0;e--){var o=this.floaters[e];o.life-=t,o.node.setPosition(o.node.position.x,o.node.position.y+28*t);var a=o.label.color;o.label.color=new i(a.r,a.g,a.b,Math.round(255*Math.max(0,Math.min(1,o.life/o.maxLife)))),o.life<=0&&(o.node.destroy(),this.floaters.splice(e,1))}this.enemyDelay>0&&!this.busy&&(this.enemyDelay-=t,this.enemyDelay<=0&&(this.enemyDelay=0,this.enemyAct())),this.drawAnchorOverlay(),(this.busy||this.enemyDelay>0||this.floaters.length>0)&&this.refreshUI()},t}());o._RF.pop()}}}));

System.register("chunks:///_virtual/DragonBonesHero.ts",["cc","./AlignContract.ts"],(function(e){var o,n,t,a,r,s;return{setters:[function(e){o=e.cclegacy,n=e.resources,t=e.dragonBones,a=e.Node,r=e.UITransform},function(e){s=e.NODE}],execute:function(){
var HC_CFG={"tag":"v19","fileIdRoot":"cloud://myriadworlds-d1gnipk9f3da94280.heroes/heroes/","publicRoot":"https://myriadworlds-d1gnipk9f3da94280.api.tcloudbasegateway.com/v1/storages/object/heroes/heroes/","maxHeroes":4,"maxBytes":25165824,"bundleDir":"assets/hero/","bundleHeroes":[]},HC_MAN={"heroes":{"wanjie_hero":{"engine":"dragonbones","cloudPrefix":"heroes/wanjie_hero/","files":["ske.json","tex.json","tex.png"],"bytes":412503},"hero_0501":{"engine":"spine","display":{"scale":0.112,"x":-8,"y":77.8},"cloudPrefix":"heroes/hero_0501/","files":["ske.json","tex.json","tex.png"],"bytes":754874}},"pair":{"enemy":"hero_0501","player":"wanjie_hero"}},HC_FS=null;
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
      if(meta.hit&&!retry&&!/"SubTexture"\s*:\s*\[\s*\{/.test(AK)){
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
          var isSpine=spDef.engine==="spine"||(!spDef.engine&&/"skeleton"\s*:\s*\{[\s\S]*"spine"\s*:/.test(SK));
          if(isSpine){
            var SP=CC.sp||(o&&o.sp)||null;
            if(!SP||!SP.SkeletonData||!SP.Skeleton)return fail(new Error("spine runtime unavailable"));
            try{
              var sd=new SP.SkeletonData();
              sd._skeletonJson=JSON.parse(SK);
              sd._atlasText=AK;
              sd.textures=[tex];
              sd.textureNames=[AK.split("\n")[0].trim()];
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
e({attachHero:hcAttachHero,loadHeroAssets:hcLoadHeroAssets}),o._RF.push({},"0ee3bryzTFXQJVp7tU8XGL/","DragonBonesHero",void 0);var d="dragonbones/wanjie_hero",i=e("ARMATURE_NAME","wanjie_hero");o._RF.pop()}}}));

System.register("chunks:///_virtual/main",["./AlignContract.ts","./BattleBootstrap.ts","./BattleEngine.ts","./BattleWorld.ts","./DragonBonesHero.ts","./RoleView.ts","./SaveBridge.ts"],(function(){return{setters:[null,null,null,null,null,null,null],execute:function(){}}}));

System.register("chunks:///_virtual/RoleView.ts",["./rollupPluginModLoBabelHelpers.js","cc","./AlignContract.ts"],(function(t){var e,o,i,n,s,r,l,a,c;return{setters:[function(t){e=t.createClass},function(t){o=t.cclegacy,i=t.Color,n=t.Graphics,s=t.Sprite,r=t.UIOpacity,l=t.Node,a=t.UITransform},function(t){c=t.NODE}],execute:function(){o._RF.push({},"e20cbVE5aFMb4Ur33DzRQgp","RoleView",void 0);var h=new i(255,255,255,255),d=new i(0,0,0,255),p=["x","y","rotation","scaleX","scaleY","opacity"],u={x:!0,y:!0,rotation:!0};function f(t,e){return void 0===e&&(e=d),!t||t.length<7||"#"!==t[0]?e:new i(parseInt(t.slice(1,3),16),parseInt(t.slice(3,5),16),parseInt(t.slice(5,7),16),255)}function m(t){var e=Object.assign({},t);return void 0!==t.scale&&(e.scaleX=t.scale,e.scaleY=t.scale),e}function v(t,e,o){var i=o.x||0,n=o.y||0;t.setPosition(e.x+i,e.y-n),t.angle=-(e.rotation+(o.rotation||0)),t.setScale(void 0!==o.scaleX?o.scaleX:e.scaleX,void 0!==o.scaleY?o.scaleY:e.scaleY,1);var s=t.getComponent(r);if(s){var l=void 0!==o.opacity?o.opacity:e.opacity;s.opacity=Math.round(255*Math.max(0,Math.min(1,l)))}}function y(t,e,o,i,n,s){void 0===i&&(i=d),void 0===n&&(n=h),void 0===s&&(s=1.5),t.clear(),t.fillColor=i,t.strokeColor=n,t.lineWidth=s,t.rect(-e/2,-o,e,o),t.fill(),t.stroke()}t("RoleView",function(){function t(t,e,o){var i=this;this.root=void 0,this.nodes={},this.bindPose={},this.cfg=void 0,this.clip=null,this.time=0,this.loop=!1,this.hitFired=!1,this.onHit=null,this.onComplete=null,this.currentItem=null,this.actionSet={},this.isEnemy=void 0,this.cfg=t,this.isEnemy=!(!o||!o.isEnemy);var s=t.equipment.zOrder,d=f(this.isEnemy?"#161616":"#101010"),p=new l(c.RoleRoot);e.addChild(p),this.root=p,this.nodes[c.RoleRoot]=p,this.bindPose[c.RoleRoot]={x:(null==o?void 0:o.x)||0,y:(null==o?void 0:o.y)||0,rotation:0,scaleX:1,scaleY:1,opacity:1};var u=o&&void 0!==o.scale?o.scale:1;p.setPosition(this.bindPose[c.RoleRoot].x,this.bindPose[c.RoleRoot].y),p.setScale(o&&o.mirror?-u:u,u,1),p.addComponent(a).setContentSize(1,1);var m=function(t,e,o,c,h,d,p,u,f,m){void 0===f&&(f=1),void 0===m&&(m=1);var v=new l(t);return i.nodes[e].addChild(v),i.bindPose[t]={x:o,y:c,rotation:h,scaleX:m,scaleY:m,opacity:f},v.setPosition(o,c),v.angle=-h,v.setScale(m,m,1),v.addComponent(a).setContentSize(d,p),u(v.addComponent(n)),v.addComponent(r).opacity=Math.round(255*f),v.setSiblingIndex(void 0!==s[t]?s[t]:0),i.nodes[t]=v,v};m(c.Cape,c.RoleRoot,0,56,0,36,62,(function(t){t.clear(),t.fillColor=f("#0b0b0b"),t.strokeColor=f("#888888"),t.lineWidth=1,t.moveTo(-18,31),t.lineTo(18,31),t.lineTo(24,-31),t.lineTo(-24,-31),t.close(),t.fill(),t.stroke()})),m(c.ArmBack,c.RoleRoot,-15,74,-12,11,36,(function(t){return y(t,11,36,d,f("#cfcfcf"),1.5)})),m(c.Body,c.RoleRoot,0,52,0,42,56,(function(t){t.clear(),t.fillColor=d,t.strokeColor=h,t.lineWidth=2,t.rect(-21,-28,42,56),t.fill(),t.stroke(),t.lineWidth=1,t.moveTo(-15,16),t.lineTo(15,16),t.stroke()})),m(c.Head,c.RoleRoot,0,94,0,36,36,(function(t){t.clear(),t.fillColor=d,t.strokeColor=h,t.lineWidth=2,t.circle(0,0,18),t.fill(),t.stroke(),t.fillColor=h,i.isEnemy?(t.rect(-9,1,6,2),t.rect(3,1,6,2)):(t.rect(-8,0,3,4),t.rect(5,0,3,4)),t.fill()})),m(c.ArmFront,c.RoleRoot,15,74,12,11,36,(function(t){return y(t,11,36,d,h,1.5)}));var v=new l(c.HandSocket);this.nodes[c.ArmFront].addChild(v),this.bindPose[c.HandSocket]={x:0,y:-32,rotation:0,scaleX:1,scaleY:1,opacity:1},v.setPosition(0,-32),v.addComponent(a).setContentSize(1,1),this.nodes[c.HandSocket]=v;var C=new l(c.Weapon);v.addChild(C),this.bindPose[c.Weapon]={x:0,y:0,rotation:0,scaleX:1,scaleY:1,opacity:1},C.addComponent(a).setContentSize(20,80),C.addComponent(n),C.addComponent(r),C.setSiblingIndex(s[c.Weapon]||0),this.nodes[c.Weapon]=C,m(c.Effect,c.RoleRoot,0,58,0,92,92,(function(t){t.clear(),t.strokeColor=h,t.lineWidth=2,t.circle(0,0,46),t.stroke(),t.circle(0,0,28.5),t.stroke();for(var e=0;e<8;e++){var o=e*Math.PI/4;t.moveTo(33.1*Math.cos(o),33.1*Math.sin(o)),t.lineTo(48.3*Math.cos(o),48.3*Math.sin(o)),t.stroke()}}),0,.4),this.equip("wooden_sword"),this.playAction("idle",{loop:!0})}var o=t.prototype;return o.equip=function(t){var e=this.cfg.equipment.items[t];if(!e)return null;this.currentItem=e,this.actionSet=this.cfg.equipment.actionSets[e.weaponType]||{};var o=this.nodes[c.Weapon].getComponent(n),i=e.spriteFrame||{},s="number"==typeof i.h?i.h:62,r="number"==typeof i.w?i.w:9,l=f(i.fill,d),a=f(i.stroke,h);return o.clear(),o.fillColor=l,o.strokeColor=a,o.lineWidth=i.lineWidth||1.5,"staff"===i.shape?(o.rect(-2,-10,4,s),o.fill(),o.stroke(),o.circle(0,s-6,8),o.stroke(),o.moveTo(-6,s-6),o.lineTo(6,s-6),o.moveTo(0,s),o.lineTo(0,s-12),o.stroke()):(o.rect(-2.5,10,5,s-10),o.fill(),o.stroke(),o.moveTo(0,s+10),o.lineTo(-3,s),o.lineTo(3,s),o.close(),o.fill(),o.stroke(),o.moveTo(-r/2,10),o.lineTo(r/2,10),o.moveTo(0,10),o.lineTo(0,-10),o.stroke()),this.playAction("idle",{loop:!0}),e},o.playAction=function(t,e){var o=this,i=this.actionSet[t]||t,n=this.cfg.animations.clips[i];return!!n&&(this.clip=n,this.time=0,this.loop=e&&void 0!==e.loop?e.loop:!!n.loop,this.hitFired=!1,this.onHit=e&&e.onHit?e.onHit:null,this.onComplete=e&&e.onComplete?e.onComplete:null,Object.keys(n.tracks).forEach((function(t){return o.restore(t)})),this.apply(0),!0)},o.restore=function(t){var e=this.nodes[t],o=this.bindPose[t];e&&o&&v(e,o,{})},o.apply=function(t){var e=this;if(this.clip){var o=this.clip.tracks;Object.keys(o).forEach((function(i){var n=e.nodes[i],s=e.bindPose[i];if(n&&s){var r=o[i].map(m),l={};p.forEach((function(e){var o=function(t,e,o){var i=t.filter((function(t){return"number"==typeof t[e]}));if(0!==i.length){if(o<=i[0].t)return i[0][e];var n=i[i.length-1];if(o>=n.t)return n[e];for(var s=0;s<i.length-1;s++){var r=i[s],l=i[s+1];if(o>=r.t&&o<=l.t){var a=l.t===r.t?0:(o-r.t)/(l.t-r.t);return r[e]+(l[e]-r[e])*a}}return n[e]}}(r,e,t);void 0!==o&&(l[e]=u[e]?s[e]+o:o)})),v(n,s,l)}}))}},o.update=function(t){if(this.clip){this.time+=t;var e=this.clip;if(this.loop&&this.time>=e.duration&&(this.time=this.time%e.duration,this.hitFired=!1),!this.loop&&this.time>=e.duration){this.apply(e.duration);var o=this.onComplete;return this.clip=null,this.onComplete=null,void(o&&o())}this.apply(this.time),!this.hitFired&&void 0!==e.hitTime&&this.time>=e.hitTime&&(this.hitFired=!0,this.onHit&&this.onHit())}},o.setWeaponSpriteFrame=function(t){var e=this.nodes[c.Weapon],o=e.getComponent(n);o&&(o.enabled=!1);var i=e.getComponent(s);i||(i=e.addComponent(s)),i&&t&&(i.spriteFrame=t)},e(t,[{key:"item",get:function(){return this.currentItem}},{key:"weaponType",get:function(){return this.currentItem?this.currentItem.weaponType:"sword"}},{key:"actionSetRef",get:function(){return this.actionSet}},{key:"state",get:function(){return this.clip?this.clip.name:"idle"}}]),t}());o._RF.pop()}}}));

System.register("chunks:///_virtual/SaveBridge.ts",["./rollupPluginModLoBabelHelpers.js","cc"],(function(t){var e,i;return{setters:[function(t){e=t.asyncToGenerator},function(t){i=t.cclegacy}],execute:function(){i._RF.push({},"dc1ccJBCDFTSrJKW+ALqt5t","SaveBridge",void 0);var n="wanjie_changsheng_save_v1",s={stageIndex:0,weaponId:"wooden_sword",showAnchor:!0,wins:0,updatedAt:0};function c(){var t="undefined"!=typeof globalThis?globalThis:{};return!(!t.wx||!t.wx.cloud||"function"!=typeof t.wx.cloud.database)}t("SaveBridge",function(){function t(t,e){void 0===t&&(t="player_save"),void 0===e&&(e=300),this.status="offline",this.statusText="离线存档·本地可用",this.onRemoteApply=null,this.collection=void 0,this.debounceMs=void 0,this.docId=null,this.timer=null,this.cache=void 0,this.collection=t,this.debounceMs=e,this.cache=this.loadLocal()}var i=t.prototype;return i.loadLocal=function(){try{var t="undefined"!=typeof wx&&wx.getStorageSync?wx.getStorageSync(n):globalThis.localStorage&&localStorage.getItem(n);if(!t)return Object.assign({},s);var e="string"==typeof t?JSON.parse(t):t;return Object.assign({},s,e||{})}catch(t){return Object.assign({},s)}},i.saveLocal=function(t){try{var e=JSON.stringify(t);"undefined"!=typeof wx&&wx.setStorageSync?wx.setStorageSync(n,t):globalThis.localStorage&&localStorage.setItem(n,e)}catch(t){}},i.load=function(){return Object.assign({},this.cache)},i.init=function(){var t=e((function*(){if(!c())return this.status="offline",this.statusText="离线存档·本地可用",!1;try{wx.cloud.init({env:wx.cloud.DYNAMIC_CURRENT_ENV});var t=wx.cloud.database().collection(this.collection),e=yield new Promise((function(e,i){t.where({}).orderBy("updatedAt","desc").limit(1).get({success:function(t){return e(t)},fail:function(t){return i(t)}})})),i=e&&e.data&&e.data.length>0?e.data[0]:null;if(i){this.docId=i._id;var n=Object.assign({},s,i),o=this.loadLocal();(n.updatedAt||0)>=(o.updatedAt||0)?(this.cache=n,this.saveLocal(n),this.onRemoteApply&&this.onRemoteApply(n)):this.schedulePush(o,!0)}else yield this.createDoc(this.cache);return this.status="cloud",this.statusText="云同步正常",!0}catch(t){var a=String(t&&t.message||t||"");return this.status="offline",this.statusText=a.indexOf("collection")>=0||a.indexOf("not exists")>=0?"离线存档·请建 player_save 集合":"离线存档·本地可用",!1}}));return function(){return t.apply(this,arguments)}}(),i.clean=function(t){return{stageIndex:t.stageIndex,weaponId:t.weaponId,showAnchor:t.showAnchor,wins:t.wins,updatedAt:t.updatedAt}},i.createDoc=function(){var t=e((function*(t){var e=this,i=yield new Promise((function(i,n){wx.cloud.database().collection(e.collection).add({data:e.clean(t),success:function(t){return i(t)},fail:function(t){return n(t)}})}));this.docId=i&&i._id?i._id:null}));return function(e){return t.apply(this,arguments)}}(),i.push=function(t){var e=this;if(c()){var i=this.clean(t);(this.docId?new Promise((function(t,n){wx.cloud.database().collection(e.collection).doc(e.docId).update({data:i,success:t,fail:n})})):this.createDoc(t)).catch((function(){e.status="offline",e.statusText="离线存档·云端写入失败"}))}},i.schedulePush=function(t,e){var i=this;void 0===e&&(e=!1),"cloud"===this.status&&(this.timer&&clearTimeout(this.timer),e?this.push(t):this.timer=setTimeout((function(){i.timer=null,i.push(t)}),this.debounceMs))},i.save=function(t){this.cache=Object.assign({},this.cache,t,{updatedAt:Date.now()}),this.saveLocal(this.cache),this.schedulePush(this.cache)},t}());i._RF.pop()}}}));

(function(r) {
  r('virtual:///prerequisite-imports/main', 'chunks:///_virtual/main'); 
})(function(mid, cid) {
    System.register(mid, [cid], function (_export, _context) {
    return {
        setters: [function(_m) {
            var _exportObj = {};

            for (var _key in _m) {
              if (_key !== "default" && _key !== "__esModule") _exportObj[_key] = _m[_key];
            }
      
            _export(_exportObj);
        }],
        execute: function () { }
    };
    });
});