# Memoria Markdown 内核移植方案（阅读用）

> **用途**：给 Lead / 用户一份**可拍板的阅读迁移方案**：Chorus 要能舒适地阅读 Markdown（项目文档、课程资料等）；本目录盘点 Memoria v0.4.18 的 Markdown 内核与阅读渲染现状、Chorus `src/document` 已有能力与差距，给出最小移植范围、模块/文件夹粒度、测试基线、性能/兼容性、集成点、风险与最小切片。**本目录只做方案，不做实现、不改 src/设计/AGENTS。**
> **目标读者**：Lead、用户、后续实现者（`src/document` / `src/desktop`）、评审、设计（阅读 UX）、需要判断“Memoria 阅读栈有多少值得搬”的维护者。
> **关联文档**：[`migration-plan.md`](migration-plan.md)（完整迁移计划）、[`preview-and-citation.md`](preview-and-citation.md)（预览/源码双栏与选区引用）、[`../../../src/document/README.md`](../../../src/document/README.md)（当前内核入口）、[`../../../src/document/UPSTREAM.md`](../../../src/document/UPSTREAM.md)（Memoria 来源/许可登记）、[`../overview.md`](../overview.md)（项目运行态）、[`../../README.md`](../../README.md)（docs 总索引）、[`../../../todo/decisions.md`](../../../todo/decisions.md)（D-067/D-068/D-097/D-098/D-102 等）、[`../../../todo/plan.md`](../../../todo/plan.md)、[`../../../AGENTS.md`](../../../AGENTS.md)。
> **状态**：方案 v0.1（2026-11-22，markdown-porter，task-175）；**未实现**、**未 commit**、**待 Lead/用户拍板**。事实核验时间：2026-11-22；参考对象 `.refs/memoria`（v0.4.18 / commit `bcb5df95`，只读）。

## 职责

- 回答五个问题：**阅读目标是什么、Memoria 现状是什么、Chorus 基线是什么、最小移植范围是什么、验收/风险/待拍板是什么**。
- 维护本目录的三份文档：`README.md`（入口/结论/待拍板）、`migration-plan.md`（证据、差距矩阵、slice 计划、验收）、`preview-and-citation.md`（预览/源码双栏与选区引用、A/B/C 路线、BKL-01 关系）。
- 主动暴露冲突：本次调研发现“task-175 描述为移植内核，但 AST 内核已于 2026-11-19 移植完成并通过 R3 复审（D-102）”，因此方案按**“内核已完成 + 阅读迁移缺口”**组织，避免重复实现；该口径需 Lead/用户确认。
- 不建实现任务；实现任务待用户批准后另立，并遵守本目录结论与 L12。

## 边界

- **不是**产品 UI 移植：不搬 Memoria 的图谱、FSRS、Agent 面板、导航、编辑器（`edit-handler`）、搜索、多文件预览池 UI。
- **不是**完整 CommonMark/GFM 承诺：`src/document/formats/markdown/capabilities` 仍是能力唯一声明源；本方案只提出阅读所需演进。
- **不是**第二套文档内核：不引入 marked 作为第二个阅读渲染器（除非用户批准 B 方案），不复制 Memoria 的 2544 行 preview 单文件或 1628 行 mapper。
- **不替用户拍板**：MathJax/Mermaid/图片/许可证等给选项与推荐，决策权在用户/Lead。
- 不写 `src/`、不写 `src/desktop/renderer`、不改设计/AGENTS/todo；只写本目录与必要索引。

## 依赖

- **上游事实（只读）**：`.refs/memoria`（源码/设计文档/vendor 资产）、`src/document/**`（已移植内核与能力矩阵）、`src/desktop/renderer/shell/content/file-content.js`（当前 FilePage 阅读入口）、`src/daemon/http/server.ts`（`/document/*.js` 静态路由）、`src/daemon/http/read-routes-impl.ts`（`/api/workspace/file`）、`src/desktop/renderer/index.html`（CSP）、`AGENTS.md`、`todo/decisions.md`、`todo/plan.md`、`docs/chronicle/user-words.md`。
- **下游消费者**：Lead/用户拍板；后续实现任务（`src/document`、`src/desktop`、`src/daemon`）；评审；阅读验收与设计。

## 设计取舍

