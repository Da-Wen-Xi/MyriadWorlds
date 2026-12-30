# 昆仑道友 · TODOLIST

> 更新于 2026-12-30 10:52（当前终端 `/Users/mac/Desktop/MyriadWorlds`）· 远端 `https://github.com/Da-Wen-Xi/MyriadWorlds.git` master
> 换终端后：clone 仓库 → 按下方「环境恢复」配好工具链 → 从「P3 · 战斗表现升级」继续。

## 当前基线（已验收）

| 项 | 状态 |
|---|---|
| 主包体积 | **3359.5 KB / 4096 KB**（3440120 B，`node tools/check_package_size.js`，安全阈值 3896 KB；美术资源零内置） |
| 预览编译 | **3.4 MB**（3,590,044 B），`cli preview` 无 80051 |
| 人物显示 | hero_050602 骨骼人物真机完整显示；**严格纯云加载**（`bundleHeroes=[]`，公网网关优先 `wx.downloadFile` → 云主路 `cloud://` 兜底 → `USER_DATA_PATH` 缓存），加载中显示 `HeroLoadStatus`，失败显示具体原因并自动重试一次 |
| 待机动作 | 125 通道持续无缝循环（`playTimes=0` + `playAnimation('idle', 0)`），敌我双角色均挂载成功、无 `socketNode` 报错；**斩妖剑诀拔剑动作已移除，所有动作统一锁定基础 POSE 无限循环** |
| 战斗界面 | **水墨仙侠 · 上下对峙**（2026-12-29 21:35 定版）：天空/远山/云雾/楼阁/土色地面、第 N 回合标题、红橙 HP + 蓝 MP + buff 图标、米色战报面板、2×3 技能格 + 圆形灵气池 |
| 首页与启动 | 首页覆盖层（青茅山脚历练地图，`/*WANJIE_HOME_SCREEN_V3*/`）；启动解耦 `/*HOME_BOOT_V5*/`（首页与骨骼先起、云存档 2.5s 超时兜底）；防误触热区仅「战斗」按钮 + 600ms 保护期 |
| PC 端 | 竖屏 540×960 `SHOW_ALL` 等比居中，窗口可缩放；鼠标左键由平台映射 Touch；首页 Enter/Space 进战斗、Esc 返回首页，战斗页 1/2/3/Q/R/N/A；`wx.onWindowStateChange` 重设分辨率、热区实时重算 |
| 自测 | `node tests/smoke_test.js` **8/8**；`node tests/battle_ui_test.js` **18/18**（含三技能特效与战斗反馈）；`node tests/hero_loader_test.js` **12/12**（含 Spine 3.8 分支）；`node tools/verify_cocos_align.js` **8/8**（需完整 Cocos 美术工程） |
| 云存储 | `heroes` 桶公开读（`public=true` + RLS `heroes_public_read`），两套三件套 HTTP 200；后台 `downloadFile 合法域名` 已保存 `https://myriadworlds-d1gnipk9f3da94280.api.tcloudbasegateway.com;` 并真机跑通；`cacheTag=v19` |
| 多角色加载 | **已完成 P0.1 + P3.2**：清单驱动 + 双角色独立资产 + LRU（4 目录 / 24MB）+ 旧 cacheTag 清理；敌我已分设 `pair={"enemy":"hero_0501","player":"wanjie_hero"}`：`hero_0501` 走引擎内置 `cc.sp` Spine 3.8.84 分支，`wanjie_hero` 保持 DragonBones 5.5 |
| 包体与分包 | 当前主包 3359.5 KB（余量 536.5 KB），**已规划三层拆分**（主包薄引导 + `engine`/`features` 普通分包 + 美术全云），见下方 P1.4；**建议在 P3.1 之前先落 P0.2 + P1.4**，避免战斗优化与特效代码再次推高主包 |

---

## P0 · 决定后续 83 套能否「导入即上云即用」

