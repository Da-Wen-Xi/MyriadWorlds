# 昆仑道友

微信小游戏 · 水墨仙侠回合制 DEMO（竖屏 540×960，敌人在上、我方在下，适配手机与 PC/Mac 微信客户端）。

- **AppID**：`wx99070c6c0dac4801`
- **云环境**：`myriadworlds-d1gnipk9f3da94280`（CloudBase PG 模式，ap-shanghai）
- **远端仓库**：`https://github.com/Da-Wen-Xi/MyriadWorlds.git`（`master`）
- **项目状态**：P0/P1/P2 已验收；P3.2 第二个人物（`hero_0501` 走 Spine 3.8 分支）与 P3.3 程序化技能特效第一版已落地，下一步按 `TODO.md` 推进「P3.1 优化战斗页面 → P3.3 云特效接入」，底座侧先补 P0.2 引擎裁剪与 P1.4 分包

---

## 快速开始

1. 用微信开发者工具导入本目录 `/Users/mac/Desktop/MyriadWorlds`（`compileType: game`，AppID 见上）。
2. 点「编译」运行；点「预览」生成二维码，或直接打开 `tools/preview_qr.png` 扫码。
3. **PC 端预览**：开发者工具 → 设置 → 通用设置 → 勾选「启动 PC 端自动预览」→ 工具栏预览 → 自动预览 Tab → 编译并预览；也可在 PC 微信客户端打开开发版/体验版。
4. **真机首次运行**：若画面显示「downloadFile 合法域名未配置」，确认小程序后台 `downloadFile 合法域名` 已填 `https://myriadworlds-d1gnipk9f3da94280.api.tcloudbasegateway.com;`（必须带 `https://`，不带路径），然后**删除微信里旧的开发版小程序记录以清域名缓存**，再扫开发者工具新生成的预览码。基础库 / 客户端要求以微信开发者工具当前版本为准。

### 操作

| 场景 | 操作 |
|---|---|
| 首页（青茅山脚） | 点「战斗」按钮进入战斗；PC 可按 `Enter` / `Space` |
| 战斗页 | 点底部技能格；PC 热键：`1` 普攻、`2` 斩妖剑诀、`3` 灵光咒、`Q` 换装、`R` 重开、`N` 下一关、`A` 挂点开关 |
| 返回首页 | PC 按 `Esc` |
| 窗口缩放 | 拖动窗口或全屏后画面等比居中，热区与按钮保持对齐 |

---

## 当前实现

| 模块 | 说明 |
|---|---|
| 首页覆盖层 | 青茅山脚历练地图与六宫格导航，`tools/patch_home_screen.js`（`/*WANJIE_HOME_SCREEN_V3*/`）；全局兜底只认「战斗」按钮热区 + 600ms 启动保护期 `__homeReadyAt`，避免误跳战斗 |
| 战斗界面 | 水墨仙侠 · 上下对峙，天空/远山/云雾/楼阁/土色地面、回合标题、HP/MP/buff、战报面板、2×3 技能格 + 圆形灵气池；真源 `js/config/layout.js` 的 `uiSkin`，注入在 `tools/patch_battle_ui.js` |
| 骨骼人物 | DragonBones 5.5 三件套（`ske.json` / `tex.json` / `tex.png`），角色当前 `hero_050602`（`wanjie_hero`）；持续无缝待机循环（`playTimes=0`），**斩妖剑诀拔剑动作已移除，所有动作统一锁定基础 POSE 无限循环**；敌我骨骼挂载于 `RoleRoot`，武器挂 `HandSocket` 的 `Weapon` 插槽 |
| 纯云加载 | 严格 `bundleHeroes=[]`，主包零美术内置；公网网关 `wx.downloadFile` 优先、`cloud://` fileID 兜底，三件套串行下载并落盘到 `wx.env.USER_DATA_PATH/hero_assets/<hero_id>_<cacheTag>/`；本地缓存按 LRU（最多 4 英雄 / 24MB）管理，加载状态与失败原因显示在屏幕 `HeroLoadStatus` |
| 云存档 | `player_save` 云数据库 + 本地 `wanjie_changsheng_save_v1` 保底；启动解耦 `/*HOME_BOOT_V5*/`：首页与骨骼先起，云存档 2.5s 超时转离线，不阻断开局 |
| PC 适配 | `game.json` 竖屏 + `resizable:true` + `displayMode:desktop` + `desktopDeviceOrientation:portrait`；Cocos `540×960 SHOW_ALL` 等比居中；鼠标左键由平台映射 Touch；`wx.onWindowResize` / `wx.onWindowStateChange` 重设分辨率，热区实时重算 |

