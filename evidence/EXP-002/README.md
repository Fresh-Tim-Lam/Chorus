# evidence/EXP-002/ — EXP-002（Memoria vendor 预览栈 B vs S1a）证据索引

> **用途**：EXP-002 的正式证据入口；按 phase 分目录（当前 `B4/`），保存 B4 的 CDP/保真/性能/L6 正式证据；**不存放生成中间物**（那些在 `artifacts/experiments/EXP-002/`）。
> **目标读者**：Lead、用户、实验负责人、dev-implementer、dev-reviewer。
> **关联**：[`../README.md`](../README.md)（evidence 根语义）、[`../../docs/experiments/exp-002-memoria-preview-protocol.md`](../../docs/experiments/exp-002-memoria-preview-protocol.md)（协议 v0.3）、[`../../docs/experiments/experiment-log.md`](../../docs/experiments/experiment-log.md) EXP-002、[`B4/README.md`](B4/README.md)。

## 职责

- 维护 EXP-002 的证据 phase 索引：phase、owner、协议版本、状态、绑定决策/任务。
- 保证每个 phase 的证据可复核、append-only、可 commit；与实验协议/停止条件/结论对得上。
- 汇总 B3（citation）/B4（测量/L6）等证据指针，供 EXP 报告使用；不替代协议/结论。

## 边界

- **不是**实验协议/结论本身（在 `docs/experiments/`）；**不是**生成工作区（在 `artifacts/`）。
- 当前只有 **B4** phase；B1/B2/B3 的实现/生成证据在各自任务收口时按同规则迁入（`evidence/EXP-002/<phase>/`），不得默认写 artifacts。
- 不复制 Memoria 证据/截图；不伪造 L6/用户结论。

## 依赖

- 协议：`docs/experiments/exp-002-memoria-preview-protocol.md` v0.3。
- 证据规范：`evidence/README.md` + `B4/README.md`；CDP Skill `docs/architecture/skills/cdp-real-machine-evaluation.md`。
- reviewer：`docs/conventions/review-protocol.md`；Lead 亲跑 L5。

## 设计取舍

- phase 目录与实验协议阶段一一对应，避免“按日期/作者”散放；当前 B4 为首个正式证据 phase。
- 证据只放最终/可复核产物：result JSON/截图/签名/自证/sabotage/reviewer verdict/报告；runner 草稿/缓存留 artifacts。
- 索引先于证据：B4 README 先定义文件和 schema，再落数据；无 README 的 phase 不接收正式证据。

## 约束

- 路径：`evidence/EXP-002/<PHASE>/`；当前 `B4/`。
- 不改已写证据；修正走 `amendments/`；不放 secret/隐私。
- 每个 phase 必须有 `reviewer-verdict.json`（非作者）与 `limitations.md`；B4 还需 `manifest-before/after.json`、`env.json`。
- 证据不替代 EXP accept/reject/L6；结论仍由协议/Lead/用户决定。

## 索引

| 路径 | phase | 内容 | 状态 |
|---|---|---|---|
| [`B4/README.md`](B4/README.md) | B4 | B 臂测量对照 + L6 正式证据结构/规范 | planned（未产出） |

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-22 | 首版：建立 EXP-002/B4 证据索引与 phase 规则（task-217，slow-leader）。 |