### [x] 1. 客户端加载器清单驱动（多角色切换）
- 已落地：`tools/hero_loader_runtime.js`（运行时源码生成器，ART 与游戏根共用）、`tools/patch_game_loader.js`（无 ART 终端可直接注入游戏根 `assets/main/index.js`）、`tests/hero_loader_test.js`（8/8，模拟 wx/Cocos 直接执行真实注入代码）。
- 能力：主包仅嵌入 `tools/hero_packs/manifest.json` + 云配置；`loadHeroAssets(heroId[, otherHeroId])` 按 `hero_id` 下载三件套到 `wx.env.USER_DATA_PATH/hero_assets/<hero_id>_<cacheTag>/`；每个英雄独立 `DragonBonesAsset`/`DragonBonesAtlasAsset`/`Texture2D` 与 `_uuid`；缓存索引 `index.json` 按 LRU（最多 4 英雄 / 24MB）淘汰并清理旧 `cacheTag`；敌我双角色默认取 `manifest.defaultHero`，运行时可用 `GameGlobal.wanjieHeroLoader.switchPair(enemy, player)` 切换并持久化到 `wanjie_hero_pair`。
- 验收：`tests/hero_loader_test.js` 9/9 通过（双 hero 独立显示、并行敌我加载、重复命中缓存、LRU 与旧 tag 清理、云端失败降级公网、`http://usr` 目录自动创建与 saveFile 失败回退、包体门控）。
- 21:05 修复模拟器 `readFileSync:fail no such file or directory http://usr/hero_assets/wanjie_hero_v5/ske.json`：微信真机 `USER_DATA_PATH` 是 `http://usr`，新加载器漏了 `mkdirSync` 建目录导致 `saveFile` 失败；已在 `hcLoad` 先 `mkdirSync(hcRoot(), true)` 与 `mkdirSync(dir, true)`，并改为从 `hcFetch` 返回的实际路径读取（saveFile 失败直接回退临时文件且不写缓存索引），测试桩同步改为真实 `http://usr` 严格目录语义。

### [ ] 2. Cocos 引擎裁剪（低风险、收益确定）
- 先备份 `MyriadWorlds_ART/settings/v2/packages/engine.json`。
- 关掉项目脚本未使用的模块：`spine-3.8`、`video`、`webview`、`tiled-map`、`particle-2d`、`rich-text`、`profiler`、`physics-2d`、`intersection-2d`、`audio`、`tween`；`gfx-webgl` 与 `gfx-webgl2` 二选一。
- 收益预估：`cocos-js` 2314.6 KB → 约 1.6~1.9 MB，连带移除 `spine-CC34fKUR.wasm` 200.4 KB + `spine.wasm-*.js` 22.2 KB，主包有望落到约 2.1 MB（**推算，须实测**）。
- 验收：重跑 Cocos 构建 → `node tools/patch_wechat_build_assets.js` → `node tools/import_cocos_to_game.js` → `node --check assets/main/index.js` → `cli preview` → 模拟器确认骨骼人物与动画仍正常；失败即回滚备份。

### [x] 3. 配置微信开发者工具 Skill（自动化预览验收）
- ✅ `~/.workbuddy/mcp.json` 已写入 `wechat-devtools`（`wechatide mcp --token=...`），首次授权弹窗已点「允许」。
- ✅ 验收通过：「检查开发者工具是否已登录，然后打开这个小程序并预览」→ 冷启动项目窗口后 `simulator_screenshot` 591×1280 确认敌我两个骨骼人物完整渲染；运行时缓存 `http://usr/hero_assets/wanjie_hero_v5/` 三件套 214955/4574/226427 与云端一致，无占位绘制、无 `readFileSync` 报错。
- 注：热 `simulator_refresh` 可能留下空白 2×2 截图，需 `close_project_window` + `open_project_window` 冷启动恢复画布。

---

## P1 · 包体与平台合规

### [ ] 4. 分包架构（2026-12-30 定规划，项目变大前先落底座）
- **官方限制（微信《分包加载》）**：主包 ≤ 4M；单个普通分包不限大小；单个独立分包 ≤ 4M；主包 + 所有分包总计 ≤ 30M。基础库 2.1.0+（微信 6.6.7+）支持 `subpackages` + `wx.loadSubpackage()`；`wx.preDownloadSubpackage()` 仅下载不执行（基础库 3.4.9+）；`parallelPreloadSubpackages` 支持并行预下载；老客户端由后台编译整包兼容，基础库 <2.1.0 用 `require` 触发入口。
- **红线**：微信禁止从远程服务器下载并执行 JS，`cocos-js/` 不可放云存储动态加载；合规路径是 `game.json` 配 `subpackages`，由微信官方 CDN 下发；**云存储只放美术资源**（83 套人物 + 348 组技能特效，永不进代码包/分包）。
- **三层拆分定版**：

