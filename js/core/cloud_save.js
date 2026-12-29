// 微信云开发存档层：本地 wx.setStorageSync 即时写入 + 云端 player_save 集合按 _openid 同步
// 集合权限设为「仅创建者可读写」，由微信数据库保证按用户隔离，无需云函数取 openid。
// 云开发未开通 / 集合未建时保持本地存档可用，状态显示在顶栏，不静默假装已上云。

const local = require('./save.js');
const defaultConfig = require('../config/cloud_config.js');

class CloudSave {
  constructor(cfg) {
    this.cfg = Object.assign({}, defaultConfig, cfg || {});
    this.status = 'local';
    this.statusText = '本地存档';
    this.listeners = [];
    this.onRemoteApply = null;
    this.db = null;
    this.remoteDocId = null;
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
    if (!this.ready || !this.db) return Promise.resolve(false);
    const data = Object.assign({}, local.load(), { updatedAt: Date.now() });
    const col = this.db.collection(this.cfg.collection);
    const task = this.remoteDocId
      ? col.doc(this.remoteDocId).update({ data })
      : col.add({ data }).then(res => {
          this.remoteDocId = res && res._id ? res._id : null;
        });
    return task.then(() => {
      this.setStatus('cloud', '云同步正常');
      return true;
    }).catch(() => {
      this.setStatus('offline', '离线存档·云端写入失败，请检查集合权限');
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

    // 「仅创建者可读写」下 where({}) 只返回当前用户自己的文档
    return this.db.collection(this.cfg.collection)
      .where({}).orderBy('updatedAt', 'desc').limit(1).get()
      .then(res => {
        const list = res && res.list ? res.list : [];
        const remote = list.length ? list[0] : null;
        this.remoteDocId = remote ? remote._id : null;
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
        this.setStatus('offline', '离线存档·请建 player_save 集合并设仅创建者可读写');
        return false;
      });
  }
}

module.exports = { CloudSave };
