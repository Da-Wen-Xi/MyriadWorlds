// 装备配置表：item_id -> 图集路径 / weapon_type / 动作集 / 锚点集 / 层级 / 特效ID
// DEMO 阶段 spriteFrame 为占位形状描述；迁移 Cocos 3.8 时替换为真实 atlas.getSpriteFrame('xxx')。

module.exports = {
  zOrder: {
    Cape: 0,
    ArmBack: 1,
    Body: 2,
    Head: 3,
    ArmFront: 4,
    Weapon: 5,
    Effect: 6
  },

  actionSets: {
    sword: { attack: 'attack_sword', cast: 'cast', hurt: 'hurt', die: 'die', idle: 'idle' },
    staff: { attack: 'attack', cast: 'cast_staff', hurt: 'hurt', die: 'die', idle: 'idle' }
  },

  items: {
    wooden_sword: {
      id: 'wooden_sword',
      name: '桃木剑',
      weaponType: 'sword',
      atlas: 'atlas/weapon_sword',
      frame: 'sword_wooden_01',
      spriteFrame: { shape: 'sword', w: 9, h: 62, fill: '#1a1a1a', stroke: '#ffffff', lineWidth: 2 },
      actionSet: 'sword',
      anchorSet: 'hand_attack_sword',
      effectId: 'slash_white'
    },
    iron_sword: {
      id: 'iron_sword',
      name: '玄铁剑',
      weaponType: 'sword',
      atlas: 'atlas/weapon_sword',
      frame: 'sword_iron_01',
      spriteFrame: { shape: 'sword', w: 11, h: 74, fill: '#333333', stroke: '#ffffff', lineWidth: 2 },
      actionSet: 'sword',
      anchorSet: 'hand_attack_sword',
      effectId: 'slash_bright'
    },
    spirit_staff: {
      id: 'spirit_staff',
      name: '聚灵杖',
      weaponType: 'staff',
      atlas: 'atlas/weapon_staff',
      frame: 'staff_spirit_01',
      spriteFrame: { shape: 'staff', w: 8, h: 78, fill: '#1a1a1a', stroke: '#ffffff', lineWidth: 2 },
      actionSet: 'staff',
      anchorSet: 'hand_cast_staff',
      effectId: 'rune_white'
    }
  },

  // 脚底中心为原点的挂点（对应逐帧锚点表）
  anchors: {
    HandSocket: { x: 22, y: -46, rot: 0 }
  }
};
