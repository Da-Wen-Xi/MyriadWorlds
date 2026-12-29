# 万界长生 · 项目约定

- 名称：《万界长生》（2026-12-29 定名，取代交接文档中的暂定名《牛马西游》）。
- 目标平台：微信小游戏（手机 + PC/Mac 微信客户端），横屏 16:9，视觉统一黑底白字。
- 最终引擎：Cocos Creator 3.8；换装方案为原生节点父子挂点 + AnimationClip 关键帧 + SpriteFrame 替换（不用 Spine / DragonBones）。
- 当前 DEMO：因本机尚未安装 Cocos Creator 3.8，按用户选择先以微信小游戏原生 Canvas 工程跑通「战斗闭环 + 挂点换装」，配置与节点树均按 Cocos 3.8 规格设计，便于后续迁移。
- 铁律：所有角色/技能/敌人/关卡数值集中在 `js/config/battle_config.js`，逻辑不写死；节点名（尤其 HandSocket）为动画轨道路径，确定后不可重命名或移动。
- 微信 AppID：`wx99070c6c0dac4801`（不要用 `touristappid`，云开发不支持游客模式）。
- 后端：微信云开发（`wx.cloud`），`cloudfunctionRoot: "cloudfunctions/"`；`login` 云函数返回 openid，`player_save` 集合以 openid 为 `_id`、权限「仅创建者可读写」，本地 `wx.setStorageSync` 即时写 + 云端异步同步，env 使用 `wx.cloud.DYNAMIC_CURRENT_ENV`。
- 回归自测：`node tests/smoke_test.js`（6 项）。
