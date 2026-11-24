# EXP-005 — DSH / Chorus 同角色记忆一致性矩阵

> **用途**：把记忆一致性从单角色抽样扩展为 6 个冻结角色 × DSH/Chorus/负控制的三方对照。
> **目标读者**：用户、Lead、评审员。
> **关联文档**：[`../../docs/experiments/experiment-log.md`](../../docs/experiments/experiment-log.md) EXP-005、[`../../todo/decisions.md`](../../todo/decisions.md) D-181、[`../../scripts/memory-parity-matrix.mjs`](../../scripts/memory-parity-matrix.mjs)。
> **状态**：正式证据，created 2026-11-24。

## 职责

- `result.json`：六角色三方答案与判定；
- `manifest.json`：脚本/上下文实现哈希；
- 本 README：索引。

## 边界

六题均从各自记忆卡抽取；只证明“最后一条带证据路径的完成任务记录”这一抽样问题，不证明全量记忆等价。DSH 侧使用记忆卡原文，不是重新 spawn DSH teammate。

## 依赖

腾讯云 hy4-flash、`context-packet.ts`、冻结 roster、六个角色记忆卡、`runTaskWithRole`。

## 设计取舍

精确问题避免“最近”歧义；负控制排除凭空猜中；自动抽取期望答案避免手填偏差。

## 约束

不记录 API key；append-only；不切 chorus-dev active；不证明服务商团队身份。
