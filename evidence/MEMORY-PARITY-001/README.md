# MEMORY-PARITY-001 — DSH 过渡团队与 Chorus 记忆一致性抽样验证

> **用途**：回答“同一个 agent 在 DSH 过渡团队和 Chorus 内是否记得一样”，用同一问题做 DSH 侧 / Chorus 侧 / 负控制三方对照。
> **目标读者**：用户、Lead、评审员。
> **关联文档**：[`../../todo/decisions.md`](../../todo/decisions.md) D-179/D-180、[`../../team/memory/dev-reviewer.md`](../../team/memory/dev-reviewer.md)、[`../../scripts/memory-parity-check.mjs`](../../scripts/memory-parity-check.mjs)。
> **状态**：正式证据，created 2026-11-24。

## 职责

- `result.json`：三方完整答案与判定；
- `manifest.json`：脚本哈希与构建身份；
- 本 README：索引。

## 边界

这是一次抽样提问，不是全量记忆等价证明；负控制只排除“模型凭空猜中”。

## 依赖

腾讯云 hy4-flash、角色 dev-reviewer、`team/memory/dev-reviewer.md`、`context-packet.ts`。

## 设计取舍

DSH 侧用记忆卡原文；Chorus 侧用 context packet + 任务执行；负控制不给任何资料。三侧同问同判定口径。

## 约束

不记录 API key；答案只含报告路径或“信息不足”；append-only。
