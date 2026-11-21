# docs/research/vscode-layout-dnd/ — VS Code 布局拖拽开源调研（task-158）

> **用途**：把用户口头描述的"拖拽一个按钮或图标，就能把显示这个东西的显示位置随意调整"翻译成 VS Code 的准确术语与官方机制，给出可解析的官方源码/文档证据，并映射到 Chorus 的 plain HTML/CSS/ESM + Electron 壳，产出可拍板的实现方案与 P0 切片。
> **目标读者**：用户（拍板术语与范围）、Lead（排期）、design-lead（控件状态机 owner）、dev-implementer（后续实现者）、todo-curator（原话留痕）。
> **关联文档**：[`report.md`](report.md)（主报告）、[`source-notes.md`](source-notes.md)（证据摘录）、[`../../../docs/design/brand/frontend-main-state.md`](../../../docs/design/brand/frontend-main-state.md)（当前唯一权威控件状态机 v0.10）、[`../../../src/desktop/renderer/ui/layout.js`](../../../src/desktop/renderer/ui/layout.js)（Chorus 现有布局状态）、[`../../../AGENTS.md`](../../../AGENTS.md)（§0.5 L12 文件粒度与 README 五段语料）。
> **状态**：调研完成（2026-11-21，task-158）；**只读调研**，未改 `src/`、未改设计文档、未 commit；结论待用户拍板。

## 职责

本目录只承载一件事：**回答"VS Code 那种拖拽图标改显示位置到底是什么、叫什么、怎么实现"**，并把答案整理成 Chorus 可以直接决策/排期的材料。具体交付三件：① 术语边界（用户口述 → 官方概念名的映射，区分"图标/容器重排"与"视图跨容器移动"与"面板停靠"）；② 证据链（VS Code 官方文档 URL + microsoft/vscode 源码入口 + 关键类名/命令 ID/存储键），每条都给可解析链接；③ 实现映射（Chorus 现状 → 2–3 个方案的最小状态模型、事件/API、持久化、键盘/a11y、风险，以及推荐 P0 切片与明确不做项）。

## 边界

**不做实现**：本目录不改 `src/` 任何文件、不改 `docs/design/`、`docs/working/`、`AGENTS.md`，不 commit，不出代码补丁；所有方案只是建议，未经用户拍板与 Lead 派单不得进入实现。
**不做产品裁决**：不替用户决定"到底要哪一种拖拽"，不替 design-lead 改 MainState 状态机；本目录只把选项与代价摆清楚。
**不覆盖相邻主题**：编辑器组/标签拖拽、分栏 sash 调整、浮动窗口、Zen Mode、Layout Density 等只在术语边界表中"点名区分"，不展开调研；Chorus 现有的 resizer/键盘布局逻辑只做现状引用，不重新设计。
**不声称 VS Code 内部实现等同 Chorus**：VS Code 是 TypeScript 大型 workbench，Chorus 是 plain HTML/CSS/ESM + Electron 壳；本报告映射的是**概念与最小机制**，不是代码移植。

## 依赖

**上游（本次调研的输入）**：用户原话（task-158 描述）、VS Code 官方文档 [Custom Layout](https://code.visualstudio.com/docs/configure/custom-layout.md)、[User interface](https://code.visualstudio.com/docs/editing/getting-started/userinterface.md)、[Views UX](https://code.visualstudio.com/api/ux-guidelines/views.md)、[Activity Bar UX](https://code.visualstudio.com/api/ux-guidelines/activity-bar.md)、[Contribution Points](https://code.visualstudio.com/api/references/contribution-points.md)，以及 microsoft/vscode `main` 分支源码（入口见 [`source-notes.md`](source-notes.md)）。
**下游（谁依赖本目录）**：用户拍板的需求范围、Lead 的后续任务拆解、design-lead 的 MainState 扩展评审、dev-implementer 的实现提案；todo-curator 可把结论中的"待拍板点"落到 `todo/requests.md`。
**横洋依赖**：本目录不写 `docs/README.md` 目录登记与 `docs/conventions/docs-management.md` 目录表（写域限制）；该登记由 Lead 在合并时统一处理。

## 设计取舍

- **按"用户口述的粒度"切术语，而不是按 VS Code 源码模块切**：用户说的是"按钮/图标 + 显示位置"，对应的是 Activity Bar 图标（View Container）与视图（View）两类对象；因此术语表以"拖什么 / 移到哪 / 谁持久化"三列组织，避免堆砌类名。
- **证据优先官方文档 + 源码双锚**：文档给出用户可见行为与命令名，源码给出机制与边界（如 `canMoveView`、`rejectAddedViews`、`views.customizations`）；只用单一来源容易把"扩展可声明"误当成"用户可拖拽"。
- **方案按改动成本排序，P0 选最小切片**：Activity Bar 入口顺序重排只动一个 `activityOrder` 字段，不碰 MainState 的 Page 类型约束；跨区域移动视图与完整 dock 都会牵动 design-lead v0.10 状态机，列为 P1/P2 并写明"不做项"。
- **显式区分"有名字的官方功能"与"我们的类比"**：VS Code 官方叫 View Container / View / ViewContainerLocation / Move View；Chorus 的 Activity bar、sidebar、Page A/B 只是结构相似，不强行套用 VS Code 术语到代码符号。

## 约束

- 写域仅 `docs/research/vscode-layout-dnd/`；遵守 AGENTS §0.5 L12（文件夹 README 五段语料、引用写"文件夹/文件"不写行号）。
- 所有外部链接必须可解析；已用 `web_fetch` 实测 HTTP 200 的文档页与 `raw.githubusercontent.com` 源码为准；GitHub raw 偶发瞬时失败，重试后成功，链接本身稳定。
- 不把"未拍板"写成"已具备"：P0 是否持久化、是否引入第二 sidebar/panel，均与当前 v0.10 "P0 不跨重启持久化"存在张力，必须作为开放问题交用户裁决。
- 不伪造共识：本报告是单一调研角色的产出，未经独立评审，结论级别为"建议"，不是验收结论。

## 本目录内容

| 文件 | 说明 |
|---|---|
| [`README.md`](README.md) | 本页：五段语料 + 目录索引 + 一句话结论 |
| [`report.md`](report.md) | **主报告**：术语边界、官方证据、源码机制、Chorus 映射、3 个方案 + P0 切片、待拍板点 |
| [`source-notes.md`](source-notes.md) | 证据摘录：逐条 URL、可检索符号/命令 ID、验证日期与可信度说明 |

## 一句话结论

用户口述对应的是 VS Code 的 **Workbench 布局自定义**（官方页名 "Custom Layout"），精确拆成三件有名字的功能：**View Container（Activity Bar 图标）拖拽重排/换位置**、**View 的 Move View（跨容器/跨 Sidebar↔Panel↔Secondary Side Bar）**、以及**Panel/Sidebar 整体位置调整**；Chorus 最小可行切片是 P0 只做"Activity 入口顺序重排 + 命令式 Move 替代完整 DND"，跨区域 dock 与持久化必须先由用户拍板。

## 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-21 | v0.1 | 初稿：官方文档 + 源码证据 + Chorus 映射 + 3 方案 + 待拍板点 | open-source-researcher |
