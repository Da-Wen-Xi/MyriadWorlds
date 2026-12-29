# 万界长生 · TODOLIST

> 更新于 2026-12-29 · 对应提交 `36512aa`（master 已推送至 `https://github.com/Da-Wen-Xi/MyriadWorlds.git`）
> 换终端后：clone 仓库 → 按下方「环境恢复」配好工具链 → 从 P0 继续。

## 当前基线（已验收）

| 项 | 状态 |
|---|---|
| 主包体积 | 3037.6 KB / 4096 KB（`node tools/check_package_size.js`） |
| 预览编译 | 3.1 MB，`cli preview` 无 80051 |
| 人物显示 | hero_050602 骨骼人物完整显示，`[DB-CLOUD] 214759 74 2288 2336` |
| 待机动作 | 125 通道持续无缝循环（`playTimes=0` + `playAnimation('idle', 0)`，引擎态 `isPlaying=true` 跨 2.67s 周期回绕），两个角色均挂载成功、无 `socketNode` 报错 |
| 自测 | `node tests/smoke_test.js` 8/8；`node tools/verify_cocos_align.js` 8/8 |
| 云存储 | `heroes` 桶公开读，三件套 HTTP 200，客户端双路下载 + 本地缓存 |

---

## P0 · 决定后续 83 套能否「导入即上云即用」

### [ ] 1. 客户端加载器清单驱动（多角色切换）
- 现状：`tools/patch_wechat_build_assets.js` 内注入的加载器硬编码 `HERO="wanjie_hero"`。
- 目标：改为读取 `tools/hero_packs/manifest.json`（或云端 manifest），按传入 `hero_id` 下载三件套，缓存到 `wx.env.USER_DATA_PATH/hero_assets/<hero_id>_<cacheTag>/`，加本地缓存 LRU 与清理策略。
- 验收：切换两个不同 `hero_id` 均能独立显示，重复加载命中本地缓存，主包体积不增长。

### [ ] 2. Cocos 引擎裁剪（低风险、收益确定）
- 先备份 `MyriadWorlds_ART/settings/v2/packages/engine.json`。
- 关掉项目脚本未使用的模块：`spine-3.8`、`video`、`webview`、`tiled-map`、`particle-2d`、`rich-text`、`profiler`、`physics-2d`、`intersection-2d`、`audio`、`tween`；`gfx-webgl` 与 `gfx-webgl2` 二选一。
- 收益预估：`cocos-js` 2314.6 KB → 约 1.6~1.9 MB，连带移除 `spine-CC34fKUR.wasm` 200.4 KB + `spine.wasm-*.js` 22.2 KB，主包有望落到约 2.1 MB（**推算，须实测**）。
- 验收：重跑 Cocos 构建 → `node tools/patch_wechat_build_assets.js` → `node tools/import_cocos_to_game.js` → `node --check assets/main/index.js` → `cli preview` → 模拟器确认骨骼人物与动画仍正常；失败即回滚备份。

### [ ] 3. 配置微信开发者工具 Skill（自动化预览验收）
- 在微信开发者工具菜单导出 Skill 导入 Agent，或运行 `wechatide` 取得 Skill 路径；首次授权弹窗点「允许」。
- 验收语：「检查开发者工具是否已登录，然后打开这个小程序并预览」。
- 临时替代：`/Applications/wechatwebdevtools.app/Contents/MacOS/cli open --project /Users/mac/Desktop/MyriadWorlds`（注意 `preview` 的 `--qr-output` / `--info-output` 必须在工程目录内，放 `/tmp` 会报 code 17）。

---

## P1 · 包体与平台合规

### [ ] 4. 依赖分包（仅在引擎裁剪后仍需要时做）
- **红线**：微信小游戏禁止从远程服务器下载并执行 JS 脚本；`cocos-js/` 不可通过云存储动态加载。合规做法是 `game.json` 配 `subpackages` + `wx.loadSubpackage()`，由微信官方 CDN 下发；云存储只放美术资源。
- 目标：把 `cocos-js/` 2.56 MB 挪入分包，主包仅留启动器与逻辑；总包仍远低于 20 MB 上限。

### [ ] 5. 小程序后台配置 downloadFile 合法域名
- 加入 `myriadworlds-d1gnipk9f3da94280.api.tcloudbasegateway.com`（云端资源降级链路用；主路 `wx.cloud.downloadFile` 免配置）。

### [ ] 6. 83 套立绘批量上云
- 原始素材：桌面 `D004-古风仙侠角色立绘SPINE动画83套`（**不在此仓库内，换终端需另行拷贝**）。
- 标准流程：
  1. `tools/spine_import/build_unrotated_atlas.py` —— 按原图像素级旋正重排（不重画、不手工补偿）
  2. `tools/build_dragonbones_hero_assets.py` —— 合 DragonBones 三件套
  3. `tools/enhance_idle_loop.py` —— 增强持续待机动作
  4. `python3 tools/hero_cloud_pipeline.py pack <ske.json> <atlas> <png> <hero_id>`
  5. `python3 tools/hero_cloud_pipeline.py upload <hero_id>` / `upload-all`（tcb 直传 + 公网 200 校验 + manifest 刷新 + 主包门控）
- 推定体积：单角色约 396.7 KB，83 套约 32 MB，全部在 `heroes` 桶，主包零增长。

---

## P2 · 玩法与回归

- [ ] 战斗闭环与挂点换装（`HandSocket` + `youshou2`）在真机预览下复核
- [ ] QA 键盘 / 触摸双路输入与去重在真机复核（PC 端与移动端）
- [ ] 每次改动后固定跑：`node tests/smoke_test.js`、`node tools/verify_cocos_align.js`、`node tools/check_package_size.js`

---

## 换终端环境恢复

| 项 | 值 |
|---|---|
| 仓库 | `https://github.com/Da-Wen-Xi/MyriadWorlds.git`（分支 `master`） |
| 美术工程 | `MyriadWorlds_ART`（Cocos Creator 3.8.8，独立拷贝，**不在本仓库**） |
| AppID | `wx99070c6c0dac4801` |
| 云环境 | `myriadworlds-d1gnipk9f3da94280`（ap-shanghai，PG 实例 `postgres-kh0pxg4s`） |
| 存储桶 | `heroes`（public=true，RLS `heroes_public_read`），对象键 `heroes/<hero_id>/{ske.json,tex.json,tex.png}` |
| 云端配置 | `tools/hero_cloud_config.json`（`cacheTag` 当前 `v5`，每次更新云端资源须递增） |
| CLI 授权 | 安装 `@cloudbase/cli` 后运行 `tcb login --flow web`，管理员微信扫码 + 「跳过，以后设置」，再 `tcb env use myriadworlds-d1gnipk9f3da94280` |
| 未入库文件 | `.runtime-bridge/`（本机快照）、`cloudfunctions/login/node_modules/`、`tools/spine_import/` 中间 PNG/JSON、临时二维码与截图、`.bak` 备份 |

## 今日提交说明

- 提交 `36512aa`：83 个文件、5288 行新增、3.91 MB 树体积；工作区干净。
- `.gitignore` 已排除本机运行时快照、依赖目录、可再生中间产物与临时截图，避免换终端 clone 拖慢。