**验收基线（2026-12-30 20:45）**：主包 **3359.5 KB / 4096 KB**（安全阈值 3896 KB）；`cli preview` **3.4 MB** 无 80051；`smoke_test 8/8`、`battle_ui_test 18/18`、`hero_loader_test 12/12`、`verify_cocos_align 8/8`（需完整 Cocos 美术工程）。

---

## 目录结构

| 路径 | 职责 |
|---|---|
| `assets/main/index.js` | **Cocos 构建 + 补丁生成产物**，不要手改；由 `tools/rebuild_game_bundle.js` 从 `git HEAD` 基线干净重放生成 |
| `assets/resources/` | Cocos 配置资源与导入资产（`layout` / `battle_config` / `animations` / `equipment`） |
| `cocos-js/`、`src/`、`game.js`、`web-adapter.js` 等 | Cocos Creator 3.8.8 微信构建产物 |
| `assets/home_bg.jpg`、`assets/battle_bg.jpg` | 首页与战斗背景图（随主包） |
| `js/` | 原生 Canvas DEMO 逻辑与配置**真源**（`config/*`、`core/*`、`game/*`、`render/*`、`main.js`）；数值与布局由此同步到 Cocos |
| `tools/patch_game_loader.js` + `hero_loader_runtime.js` | 注入纯云骨骼加载器（清单驱动、双路下载、落盘、缓存、状态提示） |
| `tools/patch_battle_ui.js` | 注入战斗 UI 皮肤与动作契约（仅基础 POSE） |
| `tools/patch_home_screen.js` | 注入首页覆盖层、启动解耦与 PC 键鼠/窗口适配 |
| `tools/rebuild_game_bundle.js` | 一键重放上述三个补丁，含语法门控 |
| `tools/hero_cloud_pipeline.py` + `hero_cloud_config.json` + `hero_packs/manifest.json` | 角色打包上云、网关校验、清单刷新与主包体积门控 |
| `tools/check_package_size.js`、`verify_cocos_align.js`、`sync_to_cocos.js`、`import_cocos_to_game.js` | 包体门控、Cocos 对齐校验、配置同源同步、构建导入 |
| `tests/` | `smoke_test.js`、`battle_ui_test.js`、`hero_loader_test.js` |
| `MyriadWorlds_ART`（**同级目录，不在本仓库**） | Cocos Creator 3.8.8 美术工程，含 83 套 `hero/` 与 348 组 `skill/`，LoongBones 建模与构建来源 |
| `TODO.md` / `.workbuddy/memory/` | 待办路线与项目长期记忆、每日日志 |

---

## 构建与验收链

改动任何注入逻辑后，**必须**从 HEAD 干净重放，避免旧补丁块叠加：

```bash
cd /Users/mac/Desktop/MyriadWorlds
node tools/rebuild_game_bundle.js
node --check assets/main/index.js
node tests/smoke_test.js
node tests/battle_ui_test.js
node tests/hero_loader_test.js
node tools/check_package_size.js
node tools/verify_cocos_align.js          # 需同级 MyriadWorlds_ART
/Applications/wechatwebdevtools.app/Contents/MacOS/cli preview \
  --project /Users/mac/Desktop/MyriadWorlds \
  --qr-format image --qr-output tools/preview_qr.png --info-output tools/preview_info.json
```

变更 Cocos 场景或数值真源时，另按 `tools/sync_to_cocos.js` / `tools/import_cocos_to_game.js` 同步并跑 `verify_cocos_align.js`。

---

## 云资源链路

- 桶：`heroes`（`public=true`，RLS 策略 `heroes_public_read` 对 `public` 开放 SELECT）
- 对象键：`heroes/<hero_id>/{ske.json,tex.json,tex.png}`
- 公网网关（客户端首选）：`https://myriadworlds-d1gnipk9f3da94280.api.tcloudbasegateway.com/v1/storages/object/heroes/heroes/<hero_id>/`
- 云 fileID（兜底）：`cloud://myriadworlds-d1gnipk9f3da94280.heroes/heroes/<hero_id>/`
- 后台 `downloadFile 合法域名`：`https://myriadworlds-d1gnipk9f3da94280.api.tcloudbasegateway.com;`
- 更新云端资源后递增 `tools/hero_cloud_config.json` 的 `cacheTag`，再执行 `node tools/patch_game_loader.js` 重注入。

**新角色上云标准流程**（不重画，按原图像素级旋正重排）：

```bash
python3 tools/spine_import/build_unrotated_atlas.py
python3 tools/build_dragonbones_hero_assets.py
python3 tools/enhance_idle_loop.py
python3 tools/hero_cloud_pipeline.py pack <ske.json> <atlas> <png> <hero_id>
python3 tools/hero_cloud_pipeline.py upload <hero_id>
```

