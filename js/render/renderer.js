// Canvas 2D 渲染器：水墨仙侠淡彩 · 竖屏 540x960（9:16），上下对峙（敌人在上、我方在下）
// 与 Cocos 战斗界面补丁 tools/patch_battle_ui.js 共用 js/config/layout.js 真源。

const { W, H, LAYOUT, BUTTONS, UI_SKIN } = require('../config/layout.js');
const C = UI_SKIN.colors;

function grad(ctx, x, y, w, h, c0, c1, steps) {
  const n = steps || 20;
  const a = hex(c0), b = hex(c1);
  for (let k = 0; k < n; k++) {
    const t = k / (n - 1);
    const r = Math.round(a[0] + (b[0] - a[0]) * t);
    const g = Math.round(a[1] + (b[1] - a[1]) * t);
    const bl = Math.round(a[2] + (b[2] - a[2]) * t);
    ctx.fillStyle = `rgb(${r},${g},${bl})`;
    ctx.fillRect(x, y + h * k / n, w, h / n + 0.6);
  }
}
function hex(s) {
  return [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
}

class Renderer {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.dpr = 1;
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
    this.showAnchor = true;
  }

  setup(canvas, systemInfo) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    const info = systemInfo || (typeof wx !== 'undefined' && wx.getSystemInfoSync ? wx.getSystemInfoSync() : { windowWidth: W, windowHeight: H, pixelRatio: 1 });
    this.dpr = info.pixelRatio || 1;
    const vw = info.windowWidth || W;
    const vh = info.windowHeight || H;
    this.scale = Math.min(vw / W, vh / H);
    this.offsetX = (vw - W * this.scale) / 2;
    this.offsetY = (vh - H * this.scale) / 2;
    canvas.width = Math.round(vw * this.dpr);
    canvas.height = Math.round(vh * this.dpr);
    return this;
  }

  toLogical(clientX, clientY) {
    return {
      x: (clientX - this.offsetX) / this.scale,
      y: (clientY - this.offsetY) / this.scale
    };
  }

  hitButton(x, y) {
    const keys = Object.keys(BUTTONS);
    for (let i = 0; i < keys.length; i++) {
      const b = BUTTONS[keys[i]];
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return keys[i];
    }
    return null;
  }

  draw(state) {
    const ctx = this.ctx;
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(
      this.dpr * this.scale, 0, 0, this.dpr * this.scale,
      this.dpr * this.offsetX, this.dpr * this.offsetY
    );

    this.drawBackground(ctx);
    this.drawRoundHeader(ctx, state);
    this.drawRole(ctx, state.enemyRole, state.battle.enemy, 'ENEMY');
    this.drawRole(ctx, state.playerRole, state.battle.player, 'PLAYER');
    this.drawUnitBar(ctx, state.battle.enemy, LAYOUT.enemy, 'ENEMY');
    this.drawUnitBar(ctx, state.battle.player, LAYOUT.player, 'PLAYER');
    this.drawReport(ctx, state);
    this.drawOrb(ctx, state.battle.player);
    this.drawFloaters(ctx, state.floaters);
    this.drawButtons(ctx, state);
  }

  drawBackground(ctx) {
    grad(ctx, 0, 0, W, 374, C.skyTop, C.skyBottom, 32);
    const layers = [
      { color: '#98abb4', stroke: '#8699a2', pts: [[0, 360], [70, 215], [140, 268], [210, 190], [290, 258], [370, 205], [450, 262], [540, 360]] },
      { color: '#798e99', stroke: '#687e8a', pts: [[0, 360], [58, 268], [120, 315], [196, 238], [268, 308], [340, 255], [420, 305], [490, 262], [540, 360]] },
      { color: '#617782', stroke: null, pts: [[0, 360], [40, 320], [100, 302], [160, 330], [250, 296], [330, 328], [410, 300], [480, 326], [540, 360]] },
    ];
    layers.forEach((l) => {
      ctx.beginPath();
      l.pts.forEach((p, i) => i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1]));
      ctx.closePath();
      ctx.fillStyle = l.color;
      ctx.fill();
      if (l.stroke) { ctx.strokeStyle = l.stroke; ctx.lineWidth = 1; ctx.stroke(); }
    });
    const cloud = (cx, cy, rx, ry, color) => {
      ctx.fillStyle = color;
      for (let k = -3; k <= 3; k++) {
        ctx.beginPath();
        ctx.arc(cx + k * rx * 0.28, cy + Math.abs(k) * ry * 0.12, ry * (1 - Math.abs(k) * 0.15), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillRect(cx - rx * 0.9, cy - ry * 0.55, rx * 1.8, ry * 0.9);
    };
    cloud(88, 332, 70, 13, 'rgba(238,240,232,0.72)');
    cloud(270, 348, 90, 11, 'rgba(244,244,236,0.76)');
    cloud(454, 330, 75, 12, 'rgba(238,240,232,0.7)');
    const tower = (x, y, s, color) => {
      ctx.strokeStyle = color; ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x - 14 * s, y); ctx.lineTo(x + 14 * s, y);
      ctx.moveTo(x - 10 * s, y); ctx.lineTo(x - 10 * s, y - 18 * s); ctx.lineTo(x + 10 * s, y - 18 * s); ctx.lineTo(x + 10 * s, y);
      ctx.moveTo(x - 16 * s, y - 18 * s); ctx.lineTo(x, y - 28 * s); ctx.lineTo(x + 16 * s, y - 18 * s);
      ctx.moveTo(x - 12 * s, y - 36 * s); ctx.lineTo(x, y - 44 * s); ctx.lineTo(x + 12 * s, y - 36 * s); ctx.lineTo(x - 12 * s, y - 36 * s);
      ctx.stroke();
    };
    tower(74, 304, 0.85, 'rgba(88,103,110,0.7)');
    tower(456, 292, 1.05, 'rgba(88,103,110,0.72)');
    tower(328, 318, 0.6, 'rgba(96,110,116,0.6)');
    grad(ctx, 0, 374, W, H - 374, C.groundTop, C.groundBottom, 28);
    ctx.strokeStyle = '#968e78'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(0, 374); ctx.lineTo(W, 374); ctx.stroke();
    const stones = [[70, 520, 38, 9], [218, 566, 26, 7], [430, 545, 34, 8], [110, 690, 42, 10], [370, 712, 30, 8], [262, 610, 22, 6]];
    ctx.strokeStyle = 'rgba(146,138,116,0.55)'; ctx.lineWidth = 1;
    stones.forEach((s) => { ctx.beginPath(); ctx.ellipse(s[0], s[1], s[2], s[3], 0, 0, Math.PI * 2); ctx.stroke(); });
    ctx.fillStyle = 'rgba(236,236,224,0.33)';
    ctx.fillRect(0, 481, W, 18);
  }

  drawRoundHeader(ctx, state) {
    grad(ctx, 0, 0, W, 96, 'rgba(182,208,220,0.6)', 'rgba(230,232,220,0)', 24);
    ctx.textAlign = 'left';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillStyle = C.ink;
    ctx.fillText('昆仑道友', 18, 22);
    ctx.textAlign = 'right';
    ctx.font = '11px sans-serif';
    ctx.fillText(state.battle.stage ? state.battle.stage.name + '  R' + state.battle.round : '', W - 18, 20);
    const cloudText = state.cloudText || '未连接';
    ctx.font = '9px sans-serif';
    ctx.fillStyle = '#746e62';
    ctx.fillText('云开发：' + (cloudText.length > 18 ? cloudText.slice(0, 17) + '…' : cloudText), W - 18, 34);
    ctx.textAlign = 'center';
    ctx.font = 'bold 28px sans-serif';
    ctx.lineWidth = 3; ctx.strokeStyle = '#faf6ea';
    ctx.strokeText('第 ' + state.battle.round + ' 回合', W / 2, UI_SKIN.roundY);
    ctx.fillStyle = '#704e22';
    ctx.fillText('第 ' + state.battle.round + ' 回合', W / 2, UI_SKIN.roundY);
    ctx.font = '12px sans-serif';
    ctx.lineWidth = 2;
    ctx.strokeText('晴天回合 · 请选择行动', W / 2, UI_SKIN.roundSubY);
    ctx.fillStyle = '#4a443a';
    ctx.fillText('晴天回合 · 请选择行动', W / 2, UI_SKIN.roundSubY);
    ctx.textAlign = 'left';
  }

  drawRole(ctx, role, unit, side) {
    if (!role || !unit) return;
    const root = role.root;
    root.updateWorld();
    const renderables = root.collectRenderables();
    for (let i = 0; i < renderables.length; i++) {
      const node = renderables[i];
      const sf = node.spriteFrame;
      if (!sf || node.opacity <= 0.01) continue;
      const m = node.worldMatrix;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, node.opacity));
      ctx.transform(m[0], m[1], m[2], m[3], m[4], m[5]);
      this.drawSpriteFrame(ctx, sf);
      ctx.restore();
    }

    if (this.showAnchor) {
      const p = role.nodes.HandSocket.localToWorld(0, 0);
      ctx.save();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(p.x - 7, p.y); ctx.lineTo(p.x + 7, p.y);
      ctx.moveTo(p.x, p.y - 7); ctx.lineTo(p.x, p.y + 7);
      ctx.stroke();
      ctx.strokeStyle = '#aaaaaa';
      ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HandSocket', p.x, p.y - 11);
      ctx.restore();
    }
  }

  drawUnitBar(ctx, unit, cfg, side) {
    if (!unit) return;
    ctx.textAlign = 'left';
    ctx.fillStyle = C.ink;
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(side === 'PLAYER' ? unit.name + ' · 我方' : unit.name, cfg.barX, cfg.nameY);
    ctx.textAlign = 'right';
    ctx.font = '10px sans-serif';
    ctx.fillStyle = '#5c564c';
    ctx.fillText(side === 'PLAYER' ? unit.title + ' · ' + (this.weaponLabel || '') : unit.title, cfg.barX + cfg.barW, cfg.nameY);
    this.drawBar(ctx, cfg.barX, cfg.barY, cfg.barW, cfg.barH, unit.hp / unit.maxHp, '气血 ' + unit.hp + '/' + unit.maxHp, true);
    this.drawBar(ctx, cfg.barX, cfg.mpY, cfg.barW, 9, unit.mp / unit.maxMp, '灵力 ' + unit.mp + '/' + unit.maxMp, false);
    UI_SKIN.buffColors.forEach((col, k) => {
      const bx = cfg.buffX + k * 22;
      ctx.fillStyle = col;
      ctx.fillRect(bx, cfg.buffY - 16, 17, 17);
      ctx.strokeStyle = '#f8f0de'; ctx.lineWidth = 1;
      ctx.strokeRect(bx, cfg.buffY - 16, 17, 17);
    });
    ctx.textAlign = 'left';
  }

  drawBar(ctx, x, y, w, h, ratio, label, isHp) {
    ctx.fillStyle = 'rgba(46,36,30,0.86)';
    ctx.fillRect(x, y, w, h);
    const r = Math.max(0, Math.min(1, ratio));
    if (r > 0) grad(ctx, x + 1, y + 1, (w - 2) * r, h - 2, isHp ? C.hpA : C.mpA, isHp ? C.hpB : C.mpB, 6);
    ctx.strokeStyle = isHp ? '#843a26' : '#2e608e'; ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x + w / 2, y + h - 2);
    ctx.textAlign = 'left';
  }

  drawReport(ctx, state) {
    const r = UI_SKIN.report;
    ctx.fillStyle = 'rgba(246,236,214,0.92)';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = C.border; ctx.lineWidth = 1.4;
    ctx.strokeRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = '#488068'; ctx.fillRect(r.x, r.y + 2, 42, 16);
    ctx.fillStyle = C.paper; ctx.fillRect(r.x + 46, r.y + 2, 40, 16);
    ctx.textAlign = 'center'; ctx.font = 'bold 10px sans-serif';
    ctx.fillStyle = '#ffffff'; ctx.fillText('看墙', r.x + 21, r.y + 13);
    ctx.fillStyle = '#488068'; ctx.fillText('结果', r.x + 66, r.y + 13);
    const b = state.battle;
    let status = '';
    if (b.state === 'VICTORY') status = '历练通过 · 按 N 或点「下一关」';
    else if (b.state === 'DEFEAT') status = '气血耗尽 · 按 R 或点「重开」';
    else if (state.busy) status = '行动结算中…';
    else if (b.state === 'ENEMY_TURN') status = '敌方回合…';
    else status = '我方回合 · 1/2/3 招式 · Q 换装';
    ctx.textAlign = 'right'; ctx.font = 'bold 10px sans-serif'; ctx.fillStyle = C.log;
    ctx.fillText(status, r.x + r.w - 10, r.y + 12);
    const lines = b.logs.slice(-LAYOUT.logMax);
    ctx.textAlign = 'left'; ctx.font = '11px sans-serif';
    for (let i = 0; i < LAYOUT.logMax; i++) {
      const txt = lines[i] || '';
      ctx.fillText(txt.length > 30 ? txt.slice(0, 29) + '…' : txt, r.x + 10, r.y + 27 + i * 14);
    }
  }

  drawOrb(ctx, unit) {
    if (!unit) return;
    const o = UI_SKIN.orb;
    ctx.fillStyle = '#78624a';
    ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c4a670'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#584836';
    ctx.beginPath(); ctx.arc(o.x, o.y, o.r - 7, 0, Math.PI * 2); ctx.fill();
    const ratio = unit.maxMp > 0 ? Math.max(0, Math.min(1, unit.mp / unit.maxMp)) : 0;
    for (let k = 0; k < 12; k++) {
      const a = Math.PI * 2 * k / 12;
      ctx.fillStyle = k / 12 < ratio ? '#f2b256' : '#40382e';
      ctx.beginPath(); ctx.arc(o.x + Math.cos(a) * (o.r - 17), o.y + Math.sin(a) * (o.r - 17), 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#d6ba88'; ctx.lineWidth = 0.8; ctx.stroke();
    }
    ctx.fillStyle = C.paper;
    ctx.beginPath(); ctx.arc(o.x, o.y, 29, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = C.border; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = C.ink; ctx.font = 'bold 25px sans-serif';
    ctx.fillText('' + unit.mp, o.x, o.y + 2);
    ctx.font = '11px sans-serif'; ctx.fillStyle = '#6e604a';
    ctx.fillText('/' + unit.maxMp, o.x, o.y + 20);
    ctx.font = 'bold 11px sans-serif'; ctx.fillStyle = '#faecc8';
    ctx.fillText('灵气池', o.x, o.y + o.r + 16);
    ctx.textAlign = 'left';
  }

  drawSpriteFrame(ctx, sf) {
    const stroke = sf.stroke || '#ffffff';
    const fill = sf.fill || '#000000';
    ctx.strokeStyle = stroke;
    ctx.fillStyle = fill;
    ctx.lineWidth = sf.lineWidth || 1.5;
    switch (sf.shape) {
      case 'body':
        ctx.fillRect(-sf.w / 2, -sf.h / 2, sf.w, sf.h);
        ctx.strokeRect(-sf.w / 2, -sf.h / 2, sf.w, sf.h);
        ctx.beginPath(); ctx.moveTo(-sf.w / 2 + 6, -sf.h / 2 + 12); ctx.lineTo(sf.w / 2 - 6, -sf.h / 2 + 12); ctx.stroke();
        break;
      case 'head':
        ctx.beginPath(); ctx.arc(0, 0, sf.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        if (sf.hostile) { ctx.fillRect(-9, -3, 6, 2); ctx.fillRect(3, -3, 6, 2); }
        else { ctx.fillRect(-8, -4, 3, 4); ctx.fillRect(5, -4, 3, 4); }
        break;
      case 'limb':
        ctx.fillRect(-sf.w / 2, 0, sf.w, sf.h); ctx.strokeRect(-sf.w / 2, 0, sf.w, sf.h);
        break;
      case 'cape':
        ctx.beginPath();
        ctx.moveTo(-sf.w / 2, -sf.h / 2); ctx.lineTo(sf.w / 2, -sf.h / 2);
        ctx.lineTo(sf.w / 2 + 6, sf.h / 2); ctx.lineTo(-sf.w / 2 - 6, sf.h / 2);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        break;
      case 'sword':
        ctx.fillRect(-2.5, -sf.h, 5, sf.h - 10); ctx.strokeRect(-2.5, -sf.h, 5, sf.h - 10);
        ctx.beginPath(); ctx.moveTo(0, -sf.h - 10); ctx.lineTo(-3, -sf.h); ctx.lineTo(3, -sf.h); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-sf.w / 2, -10); ctx.lineTo(sf.w / 2, -10); ctx.moveTo(0, -10); ctx.lineTo(0, 10); ctx.stroke();
        break;
      case 'staff':
        ctx.fillRect(-2, -sf.h + 10, 4, sf.h); ctx.strokeRect(-2, -sf.h + 10, 4, sf.h);
        ctx.beginPath(); ctx.arc(0, -sf.h + 6, 8, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-6, -sf.h + 6); ctx.lineTo(6, -sf.h + 6); ctx.moveTo(0, -sf.h); ctx.lineTo(0, -sf.h + 12); ctx.stroke();
        break;
      case 'effect':
        ctx.beginPath(); ctx.arc(0, 0, sf.r, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, sf.r * 0.62, 0, Math.PI * 2); ctx.stroke();
        for (let a = 0; a < 8; a++) {
          const rad = (a * Math.PI) / 4;
          ctx.beginPath();
          ctx.moveTo(Math.cos(rad) * sf.r * 0.72, Math.sin(rad) * sf.r * 0.72);
          ctx.lineTo(Math.cos(rad) * sf.r * 1.05, Math.sin(rad) * sf.r * 1.05);
          ctx.stroke();
        }
        break;
      default:
        ctx.strokeRect(-8, -8, 16, 16);
    }
  }

  drawFloaters(ctx, floaters) {
    ctx.textAlign = 'center';
    for (let i = 0; i < floaters.length; i++) {
      const f = floaters[i];
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life / f.maxLife));
      ctx.font = f.crit ? 'bold 28px sans-serif' : 'bold 22px sans-serif';
      ctx.fillStyle = '#000000'; ctx.fillText(f.text, f.x + 1, f.y + 1);
      ctx.fillStyle = '#ffffff'; ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  drawButtons(ctx, state) {
    const skills = state.battle.getPlayerSkills();
    const labels = {
      skill_attack: ['普攻', '0 灵力', '#e86e30', '1'],
      skill_sword_slash: ['斩妖剑诀', '12 灵力', '#f2b84a', '2'],
      skill_spirit_bolt: ['灵光咒', '15 灵力', '#60b2e0', '3']
    };
    skills.forEach((s) => {
      const key = 'skill_' + s.id;
      const b = BUTTONS[key];
      if (!b) return;
      const enabled = s.ok && state.battle.state === 'PLAYER_TURN' && !state.busy;
      this.drawSkillCell(ctx, b, labels[key], enabled, s.ok ? '' : s.reason);
    });
    const item = state.weaponLabel || '桃木剑';
    this.drawSkillCell(ctx, BUTTONS.equip, ['换装', item, '#b27ccc', 'Q'], !state.busy, '');
    this.drawSkillCell(ctx, BUTTONS.restart, ['重开', '重置本关', '#a0988c', 'R'], !state.busy, '');
    const canNext = state.battle.state === 'VICTORY';
    this.drawSkillCell(ctx, BUTTONS.next, ['下一关', canNext ? '继续历练' : '通关解锁', '#70ba7c', 'N'], canNext && !state.busy, '');
    const a = BUTTONS.anchor;
    ctx.fillStyle = '#2c3234'; ctx.fillRect(a.x, a.y, a.w, a.h);
    ctx.strokeStyle = '#c49e60'; ctx.lineWidth = 1.4; ctx.strokeRect(a.x, a.y, a.w, a.h);
    ctx.textAlign = 'center'; ctx.font = 'bold 10px sans-serif'; ctx.fillStyle = '#d6ccb8';
    ctx.fillText(state.showAnchor ? '挂点：开' : '挂点：关', a.x + a.w / 2, a.y + 14);
    ctx.textAlign = 'left';
  }

  drawSkillCell(ctx, b, meta, enabled, disabledReason) {
    ctx.fillStyle = enabled ? 'rgba(44,50,52,0.93)' : 'rgba(38,40,40,0.78)';
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.strokeStyle = enabled ? C.skillBorder : '#605c54';
    ctx.lineWidth = enabled ? 1.6 : 1;
    ctx.strokeRect(b.x, b.y, b.w, b.h);
    const ix = b.x + b.w - 16, iy = b.y + 17;
    ctx.fillStyle = enabled ? meta[2] : '#5c5852';
    ctx.beginPath(); ctx.arc(ix, iy, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = enabled ? '#ffe8b0' : '#827c74'; ctx.lineWidth = 1; ctx.stroke();
    ctx.textAlign = 'left'; ctx.font = 'bold 9px sans-serif';
    ctx.fillStyle = enabled ? C.gold : '#787470';
    ctx.fillText(meta[3] || '', b.x + 5, b.y + 12);
    ctx.textAlign = 'center';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillStyle = enabled ? '#fff8e8' : '#787470';
    ctx.fillText(meta[0], b.x + b.w / 2, b.y + 40);
    ctx.font = '8px sans-serif';
    ctx.fillStyle = enabled ? '#e0d0ba' : '#787470';
    ctx.fillText(disabledReason || meta[1] || '', b.x + b.w / 2, b.y + 53);
    ctx.textAlign = 'left';
  }
}

module.exports = { Renderer, BUTTONS, W, H };
