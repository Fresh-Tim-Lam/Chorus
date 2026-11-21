# src/contracts/pre-read/ — Pre-Read 摘要契约

## 职责

- [`protocol.ts`](protocol.ts)：`ProtocolSummaryRef` / `ProtocolSummaryArtifact` 类型、状态枚举、stale reason、freshness context。
- [`validation.ts`](validation.ts)：纯 schema 校验（hash/版本/路径/clause_refs/审批字段/敏感信息）与 `evaluateSummaryFreshness`；无文件、网络、时钟副作用。

## 边界

- 不读写文件、不生成 hash、不持久化、不解析 CLI；存储与 hash 计算在 `src/daemon/pre-read/`。
- 不替代 Protocol 原文事实源；摘要冲突以原文 + `protocol_hash` 为准。
- 不定义 Decision API、不写 `.chorus/decisions.jsonl`、不做认证/签名。

## 依赖

- 仅 TypeScript 标准类型与同文件夹纯模块；下游 `src/daemon/pre-read/`、`src/cli/` 可单向依赖。
- 不受 runtime/daemon/desktop 反向依赖。

## 设计取舍

- 用 snake_case 字段直接对应设计文档 `ProtocolSummaryRef`，避免 DTO 映射层。
- stale 判定做成纯函数，输出来自 artifact/当前 protocol hash/最新 approved 版本/配置引用；任一不满足都 `fresh:false`（fail closed），不静默回退旧摘要或全文。
- approved 字段在 `approved` 状态强制；`deprecated` 可保留历史审批人/时间；`draft` 可无审批字段。
- S1–S5 未拍板：MVP 默认 clause_refs 1–20、owner 自批、不自动回退全文、append-only 存储、无 UI；CLI 输出会标注“待拍板可回退”。

## 约束

- 单文件 ≤300 行；纯校验不抛异常，返回 `{ok:false, detail}`。
- 不接受 key/secret 形态内容；不写 stdout/日志中的敏感值。
- `summary_ref` 必须是安全相对路径/ID，拒绝绝对路径、`..`、反斜杠、NUL、drive letter。