1. **先认账、再规划**：AST 内核已落地（`src/document`，8 个文件夹、57 个 TS 文件、3569 行、17 个 README；`compileDocument` 已被文件阅读器使用），本方案不重复移植新内核，只规划**阅读缺口与迁移切片**。
2. **三条线分离**：Kernel（已交付）/ Reading renderer（本方案）/ Sync & editing（明确 P1，out of scope）。Memoria 的 `mapper`、`edit-handler`、`block-index`、`source-gen` 是编辑同步资产，阅读 P0 不移植。
3. **依赖分级**：S1a 零新增运行时依赖（表格/嵌套列表/任务列表/frontmatter/TOC/锚点/代码复制/内部链接）；数学/Mermaid/语法高亮（S1b）需要**第三方资产与许可证决策**，不默认塞进内核。
4. **参考设计而非复制实现**：Memoria 阅读渲染实际用 `marked`（GFM）+ MathJax + Mermaid 后处理，不是 AST 渲染；直接搬 2544 行 preview 单文件既违反 L12 粒度，也带 AGPL 风险。Chorus 保留自己的安全 AST→HTML 渲染器，按需借鉴算法/资产。
5. **证据驱动优先级**：用仓库 Markdown 语料与课程资料的真实语法分布、以及实测编译性能决定切片，不靠“看起来需要”。
6. **保留 Chorus 安全模型**：raw HTML 一律转义、URL 白名单、CSP `default-src 'self'; img-src 'self' data:`；阅读增强不得引入脚本执行或外链。

## 约束

- 只写本目录与必要索引；不 commit。
- 结论必须有证据（文件/命令/实测数字）并写 `verified_at`；提案与现状分开，未验证标 `unverified`。
- 后续实现必须遵守 L12（文件夹五段 README；新源码 ≤300 行、测试 ≤400 行；旧入口文件只减不增）与既有契约（`compileDocument(source,{format})`、`sourceMap.blocks`）。
- 本目录方案不修改能力矩阵/测试/代码；实现时再同步 `capabilities`、README、测试与 `src/document/UPSTREAM.md`（若新增 Memoria 代码/资产）。
- 引用写“文件夹/文件”，不写行号；不写绝对本机路径。

## 索引

| 文件 | 内容 | 状态 | 维护者 |
|---|---|---|---|
| [`README.md`](README.md) | 方案入口：结论速览、现状对比、最小切片、风险、待拍板 | 方案 v0.1（2026-11-22，未实现） | markdown-porter |
| [`migration-plan.md`](migration-plan.md) | 完整迁移计划：Memoria/Chorus 盘点、差距矩阵、选项与推荐、slice、测试/性能/集成/风险/待拍板 | 方案 v0.1（2026-11-22，未实现） | markdown-porter |
| [`preview-and-citation.md`](preview-and-citation.md) | **B 整栈照搬 Memoria 预览栈**（用户拍板）：vendor 范围、用户授权/长期 AGPL 决定、2544 行 L12 拆分、mapper 是什么/何时纳入、与 Chorus sourceMap/双栏/选区对接与冲突优先级、按需加载+窗口化渲染+预览缓存、CSP（nonce/hash/白名单/bridge）、实验分支+S1a 对照与替换/并存门槛 | 决策/设计 v0.3（2026-11-22，未实现） | markdown-porter（原稿 slow-leader） |

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-22 | 首版：基于 `.refs/memoria` v0.4.18 与 `src/document` 现状（HEAD `f840674`，89 files/649 tests 基线）产出阅读迁移方案；记录“内核已移植”冲突与 8 项待拍板（markdown-porter，task-175）。 |
| 2026-11-22 | 增加 `preview-and-citation.md`：预览/源码双栏与选区引用讨论、A/B/C 路线、BKL-01/AOCI 关系、M0–M4 切片与 Q1–Q7（slow-leader，task-200）。 |
| 2026-11-22 | `preview-and-citation.md` 改为 v0.2：用户否决 C、选择 **B 整栈照搬**；新增用户授权/风险承担、vendor 范围、2544 行拆分、mapper 决策、集成冲突优先级、实验分支+S1a 对照与替换/并存门槛（slow-leader，task-204）。 |
| 2026-11-22 | `preview-and-citation.md` 改为 v0.3：新增术语白话（mapper/按需加载/窗口化/缓存/CSP）；mapper 详解“是什么/为何 P0 不纳入/何时再纳入”；AGPL 长期风险接受（D-107）；按需加载 vs 窗口化渲染区分，方案加入三件套；CSP nonce/hash/白名单/bridge；Q1–Q8 更新（slow-leader，task-205）。 |
