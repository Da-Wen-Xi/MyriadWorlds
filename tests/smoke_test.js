// 回归自测：node tests/smoke_test.js
// 校验战斗闭环、挂点跟随、换装动作集、场景流程与渲染器绘制（不依赖微信环境）

const assert = require('assert');
const config = require('../js/config/battle_config.js');
const { Battle, STATE } = require('../js/core/battle.js');
const { DemoScene } = require('../js/game/demo_scene.js');
const { Renderer, BUTTONS } = require('../js/render/renderer.js');

let pass = 0;
function ok(name) { pass++; console.log('[OK] ' + name); }

// 1. 战斗闭环 + 装备门槛
{
  const b = new Battle(config);
  b.setRng(() => 0.99);
  b.start(0);
  assert.strictEqual(b.state, STATE.PLAYER_TURN);
  assert.strictEqual(b.getSkillStatus('spirit_bolt').ok, false);
  b.setWeaponType('staff');
  assert.strictEqual(b.getSkillStatus('spirit_bolt').ok, true);
  assert.strictEqual(b.getSkillStatus('sword_slash').ok, false);
  b.setWeaponType('sword');
  let guard = 0;
  while (b.state !== STATE.VICTORY && b.state !== STATE.DEFEAT && guard++ < 30) {
    if (b.state === STATE.PLAYER_TURN) {
      const skill = b.getPlayerSkills().find(s => s.ok && s.id !== 'attack') || b.getPlayerSkills()[0];
      b.playerAct(skill.id);
    } else if (b.state === STATE.ENEMY_TURN) b.enemyAct();
  }
  assert.strictEqual(b.state, STATE.VICTORY);
  assert.ok(b.logs.length >= 4);
  ok('回合状态机 / 灵力与武器门槛 / 胜负判定');
}

// 2. 节点树挂点跟随 + 换装只换 spriteFrame
{
  const store = {};
  const save = { load: () => Object.assign({}, store), save: p => Object.assign(store, p) };
  const scene = new DemoScene(config, save).init();
  const n = scene.playerRole.nodes;
  assert.strictEqual(n.HandSocket.parent, n.ArmFront);
  assert.strictEqual(n.Weapon.parent, n.HandSocket);
  const w0 = n.Weapon.localToWorld(0, 0);
  scene.playerRole.playAction('attack', { loop: false });
  for (let i = 0; i < 6; i++) scene.playerRole.update(0.05);
  const w1 = n.Weapon.localToWorld(0, 0);
  assert.ok(Math.abs(w1.x - w0.x) > 1 || Math.abs(w1.y - w0.y) > 1, '武器应随父臂旋转移动');

  const beforeName = n.Weapon.name;
  const first = scene.cycleWeapon(); // wooden_sword -> iron_sword（同类换皮，动作集复用）
  assert.strictEqual(n.Weapon.name, beforeName);
  assert.strictEqual(store.weaponId, first.id);
  assert.strictEqual(scene.battle.weaponType, 'sword');
  const second = scene.cycleWeapon(); // iron_sword -> spirit_staff（切武器类型，动作集切换）
  assert.strictEqual(second.weaponType, 'staff');
  assert.strictEqual(scene.battle.weaponType, 'staff');
  assert.strictEqual(scene.playerRole.actionSet.attack, 'attack');
  scene.cycleWeapon();
  assert.strictEqual(scene.battle.weaponType, 'sword');
  ok('HandSocket 挂点跟随 / 换装保持节点树 / 动作集与战斗门槛联动');
}

// 3. 场景端到端：出招 -> 动画 -> 敌方回合 -> 胜利存档 -> 下一关
{
  const store = {};
  const save = { load: () => Object.assign({}, store), save: p => Object.assign(store, p) };
  const scene = new DemoScene(config, save).init();
  scene.battle.setRng(() => 0.99);
  let guard = 0;
  while (scene.battle.state !== STATE.VICTORY && guard++ < 400) {
    if (scene.busy || scene.enemyDelay > 0) { scene.update(0.05); continue; }
    if (scene.battle.state === STATE.PLAYER_TURN) {
      const s = scene.battle.getPlayerSkills().find(x => x.ok && x.id !== 'attack') || scene.battle.getPlayerSkills()[0];
      assert.strictEqual(scene.handleAction('skill_' + s.id), true);
    } else {
      scene.enemyAct();
    }
  }
  assert.strictEqual(scene.battle.state, STATE.VICTORY);
  // 胜利动画播完后落盘
  let settle = 0;
  while (scene.busy && settle++ < 100) scene.update(0.05);
  assert.strictEqual(store.wins, 1);
  assert.strictEqual(scene.handleAction('next'), true);
  assert.strictEqual(scene.stageIndex, 1);
  ok('场景闭环 / 飘字动画 / 胜利存档 / 关卡推进');
}

