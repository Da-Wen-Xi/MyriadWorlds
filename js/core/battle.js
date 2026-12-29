// 回合制战斗核心（纯逻辑，不依赖 wx / Canvas，可由 Node 直接校验）
// 状态机：PLAYER_TURN -> (玩家行动) -> ENEMY_TURN -> (敌方行动) -> 下一回合 / VICTORY / DEFEAT

const STATE = {
  PLAYER_TURN: 'PLAYER_TURN',
  ENEMY_TURN: 'ENEMY_TURN',
  VICTORY: 'VICTORY',
  DEFEAT: 'DEFEAT'
};

function makeUnit(template) {
  return {
    id: template.id,
    name: template.name,
    title: template.title || '',
    hp: template.hp,
    maxHp: template.hp,
    mp: template.mp,
    maxMp: template.mp,
    atk: template.atk,
    def: template.def,
    spd: template.spd,
    crit: template.crit,
    skills: template.skills.slice()
  };
}

class Battle {
  constructor(config) {
    this.config = config;
    this.rules = config.rules;
    this.weaponType = 'sword';
    this.state = null;
    this.round = 0;
    this.stage = null;
    this.player = null;
    this.enemy = null;
    this.logs = [];
    this.rng = Math.random;
  }

  // 注入随机源，便于确定性回归测试
  setRng(fn) {
    this.rng = fn;
  }

  setWeaponType(type) {
    this.weaponType = type;
  }

  log(text) {
    const line = `[R${this.round}] ${text}`;
    this.logs.push(line);
    if (this.logs.length > 40) this.logs.shift();
    return { type: 'log', text: line };
  }

  start(stageIndex) {
    const stages = this.config.stages;
    const idx = Math.max(0, Math.min(stageIndex || 0, stages.length - 1));
    this.stage = stages[idx];
    this.player = makeUnit(this.config.actors.player);
    this.enemy = makeUnit(this.config.actors[this.stage.enemy]);
    this.round = 1;
    this.logs = [];
    const events = [];
    events.push(this.log(`进入 ${this.stage.name}，对手：${this.enemy.name}`));
    const playerFirst = this.player.spd >= this.enemy.spd;
    this.state = playerFirst ? STATE.PLAYER_TURN : STATE.ENEMY_TURN;
    events.push(this.log(playerFirst ? '我方先手，请下达指令' : `${this.enemy.name} 抢得先手`));
    events.push({ type: 'state', state: this.state });
    return events;
  }

  // 技能可用性：灵力足够 + 武器类型匹配
  getSkillStatus(skillId) {
    const skill = this.config.skills[skillId];
    if (!skill) return { ok: false, reason: '未知技能' };
    if (skill.weaponType && skill.weaponType !== this.weaponType) {
      const need = skill.weaponType === 'sword' ? '剑' : '法杖';
      return { ok: false, reason: `需装备${need}` };
    }
    if (this.player.mp < skill.mpCost) return { ok: false, reason: '灵力不足' };
    return { ok: true, reason: '' };
  }

  getPlayerSkills() {
    return this.player.skills.map(id => {
      const skill = this.config.skills[id];
      const status = this.getSkillStatus(id);
      return {
        id,
        name: skill.name,
        mpCost: skill.mpCost,
        desc: skill.desc,
        ok: status.ok,
        reason: status.reason
      };
    });
  }

  computeDamage(attacker, defender, skill) {
    const r = this.rules;
    const raw = attacker.atk * skill.power - defender.def * r.defenseFactor;
    const isCrit = this.rng() < attacker.crit;
    const value = Math.max(r.minDamage, Math.round(raw * (isCrit ? r.critMultiplier : 1)));
    return { value, isCrit };
  }

  applySkill(attacker, defender, skillId, events) {
    const skill = this.config.skills[skillId];
    attacker.mp = Math.max(0, attacker.mp - skill.mpCost);
    events.push({ type: 'mp', target: attacker.id, value: attacker.mp });
    const { value, isCrit } = this.computeDamage(attacker, defender, skill);
    defender.hp = Math.max(0, defender.hp - value);
    events.push({
      type: 'damage',
      attacker: attacker.id,
      target: defender.id,
      skillId,
      skillName: skill.name,
      anim: skill.anim,
      value,
      isCrit,
      hpAfter: defender.hp
    });
    events.push(this.log(
      `${attacker.name} 施展「${skill.name}」，对 ${defender.name} 造成 ${value} 点伤害${isCrit ? '（暴击）' : ''}，剩余气血 ${defender.hp}`
    ));
    return events;
  }

  playerAct(skillId) {
    if (this.state !== STATE.PLAYER_TURN) return [];
    const status = this.getSkillStatus(skillId);
    if (!status.ok) return [this.log(`无法施展：${status.reason}`), { type: 'state', state: this.state }];

    const events = [];
    this.applySkill(this.player, this.enemy, skillId, events);
    if (this.enemy.hp <= 0) {
      this.state = STATE.VICTORY;
      events.push(this.log(`${this.enemy.name} 败退，${this.stage.name} 通过（修为 +${this.stage.rewardExp}）`));
    } else {
      this.state = STATE.ENEMY_TURN;
    }
    events.push({ type: 'state', state: this.state });
    return events;
  }

  enemyAct() {
    if (this.state !== STATE.ENEMY_TURN) return [];
    const events = [];
    // 确定性 AI：偶数回合且灵力足够时施放高耗技能，否则普攻
    const special = this.enemy.skills.find(id => id !== 'attack' && this.config.skills[id].mpCost <= this.enemy.mp);
    const skillId = (this.round % 2 === 0 && special) ? special : 'attack';
    this.applySkill(this.enemy, this.player, skillId, events);
    if (this.player.hp <= 0) {
      this.state = STATE.DEFEAT;
      events.push(this.log('气血耗尽，本轮历练中止'));
    } else {
      this.round += 1;
      const regen = this.rules.mpRegenPerRound;
      this.player.mp = Math.min(this.player.maxMp, this.player.mp + regen);
      this.enemy.mp = Math.min(this.enemy.maxMp, this.enemy.mp + regen);
      events.push({ type: 'mp', target: 'player', value: this.player.mp });
      const playerFirst = this.player.spd >= this.enemy.spd;
      this.state = playerFirst ? STATE.PLAYER_TURN : STATE.ENEMY_TURN;
      events.push(this.log(`回合结算：灵力回复 +${regen}`));
      if (!playerFirst) events.push(this.log(`${this.enemy.name} 抢得先手`));
    }
    events.push({ type: 'state', state: this.state });
    return events;
  }
}

module.exports = { Battle, STATE };
