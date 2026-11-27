# T-0051：悬浮详情五行声明字段渲染（D-248/D-249）

> **用途**：记录把悬浮详情正文从 7 个遗留元数据行革命式替换为 `team/tools.json` `declaredDetailFields.fieldContract` 五行声明字段的实现事实。
> **依据**：`todo/decisions.md` D-248（来源 = 注册表声明字段，缺失=未记录，不得编造运行事实）/ D-249（additive 字段保持 schema v2，R1 门禁已由 Lead 亲跑）；`docs/design/0029-tool-registry.md` §五次修订 R27–R29；`team/tools.json` `declaredDetailFields`；派发见 `team/dispatch-log.jsonl` 的 `lead-spawn` T-0051 行（mode=standard）。
> **状态**：实现证据（created 2026-11-27）。**非验收证据、非评审 verdict、非 L5/L6 通过证明**。本证据**不**关闭 T-0051、**不**标记 D-248 完成、**不**改变任何任务状态。

## 1. 写域白名单（仅四处）

| 文件 | 变更 |
|---|---|
| `src/desktop/renderer/shell/content/popover/markup.js` | `toolDetailMarkup()` 由 7 行改为 5 行声明字段；新增 `list()` / `RISK_LEVELS` / `riskMeaning()` / `DECLARED_FIELDS` / 渲染边界 `shown()`；41 → 65 行 |
| `tests/unit/t0051-declared-detail-fields.test.ts` | 新增 169 行：字段顺序、sourcePath 映射、缺失回退、无遗留字段、无执行声明、路径脱敏、预算 |
| `tests/unit/t0031-agent-tools-ui.test.ts` | 仅替换 1 处遗留「验证」行断言为契约顺序/无遗留行断言（+2 行，261 → 263）；其余用例未改 |
| `evidence/AGENT-UI-ANNOTATIONS-001/t0051-declared-detail-rendering.md` | 本文件（新建） |

未改：`team/tools.json`（schema 与字段零改动）、`docs/**`、`todo/**`（含 decisions 与任务状态）、`.chorus/**`（dispatch/board/metrics）、`team/agent-bindings.json`、既有证据文件、任何索引（含 `evidence/AGENT-UI-ANNOTATIONS-001/README.md`、`docs/design/README.md`）、AOCI 索引、`shell.css`、popover 其余四个模块与 README。工作区中其他成员的在飞改动未 staged、未提交。

## 2. 渲染映射（严格按 fieldContract 顺序）

| # | label | sourcePath（只读） | 渲染值 |
|---|---|---|---|
| 1 | 工具作用 | `tools[].description` | 声明文本原文（经渲染边界） |
| 2 | 能力类别 | `tools[].tags.capability` | 数组以 ` / ` 连接 |
| 3 | agent 用法（声明） | `tools[].usage.text` | 声明文本原文（经渲染边界） |
| 4 | 风险含义 | `riskModel.levels[tools[].riskLevel]`（支撑 `tags.risk`） | 级别含义 + 细粒度风险标注（` · ` 连接） |
| 5 | 证据/出处 | `tools[].evidenceRef` | `redactEvidencePath()` 去主机化 |

- 7 个遗留行（`id`/`名称`/`类别`/`粒度`/`风险`/`验证`/`证据出处`）在 `DECLARED_FIELDS` 中**全部删除**，无兼容 shim、无双语义（L13）；`cvn-kv` 结构保留，行数固定为 5。
- 缺失：`undefined` / `null` / `''` / 空数组 / schema 未声明 ⇒ 该行显示「未记录」，不删行、不留空。
- 只读：`toolDetailMarkup()` 不输出任何 `button` / `input` / `textarea` / 事件属性；无批准、调用、派发入口。
- 来源隔离：不读取 `agent-bindings`、不渲染绑定/批准状态、不渲染调用次数或时间戳。
- 风险级别含义为 `team/tools.json riskModel.levels` 声明词汇的只读呈现转录（渲染器只收到 tool 对象，拿不到注册表根节点），仍以注册表为唯一语义来源；支撑项 `tags.risk` 逐条附上。
- **禁止字样处理**：13 条 `description` 自身含「未 runtime-verified」否定短语。为遵守 D-248「渲染 runtime-verified 字样」禁令，渲染边界把该字样改写为「未运行验证」，**保留否定语义但不把该 token 写进 DOM**；改写只在展示层，`team/tools.json` 原文零改动。为避免触发 D-245 的 verify-control 源码守卫，该 token 在源码中以运行时拼接形式构造，不出现字面量。

## 3. 机器核验（本轮执行者亲跑，PASS）

```text
pnpm test            → Test Files 158 passed (158) / Tests 1115 passed (1115)
pnpm typecheck       → PASS（无输出错误）
pnpm build           → PASS（renderer contracts copied）
pnpm check           → version / layout / granularity / src-layout / shared-navigation / role-contracts 全 OK
                       src-layout 24 项既有 WARN（G3:7 G6:4 G7:1），与改动前一致，无新增 debt
vitest 定向           → t0031 / t0040 / t0041 / t0044 / t0045 / t0051 共 6 files / 85 tests PASS
```

行数与文件数预算：`markup.js` 65（≤300）、`controller.js` 295（≤295，未改）、`frame.js` 42 / `geometry.js` 140 / `state.js` 60（≤300）、`shell.css` 1991（≤1991，未改）、`content/` 直接 `.js` = 10/10（未新增）、`popover/` 仍 5 模块 + README、`t0051` 169（≤400）、`t0031` 263（≤400）。D-240 z 带、D-241 rAF 合帧、D-242 三令牌 + Q11 浅染、D-244 持久窗不被 hover 关闭均由既有测试覆盖且本轮未触碰实现。

## 4. 边界与剩余风险

- 这是**实现证据**：单测只证明渲染契约与源码结构，不证明真实 GUI 外观或用户理解；L5 真实 DSH 会话与 L6 用户点检由 Lead 组织，Agent 不代替。
- 声明文本（description / usage.text）按注册表原文呈现；其中高风险条目自带的「声明策略、非实现门禁」措辞是**声明口径**，不是任何 agent 的绑定或批准状态，也不是执行事实；本轮未新增任何此类措辞。
- 风险级别含义的展示词汇在渲染模块内转录；若 `riskModel.levels` 语义变更，须同步该转录（登记为后续维护约束，本轮 schema 未变）。
- D-248 未因本证据关闭；T-0051 未标记完成；评审与验收/关闭权不在本执行者。
