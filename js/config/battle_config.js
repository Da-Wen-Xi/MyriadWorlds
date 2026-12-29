// 《万界长生》DEMO 数值配置表
// 所有角色 / 技能 / 敌人 / 关卡数值集中于此，逻辑代码不得写死数值。
// 后续改为 Excel 导表时，仅需把本文件替换为 JSON 加载。

module.exports = {
  game: {
    title: '万界长生',
    subtitle: 'DEMO · 回合战斗闭环 + 挂点换装',
    version: '0.1.0'
  },

  rules: {
    defenseFactor: 0.5,      // 防御减伤系数：damage = atk * power - def * 0.5
    critMultiplier: 1.5,
    minDamage: 1,
    mpRegenPerRound: 3
  },

  actors: {
    player: {
      id: 'player',
      name: '牛马行者',
      title: '取经路 · 炼气三层',
      hp: 120,
      mp: 40,
      atk: 18,
      def: 6,
      spd: 12,
      crit: 0.10,
      skills: ['attack', 'sword_slash', 'spirit_bolt'],
      defaultWeapon: 'wooden_sword'
    },
    shan_yao: {
      id: 'shan_yao',
      name: '山门小妖',
      title: '第一难 · 拦路妖',
      hp: 80,
      mp: 20,
      atk: 13,
      def: 4,
      spd: 9,
      crit: 0.05,
      skills: ['attack', 'claw']
    },
    huangfeng: {
      id: 'huangfeng',
      name: '黄风怪',
      title: '第二难 · 黄风岭',
      hp: 110,
      mp: 30,
      atk: 16,
      def: 5,
      spd: 11,
      crit: 0.08,
      skills: ['attack', 'sand_storm']
    }
  },

  skills: {
    attack: {
      id: 'attack',
      name: '普攻',
      mpCost: 0,
      power: 1.0,
      type: 'physical',
      anim: 'attack',
      desc: '不耗灵力，跟随当前武器姿态'
    },
    sword_slash: {
      id: 'sword_slash',
      name: '斩妖剑诀',
      mpCost: 12,
      power: 1.6,
      type: 'physical',
      weaponType: 'sword',
      anim: 'attack_sword',
      desc: '需装备剑类武器，剑气斩击'
    },
    spirit_bolt: {
      id: 'spirit_bolt',
      name: '灵光咒',
      mpCost: 15,
      power: 1.45,
      type: 'spiritual',
      weaponType: 'staff',
      anim: 'cast_staff',
      desc: '需装备法杖，引灵力破妖'
    },
    claw: {
      id: 'claw',
      name: '利爪扑击',
      mpCost: 6,
      power: 1.2,
      type: 'physical',
      anim: 'attack',
      desc: '妖兽利爪'
    },
    sand_storm: {
      id: 'sand_storm',
      name: '黄风卷',
      mpCost: 10,
      power: 1.4,
      type: 'spiritual',
      anim: 'cast',
      desc: '卷沙成刃'
    }
  },

  stages: [
    { id: 1, name: '第一难 · 山门遇妖', enemy: 'shan_yao', rewardExp: 30 },
    { id: 2, name: '第二难 · 黄风岭', enemy: 'huangfeng', rewardExp: 50 }
  ]
};
