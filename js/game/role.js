// 角色节点树 + 换装系统（方案 2：Cocos 原生节点父子挂点 + AnimationClip + SpriteFrame 替换）
// 节点名即动画轨道路径，确定后不可重命名或移动 HandSocket。

const { Node2D } = require('../core/node2d.js');
const { Animator } = require('../core/animator.js');
const equipment = require('../config/equipment.js');
const animationData = require('../config/animations.js');

function createRole(opts) {
  const o = opts || {};
  const z = equipment.zOrder;
  const darkFill = o.isEnemy ? '#161616' : '#101010';

  const root = new Node2D('RoleRoot', {
    x: o.x || 0,
    y: o.y || 0,
    scaleX: o.scale || 1,
    scaleY: o.scale || 1
  });

  const cape = root.addChild(new Node2D('Cape', {
    x: 0, y: -56, zOrder: z.Cape,
    spriteFrame: { shape: 'cape', w: 36, h: 62, fill: '#0b0b0b', stroke: '#888888', lineWidth: 1 }
  }));
  const armBack = root.addChild(new Node2D('ArmBack', {
    x: -15, y: -74, rotation: -12, zOrder: z.ArmBack,
    spriteFrame: { shape: 'limb', w: 11, h: 36, fill: darkFill, stroke: '#cfcfcf', lineWidth: 1.5 }
  }));
  const body = root.addChild(new Node2D('Body', {
    x: 0, y: -52, zOrder: z.Body,
    spriteFrame: { shape: 'body', w: 42, h: 56, fill: darkFill, stroke: '#ffffff', lineWidth: 2 }
  }));
  const head = root.addChild(new Node2D('Head', {
    x: 0, y: -94, zOrder: z.Head,
    spriteFrame: { shape: 'head', r: 18, fill: darkFill, stroke: '#ffffff', lineWidth: 2, hostile: !!o.isEnemy }
  }));
  const armFront = root.addChild(new Node2D('ArmFront', {
    x: 15, y: -74, rotation: 12, zOrder: z.ArmFront,
    spriteFrame: { shape: 'limb', w: 11, h: 36, fill: darkFill, stroke: '#ffffff', lineWidth: 1.5 }
  }));
  // HandSocket 是 ArmFront 的子节点：父臂旋转时武器自动跟随
  const handSocket = armFront.addChild(new Node2D('HandSocket', {
    x: 0, y: 32, rotation: equipment.anchors.HandSocket.rot, zOrder: z.Weapon
  }));
  const weapon = handSocket.addChild(new Node2D('Weapon', {
    x: 0, y: 0, zOrder: z.Weapon, spriteFrame: null
  }));
  const effect = root.addChild(new Node2D('Effect', {
    x: 0, y: -58, opacity: 0, scaleX: 0.4, scaleY: 0.4, zOrder: z.Effect,
    spriteFrame: { shape: 'effect', r: 46, stroke: '#ffffff', lineWidth: 2 }
  }));

  const nodes = { RoleRoot: root, Cape: cape, ArmBack: armBack, Body: body, Head: head, ArmFront: armFront, HandSocket: handSocket, Weapon: weapon, Effect: effect };
  const animator = new Animator(root, animationData.clips);

  let currentItem = null;
  let actionSet = null;

  function equip(itemId) {
    const item = equipment.items[itemId];
    if (!item) return null;
    // 换装核心：只替换 Weapon 节点的 spriteFrame，节点树与动画轨道不变
    weapon.spriteFrame = item.spriteFrame;
    currentItem = item;
    actionSet = equipment.actionSets[item.weaponType];
    animator.play('idle');
    return item;
  }

  function playAction(name, opts) {
    const realName = actionSet && actionSet[name] ? actionSet[name] : name;
    return animator.play(realName, opts);
  }

  function update(dt) {
    animator.update(dt);
    root.updateWorld();
  }

  equip(o.weaponId || 'wooden_sword');
  root.updateWorld();

  return {
    root,
    nodes,
    animator,
    equip,
    playAction,
    update,
    get item() { return currentItem; },
    get weaponType() { return currentItem ? currentItem.weaponType : 'sword'; },
    get actionSet() { return actionSet; }
  };
}

module.exports = { createRole };
