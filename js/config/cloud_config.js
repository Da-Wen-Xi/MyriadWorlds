// 微信云开发配置
// env 使用 DYNAMIC_CURRENT_ENV（动态当前环境），无需手写环境 ID；
// 若账号下有多个云开发环境，把 env 改为指定环境 ID 即可。
const hasWxCloud = typeof wx !== 'undefined' && wx && !!wx.cloud;

module.exports = {
  enabled: true,
  env: hasWxCloud ? wx.cloud.DYNAMIC_CURRENT_ENV : '',
  collection: 'player_save',
  loginFunction: 'login',
  syncDebounceMs: 300,
  // openid 即文档 _id；集合权限设为「仅创建者可读写」，天然按用户隔离
  docIdFromOpenId: function (openid) { return openid; }
};
