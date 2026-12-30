// Cocos BattleWorld 水墨上下对峙 UI 皮肤回归测试
// 直接执行 assets/main/index.js 的真实注入代码，验证类工厂返回 BattleWorld 构造器、
// buildUI / refreshUI 全链路无异常、按钮命中坐标与布局真源一致。
// 用法：node tests/battle_ui_test.js

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const L = require(path.join(ROOT, 'js/config/layout.js'));

let pass = 0;
function ok(label) { pass++; console.log('[OK] ' + label); }
function assert(cond, msg) { if (!cond) throw new Error(msg); }

class Color { constructor(r, g, b, a = 255) { this.r = r; this.g = g; this.b = b; this.a = a; } }
class Node {
  constructor(name) { this.name = name; this.children = []; this.components = []; this.active = true; this.position = { x: 0, y: 0 }; }
  addChild(c) { this.children.push(c); return c; }
  addComponent(c) { const o = new c(); this.components.push(o); return o; }
  getComponent(c) { return this.components.find(x => x instanceof c); }
  setPosition(x, y) { this.position = { x, y }; }
  setScale() {} setSiblingIndex() {} on() {} off() {} destroy() { this.destroyed = true; }
}
Node.EventType = { TOUCH_END: 1 };
class UITransform { setContentSize(w, h) { this.w = w; this.h = h; } setAnchorPoint() {} }
class Graphics {
  constructor() { this.calls = []; }
  clear() { this.calls.push('clear'); }
  fillRect(...a) { this.calls.push(['fillRect', ...a]); }
  rect(...a) { this.calls.push(['rect', ...a]); }
  circle(...a) { this.calls.push(['circle', ...a]); }
  moveTo(...a) { this.calls.push(['moveTo', ...a]); }
  lineTo(...a) { this.calls.push(['lineTo', ...a]); }
  close() { this.calls.push('close'); }
  fill() { this.calls.push('fill'); }
  stroke() { this.calls.push('stroke'); }
}
class Label { constructor() { this.string = ''; this.fontSize = 12; this.lineHeight = 14; } }
Label.Overflow = { NONE: 0 };
Label.HorizontalAlign = { LEFT: 0, RIGHT: 1, CENTER: 2 };
class Vec2 { constructor(x, y) { this.x = x; this.y = y; } }
class Vec3 {}
class Widget {}
class ImageAsset { constructor() { this._nativeData = null; this._width = 0; this._height = 0; } }
class Texture2D { constructor() { this.mipmaps = []; } }
class SpriteFrame { constructor() { this.texture = null; } }
class Sprite { constructor() { this.spriteFrame = null; } }

const cc = {
  Color, Node, UITransform, Graphics, Label, Vec2, Vec3, Widget,
  ImageAsset, Texture2D, SpriteFrame, Sprite,
  ResolutionPolicy: { SHOW_ALL: 0 },
  view: { designCalls: [], setDesignResolutionSize(w, h, policy) { this.designCalls.push([w, h, policy]); } },
  input: { on() {}, off() {} }, Input: { EventType: { KEY_DOWN: 1 } }, KeyCode: { DIGIT_1: 1 },
  _RF: { push() {}, pop() {} }, cclegacy: { _RF: { push() {}, pop() {} } },
  resources: { load(_, c, cb) { cb(null, new (c.name || '')()); } },
};
const deps = {
  cc,
  './rollupPluginModLoBabelHelpers.js': { asyncToGenerator: fn => fn },
  './AlignContract.ts': {
    NODE: { RoleRoot: 'RoleRoot', HandSocket: 'HandSocket' }, DESIGN_W: L.W, DESIGN_H: L.H,
    toCocos: (x, y) => ({ x: x - L.W / 2, y: L.H / 2 - y }),
    applyDesignResolution() {}, loadAlignConfigs: () => ({}),
  },
  './RoleView.ts': { RoleView: class {} },
  './BattleEngine.ts': {
    STATE: { PLAYER_TURN: 1, ENEMY_TURN: 2, VICTORY: 3, DEFEAT: 4 },
    Battle: class {},
  },
  './SaveBridge.ts': { SaveBridge: class { constructor() { this.statusText = ''; } init() { return Promise.resolve(); } load() { return {}; } save() {} } },
  './DragonBonesHero.ts': { loadHeroAssets: () => Promise.resolve({}), attachHero: () => ({}) },
};

