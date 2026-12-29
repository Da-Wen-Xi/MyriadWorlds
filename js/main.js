// 《万界长生》DEMO 主入口：微信小游戏平台接入（Canvas / 触摸 / PC 键鼠 / 微信云开发 / 主循环）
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

  if (typeof canvas.onTouchStart === 'function') {
    canvas.onTouchStart(e => {
      const t = e.touches && e.touches[0];
      if (!t) return;
      const p = renderer.toLogical(t.clientX, t.clientY);
      const key = renderer.hitButton(p.x, p.y);
      if (key) dispatch(key);
    });
  }

  // PC 微信客户端热键：1/2/3 招式，Q 换装，R 重开，N 下一关，A 挂点开关
  if (typeof wx.onKeyDown === 'function') {
    const keyMap = {
      '1': 'skill_attack',
      '2': 'skill_sword_slash',
      '3': 'skill_spirit_bolt',
      q: 'equip',
      r: 'restart',
      n: 'next',
      a: 'anchor'
    };
    wx.onKeyDown(e => {
      const k = String(e.key || '').toLowerCase();
      if (keyMap[k]) dispatch(keyMap[k]);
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
