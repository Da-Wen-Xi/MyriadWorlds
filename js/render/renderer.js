// Canvas 2D 渲染器：统一黑底白字，竖屏逻辑分辨率 540x960（9:16，手机竖屏与 PC 等比居中自适应）
// 迁移 Cocos 3.8 时，此文件替换为 Cocos 场景与 Widget 布局即可，业务/配置层不动。

const { W, H, LAYOUT, BUTTONS } = require('../config/layout.js');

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
    this.drawHeader(ctx, state);
    this.drawRole(ctx, state.enemyRole, state.battle.enemy, 'ENEMY');
    this.drawRole(ctx, state.playerRole, state.battle.player, 'PLAYER');
    this.drawFloaters(ctx, state.floaters);
    this.drawStatus(ctx, state);
    this.drawLogPanel(ctx, state);
    this.drawButtons(ctx, state);
  }

  drawBackground(ctx) {
    ctx.strokeStyle = '#2a2a2a';
    ctx.lineWidth = 1;
    for (let y = LAYOUT.headerH + 32; y < 760; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    // 上层远山线稿（敌人所在层）
    ctx.strokeStyle = '#555555';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, LAYOUT.enemy.groundY);
    ctx.lineTo(80, LAYOUT.enemy.groundY - 46);
    ctx.lineTo(160, LAYOUT.enemy.groundY - 16);
    ctx.lineTo(270, LAYOUT.enemy.groundY - 62);
    ctx.lineTo(380, LAYOUT.enemy.groundY - 20);
    ctx.lineTo(460, LAYOUT.enemy.groundY - 48);
    ctx.lineTo(W, LAYOUT.enemy.groundY);
    ctx.stroke();
    ctx.strokeStyle = '#aaaaaa';
    ctx.beginPath();
    ctx.moveTo(0, LAYOUT.enemy.groundY);
    ctx.lineTo(W, LAYOUT.enemy.groundY);
    ctx.stroke();
    // 下层地面线（我方所在层）
    ctx.strokeStyle = '#aaaaaa';
    ctx.beginPath();
    ctx.moveTo(0, LAYOUT.player.groundY);
    ctx.lineTo(W, LAYOUT.player.groundY);
    ctx.stroke();
    // 中部对峙分隔
    ctx.strokeStyle = '#333333';
    ctx.setLineDash && ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(24, (LAYOUT.enemy.groundY + LAYOUT.player.groundY) / 2);
    ctx.lineTo(W - 24, (LAYOUT.enemy.groundY + LAYOUT.player.groundY) / 2);
    ctx.stroke();
    ctx.setLineDash && ctx.setLineDash([]);
  }

  drawHeader(ctx, state) {
    const h = LAYOUT.headerH;
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, W, h);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(W, h);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('万界长生', 24, 28);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#bbbbbb';
    ctx.fillText('DEMO 0.1.0 · 回合战斗 · 挂点换装', 24, 52);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.font = '15px sans-serif';
    const stage = state.battle.stage;
    ctx.fillText(`${stage ? stage.name : ''}  R${state.battle.round}`, W - 24, 27);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = state.cloudStatus === 'cloud' ? '#ffffff' : '#aaaaaa';
    const cloudText = state.cloudText || '未连接';
    ctx.fillText(`云开发：${cloudText.length > 24 ? cloudText.slice(0, 23) + '…' : cloudText}`, W - 24, 51);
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

    // 手部挂点可视化（验证 HandSocket 随父臂旋转）
    if (this.showAnchor) {
      const p = role.nodes.HandSocket.localToWorld(0, 0);
      ctx.save();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(p.x - 7, p.y);
      ctx.lineTo(p.x + 7, p.y);
      ctx.moveTo(p.x, p.y - 7);
      ctx.lineTo(p.x, p.y + 7);
      ctx.stroke();
      ctx.strokeStyle = '#aaaaaa';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HandSocket', p.x, p.y - 11);
      ctx.restore();
    }

    // 血条 / 灵力条 / 名称（敌方在上方，我方在下方，各自贴近己方一侧）
    const cfg = side === 'PLAYER' ? LAYOUT.player : LAYOUT.enemy;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(side === 'PLAYER' ? `${unit.name}  [我方]` : `${unit.name}  [敌方]`, cfg.barX, cfg.nameY);
    ctx.textAlign = 'right';
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#aaaaaa';
    ctx.fillText(side === 'PLAYER' ? `${unit.title} · ${role.item.name}` : unit.title, cfg.barX + cfg.barW, cfg.nameY);

    this.drawBar(ctx, cfg.barX, cfg.barY, cfg.barW, cfg.barH, unit.hp / unit.maxHp, `气血 ${unit.hp}/${unit.maxHp}`);
    this.drawBar(ctx, cfg.barX, cfg.mpY, cfg.barW, 11, unit.mp / unit.maxMp, `灵力 ${unit.mp}/${unit.maxMp}`);
    ctx.textAlign = 'left';
  }

  drawBar(ctx, x, y, w, h, ratio, label) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 1, y + 1, Math.max(0, Math.min(1, ratio)) * (w - 2), h - 2);
    ctx.fillStyle = '#000000';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x + w / 2, y + h - 2);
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
        ctx.beginPath();
        ctx.moveTo(-sf.w / 2 + 6, -sf.h / 2 + 12);
        ctx.lineTo(sf.w / 2 - 6, -sf.h / 2 + 12);
        ctx.stroke();
        break;
      case 'head':
        ctx.beginPath();
        ctx.arc(0, 0, sf.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        if (sf.hostile) {
          ctx.fillRect(-9, -3, 6, 2);
          ctx.fillRect(3, -3, 6, 2);
        } else {
          ctx.fillRect(-8, -4, 3, 4);
          ctx.fillRect(5, -4, 3, 4);
        }
        break;
      case 'limb':
        ctx.fillRect(-sf.w / 2, 0, sf.w, sf.h);
        ctx.strokeRect(-sf.w / 2, 0, sf.w, sf.h);
        break;
      case 'cape':
        ctx.beginPath();
        ctx.moveTo(-sf.w / 2, -sf.h / 2);
        ctx.lineTo(sf.w / 2, -sf.h / 2);
        ctx.lineTo(sf.w / 2 + 6, sf.h / 2);
        ctx.lineTo(-sf.w / 2 - 6, sf.h / 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      case 'sword':
        // 握点在 (0,0)，剑身向上延伸
        ctx.fillRect(-2.5, -sf.h, 5, sf.h - 10);
        ctx.strokeRect(-2.5, -sf.h, 5, sf.h - 10);
        ctx.beginPath();
        ctx.moveTo(0, -sf.h - 10);
        ctx.lineTo(-3, -sf.h);
        ctx.lineTo(3, -sf.h);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-sf.w / 2, -10);
        ctx.lineTo(sf.w / 2, -10);
        ctx.moveTo(0, -10);
        ctx.lineTo(0, 10);
        ctx.stroke();
        break;
      case 'staff':
        ctx.fillRect(-2, -sf.h + 10, 4, sf.h);
        ctx.strokeRect(-2, -sf.h + 10, 4, sf.h);
        ctx.beginPath();
        ctx.arc(0, -sf.h + 6, 8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-6, -sf.h + 6);
        ctx.lineTo(6, -sf.h + 6);
        ctx.moveTo(0, -sf.h);
        ctx.lineTo(0, -sf.h + 12);
        ctx.stroke();
        break;
      case 'effect':
        ctx.beginPath();
        ctx.arc(0, 0, sf.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, sf.r * 0.62, 0, Math.PI * 2);
        ctx.stroke();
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
      ctx.fillStyle = '#000000';
      ctx.fillText(f.text, f.x + 1, f.y + 1);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  drawStatus(ctx, state) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillStyle = '#ffffff';
    let text = '';
    if (state.battle.state === 'VICTORY') text = '=== 历练通过 · 按 N 或点「下一关」===';
    else if (state.battle.state === 'DEFEAT') text = '=== 气血耗尽 · 按 R 或点「重开」===';
    else if (state.busy) text = '行动结算中…';
    else if (state.battle.state === 'ENEMY_TURN') text = '敌方回合…';
    else text = '我方回合 · 1/2/3 招式 · Q 换装 · A 挂点';
    ctx.fillText(text, W / 2, LAYOUT.statusY);
    ctx.textAlign = 'left';
  }

  drawLogPanel(ctx, state) {
    // 竖屏中部只显示最近两条，避免挤压上下对战区
    ctx.textAlign = 'center';
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#aaaaaa';
    const lines = state.battle.logs.slice(-LAYOUT.logMax);
    for (let i = 0; i < lines.length; i++) {
      const text = lines[i].length > 34 ? lines[i].slice(0, 33) + '…' : lines[i];
      ctx.fillText(text, W / 2, LAYOUT.logY + i * LAYOUT.logLineH);
    }
    ctx.textAlign = 'left';
  }

  drawButtons(ctx, state) {
    const skills = state.battle.getPlayerSkills();
    const labels = {
      skill_attack: ['[1] 普攻', '0 灵力'],
      skill_sword_slash: ['[2] 斩妖剑诀', '12 灵力'],
      skill_spirit_bolt: ['[3] 灵光咒', '15 灵力']
    };
    skills.forEach((s, i) => {
      const key = 'skill_' + s.id;
      const b = BUTTONS[key];
      if (!b) return;
      const enabled = s.ok && state.battle.state === 'PLAYER_TURN' && !state.busy;
      this.drawButton(ctx, b, labels[key][0], labels[key][1], enabled, s.ok ? '' : s.reason);
    });

    this.drawButton(ctx, BUTTONS.equip, '[Q] 换装', state.weaponLabel || '桃木剑', !state.busy, '');
    this.drawButton(ctx, BUTTONS.restart, '[R] 重开', '重置本关', !state.busy, '');
    const canNext = state.battle.state === 'VICTORY';
    this.drawButton(ctx, BUTTONS.next, '[N] 下一关', canNext ? '继续历练' : '通关解锁', canNext && !state.busy, '');
    this.drawButton(ctx, BUTTONS.anchor, state.showAnchor ? '[A] 显示挂点：开' : '[A] 显示挂点：关', '', true, '');
  }

  drawButton(ctx, b, title, sub, enabled, disabledReason) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.strokeStyle = enabled ? '#ffffff' : '#555555';
    ctx.lineWidth = enabled ? 1.5 : 1;
    ctx.strokeRect(b.x, b.y, b.w, b.h);
    ctx.textAlign = 'center';
    ctx.fillStyle = enabled ? '#ffffff' : '#777777';
    const compact = b.h < 40;
    ctx.font = compact ? 'bold 12px sans-serif' : 'bold 14px sans-serif';
    ctx.fillText(title, b.x + b.w / 2, b.y + (compact ? b.h / 2 + 4 : 26));
    ctx.font = '11px sans-serif';
    ctx.fillStyle = enabled ? '#bbbbbb' : '#666666';
    const subText = disabledReason || sub || '';
    if (!compact || subText) {
      ctx.fillText(subText, b.x + b.w / 2, b.y + (compact ? b.h - 5 : 47));
    }
    ctx.textAlign = 'left';
  }
}

module.exports = { Renderer, BUTTONS, W, H };