| 层 | 内容 | 当前体积 | 目标 |
|---|---|---|---|
| 主包 | 薄启动器 `game.js`、首屏/加载提示、分包调度、`assets/main/index.js`、首页/战斗业务补丁、两张背景图、云配置与清单 | 3359.5 KB（含引擎） | 裁剪后 < 2.2 MB，分包后 ≤ 1.0 MB |
| 普通分包 `engine` | `cocos-js/`（2.56 MB）、`web-adapter.js`、`engine-adapter.js`、`first-screen.js`、`application.js` 及原 Cocos 入口 | ~2.56 MB | 在 P0.2 裁剪后再拆，启动由 `wx.loadSubpackage` 驱动 |
| 普通分包 `features`（按需） | P3 新增的战斗页面增强、技能特效控制器、第二角色切换 UI 等后续玩法代码 | 0 | 随 P3 增长，不占主包 |
| 云存储 `heroes` / `effects` | 83 套骨骼三件套 + 348 组技能特效 + 后续美术 | 32 MB+ | 主包与分包均零增长 |

- **实施顺序**：先 P0.2 引擎裁剪（低风险，预计主包 ~2.1 MB）→ 再改 `game.js` 为薄引导层（先 `wx.loadSubpackage({name:'engine'})` 再执行分包内原 Cocos 入口，分包内保持 `./web-adapter.js`、`./cocos-js/` 相对路径不变）→ 分包落地后把 `tools/import_cocos_to_game.js` 改为导入 `engine/` 目录，并让 `tools/check_package_size.js` 分别统计主包与分包（主包 ≤ 4M、总计 ≤ 30M）、`tools/verify_cocos_align.js` 同步路径校验。
- **风险与验收**：`game.js` 是 Cocos 混淆启动器（`RB_POLICY_1`），不可手改内部，只能整体平移入分包并保留相对路径；须实测 `engine` 分包内相对路径能否正确访问主包 `assets/`。每步改完跑 `cli preview` 无 80051、模拟器与真机骨骼加载/首页/战斗全通；微信 6.6.7 以下开发版/体验版无法打开分包（正式版不受影响），可选后台屏蔽基础库 < 2.1.0。

### [x] 5. 小程序后台配置 downloadFile 合法域名（2026-12-30 真机已跑通）
- 加入 `https://myriadworlds-d1gnipk9f3da94280.api.tcloudbasegateway.com;`（**必须带 `https://` 协议头，不带路径，多条用英文分号 `;` 分隔**；只填纯域名会报「该域名协议头非法」）。
- **必须填在「downloadFile 合法域名」栏**，不是 request / uploadFile；填完需管理员扫码确认保存，并回开发者工具重新点「预览」生成新码（复用旧码无效）。`urlCheck:false` 只对模拟器生效，真机严格校验。
- 真机两路实测结论（2026-12-30）：PG 模式桶 `heroes` 的 `cloud://` fileID 在真机 `wx.cloud.downloadFile` 报 `-403003 internal server error: empty download url`（模拟器兼容）；故客户端已改为**公网网关优先 `[1,0]`**，云主路仅兜底。网关三件套 HTTP 200、桶 `public=true`、`heroes_public_read` SELECT TO public 齐全、OPA 无自定义策略。
- 云函数兜底（免域名）暂不可用：微信 CLI 部署报 `ResourceNotFound.Namespace`，`tcb fn deploy` 报 CLI 自身 `error.relatedDocs is not iterable`；若后续开通云函数命名空间可启用 `cloudfunctions/getHeroAsset` 方案。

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
- [x] PC 端适配定版（2026-12-30）：`game.json` 竖屏 + `resizable` + `displayMode:desktop`；Cocos `540×960 SHOW_ALL` 等比居中；首页 Enter/Space 进战斗、Esc 返回首页、战斗页 1/2/3/Q/R/N/A；窗口缩放/全屏实时重算热区并重设分辨率（见 `.workbuddy/memory/MEMORY.md`）
- [ ] 在 PC 微信客户端「编译并预览 / 自动预览」实测窗口拖动、全屏与键鼠操作
- [ ] 每次改动后固定跑：`node tests/smoke_test.js`、`node tools/verify_cocos_align.js`、`node tools/check_package_size.js`

