# EXP-006 — 12 人迁移范围记忆一致性矩阵

> **用途**：按用户 D-182 决定，把 chorus-dev 迁移范围从 6 人扩到当前 runtime 12 人，并重跑同角色 DSH/Chorus/负控制三方记忆矩阵。
> **目标读者**：用户、Lead、评审员。
> **关联文档**：[`../../docs/experiments/experiment-log.md`](../../docs/experiments/experiment-log.md) EXP-006、[`../../todo/decisions.md`](../../todo/decisions.md) D-182、[`../../docs/migration/chorus-dev-2026-11-24/roster.json`](../../docs/migration/chorus-dev-2026-11-24/roster.json)。
> **状态**：正式证据，created 2026-11-24。

## 职责

- `result.json`：12 人 × 3 组完整答案与判定；
- `manifest.json`：roster/脚本哈希；
- 本 README：索引。

## 边界

不切 active；不证明服务商团队身份；单题矩阵不是全量记忆等价；DSH 侧为记忆卡原文代理输入。

## 依赖

当前 runtime 12 人 roster、12 张记忆卡、context packet、腾讯云 hy4-flash。

## 设计取舍

保留 D28 六人冻结档为历史；新增 12 人迁移 roster；失败重试使用新任务 id，避免 claim 冲突伪装成记忆失败。

## 约束

append-only；不记录 API key；不新增用户可见 UI。
