// DEMO 场景：把回合战斗、角色节点树、换装挂点、飘字与存档串成闭环
// 不直接依赖 wx / Canvas，便于 Node 回归测试；main.js 只负责平台接入与渲染。

const { Battle, STATE } = require('../core/battle.js');
const { createRole } = require('./role.js');
const equipment = require('../config/equipment.js');
const animationData = require('../config/animations.js');
const { LAYOUT } = require('../config/layout.js');

class DemoScene {
  constructor(config, saveApi) {
    this.config = config;
    this.saveApi = saveApi || { load: () => ({}), save: () => ({}) };
    this.battle = new Battle(config);
    const p = LAYOUT.player;
    const e = LAYOUT.enemy;
    this.playerRole = createRole({ x: p.x, y: p.y, scale: p.scale });
    this.enemyRole = createRole({ x: e.x, y: e.y, scale: e.scale, isEnemy: true, weaponId: 'wooden_sword' });
    if (e.mirror) this.enemyRole.root.scaleX = -e.scale; // 上下对峙时敌方水平镜像
    this.floaters = [];
    this.busy = false;
    this.enemyDelay = 0;
    this.stageIndex = 0;
    this.showAnchor = true;
    this.victorySaved = false;
  }

  init() {
    const saved = this.saveApi.load();
    this.showAnchor = saved.showAnchor !== false;
    this.stageIndex = Math.max(0, Math.min(saved.stageIndex || 0, this.config.stages.length - 1));
    this.equip(saved.weaponId || this.config.actors.player.defaultWeapon, false);
    this.startStage(this.stageIndex);
    return this;
  }

  equip(itemId, preview) {
    const item = this.playerRole.equip(itemId);
    if (!item) return null;
    this.battle.setWeaponType(item.weaponType);
    this.saveApi.save({ weaponId: item.id });
    if (preview) {
      // 换武器类型时连攻击动作一起切，用于直观验证「动作集跟随 weapon_type」
      this.playerRole.playAction('attack', {
        loop: false,
        onComplete: () => this.playerRole.animator.play('idle')
      });
    }
    return item;
  }

  cycleWeapon() {
    if (this.busy) return null;
    const ids = Object.keys(equipment.items);
    const idx = ids.indexOf(this.playerRole.item.id);
    return this.equip(ids[(idx + 1) % ids.length], true);
  }

  startStage(idx) {
    this.stageIndex = Math.max(0, Math.min(idx, this.config.stages.length - 1));
    this.battle.start(this.stageIndex);
    this.battle.setWeaponType(this.playerRole.weaponType);
    this.floaters = [];
    this.busy = false;
    this.enemyDelay = 0;
    this.victorySaved = false;
    this.playerRole.animator.play('idle');
    this.enemyRole.animator.play('idle');
    if (this.battle.state === STATE.ENEMY_TURN) this.enemyDelay = 0.5;
    this.saveApi.save({ stageIndex: this.stageIndex });
  }

  spawnFloater(targetSide, value, isCrit) {
    const pos = LAYOUT.floater[targetSide] || LAYOUT.floater.enemy;
    this.floaters.push({
      x: pos.x, y: pos.y, text: `-${value}${isCrit ? ' 暴击!' : ''}`,
      crit: !!isCrit, life: 1.1, maxLife: 1.1
    });
  }

  playAttack(attackerRole, defenderRole, targetSide, animName, onDone) {
    const clip = animationData.clips[animName];
    if (!clip) {
      if (onDone) onDone();
      return;
    }
    this.busy = true;
    attackerRole.animator.play(animName, {
      loop: false,
      onHit: () => {
        this.spawnFloater(targetSide, this._pendingDamage.value, this._pendingDamage.isCrit);
        defenderRole.animator.play('hurt', {
          loop: false,
          onComplete: () => defenderRole.animator.play('idle')
        });
      },
      onComplete: () => {
        attackerRole.animator.play('idle');
        this.busy = false;
        if (onDone) onDone();
      }
    });
  }

  playerAct(skillId) {
    if (this.busy || this.battle.state !== STATE.PLAYER_TURN) return false;
    const events = this.battle.playerAct(skillId);
    const damage = events.find(e => e.type === 'damage');
    if (!damage) return false; // 灵力不足或武器不匹配，日志已给出原因
    this._pendingDamage = damage;
    const anim = damage.anim || this.playerRole.actionSet.attack;
    this.playAttack(this.playerRole, this.enemyRole, 'enemy', anim, () => {
      if (this.battle.state === STATE.VICTORY && !this.victorySaved) {
        this.victorySaved = true;
        const saved = this.saveApi.load();
        this.saveApi.save({
          wins: (saved.wins || 0) + 1,
          stageIndex: Math.min(this.stageIndex + 1, this.config.stages.length - 1)
        });
      }
    });
    return true;
  }

  enemyAct() {
    if (this.busy || this.battle.state !== STATE.ENEMY_TURN) return false;
    const events = this.battle.enemyAct();
    const damage = events.find(e => e.type === 'damage');
    if (!damage) return false;
    this._pendingDamage = damage;
    this.playAttack(this.enemyRole, this.playerRole, 'player', damage.anim || 'attack');
    return true;
  }

  handleAction(action) {
    if (action === 'skill_attack') return this.playerAct('attack');
    if (action === 'skill_sword_slash') return this.playerAct('sword_slash');
    if (action === 'skill_spirit_bolt') return this.playerAct('spirit_bolt');
    if (action === 'equip') return !!this.cycleWeapon();
    if (action === 'restart') { this.startStage(this.stageIndex); return true; }
    if (action === 'next') {
      if (this.battle.state === STATE.VICTORY && !this.busy) {
        this.startStage((this.stageIndex + 1) % this.config.stages.length);
        return true;
      }
      return false;
    }
    if (action === 'anchor') {
      this.showAnchor = !this.showAnchor;
      this.saveApi.save({ showAnchor: this.showAnchor });
      return true;
    }
    return false;
  }

  update(dt) {
    this.playerRole.update(dt);
    this.enemyRole.update(dt);
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      f.life -= dt;
      f.y -= 28 * dt;
      if (f.life <= 0) this.floaters.splice(i, 1);
    }
    if (this.enemyDelay > 0 && !this.busy) {
      this.enemyDelay -= dt;
      if (this.enemyDelay <= 0) {
        this.enemyDelay = 0;
        this.enemyAct();
      }
    }
  }

  getRenderState() {
    return {
      battle: this.battle,
      playerRole: this.playerRole,
      enemyRole: this.enemyRole,
      floaters: this.floaters,
      busy: this.busy,
      showAnchor: this.showAnchor,
      weaponLabel: `${this.playerRole.item.name}·${this.playerRole.weaponType === 'sword' ? '剑' : '杖'}`
    };
  }
}

module.exports = { DemoScene };
