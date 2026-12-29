// 微信云开发配置
// env 使用 DYNAMIC_CURRENT_ENV（动态当前环境），无需手写环境 ID；
// 若账号下有多个云开发环境，把 env 改为指定环境 ID 即可。
const hasWxCloud = typeof wx !== 'undefined' && wx && !!wx.cloud;

module.exports = {
  enabled: true,
  env: hasWxCloud ? wx.cloud.DYNAMIC_CURRENT_ENV : '',
  collection: 'player_save',
  syncDebounceMs: 300,
  // 集合权限设为「仅创建者可读写」，微信按 _openid 天然隔离，无需云函数取 openid
  // cloudfunctions/login 保留备用，供后续服务端逻辑使用
};