let BattleCtor = null;
const sandbox = {
  console, Promise, Date, Math, JSON, Object, Array, Error, Number, String, Boolean, setTimeout, RegExp,
  wx: {
    getStorageSync: () => '', setStorageSync() {},
    getFileSystemManager: () => ({ readdirSync: () => [], readFileSync: () => '{}' }),
    createImage() {
      const im = { width: 540, height: 960 };
      Object.defineProperty(im, 'src', {
        set(v) {
          assert(v === 'assets/battle_bg.jpg' || v === 'assets/home_bg.jpg', '背景路径异常: ' + v);
          setTimeout(() => im.onload && im.onload(), 0);
        },
      });
      return im;
    },
    onTouchEnd(fn) { sandbox.__homeTouchHandler = fn; },
    offTouchEnd() { sandbox.__homeTouchHandler = null; },
    onKeyDown(fn) { (sandbox.__keyHandlers = sandbox.__keyHandlers || []).push(fn); },
    offKeyDown(fn) { sandbox.__keyHandlers = (sandbox.__keyHandlers || []).filter(x => x !== fn); },
    onWindowResize(fn) { sandbox.__resizeHandler = fn; },
    onWindowStateChange(fn) { sandbox.__stateHandler = fn; },
    getWindowInfo: () => sandbox.__windowInfo || { windowWidth: L.W, windowHeight: L.H },
  },
  __modules: {}, GameGlobal: null,
};
sandbox.System = {
  register(name, depNames, factory) {
    const req = (key, def) => {
      if (key === 'BattleWorld' && typeof def === 'function') BattleCtor = def;
      return key && typeof key === 'object' ? key : (Object.prototype.hasOwnProperty.call(deps, key) ? deps[key] : def);
    };
    const mod = factory(req);
    const ccNS = Object.assign({}, cc, { cclegacy: cc });
    (depNames || []).forEach((dep, i) => {
      if (typeof mod.setters[i] === 'function') mod.setters[i](dep === 'cc' ? ccNS : (deps[dep] || {}));
    });
    sandbox.__modules[name] = mod;
    if (name.indexOf('BattleWorld') >= 0) mod.execute(() => {});
  },
};
sandbox.GameGlobal = sandbox;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'assets', 'main', 'index.js'), 'utf8'), sandbox, { filename: 'assets/main/index.js' });

