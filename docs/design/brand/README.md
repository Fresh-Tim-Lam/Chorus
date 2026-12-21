# docs/design/brand/ — 品牌与视觉设计（设计小组）

> **用途**：Chorus 的品牌、图标、视觉语言、桌面壳品牌资产的**唯一设计源**；由设计小组产出，用户选择，Lead 只做协调与验收。
> **目标读者**：用户、设计小组、Lead、桌面壳实现者。
> **关联**：[`../../design/0010-mvp-shell-and-resident-workspace.md`](../0010-mvp-shell-and-resident-workspace.md) §6（品牌硬性验收）、[`../../design/0011-icon-concepts.md`](../0011-icon-concepts.md)（**已撤回的 Lead 临时草图**，仅作反例/边界说明）、[`../../conventions/lexicon.md`](../../conventions/lexicon.md)。

## 当前产出（2026-11-19）

| 文件 | 内容 | 状态 |
|---|---|---|
| [`brief.md`](brief.md) | 品牌叙事、DSH 五维差异、5 个方向、色板/几何/图标约束、生图提示词 brief、用户选择问题 | 设计小组草案（待用户选） |
| [`concepts/shortlist.md`](concepts/shortlist.md) | D3 概念 4 选 1 + 设计小组推荐 + 3 个用户问题 | 待用户选 |
| [`concepts/concepts.md`](concepts/concepts.md) | 每个方向的几何、色值、16px 处理、风险与生图提示词 | 概念阶段 |
| [`concepts/boards/overview-board.png`](concepts/boards/overview-board.png) | 4 个方向总览板（自绘矢量，不是 AI 成品） | 概念阶段 |
| [`final/01-refrain-c/`](final/01-refrain-c/) | 用户选定的 **01-v1** 矢量精修（v1.4 两端真半圆）、16px 光学版、`.ico`/`.png` 全尺寸 | **资产层完成（design-lead r5 approve）；用户 L6 待 S1 实机** |
| [`frontend-system.md`](frontend-system.md) | **前端设计体系 v0.6**：token/控件工厂/布局系统/Decisions 交互/Files 工作台/Sessions/7 nav Shell/多工作区/迁移策略 | P0 草案 v0.6（2026-11-19，task-80 Shell） |
| [`frontend-inventory.md`](frontend-inventory.md) | **控件/布局清单 v0.6**：ID、层级、优先级、变体/状态、工厂 API、DOM/testid、验收、迁移映射；含 Shell/多工作区 UI-21.. | P0 草案 v0.6（task-80 追加） |
| [`frontend-files.md`](frontend-files.md) | **Files（task-68）**：IDE 式只读文件树 + Viewer 基线；位置/布局扩展/树交互/viewer/API 契约/图标/UI-10..12/待决策 | P0 设计草案 v0.1（task-75 布局重做中，见下条） |
| [`frontend-files-layout-options.md`](frontend-files-layout-options.md) | **Files 布局重做选项（task-75）**：A VS Code 式 / B 文档工作台 / C 最小改动；树/文本导航、layout v1、UI-13..、5 个待拍板问题 | 方案草案 2026-11-19（**待用户拍板**） |
| [`frontend-sessions.md`](frontend-sessions.md) | **Sessions（task-77）**：Command→Sessions（6 nav）、混合会话流/五状态/context/composer/Advanced、UI-17..、待拍板 | P0 设计草案 2026-11-19（待 Lead/dev） |
| [`frontend-shell-vscode.md`](frontend-shell-vscode.md) | **历史 7 nav Shell（task-80）**：Files 顶级/多工作区/UI-21..；**task-106 已取代，仅历史参考** | 已被取代（2026-11-19） |
| [`frontend-minimal-shell.md`](frontend-minimal-shell.md) | **最小前端壳 v0.4（历史，task-106/115/121/123）**：布局/内容/旧 v0.4 参考；**控件状态机已被 `frontend-main-state.md` v0.6/v1.0 取代** | 历史布局参考（2026-11-20） |
| [`frontend-main-state.md`](frontend-main-state.md) | **主页面状态机 v0.11（task-177，当前权威草案）**：v0.9 Activity/Sidebar + v0.10 顶部展缩/Tooltip 保留；新增 Activity `拍板` + `decision` PageType/DecisionPage；Activity 只切左栏、列表点击触发、singleton DecisionPage 多 D tabs；取消 `surface=decisions` | v0.11 草案 2026-11-21（待用户拍板 DecisionPage tabs/位置；UI-63..65） |
| [`frontend-layout-unified-v11.md`](frontend-layout-unified-v11.md) | **统一修正版布局 v0.11（task-177）**：IA/状态机总览（v0.8 singleton + v0.9 Activity 左栏 + v0.10 顶部展缩/Tooltip + 拍板 Activity/DecisionPage）；明确 dockview v2 左右栏拖拽仅样例、未进产品 | 设计草案 2026-11-21（待拍板/未实现） |
| [`decisions-board-mvp.md`](decisions-board-mvp.md) | **拍板看板 MVP（task-176/179/180）**：22 pending 列表/详情、A/B/C + 自由填写同一 radio group、单提交、action 映射、事实源边界、API 对齐、键盘/aria、空/错误态；v0.11 为 DecisionPage 内容 | 设计草案 2026-11-21（待拍板/未实现） |
| [`decisions-page-ui-fix.md`](decisions-page-ui-fix.md) | **DecisionPage UI 修复审计（task-180/189）**：6 条用户批注根因（textarea/radio/重复 options/freeform 单选组/工作区筛选/freeform 与 textarea 一体化）；token/类/函数级修法；before/after 截图；未 resolve | 审计 2026-11-21（待 dev 实现） |
| [`decisions-workspace-strip.md`](decisions-workspace-strip.md) | **跨工作区拍板横向条（task-184/185）**：所有工作区名字 + 真实 pending 计数；点选筛该区、全部合并；在线拍/离线可看不可拍；不换行横向滚动/10px 品牌滚动条；键盘/aria；两轴正交；不伪造 | 设计草案 2026-11-21（待拍板/未实现；瀑布待确认） |
| [`scrollbar-and-wheel-policy.md`](scrollbar-and-wheel-policy.md) | **全局滚轮/滚动条规范（task-187）**：滚动区域审计；横向 deltaY→scrollLeft/无溢出/边界不劫持；纵向 overscroll contain；10px token/FF+WebKit/禁原生；chorus-lab 澄清 | 规范草案 2026-11-21（待 dev 实现） |
| [`sidebar-toggle-and-evidence-link-fix.md`](sidebar-toggle-and-evidence-link-fix.md) | **Activity 展缩 + 证据链接（task-191）**：顶部 36px toggle/DOM/aria/窄窗 forced/Activity 保持折叠；DecisionPage 证据复用 `.agent-file-list/.agent-file-link` + 文件图标/截断/tooltip | 设计审计 2026-11-21（待 dev 实现；批注 open） |
| [`activity-expand-and-hover-fix.md`](activity-expand-and-hover-fix.md) | **Activity 点击展开 + hover（task-193）**：collapsed 点 Activity 自动展开+owner；expanded 只切；窄窗 forced 不展开；hover/focus/selected/disabled/badge 状态 token；PRI-14 | 设计审计 2026-11-22（待 dev 实现；批注 open） |
| [`toc-sticky-and-freeform-inline-fix.md`](toc-sticky-and-freeform-inline-fix.md) | **FilePage TOC + 自由填写（task-197）**：TOC sticky rail/折叠/窄窗/aria；freeform textarea 常驻、输入即选中、A/B/C 保留草稿 | 设计审计 2026-11-22（待 dev 实现；批注 open） |
| [`preview-source-split-placement.md`](preview-source-split-placement.md) | **FilePage 源码/预览/分栏（task-234）**：顶部 reader toolbar 三控件；删除底部源码 details；窄窗/TOC/键盘/tooltip | 设计审计 2026-11-23（待 dev 实现；批注 open） |
| [`split-content-correspondence.md`](split-content-correspondence.md) | **分栏内容对应（task-236）**：顶部行+块内比例的预览↔源码同步；回声抑制/精确锚点/懒物化/S1a 边界 | 设计审计 2026-11-23（待 dev 实现；用户已通过分栏布局） |
| [`toc-dropdown-and-split-wrap.md`](toc-dropdown-and-split-wrap.md) | **TOC 顶栏下拉 + Split 源码左/预览右 + 换行（task-238）**：TOC 不占横向；pane 顺序；长行折行/代码表格公式例外 | 设计审计 2026-11-23（待 dev 实现；批注 open） |
| [`decision-edit-and-evidence-locate.md`](decision-edit-and-evidence-locate.md) | **pending 拍板编辑 + 证据打开定位（task-246）**：可编辑字段/revision 审计/resolved 只读；path+line/block 定位/安全校验/无 anchor/citation 兼容 | 设计审计 2026-11-23（待 dev 实现；批注 open） |
| [`team-collaboration-owner-analysis.md`](team-collaboration-owner-analysis.md) | **协作 / 组织架构 Owner 辩证分析（task-137）**：逐条评价 Lead owner 模型；是否有专人；owner 上下文治理 / 交接 / 冲突升级；条件同意与替代方案 | 治理草案 2026-11-23（待用户 / Lead 拍板） |
| [`design-source-read-protocol.md`](design-source-read-protocol.md) | **设计源阅读与交接协议 v1.0（task-163）**：Lead 必给原始源路径 / URL；design-lead 必写 read evidence；歧义原文转发；事实 / 推断 / 待拍板三分；缺源可退回；AGENTS 指针建议 | 协议草案 2026-11-23（待用户拍板；不改 AGENTS） |
| [`frontend-tooltip-hover-v1.md`](frontend-tooltip-hover-v1.md) | **UI Chrome v1.0（task-159，confirmed）**：PRI-14 唯一 tooltip；原生 `title=` 存量审计；hover 允许/禁止清单；Activity/tab/truncated/icon 迁移 | v1.0 已确认 2026-11-21 |
| [`intent-contract-ia-v08.md`](intent-contract-ia-v08.md) | **Intent Contract v1.1（task-147，confirmed）**：A1–A7 继承；主区双页、每种 PageType 唯一、Dual 双类型、File tabs、Agent 原地更新；B1–B5 为必然结果；user quote“双页可存在，Agent 类型最多一个”；hash 见 §12 | 已确认 2026-11-21（Page 规则） |
| [`intent-contract-ia-v07.md`](intent-contract-ia-v07.md) | **Intent Contract v1.0（task-144/145，confirmed）**：主区 Contract、单 Agent、文件树 context、A1–A7；作为 v1.1 的 confirmed 基线 | 已确认 2026-11-20（历史基线） |
| [`intent-alignment.md`](intent-alignment.md) | **Intent Alignment Protocol v1.4（task-135/136/139/141/152）**：Intent Contract/HTML 规则；**§6.7 原型行为一致性：手写 HTML 只做视觉/布局，行为必须在真实 app/同一 state 回放；README 必须列差异**；Intent Confirm 业务归 product-architect | 协议规范 2026-11-21（规划） |
| [`../../../artifacts/design/layout-unified-v11/index.html`](../../../artifacts/design/layout-unified-v11/index.html) | **统一布局 v0.11 可点击原型（task-177）**：Activity 6 项/顶端展缩、拍板左栏、DecisionPage 多 tabs、Single/Dual；dockview v2 仅链接样例；**FAKE DATA** | 设计原型 2026-11-21（非产品代码） |
| [`../../../artifacts/design/decisions-board-mvp/index.html`](../../../artifacts/design/decisions-board-mvp/index.html) | **拍板看板 MVP 原型（task-176）**：22 pending/13 阻塞、列表+详情、确认对话框、空态；**FAKE DATA** | 设计原型 2026-11-21（非产品代码） |
| [`../../../artifacts/design/main-state-v10/index.html`](../../../artifacts/design/main-state-v10/index.html) | **MainState v0.10 可点击原型（task-159）**：Activity bar 左栏展缩、PRI-14 tooltip、无原生 title、折叠后 Activity/Contract/窄窗；**FAKE DATA** | 设计原型 2026-11-21（非产品代码） |
| [`../../../artifacts/design/main-state-v09/index.html`](../../../artifacts/design/main-state-v09/index.html) | **MainState v0.9 历史原型（task-152）**：IC 专属契约列表/空态、Activity/Sidebar ownership、Contract 同步/返回、无 pane toggle | 历史原型 2026-11-21 |
| [`../../../artifacts/design/main-state-v08/index.html`](../../../artifacts/design/main-state-v08/index.html) | **MainState v0.8 历史原型（task-147/149）**：singleton PageType、Dual 双类型、FilePage tabs、Agent in-place、数据/模型空态 | 历史原型 2026-11-21 |
| [`../../../artifacts/design/main-state-v07/index.html`](../../../artifacts/design/main-state-v07/index.html) | **MainState v0.7 历史原型（task-144）**：Contract 全主区、单 Agent 详情 tabs、文件树跟随 | 历史原型 2026-11-20 |
| [`../../../artifacts/design/main-state-v06/index.html`](../../../artifacts/design/main-state-v06/index.html) | **MainState v0.6 历史原型（task-135/136/139/141，UI-45）**：Intent Confirm MVP 抽屉/徽标等；已被 v0.7 IA 原型取代 | 历史原型 2026-11-20 |
| [`frontend-annotation-triage.md`](frontend-annotation-triage.md) | **批注 Triage（task-82）**：来源/角色/字段/verdict/状态回写；当前 3 open + 1 deleted 归口；Lead 只路由不判 UI | 流程规范 2026-11-19（生效） |
| [`frontend-visual-handoff.md`](frontend-visual-handoff.md) | **视觉交付清单 v0.2（task-61）**：图标/空态插画/决策卡状态/布局 chrome、命名目录与验收；**task-68 追加 P0-E Files 图标（§3.6）** | P0 清单 v0.2 + P0-E 增量（2026-11-19） |
| [`frontend-visual-review.md`](frontend-visual-review.md) | **视觉资产评审 v0.2（task-66）**：对 92 个交付文件独立核验，verdict=request-changes；必改 M1–M5、可选 O1–O7、v0.3 要求与证据 | 评审记录 2026-11-19（v0.3 已复审通过，见下条） |
| [`frontend-visual-review-v03.md`](frontend-visual-review-v03.md) | **视觉资产复审 v0.3（task-67）**：M1–M5 + O1/O2 复核、v0.2 保留核验、机器校验；verdict=approve；三类集成边界；C1 非阻塞文字订正 | 复审记录 2026-11-19（approve；待 visual 收口 C1/C2） |
| [`frontend-visual-review-files-icons.md`](frontend-visual-review-files-icons.md) | **P0-E Files 图标评审（task-73）**：8 图标/44 主源/58 光学、旧 36 未变核验、16px 预览；verdict=approve；dev 可补 `ui/icons.js` 8 项；C1/C2 文档订正 | 评审记录 2026-11-19（approve；待 visual 收口 C1/C2） |
| [`project-board-design.md`](project-board-design.md) | **项目看板前端设计 v0.1**：信息架构（全景/事项/依赖/里程碑 + 检查器）、布局、视觉、编辑态、任意元素批注、空/错态、直接打开 vs 本地服务差异；配套静态原型 [`prototypes/project-board/`](prototypes/project-board/README.md)（真实 todo-map 种子、localStorage、不接后端） | 设计原型 v0.1（2026-12-21；待评审，未进 `src/`） |

