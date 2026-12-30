// 《昆仑道友》DEMO 主入口：微信小游戏平台接入（Canvas / 触摸 / PC 键鼠 / 微信云开发 / 主循环）
const config = require('./config/battle_config.js');
const { Renderer } = require('./render/renderer.js');
const { CloudSave } = require('./core/cloud_save.js');
const { DemoScene } = require('./game/demo_scene.js');

function boot() {
  const canvas = wx.createCanvas();
  const renderer = new Renderer().setup(canvas);
  const cloudSave = new CloudSave();
  const scene = new DemoScene(config, cloudSave).init();
  renderer.showAnchor = scene.showAnchor;

  // 云端存档较新时，把云端进度应用到当前场景
  cloudSave.onRemoteApply = data => {
    if (data.weaponId) scene.equip(data.weaponId, false);
    const idx = Math.max(0, Math.min(data.stageIndex || 0, config.stages.length - 1));
    scene.showAnchor = data.showAnchor !== false;
    scene.startStage(idx);
  };

  cloudSave.init();

  function dispatch(key) {
    scene.handleAction(key);
    renderer.showAnchor = scene.showAnchor;
  }

  // 去重：开发者工具模拟器里 wx 事件与 DOM 事件可能同时派发同一输入
  let lastTouchAt = 0;
  let lastTouchX = -1;
  let lastTouchY = -1;
  let lastKey = '';
  let lastKeyAt = 0;

  function handleTouch(e) {
    const t = e && e.touches && e.touches[0];
    if (!t) return;
    const now = Date.now();
    if (now - lastTouchAt < 60 &&
        Math.abs(t.clientX - lastTouchX) < 4 &&
        Math.abs(t.clientY - lastTouchY) < 4) return;
    lastTouchAt = now;
    lastTouchX = t.clientX;
    lastTouchY = t.clientY;
    const p = renderer.toLogical(t.clientX, t.clientY);
    const key = renderer.hitButton(p.x, p.y);
    if (key) dispatch(key);
  }

  // 触摸/鼠标：canvas.onTouchStart 与 wx.onTouchStart 双路绑定，覆盖模拟器与真机
  if (typeof canvas.onTouchStart === 'function') canvas.onTouchStart(handleTouch);
  if (typeof wx.onTouchStart === 'function') wx.onTouchStart(handleTouch);

  // 热键：1/2/3 招式，Q 换装，R 重开，N 下一关，A 挂点开关
  const keyMap = {
    '1': 'skill_attack',
    '2': 'skill_sword_slash',
    '3': 'skill_spirit_bolt',
    q: 'equip',
    r: 'restart',
    n: 'next',
    a: 'anchor'
  };

  function handleKey(k) {
    const key = String(k || '').toLowerCase();
    if (!keyMap[key]) return;
    const now = Date.now();
    if (key === lastKey && now - lastKeyAt < 100) return;
    lastKey = key;
    lastKeyAt = now;
    dispatch(keyMap[key]);
  }

  if (typeof wx.onKeyDown === 'function') wx.onKeyDown(e => handleKey(e && e.key));
  // 开发者工具模拟器的小游戏沙箱可能有 DOM keydown，而 wx.onKeyDown 不派发
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('keydown', e => {
      const tag = e && e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      handleKey(e && e.key);
    });
  }

  if (typeof wx.onWindowResize === 'function') {
    wx.onWindowResize(() => renderer.setup(canvas));
  }
  if (typeof wx.setPreferredFramesPerSecond === 'function') {
    wx.setPreferredFramesPerSecond(60);
  }

  let last = Date.now();
  function frame() {
    const now = Date.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    scene.update(dt);
    const renderState = scene.getRenderState();
    renderState.cloudStatus = cloudSave.status;
    renderState.cloudText = cloudSave.statusText;
    renderer.draw(renderState);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

boot();