assert(typeof BattleCtor === 'function' && /^function t\(t\)\{/.test(BattleCtor.toString()), 'BattleWorld 类工厂返回值不是构造器（逗号表达式被截断？）');
ok('BattleWorld 类构造器注册成功');

const battle = {
  stage: { name: '第一难 · 山门遇妖' }, round: 1, state: 1,
  enemy: { name: '山门小妖', title: '第一难 · 拦路妖', hp: 64, maxHp: 80, mp: 20, maxMp: 20 },
  player: { name: '牛马行者', title: '取经路 · 炼气三层', hp: 120, maxHp: 120, mp: 40, maxMp: 40 },
  logs: ['[R1] 进入 第一难 · 山门遇妖，对手：山门小妖', '[R1] 牛马行者 施展「普攻」，造成 16 点伤害'],
  getPlayerSkills: () => [{ id: 'attack', ok: true }, { id: 'sword_slash', ok: true }, { id: 'spirit_bolt', ok: false, reason: '需装备法杖' }],
};
const inst = new BattleCtor(new Node('uiRoot'));
inst.cfg = { layout: Object.assign({}, L.LAYOUT, { buttons: L.BUTTONS }), battle };
inst.battle = battle;
inst.uiRoot = new Node('Root');
inst.playerRole = { item: { name: '桃木剑', weaponType: 'sword' } };
inst.enemyRole = {};
inst.logLabels = [];
inst.buttons = {};
inst.bars = {};
inst.destroyListeners = [];

inst.buildUI();
const names = inst.uiRoot.children.map(c => c.name);
for (const required of ['Background', 'RoundBanner', 'Roles', 'BattleReport', 'SpiritOrb', 'Buttons', 'AnchorOverlay']) {
  assert(names.includes(required), '缺少 UI 节点: ' + required);
}
ok('水墨上下对峙 UI 节点齐全（背景/回合/角色/战报/灵气池/按钮/挂点）');
assert(inst.bg.calls.length > 200, '水墨背景绘制调用过少');
ok('水墨底图兜底绘制完成（' + inst.bg.calls.length + ' 次 Graphics 调用）');
assert(names.includes('QStyleBackground') && inst.qBgSprite, '缺少 Q 版仙侠背景贴图节点');
ok('Q 版仙侠背景节点与 Sprite 组件已就位');

inst.refreshUI();
assert(inst.roundLabel.string === '第 1 回合', '回合标题未更新');
assert(inst.statusLabel.string.indexOf('我方回合') >= 0, '状态文字未更新');
assert(inst.logLabels.some(l => l.string.indexOf('牛马行者') >= 0), '战报日志未更新');
assert(inst.orbValue.label.string === '40' && inst.orbMax.label.string === '/40', '灵气池数值未更新');
ok('回合标题 / 状态 / 战报 / 灵气池动态刷新正常');

assert(Object.keys(inst.buttons).length === 7, '按钮数量不是 7');
for (const key of Object.keys(L.BUTTONS)) {
  const b = inst.cfg.layout.buttons[key];
  assert(b && b.x === L.BUTTONS[key].x && b.y === L.BUTTONS[key].y && b.w === L.BUTTONS[key].w, '按钮坐标与 layout 真源不一致: ' + key);
}
assert(inst.buttons.skill_spirit_bolt.title.string === '灵光咒', '禁用技能标题异常');
ok('7 个按钮命中坐标与 js/config/layout.js 真源一致，禁用态正常');

// 动作契约：斩妖剑诀不再播放拔剑动画，所有骨骼动作统一锁定基础 POSE 无限循环
const animLog = { player: [], enemy: [] };
const animNames = ['idle', 'pose', 'sword_draw_45f'];
inst.dbPlayerDisplay = { getAnimationNames() { return animNames; }, playAnimation(n, t) { animLog.player.push([n, t]); } };
inst.dbEnemyDisplay = { getAnimationNames() { return animNames; }, playAnimation(n, t) { animLog.enemy.push([n, t]); } };
inst.cfg.animations = { clips: { attack_sword: { duration: 0.5833, hitTime: 0.2917 }, cast_staff: { duration: 0.6, hitTime: 0.3 }, attack: { duration: 0.5, hitTime: 0.25 } } };
inst.playerRole.playAction = function (n, opt) { this.last = n; opt && opt.onHit && opt.onHit(); return true; };
inst.enemyRole.playAction = function (n, opt) { this.last = n; opt && opt.onHit && opt.onHit(); return true; };
inst.spawnFloater = () => {};
inst.pendingDamage = { value: 16, isCrit: false };
inst.playAttack(inst.playerRole, inst.enemyRole, 'enemy', 'attack_sword', () => {});
inst.playAttack(inst.playerRole, inst.enemyRole, 'enemy', 'cast_staff', () => {});
inst.playAttack(inst.enemyRole, inst.playerRole, 'player', 'attack', () => {});
assert(!animLog.player.some(x => x[0] === 'sword_draw_45f'), '斩妖剑诀仍在播放拔剑动画');
assert(animLog.player.every(x => x[0] === 'idle' && x[1] === 0), '我方动作未保持基础 POSE 无限循环');
assert(animLog.enemy.every(x => x[0] === 'idle' && x[1] === 0), '敌方受击/普攻未保持基础 POSE 无限循环');
ok('斩妖剑诀已移除拔剑动作，所有动作保持基础 POSE 无限循环');

// P3.3 技能特效独立层：onHit 按技能触发对应特效，0.55s 自清，不触碰骨骼动画
assert(inst.fxLayer && inst.fxItems.length === 3, '技能特效层未创建或三技能未各自触发');
assert(inst.fxItems.map(f => f.kind).join(',') === 'sword,spirit,attack', '技能特效类型映射异常: ' + inst.fxItems.map(f => f.kind).join(','));
assert(inst.fxItems.every(f => f.node.name === 'Fx_' + f.kind && f.life > 0), '特效节点挂载或初始寿命异常');
const fxNodes = inst.fxItems.map(f => f.node);
inst.updateFx(0.3);
assert(inst.fxItems.length === 3 && inst.fxItems.every(f => f.life > 0), '特效在寿命内被提前销毁');
inst.updateFx(0.3);
assert(inst.fxItems.length === 0 && fxNodes.every(n => n.destroyed), '特效到期未销毁清理');
inst.spawnSkillFx('attack_sword', 'enemy');
inst.clearFx();
assert(inst.fxItems.length === 0, 'clearFx 未清空特效');
ok('3 技能各自触发独立特效并在 0.55s 内自清，骨骼 POSE 不受影响');

// P3.1 战斗反馈增强：受击暖红波纹 / 回合金色光带 / 胜负横光，到期复原、不动布局与 POSE
assert(inst.feedbackLayer && inst.feedbackLayer.name === 'BattleFeedback', '战斗反馈层未创建');
assert(inst.fbItems.length === 3 && inst.fbItems.every(f => f.kind === 'hurt'), '三技能 onHit 未触发受击反馈');
inst.spawnFeedback('round');
assert(inst.roundLabel.color.r === 248, '回合标题高亮未生效');
inst.spawnFeedback('victory');
inst.spawnFeedback('defeat');
assert(inst.fbItems.length === 6, '回合/胜负反馈未入队');
inst.updateFeedback(1.0);
assert(inst.fbItems.length === 0, '反馈到期未清理');
assert(inst.roundLabel.color.r === 112 && inst.statusLabel.color.r === 184, '反馈到期后文字颜色未复原');
inst.spawnFeedback('hurt', 'enemy');
inst.clearFeedback();
assert(inst.fbItems.length === 0, 'clearFeedback 未清空反馈');
const bundleText = fs.readFileSync(path.join(ROOT, 'assets', 'main', 'index.js'), 'utf8');
assert(bundleText.indexOf('this.dbPlay("enemy","idle",0),this.spawnFeedback&&this.spawnFeedback("round")') >= 0, '开局/下一关未触发回合反馈');
assert(bundleText.indexOf('if(b.state===R.VICTORY)this.spawnFeedback&&this.spawnFeedback("victory")') >= 0, '胜负状态未触发反馈');
ok('回合切换/受击/胜负视觉反馈就位、到期复原且不触碰角色与布局');

// 首页覆盖层：init 后必须构建并盖在战斗页之上；全局触摸兜底只认「战斗」按钮且有启动保护期
inst.buildHomeScreen();
assert(inst.homeRoot && inst.homeRoot.children.length > 60, '首页覆盖层未构建或节点过少');
assert(typeof inst.__homeTouch === 'function', '首页 wx.onTouchEnd 兜底未注册');
ok('首页覆盖层构建成功（' + inst.homeRoot.children.length + ' 个节点，含触摸兜底）');
const tap = (x, y) => sandbox.__homeTouchHandler && sandbox.__homeTouchHandler({ changedTouches: [{ clientX: x, clientY: y }] });
tap(468, 814); // 刚进游戏时的残留抬手
assert(inst.homeRoot !== null, '启动保护期内点击「战斗」不应跳转');
inst.__homeReadyAt = 0;
tap(278, 488); // 地图中央「行」节点，历史上曾误触发跳战斗
assert(inst.homeRoot !== null, '点击地图中央不应误跳战斗页');
ok('启动保护期生效，地图中央点击不再误跳战斗');
tap(468, 814);
assert(inst.homeRoot === null && inst.__homeTouch === null && sandbox.__homeTouchHandler === null, '点击「战斗」后首页未销毁或监听未解绑');
ok('仅点击「战斗」按钮进入战斗并解绑全局触摸监听');

// PC 适配回归：窗口缩放后热区实时重算、Enter/Space 进战斗、Esc 返回首页、窗口变化重设分辨率
const keyDown = (key) => (sandbox.__keyHandlers || []).slice().forEach(fn => fn({ key }));
assert(typeof inst.__battleEsc === 'function' && typeof inst.__pcResize === 'function', 'PC 键盘/窗口回调未注册');
ok('PC 原生键盘与窗口状态监听已注册');
keyDown('Escape');
assert(inst.homeRoot !== null, 'Esc 未返回首页');
inst.__homeReadyAt = 0;
sandbox.__windowInfo = { windowWidth: L.W * 2, windowHeight: L.H * 2 };
tap(468 * 2, 814 * 2);
assert(inst.homeRoot === null, '窗口缩放后「战斗」按钮热区错位');
ok('PC 窗口缩放后热区按实时尺寸命中，Esc 返回首页正常');
keyDown('Escape');
assert(inst.homeRoot !== null, '再次 Esc 未返回首页');
inst.__homeReadyAt = 0;
keyDown('Enter');
assert(inst.homeRoot === null && inst.__homeKey === null, 'Enter 未进入战斗或未解绑首页键盘监听');
ok('Enter 键进入战斗并解绑首页键盘监听');
sandbox.__resizeHandler && sandbox.__resizeHandler();
sandbox.__stateHandler && sandbox.__stateHandler();
assert(cc.view.designCalls.length >= 2 && cc.view.designCalls.every(c => c[0] === L.W && c[1] === L.H && c[2] === cc.ResolutionPolicy.SHOW_ALL),
  'PC 窗口变化未重设 540×960 SHOW_ALL 设计分辨率');
ok('PC 窗口缩放/状态变化重设 540×960 SHOW_ALL 分辨率');
sandbox.__windowInfo = null;

// 启动解耦回归：真机云存档请求可能一直 pending（画面停在初始文案「云开发：未连接」），
// 首页构建与骨骼加载不得被串行 await 阻塞
const bootInst = new BattleCtor(new Node('uiRoot'));
bootInst.cfg = inst.cfg;
bootInst.save = { init: () => new Promise(() => {}), load: () => ({}), status: 'offline', statusText: '离线存档·本地可用' };
let builtHome = 0, loadedHero = 0;
bootInst.buildHomeScreen = () => { builtHome++; };
bootInst.loadDragonBones = () => { loadedHero++; };
// 测试沙箱里 asyncToGenerator 为恒等函数，init() 返回 generator，需推进到 save.init 的 yield
const bootGen = bootInst.init();
bootGen.next(); bootGen.next(inst.cfg);
assert(builtHome === 1 && loadedHero === 1, '云存档挂起时首页或骨骼加载被阻塞');
ok('云存档挂起时首页与骨骼加载仍先行启动，不被阻塞');

setTimeout(() => {
  assert(inst.qBgSprite.spriteFrame && inst.qBgSprite.spriteFrame.texture, 'Q 版背景贴图未成功设置 SpriteFrame');
  assert((inst.bgNode || inst.bg.node || inst.bg).active === false, 'Q 版背景加载成功后未隐藏程序化底图');
  ok('Q 版仙侠战斗背景贴图加载成功并覆盖水墨兜底');
  console.log('\nBATTLE_UI_TEST_PASS ' + pass + '/' + pass);
}, 20);