// 4. 渲染器 mock 绘制与按钮命中
{
  const noop = () => {};
  const ctx = new Proxy({
    setTransform: noop, transform: noop, save: noop, restore: noop,
    fillRect: noop, strokeRect: noop, beginPath: noop, moveTo: noop,
    lineTo: noop, arc: noop, closePath: noop, fill: noop, stroke: noop,
    fillText: noop, globalAlpha: 1, fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: ''
  }, { get: (t, k) => (k in t ? t[k] : noop) });
  const canvas = { width: 0, height: 0, getContext: () => ctx };
  const renderer = new Renderer().setup(canvas, { windowWidth: 1280, windowHeight: 720, pixelRatio: 2 });
  const scene = new DemoScene(config, { load: () => ({}), save: () => {} }).init();
  renderer.draw(scene.getRenderState());
  assert.strictEqual(canvas.width, 2560);
  const b = BUTTONS.equip;
  const center = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
  // 反推屏幕坐标：screen = offset + logical * scale
  const screenX = renderer.offsetX + center.x * renderer.scale;
  const screenY = renderer.offsetY + center.y * renderer.scale;
  const p = renderer.toLogical(screenX, screenY);
  assert.strictEqual(renderer.hitButton(p.x, p.y), 'equip');
  ok('黑底白字 Canvas 绘制 / 16:9 缩放 / 按钮命中换算');
}

// 5/6. 微信云开发存档层（mock wx.cloud）
async function testCloud() {
  const mem = {};
  const remoteDb = {
    'o_test_openid': { _id: 'o_test_openid', stageIndex: 1, weaponId: 'spirit_staff', showAnchor: false, wins: 7, updatedAt: 999999 }
  };
  let pushed = null;
  global.wx = {
    getStorageSync: k => mem[k],
    setStorageSync: (k, v) => { mem[k] = v; },
    removeStorageSync: k => { delete mem[k]; },
    cloud: {
      DYNAMIC_CURRENT_ENV: 'dyn-env',
      init: () => {},
      database: () => ({
        collection: () => ({
          doc: id => ({
            get: () => Promise.resolve({ data: remoteDb[id] || null }),
            set: ({ data }) => { pushed = Object.assign({}, data); remoteDb[id] = pushed; return Promise.resolve(); }
          })
        })
      }),
      callFunction: () => Promise.resolve({ result: { openid: 'o_test_openid', appid: 'wx99070c6c0dac4801' } })
    }
  };

  const { CloudSave } = require('../js/core/cloud_save.js');
  const cs = new CloudSave({ enabled: true, env: 'dyn-env', collection: 'player_save', loginFunction: 'login', syncDebounceMs: 5 });
  let applied = null;
  cs.onRemoteApply = d => { applied = d; };
  const okInit = await cs.init();
  assert.strictEqual(okInit, true);
  assert.strictEqual(cs.status, 'cloud');
  assert.strictEqual(cs.openid, 'o_test_openid');
  assert.strictEqual(applied.weaponId, 'spirit_staff');
  assert.strictEqual(cs.load().stageIndex, 1);
  cs.save({ wins: 8 });
  await new Promise(r => setTimeout(r, 40));
  assert.ok(pushed && pushed.wins === 8 && pushed._id === undefined);
  ok('微信云开发：login 云函数取 openid / 按 openid 拉取并应用云端存档 / 防抖回写');

  // 6. 云函数缺失时降级为本地存档并给出明确状态
  global.wx.cloud.callFunction = () => Promise.reject(new Error('function not found'));
  const cs2 = new CloudSave({ enabled: true, env: 'dyn-env', collection: 'player_save', loginFunction: 'login', syncDebounceMs: 5 });
  const ok2 = await cs2.init();
  assert.strictEqual(ok2, false);
  assert.strictEqual(cs2.status, 'offline');
  assert.ok(cs2.statusText.indexOf('离线存档') >= 0);
  assert.strictEqual(cs2.load().wins, 8);
  delete global.wx;
  ok('云开发不可用时本地存档保底且状态可见');
}

testCloud().then(() => {
  console.log('\nSMOKE_TEST_PASS ' + pass + '/6');
}).catch(e => {
  console.error(e);
  process.exit(1);
});