---

## P3 · 战斗表现升级（2026-12-30 用户定序，严格按 1 → 2 → 3 推进）

> 工程底座：项目会持续变大，建议在 P3.1 之前先落 P0.2（引擎裁剪）与 P1.4（分包架构），把主包余量腾出来；P3 三步本身仍严格按 1 → 2 → 3 推进，玩法内容代码放 `features` 分包或走云。
> 三步各自独立可回滚；每步完成后执行固定验收链：
> `node tools/rebuild_game_bundle.js` → `node --check assets/main/index.js` → `smoke_test 8/8` + `battle_ui_test` + `hero_loader_test 12/12` + `verify_cocos_align 8/8` → `check_package_size.js`（< 3896 KB）→ `cli preview`（无 80051）→ 模拟器 + 真机/PC 截图复核。

### [ ] 1. 优化战斗页面（反馈质感已落地，真机视觉复核待做）
- **进度（20:45）**：`tools/patch_battle_ui.js` 的 `FEEDBACK_V1` 增加独立 `BattleFeedback` 图层：开局/下一关金色回合光带 + 回合标题高亮（0.55s）、三技能 `onHit` 受击暖红全屏微闪与双环波纹（0.28s）、胜负战报上沿金/红光带 + 状态字高亮（0.85s），到期自动复原颜色并清屏、`startStage` 兜底 `clearFeedback`；布局坐标、数值、状态机与基础 POSE 均未改动。`tests/battle_ui_test.js` 增至 18/18。剩余项：模拟器/PC/真机截图复核与背景层级留白微调。
- **目标**：保留「水墨仙侠 · 上下对峙」与 540×960 对齐契约，提升战斗页的视觉层次、信息可读性与反馈质感；**不改数值、伤害结算与回合状态机**。
- **范围**：
  - 复核背景、敌我骨骼站位、血条/灵气池、战报面板、2×3 技能格的层级与留白，确保不遮挡人物与 `HeroLoadStatus`
  - 强化回合切换、受击、胜负的视觉反馈（高亮/飘字/战报动效），保持基础 POSE 约定不变
  - 复核首页 ↔ 战斗页切换过渡与 PC 缩放/全屏下的可读性
- **真源与改动点**：`js/config/layout.js`（`uiSkin`）、`tools/patch_battle_ui.js`、`tools/patch_home_screen.js`；Cocos 场景侧 `MyriadWorlds_ART` 同步对齐。
- **验收**：`battle_ui_test` 全绿（含 7 按钮坐标与布局真源一致），`verify_cocos_align 8/8`，主包 < 3896 KB，模拟器 + PC 端截图对比确认无错位、无遮挡。

