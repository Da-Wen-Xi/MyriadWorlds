// 微信云开发存档层：本地 wx.setStorageSync 即时写入 + 云端 player_save 集合按 openid 同步
// 云开发未开通 / 云函数未部署时保持本地存档可用，状态显示在顶栏，不静默假装已上云。

const local = require('./save.js');
const defaultConfig = require('../config/cloud_config.js');

class CloudSave {
  constructor(cfg) {
    this.cfg = Object.assign({}, defaultConfig, cfg || {});
    this.status = 'local';
    this.statusText = '本地存档';
    this.listeners = [];
    this.onRemoteApply = null;
    this.openid = null;
    this.db = null;
    this.timer = null;
    this.ready = false;
    this.hasWxCloud = typeof wx !== 'undefined' && !!(wx && wx.cloud && wx.cloud.init);
  }

  onStatus(fn) {
    this.listeners.push(fn);
    return this;
  }

  setStatus(status, text) {
    this.status = status;
    this.statusText = text;
    this.listeners.forEach(fn => fn(status, text));
  }

  // 同步接口：与旧 save.js 兼容，场景层无需改动
  load() {
    return local.load();
  }

  save(patch) {
    const p = Object.assign({}, patch, { updatedAt: Date.now() });
    const next = local.save(p);
    if (this.ready) this.schedulePush();
    return next;
  }

  schedulePush() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.timer = null;
      this.push();
    }, this.cfg.syncDebounceMs || 300);
  }

  push() {
    if (!this.ready || !this.db || !this.openid) return Promise.resolve(false);
    const data = Object.assign({}, local.load(), { updatedAt: Date.now() });
    return this.db.collection(this.cfg.collection)
      .doc(this.cfg.docIdFromOpenId(this.openid))
      .set({ data })
      .then(() => {
        this.setStatus('cloud', '云同步正常');
        return true;
      })
      .catch(() => {
        this.setStatus('offline', '离线存档·云端写入失败');
        return false;
      });
  }

  init() {
    if (!this.cfg.enabled || !this.hasWxCloud) {
      this.setStatus('offline', '本地存档·未启用云开发');
      return Promise.resolve(false);
    }
    this.setStatus('connecting', '连接云开发…');
    try {
      wx.cloud.init({ env: this.cfg.env, traceUser: true });
      this.db = wx.cloud.database();
    } catch (e) {
      this.setStatus('offline', '本地存档·云初始化失败');
      return Promise.resolve(false);
    }

    return wx.cloud.callFunction({ name: this.cfg.loginFunction })
      .then(res => {
        const openid = res && res.result && res.result.openid;
        if (!openid) throw new Error('login 云函数未返回 openid');
        this.openid = openid;
        return this.db.collection(this.cfg.collection).doc(openid).get();
      })
      .then(docRes => {
        const remote = docRes && docRes.data ? docRes.data : null;
        const localData = local.load();
        if (remote && (remote.updatedAt || 0) > (localData.updatedAt || 0)) {
          const merged = local.save({
            stageIndex: remote.stageIndex,
            weaponId: remote.weaponId,
            showAnchor: remote.showAnchor,
            wins: remote.wins,
            updatedAt: remote.updatedAt || 0
          });
          if (this.onRemoteApply) this.onRemoteApply(merged);
        }
        this.ready = true;
        return this.push();
      })
      .catch(() => {
        this.ready = false;
        this.setStatus('offline', '离线存档·请部署 login 云函数并建 player_save 集合');
        return false;
      });
  }
}

module.exports = { CloudSave };
