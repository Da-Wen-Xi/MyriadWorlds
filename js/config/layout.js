// 竖屏布局常量：540x960（9:16），手机竖屏与 PC 窗口等比居中自适应
// 视觉规格：水墨仙侠淡彩 · 上下对峙（敌人在上、我方在下）
// 渲染器与 Cocos 战斗界面补丁共用此真源，避免角色坐标、血条、按钮命中各自写死不同步。

const W = 540;
const H = 960;

// 底部操作台：2 行 × 3 列技能格 + 右侧圆形灵气池
const SKILL_W = 96;
const SKILL_H = 58;
const SKILL_X = [14, 118, 222];
const SKILL_Y = [800, 866];

const BUTTONS = {
  skill_attack:      { x: SKILL_X[0], y: SKILL_Y[0], w: SKILL_W, h: SKILL_H },
  skill_sword_slash: { x: SKILL_X[1], y: SKILL_Y[0], w: SKILL_W, h: SKILL_H },
  skill_spirit_bolt: { x: SKILL_X[2], y: SKILL_Y[0], w: SKILL_W, h: SKILL_H },
  equip:             { x: SKILL_X[0], y: SKILL_Y[1], w: SKILL_W, h: SKILL_H },
  restart:           { x: SKILL_X[1], y: SKILL_Y[1], w: SKILL_W, h: SKILL_H },
  next:              { x: SKILL_X[2], y: SKILL_Y[1], w: SKILL_W, h: SKILL_H },
  anchor:            { x: 14, y: 932, w: 304, h: 20 }
};

const UI_SKIN = {
  roundY: 54,
  roundSubY: 82,
  report: { x: 22, y: 460, w: 496, h: 46 },
  orb: { x: 438, y: 866, r: 62 },
  barX: 124,
  barW: 292,
  buffX: 194,
  buffColors: ['#e26034', '#58aa6c', '#488ed2', '#ba8036', '#9a5cb2'],
  colors: {
    ink: '#2b2a26',
    gold: '#f8e4b2',
    paper: '#f6ecd6',
    border: '#7e6a4f',
    hpA: '#e05634',
    hpB: '#f38f46',
    mpA: '#3a84ce',
    mpB: '#6db5e8',
    skyTop: '#b0d0e0',
    skyBottom: '#e8e8da',
    groundTop: '#c4ba9e',
    groundBottom: '#7e7e6a',
    log: '#b83a3a',
    skillBg: '#2c3234',
    skillBorder: '#c49e60'
  }
};

const LAYOUT = {
  W, H,
  headerH: 88,
  enemy: {
    x: 270, y: 347, scale: 1.45, mirror: true,
    groundY: 374,
    nameY: 404, barX: UI_SKIN.barX, barY: 414, barW: UI_SKIN.barW, barH: 13, mpY: 432, buffY: 446, buffX: UI_SKIN.buffX
  },
  player: {
    x: 270, y: 705, scale: 1.45, mirror: false,
    groundY: 374,
    nameY: 738, barX: UI_SKIN.barX, barY: 748, barW: UI_SKIN.barW, barH: 13, mpY: 766, buffY: 780, buffX: UI_SKIN.buffX
  },
  floater: {
    enemy: { x: 270, y: 115 },
    player: { x: 270, y: 712 }
  },
  statusY: 474,
  logY: 488,
  logLineH: 14,
  logMax: 2,
  buttons: BUTTONS,
  uiSkin: UI_SKIN
};

module.exports = { W, H, LAYOUT, BUTTONS, UI_SKIN };