`tools/hero_cloud_pipeline.py upload` 会自动做 `tcb` 直传、公网 HTTP 200/字节校验、`manifest.json` 刷新与主包体积门控。当前推定单角色约 396.7 KB，83 套约 32 MB，全部在云上，主包零增长。

---

## 包体与分包架构

项目会持续变大（第二人物、技能特效、更多玩法），按**三层结构**控制体积，避免反复撞 4MB 上限：

| 层 | 内容 | 规则 |
|---|---|---|
| 主包 | 薄启动器、首屏/加载提示、分包调度、首页与战斗业务脚本、两张背景图、云配置与清单 | ≤ 4 MB（本项目安全阈值 3896 KB）；裁剪 + 分包后目标 ≤ 1.0 MB |
| 普通分包 `engine` | `cocos-js/`、`web-adapter.js` 等 Cocos 引擎运行文件 | 单个普通分包不限大小，由 `wx.loadSubpackage({name:'engine'})` 按需加载；总包（主包+所有分包）≤ 30 MB |
| 普通分包 `features` | 后续新增的战斗增强、技能特效控制器、角色切换 UI 等玩法代码 | 随 P3 增长，不占主包 |
| 云存储 `heroes` / `effects` | 83 套骨骼人物三件套、348 组技能特效、后续所有美术 | 主包与分包均零增长，可随时热更新 |

微信官方限制（见 `TODO.md` P1.4）：主包 ≤ 4M、单个普通分包不限、独立分包 ≤ 4M、总计 ≤ 30M；`wx.loadSubpackage` 需基础库 2.1.0+，`wx.preDownloadSubpackage` 仅预下载不执行（3.4.9+）。**微信禁止远程下载执行 JS**，所以 `cocos-js/` 只能进分包、不能放云存储；云存储只放美术。当前尚未完成分包改造，主包 3359.5 KB；推荐顺序是先做 P0.2 引擎裁剪（预计降到 ~2.1 MB），再把 `game.js` 改为薄引导层并迁移引擎到 `engine` 分包，同步更新 `tools/import_cocos_to_game.js` 与 `tools/check_package_size.js`。

---

## 关键约定与排错铁律

1. **补丁语法**：`assets/main/index.js` 内 `o.xxx=function(){...},o.yyy=...` 是逗号表达式且末尾 `return t` 返回类；注入多方法必须以 `},` 分隔，用 `};` 会黑屏且无日志。
2. **节点名用字面量**：压缩后 `System.register` 模块里的短变量名（如 `s`）在不同模块绑定不同对象；判定 `RoleRoot` / `HandSocket` 必须用字面量，挂载骨骼后强制 `root.active=true`。
3. **严禁提示写进恒 null 字段**：`BattleWorld` 的 `this.subTitle` 从未赋值，加载与失败提示统一写屏幕可见的 `HeroLoadStatus`。
4. **PG 桶无传统 `cloud://` fileID**：真机 `wx.cloud.downloadFile` 报 `-403003 empty download url`（模拟器兼容掩盖差异），因此客户端公网网关优先；后台「云开发免配域名」只适用传统模式。
5. **域名格式与客户端缓存**：合法域名必须带 `https://` 协议头（纯域名报「该域名协议头非法」）；后台保存后真机仍报「合法域名未配置」时，删掉小程序开发版记录清缓存并重新预览出码，勿复用旧码。
6. **PC 输入去重**：平台已把鼠标左键映射为 Touch，禁止再重复绑定 `wx.onMouseDown/Up` 左键，否则一次点击执行两次；首页坐标热区必须在每次回调里实时 `wx.getWindowInfo()` 重算，不可构建时缓存缩放值。
7. **主包红线与分包**：美术与特效一律上云，主包安全阈值 3896 KB；微信禁止远程下载执行 JS，`cocos-js/` 不可放云存储动态加载，只能经 `game.json` 的 `subpackages` 由微信官方 CDN 下发；分包改造后 `tools/check_package_size.js` 须分别校验主包（≤ 4M）与总包（≤ 30M）。

---

## 后续路线

详见 [`TODO.md`](./TODO.md) 的 **P3 · 战斗表现升级**（按序推进）：

1. 优化战斗页面
2. 加入第二个人物模型（敌我不同角色，独立上云）
3. 加入技能特效（独立特效层，不破坏基础 POSE 约定）

换终端恢复所需的环境、凭证与本机路径均在 `TODO.md`「换终端环境恢复」与 `.workbuddy/memory/MEMORY.md` 中记录。