## 职责

- 品牌核心叙事：把 Chorus 的内核（多声部、合鸣、组织、循环、可靠基座 + 涌现）转成视觉语言；
- 图标系统：概念 → 用户选择 → 矢量重绘 → `.ico`/`.png` 多尺寸导出；
- **前端设计体系（2026-11-19 起）**：桌面 UI 的设计 token、控件工厂、布局系统、Decisions 交互规范与组件清单；前后端实现由 dev-implementer 承接，视觉资产由 visual-designer 承接；
- 桌面壳品牌：应用名、窗口标题、任务栏/Alt-Tab、关于页、启动画面；
- 视觉规范：色板、字体、间距、动效（可选）与禁止项；
- 与 DSH 的差异化审计：确保用户能一眼区分 Chorus 与 DSH。

## 边界

- **不做产品代码/Electron 实现**；最终资产交给桌面壳实现者接入；
- 前端设计体系（frontend-system/inventory/visual-handoff）**只出规范与清单**：`src/desktop/renderer/**` 与 daemon API 由 dev-implementer 实现，视觉资产由 visual-designer 交付到 `artifacts/brand/ui/**`，design-lead 不直接改 `src/`；
- **不自己拍板最终图标**：设计小组出 3–5 个可比较方案 + 推荐，用户选择；
- **不使用 Lead 的临时草图作为正式设计**；如参考，必须重新绘制并记录；
- 最终图标必须**矢量重绘**，不能直接把 AI 位图缩到 16px；
- 不写密钥；图像生成 API key 只放 `.env`，由用户提供。

## 依赖

- 输入：用户确认（路线 A、名称 Chorus、迁移门槛）、`0010` 品牌验收、Chorus 内核文档；
- 输出：`docs/design/brand/brief.md`（品牌简报）、概念板（`artifacts/brand/`）、最终矢量资产（位置由桌面壳任务确定）；
- 评审：设计小组内部评审 + 用户选择；Lead 不替代用户做美术判断。

## 设计取舍

- 先定**方向**再画细节：图标在 16/32px 的识别度优先于大图好看；
- 不跟通用“AI 网络/大脑/机器人”视觉；强调“多声部→合奏”的独特叙事；
- 概念阶段允许发散；进入成品阶段只保留 1 个主图标 + 1 个辅助图形；
- 生图 API 只做概念发散，最终成品必须矢量重绘。

## 约束

- 应用名固定 **Chorus**；`productName: Chorus`，`appId: ai.chorus.desktop`（实现阶段）；
- 图标需能在 16/32/48/64/128/256/512px 使用；Windows 需 `.ico`；
- 必须与 DSH 图标/名称明显不同；产品窗口不显示 DSH 品牌；
- 文件命名：`brief.md`、`concepts/`、`exports/`；不覆盖用户已选版本，新版本加日期/编号。






