### [x] 2. 加入第二个人物模型（2026-12-30 完成：hero_0501）
- **结果**：选定 `D004-古风仙侠角色立绘SPINE动画83套/hero_0501`（白发银蓝持剑男子，Spine 3.8.84 / 138 骨 / 79 插槽 / idle+pose），`spine-converter` 无损转 JSON（loss=0），`build_unrotated_atlas.py` 逐像素旋正 42 个 `rotate:true` 图块（79 区域全正立），已导入 LoongBones 作品 01（`D0gnU_Sa`）为骨架 `hero_0501_clean-ske` 并 `save_project`（实拍截图 `tools/hero_0501_loongbones_pose.png`）。
- **小程序接入**：`tools/hero_packs/hero_0501/` 三件套（`ske.json` 397.9KB / `tex.json` 7.4KB / `tex.png` 331.9KB）已上云 `heroes/hero_0501/` 并校验 HTTP 200；`manifest` 增 `engine:"spine"`、`display` 与 `pair:{"enemy":"hero_0501","player":"wanjie_hero"}`；`cacheTag` v16→v17。
- **为何走 `cc.sp` 而非龙骨导出**：LoongBones `export_project` 走浏览器下载，当前环境下载被静默拦截、未落盘；引擎 `cocos-js/cc.js` 已导出 `sp:a.eZ`（Spine 3.8 运行时 + `spine-CC34fKUR.wasm` 200.4KB 已在主包），故 `tools/hero_loader_runtime.js` 增 `engine==="spine"` 分支直接构造 `sp.SkeletonData` 并挂载 `sp.Skeleton`，与主链路共用公网下载、`USER_DATA_PATH` 缓存与 LRU，效果与龙骨一致、零重画、主包零美术。若后续 LoongBones 导出落盘，只需替换 `hero_0501/ske.json` 与 `tex.json` 并去掉 `engine` 字段即可切回 DragonBones。
- **验收**：`tests/hero_loader_test.js` 12/12（新增 Spine 分支加载与 `Skeleton` 挂载回归），8/8 + 16/16 + 8/8，主包 3347.5 KB，`cli preview` 3.4 MB 无 80051；待真机扫码复核敌我双角色站位与缩放（校准字段 `manifest.heroes.hero_0501.display`）。
- **后续规矩（2026-12-30 14:20 定版，17:00 加严）**：此后**每次导入建模都在 LoongBones 新建一个作品并重新命名**，且**一个作品只保留一个骨架**（连默认空骨架 `armature1`、实验骨架一并清除）；导入前后核对 `bind_editor` 的 `workId`/`tabId` 与云端 `contentUrl` 骨架列表，不得跨作品混写，不得留旧标签页保存覆盖。
- **独立作品重导（2026-12-30 14:42 完成，15:26 复校定版）**：新建作品 `10AgHRo2` 已命名为 `hero_0501_白发剑修`（`/api/work/list` 实证），导入 `hero_0501` 无损三件套生成骨架（138 骨 / 79 槽 / idle+pose）。按 Spine 原值修正 10 处约束（ik1=true/ik11=false，arm1=2/0，arm2=-2/0，bodyxy=-100/0，headxy=-100/0）并通过原图校对：`tools/verify_10AgHRo2_report.json` `constraint_diffs=0`，`tools/verify_10AgHRo2_display.png` 与基准图平均像素差 2.5/255，双手与原图一致。
- **MCP 链接自助获取（15:26 打通）**：`node tools/loongbones_get_mcp_link.js <workId> [outFile] [--keep-ms=900000]` 用无头 Chrome + 网页登录态一步完成「连接服务器 → 重新生成专属链接 → 校验绑定」，自动写入 `~/.workbuddy/mcp.json`；`tools/loongbones_mcp.py` 已从 mcp.json 动态读 URL。当前有效链接 `lbm_3fWk7…`，后续 82 套无需用户转发链接。

### [ ] 3. 加入技能特效（程序化第一版已完成，云特效层待接）
- **进度（16:12）**：`tools/patch_battle_ui.js` 的 `FX_V1` 已落地独立 `SkillFx` 图层，`onHit` 按 `sword`/`spirit`/`attack` 生成金剑气弧、青蓝光环、白银短弧，0.55s 自清、`startStage` 兜底清理；`tests/battle_ui_test.js` 17/17 覆盖三技能映射与生命周期，全程不动骨骼与 POSE。剩余项：把 348 组云特效按 `heroes` 同一套纯云链路接入并替换程序化兜底。
- **目标**：在保持骨骼「只保留基础 POSE」的前提下，为 3 个技能叠加独立特效层（伤害、飘字、busy、回合流程不动）。
- **资源**：`MyriadWorlds_ART` 已收录 348 组 `skill/`（来源 `spine特效/`，未入库）；先用程序化 Graphics/粒子做兜底表现，再按人物同一套纯云链路（公网网关 + `USER_DATA_PATH` 缓存 + `manifest` 登记）接入云特效；**特效不进主包**。
- **接入点**：`tools/patch_battle_ui.js` 的 `playAttack()` / `ACT_METHODS`，在 `onHit` 时机按技能 ID 触发并在回合结束清理，避免特效残留或叠加。
- **验收**：`tests/battle_ui_test.js` 增加「3 技能各自触发对应特效、结束后清理完毕」回归；模拟器 + 真机逐技能实测，特效不遮挡战报与按钮、不拖慢回合流转、主包 < 3896 KB。

---

## 换终端环境恢复

