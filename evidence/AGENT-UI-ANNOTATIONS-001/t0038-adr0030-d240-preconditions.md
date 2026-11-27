# T-0038 — ADR-0030 §14（D-240 实现前置条件）写入证据

> **用途**：记录把 D-240 的文件计划、CSS 棘轮约束与统一 z-index 映射作为 append-only §14 写入 ADR-0030，并把 Q7 标为 RESOLVED 的落地结果。
> **决策**：[`../../todo/decisions.md`](../../todo/decisions.md) D-240（Lead 拍板 2026-11-27）；D-239 / D-237 / D-236 为上游依据。
> **状态**：证据成立（design-only）；本节写入只解除派发前置，**不批准实现**，不关闭 D-239 / T-0038。
> **读者**：Lead、dev-implementer、dev-reviewer、design-lead、用户（L6 点检）。
> **关联**：[`../../docs/design/0030-popover-covenant-style.md`](../../docs/design/0030-popover-covenant-style.md) §14；[`.chorus/reviews/REV-T-0036-dev-reviewer.md`](../../.chorus/reviews/REV-T-0036-dev-reviewer.md) B1/B2/B3；[`popover-file-plan-zmap-d240.md`](popover-file-plan-zmap-d240.md)（决策时证据）；[`t0039-duplicate-task-closure.md`](t0039-duplicate-task-closure.md)（T-0039 为重复任务，正式任务为 T-0038）。

## 1. 只读核对的事实

| 事实 | 锚点 |
|---|---|
| `content/` 直接 `.js` 恰 10/10，命中 G3 `DIRECT_HARD_LIMIT`（软 6 / 硬 10） | `scripts/src-layout-core.mjs:10-13,126-160`；`src/desktop/renderer/shell/content/` 下 10 个直接 `.js` |
| `agent-tools-ui.js` 243/300（余 57）、`shell.css` 1995/1995（余 0） | `.chorus/reviews/REV-T-0036-dev-reviewer.md:16-17,48,56-58` |
| `ui/` 直接 `.js` 债务登记 16/16，不可作为新模块落点 | 同上 `:17,59`；`scripts/layout-debt.json:22-29` |
| 旧视觉基线仍在：`z-index:42` / 原生 `resize:both` / `--color-*` 主题令牌 | `src/desktop/renderer/shell/shell.css:953-955` |
| Chorus 现行 z 与 ADR §2.7 的 Covenant 15/20+/50 冲突 | 同上 `:1134,1140,1482,1528,1547,1957`；`ui/tokens.css:82,85`；评审 B3（`:18,87`） |
| D-240 已生效且明确列出落点、CSS 约束与 10 项 z 值 | `todo/decisions.md:234`；`popover-file-plan-zmap-d240.md:18-40` |

结论：按现状直接实现会违反 L12 棘轮 / G3 硬上限并造成层叠回归，故先把口径写入 ADR 再派发。

## 2. 本轮写入（仅两处）

1. `docs/design/0030-popover-covenant-style.md`：**追加 §14**，原 §1–§13 共 256 行逐字保留，新增内容全部位于原文末尾之后；无删除、无行内改写。
   - §14.1 文件计划：新子文件夹 `src/desktop/renderer/shell/content/popover/` + 五段 README + 模块 ≤300 行 + 不在 `content/` 新增直接 `.js`（仍 10/10）+ 不登记 G3 debt；
   - §14.2 CSS：删除/替换 `.agent-tool-detail` 旧规则，`shell.css` 净减或至少不增（基线 1995），不 rebaseline；记录 `tests/unit/t0031-agent-tools-ui.test.ts:238-240` 断言须由实现任务同步改写（本轮未改）；
   - §14.3 canonical z 映射：tab-context-menu=20 / history-menu=40 / history-detail=41 / tool-detail=42 / guides=49 / popover=50 / dragging=60 / file-toc=100 / toast=300 / tooltip=301；显式 `SUPERSEDES` 覆盖 §2.7 分层带与 `20+(++zSeq%1000)` 公式、§2.6 引导线 `z-index:15`、§11 Q7 三处；
   - §14.4 问题状态：Q7 = RESOLVED by D-240；Q1/Q3/Q4/Q5/Q6 = 默认待 L6；Q2 = OPEN（含 D-236 Q22）；
   - §14.5 验收清单；§14.6 `Decision:`/`Why:`（L10）。
2. 本证据文件（新建，append-only）：`evidence/AGENT-UI-ANNOTATIONS-001/t0038-adr0030-d240-preconditions.md`。

## 3. 未改（边界自查）

- 未改产品代码：`src/**` 零改动；未新建 `content/popover/`（文件计划只是记录，留给实现任务）。
- 未改 CSS / 测试：`shell.css`、`tests/**` 零改动。
- 未改决策 / 任务状态 / 索引：`todo/decisions.md`、`.chorus/tasks/board.jsonl`、`team/dispatch-log.jsonl`、任何 index/AOCI 文件零改动。
- 未改既有证据：`evidence/AGENT-UI-ANNOTATIONS-001/` 下其他文件（含 `popover-file-plan-zmap-d240.md`、`t0039-duplicate-task-closure.md`）零改动；证据目录 README 未改。
- 未跑门禁（design-only，无实现可跑）；L0–L4 由实现任务承担，L5/L6 仍由 Lead 组织，Agent 不代替用户点检。

## 4. 复核方法

```text
git show --stat HEAD                # 应只含 ADR 与本证据两个文件
git diff HEAD~1 -- docs/design/0030-popover-covenant-style.md   # 应只有 §14 的新增行
grep -n "^## 14" docs/design/0030-popover-covenant-style.md
grep -n "SUPERSEDES" docs/design/0030-popover-covenant-style.md  # §13 与 §14 的标记并存
```

## 5. 未决

- D-239 仍 open；T-0035 L6 仍失败，当前小窗不得作为视觉基线继续微调。
- Q2（跨进程位置/尺寸持久化）保持 OPEN；Q1/Q3/Q4/Q5/Q6 等 L6 用户点检确认，Agent 不得自行宣布通过。
- 实现派发前仍需 Lead 按验收 L0/L1/check/L4 亲跑并贴输出；M4 评审不替代验收阶梯。
