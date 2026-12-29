// 本地存档：微信环境用 wx.setStorageSync，非微信环境内存回退（便于 Node 校验）
const KEY = 'wanjie_changsheng_save_v1';

const defaults = {
  version: 1,
  stageIndex: 0,
  weaponId: 'wooden_sword',
  showAnchor: true,
  wins: 0
};

let memoryCache = null;

function hasWxStorage() {
  return typeof wx !== 'undefined' && wx && typeof wx.getStorageSync === 'function' && typeof wx.setStorageSync === 'function';
}

function load() {
  try {
    const raw = hasWxStorage() ? wx.getStorageSync(KEY) : memoryCache;
    if (!raw || typeof raw !== 'object') return Object.assign({}, defaults);
    return Object.assign({}, defaults, raw);
  } catch (e) {
    return Object.assign({}, defaults);
  }
}

function save(patch) {
  const next = Object.assign({}, load(), patch, { version: defaults.version });
  memoryCache = next;
  try {
    if (hasWxStorage()) wx.setStorageSync(KEY, next);
  } catch (e) {
    // 存档失败不阻断游戏流程
  }
  return next;
}

function clear() {
  memoryCache = null;
  try {
    if (hasWxStorage()) wx.removeStorageSync(KEY);
  } catch (e) {}
}

module.exports = { load, save, clear, defaults, KEY };
