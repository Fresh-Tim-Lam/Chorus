# src/daemon/pre-read/ — Pre-Read 摘要存储

## 职责

- [`summary-store.ts`](summary-store.ts)：`PreReadSummaryStore` 管理 `.chorus/agents/pre-read/summaries/<protocol_id>/<version>.json`。
- `submit()` 创建 draft 新版本；`approve()` / `deprecate()` 改审批状态；`listVersions()` / `currentApproved()` 读取；`checkFreshness()` 组合 `ProtocolSummaryRef` 与当前 protocol hash/最新 approved 做 fail-closed 判定。
- `summaryRefFor()` / `sha256Bytes()` 供 CLI 复用同一路径与 hash 语义。

## 边界

- 只写 `.chorus/agents/pre-read/summaries/` 与 `.lock`；不写 Decision API、不写 `.chorus/decisions.jsonl`、不写 `.chorus/agents/pre-read/config.jsonl`（P1）。
- 不启动 HTTP/daemon；P0 由 CLI 调用。
- 不做认证/签名；owner 约束由 `submitted_by == approved_by` 的 P0 约定承担，`approved_by` 仅审计。
- 不自动回退全文；摘要缺失/未批/对不上 → caller fail closed。

## 依赖

- 上游：[`../../contracts/pre-read/`](../../contracts/pre-read/README.md) 纯 schema/stale；[`../../tasks/board-lock.ts`](../../tasks/board-lock.ts) 跨进程文件锁。
- 下游：[`../../cli/pre-read-command.ts`](../../cli/pre-read-command.ts)（CLI 最小入口）；后续 gate 消费 `currentApproved` + `checkFreshness`。

## 设计取舍

- 摘要正文和引用元数据同文件落盘，`summary_hash = sha256(summary_text)`；同版本不覆盖正文，approve/deprecate 仅原子改写状态与审批字段。
- 新版本新文件、版本号 = 现有最大版本 +1；被 evidence 引用的版本不提供删除入口。
- 每次写前重读 + `.lock` 串行；坏文件/identity 不符/hash 不符返回 `corrupt`，不静默跳过。
- `currentApproved` 取最高 approved 版本；corrupt 或无 approved 不返回旧版本（fail closed）。
- S1–S5 待拍板：MVP 默认 owner 自批、clause_refs 1–20、append-only、无 UI/API、不回退全文；CLI 输出标注“待拍板可回退”。

## 约束

- 路径 `<protocol_id>` 只允许 `[A-Za-z0-9][A-Za-z0-9._-]*`，防止穿越。
- 不输出/记录摘要正文到 stdout；CLI 只输出 path/hash/状态摘要。
- 单文件 ≤300 行；不引入数据库/网络依赖。
