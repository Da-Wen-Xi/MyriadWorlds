// AnimationClip 关键帧表（12fps 规格，对应 Cocos Creator 3.8 的 .anim 资产）
// 轨道按节点名绑定：节点树 RoleRoot/Body/Head/ArmBack/ArmFront/HandSocket/Weapon/Effect 一旦确定不得改名。
// 武器类型决定整套攻击动作集：sword -> attack_sword，staff -> cast_staff。

module.exports = {
  fps: 12,
  clips: {
    idle: {
      name: 'idle',
      duration: 0.6667,
      loop: true,
      tracks: {
        Body: [{ t: 0, x: 0, y: 0, rotation: 0, scale: 1, opacity: 1 }, { t: 0.3333, y: -2 }, { t: 0.6667, y: 0 }],
        Head: [{ t: 0, x: 0, y: 0, rotation: 0 }, { t: 0.3333, y: -1.5 }, { t: 0.6667, y: 0 }],
        ArmFront: [{ t: 0, x: 0, y: 0, rotation: 0 }, { t: 0.3333, rotation: -4 }, { t: 0.6667, rotation: 0 }],
        ArmBack: [{ t: 0, rotation: 0 }, { t: 0.3333, rotation: 3 }, { t: 0.6667, rotation: 0 }],
        HandSocket: [{ t: 0, rotation: 0 }, { t: 0.3333, rotation: 3 }, { t: 0.6667, rotation: 0 }],
        Effect: [{ t: 0, opacity: 0, scale: 0.4 }]
      }
    },
    attack: {
      name: 'attack',
      duration: 0.5,
      loop: false,
      hitTime: 0.25,
      tracks: {
        Body: [{ t: 0, x: 0, y: 0, rotation: 0, scale: 1 }, { t: 0.15, x: -5, rotation: -5 }, { t: 0.3, x: 10, rotation: 8 }, { t: 0.5, x: 0, rotation: 0 }],
        Head: [{ t: 0, rotation: 0 }, { t: 0.3, rotation: -4 }, { t: 0.5, rotation: 0 }],
        ArmFront: [{ t: 0, rotation: 0 }, { t: 0.15, rotation: -65 }, { t: 0.3, rotation: 55 }, { t: 0.5, rotation: 0 }],
        HandSocket: [{ t: 0, rotation: 0 }, { t: 0.15, rotation: -15 }, { t: 0.3, rotation: 20 }, { t: 0.5, rotation: 0 }]
      }
    },
    attack_sword: {
      name: 'attack_sword',
      duration: 0.5833,
      loop: false,
      hitTime: 0.2917,
      tracks: {
        Body: [{ t: 0, x: 0, y: 0, rotation: 0, scale: 1 }, { t: 0.1667, x: -8, rotation: -7 }, { t: 0.3333, x: 16, rotation: 11 }, { t: 0.5833, x: 0, rotation: 0 }],
        Head: [{ t: 0, rotation: 0 }, { t: 0.1667, rotation: 5 }, { t: 0.3333, rotation: -4 }, { t: 0.5833, rotation: 0 }],
        ArmFront: [{ t: 0, rotation: 0 }, { t: 0.1667, rotation: -80 }, { t: 0.3333, rotation: 65 }, { t: 0.5833, rotation: 0 }],
        HandSocket: [{ t: 0, rotation: 0 }, { t: 0.1667, rotation: -25 }, { t: 0.3333, rotation: 35 }, { t: 0.5833, rotation: 0 }],
        Effect: [{ t: 0, opacity: 0, scale: 0.5 }, { t: 0.25, opacity: 0.9, scale: 1.1 }, { t: 0.45, opacity: 0, scale: 1.6 }]
      }
    },
    cast_staff: {
      name: 'cast_staff',
      duration: 0.6667,
      loop: false,
      hitTime: 0.375,
      tracks: {
        Body: [{ t: 0, x: 0, y: 0, rotation: 0, scale: 1 }, { t: 0.25, y: -6, rotation: -5 }, { t: 0.4583, y: -4, rotation: -2 }, { t: 0.6667, y: 0, rotation: 0 }],
        Head: [{ t: 0, rotation: 0 }, { t: 0.25, rotation: -8 }, { t: 0.6667, rotation: 0 }],
        ArmFront: [{ t: 0, rotation: 0 }, { t: 0.25, rotation: -95 }, { t: 0.4583, rotation: -85 }, { t: 0.6667, rotation: 0 }],
        HandSocket: [{ t: 0, rotation: 0 }, { t: 0.25, rotation: 12 }, { t: 0.6667, rotation: 0 }],
        Effect: [{ t: 0, opacity: 0, scale: 0.3 }, { t: 0.25, opacity: 0.5, scale: 0.9 }, { t: 0.375, opacity: 1, scale: 1.6 }, { t: 0.6667, opacity: 0, scale: 1.9 }]
      }
    },
    cast: {
      name: 'cast',
      duration: 0.5833,
      loop: false,
      hitTime: 0.3333,
      tracks: {
        Body: [{ t: 0, y: 0, rotation: 0 }, { t: 0.25, y: -4, rotation: -4 }, { t: 0.5833, y: 0, rotation: 0 }],
        ArmFront: [{ t: 0, rotation: 0 }, { t: 0.25, rotation: -70 }, { t: 0.5833, rotation: 0 }],
        Effect: [{ t: 0, opacity: 0, scale: 0.4 }, { t: 0.3333, opacity: 0.8, scale: 1.3 }, { t: 0.5833, opacity: 0, scale: 1.6 }]
      }
    },
    hurt: {
      name: 'hurt',
      duration: 0.3333,
      loop: false,
      tracks: {
        Body: [{ t: 0, x: 0, y: 0, rotation: 0 }, { t: 0.125, x: -12, rotation: -9 }, { t: 0.3333, x: 0, rotation: 0 }],
        Head: [{ t: 0, x: 0, y: 0, rotation: 0 }, { t: 0.125, x: -12, rotation: -12 }, { t: 0.3333, x: 0, rotation: 0 }],
        ArmBack: [{ t: 0, x: 0, y: 0 }, { t: 0.125, x: -12 }, { t: 0.3333, x: 0 }],
        ArmFront: [{ t: 0, x: 0, y: 0 }, { t: 0.125, x: -12 }, { t: 0.3333, x: 0 }]
      }
    },
    die: {
      name: 'die',
      duration: 0.6,
      loop: false,
      tracks: {
        Body: [{ t: 0, x: 0, y: 0, rotation: 0, opacity: 1 }, { t: 0.6, x: 0, y: 26, rotation: 78, opacity: 0.45 }],
        Head: [{ t: 0, x: 0, y: 0, rotation: 0, opacity: 1 }, { t: 0.6, x: 16, y: 36, rotation: 78, opacity: 0.45 }],
        ArmBack: [{ t: 0, x: 0, y: 0, rotation: 0, opacity: 1 }, { t: 0.6, x: -8, y: 26, rotation: 78, opacity: 0.45 }],
        ArmFront: [{ t: 0, x: 0, y: 0, rotation: 0, opacity: 1 }, { t: 0.6, x: -10, y: 26, rotation: 78, opacity: 0.45 }]
      }
    }
  }
};
