// 竖屏布局常量：540x960（9:16），手机竖屏与 PC 窗口等比居中自适应
// 渲染器与场景共用，避免角色坐标、飘字坐标与按钮命中各自写死不同步。

const W = 540;
const H = 960;

const COL_W = 152;
const COL_X = [24, 194, 364];
const BTN_H = 66;

const BUTTONS = {
  skill_attack:      { x: COL_X[0], y: 808, w: COL_W, h: BTN_H },
  skill_sword_slash: { x: COL_X[1], y: 808, w: COL_W, h: BTN_H },
  skill_spirit_bolt: { x: COL_X[2], y: 808, w: COL_W, h: BTN_H },
  equip:             { x: COL_X[0], y: 884, w: COL_W, h: BTN_H },
  restart:           { x: COL_X[1], y: 884, w: COL_W, h: BTN_H },
  next:              { x: COL_X[2], y: 884, w: COL_W, h: BTN_H },
  anchor:            { x: 24, y: 770, w: 492, h: 30 }
};

const LAYOUT = {
  W, H,
  headerH: 68,
  enemy: {
    x: 270, y: 365, scale: 1.45, mirror: true,
    groundY: 367,
    nameY: 90, barX: 24, barY: 100, barW: 492, barH: 13, mpY: 121
  },
  player: {
    x: 270, y: 675, scale: 1.45, mirror: false,
    groundY: 677,
    nameY: 710, barX: 24, barY: 720, barW: 492, barH: 13, mpY: 741
  },
  floater: {
    enemy: { x: 270, y: 250 },
    player: { x: 270, y: 560 }
  },
  statusY: 414,
  logY: 442,
  logLineH: 20,
  logMax: 2,
  buttons: BUTTONS
};

module.exports = { W, H, LAYOUT, BUTTONS };