| 项 | 值 |
|---|---|
| 仓库 | `https://github.com/Da-Wen-Xi/MyriadWorlds.git`（分支 `master`） |
| 美术工程 | `MyriadWorlds_ART`（Cocos Creator 3.8.8，独立拷贝，**不在本仓库**） |
| AppID | `wx99070c6c0dac4801` |
| 云环境 | `myriadworlds-d1gnipk9f3da94280`（ap-shanghai，PG 实例 `postgres-kh0pxg4s`） |
| 存储桶 | `heroes`（public=true，RLS `heroes_public_read`），对象键 `heroes/<hero_id>/{ske.json,tex.json,tex.png}` |
| 云端配置 | `tools/hero_cloud_config.json`（`cacheTag` 当前 `v19`，`bundleHeroes=[]` 严格纯云；每次更新云端资源须递增并跑 `node tools/patch_game_loader.js`）。真机须在小程序后台 `downloadFile` 合法域名加入 `https://myriadworlds-d1gnipk9f3da94280.api.tcloudbasegateway.com;` |
| CLI 授权 | 安装 `@cloudbase/cli` 后运行 `tcb login --flow web`，管理员微信扫码 + 「跳过，以后设置」，再 `tcb env use myriadworlds-d1gnipk9f3da94280` |
| 未入库文件 | `.runtime-bridge/`（本机快照）、`cloudfunctions/login/node_modules/`、`tools/spine_import/` 中间 PNG/JSON、临时二维码与截图、`.bak` 备份 |
| 路径自适应 | 工具默认用同级 `../MyriadWorlds_ART`，也可设 `MYRIADWORLDS_ART=<绝对路径>`；Cocos 路径可用 `COCOS_CREATOR_APP` 覆盖。**无 ART 时只跑** `node tests/smoke_test.js && node tests/hero_loader_test.js && node tools/check_package_size.js` |

### 旧终端（`/Users/star`）缺失项记录（当前 `/Users/mac` 已具备 ART、Cocos Creator、CLI 登录态，无需重复补齐）
- `MyriadWorlds_ART` 与 Cocos Creator 3.8.8 未拷贝/安装 → P0.2 引擎裁剪、Cocos 重建、`verify_cocos_align.js` 均暂不可用。
- `@cloudbase/cli` 3.11.0 已安装、`tcb login --flow web` 成功、`tcb env use myriadworlds-d1gnipk9f3da94280` 已设默认环境，并已写入 `cloudbase` stdio MCP；但当前 CLI 登录账号与旧环境所属账号不同（`DescribeEnvs user not exist`），CLI 侧列环境/存储不可用，需环境级 API Key 才能 CLI 管理 → P1.6 83 套立绘上云需该 Key 或旧终端凭证。小程序端 `wx.cloud` 走 `DYNAMIC_CURRENT_ENV` 正常，公网三件套 HTTP 200。
- 龙骨 MCP：✅ 已写入 `~/.workbuddy/mcp.json`（用户 20:53 提供专属链接，握手通过、`loongbones-mcp` 94 工具可见）；需在连接器管理页右上角「自定义连接器」点「信任」后在当前会话生效。
- 微信开发者工具：✅ 已通过 `wechat-devtools` MCP 自动化验收（见 P0.3），不再依赖旧 CLI 服务端口。

## 今日提交说明

- 提交 `36512aa`：83 个文件、5288 行新增、3.91 MB 树体积；工作区干净。
- `.gitignore` 已排除本机运行时快照、依赖目录、可再生中间产物与临时截图，避免换终端 clone 拖慢。

## 续接说明（2026-12-30 20:30 更新）
- **作废**：02:51 写的「1003 骨架模式逐件驱动图片制作拔剑动作」计划已由用户 16:23 定版取代——**永久只保留原始基础 POSE，彻底不要拔剑/挥剑动作**；运行包中的 `sword_draw_45f` 已于 17:40 彻底移除，1002 `skill0` 的压缩实验也已删除。`tools/hero_packs/1003_skeleton_study.json` 仅作为骨架结构资料留存，不再据此制作攻击动画。
- **下一步顺序**：按 P3 路线推进 1「优化战斗页面」→ 3「云特效层接入」（P3.2 第二个人物已完成）；工程底座方面建议先在具备 Cocos Creator 3.8.8 与完整 `MyriadWorlds_ART` 的终端完成 P0.2 引擎裁剪 + P1.4 分包架构。
- **开发节奏**：只跑 `node tools/rebuild_game_bundle.js` + 全套回归作为验收门禁；除非用户明确要求，不弹预览二维码、不做真机验证；任务结束执行 `python3 tools/cleanup_tmp_screenshots.py`。
