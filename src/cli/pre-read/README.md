# src/cli/pre-read/ — Pre-Read 摘要 CLI

## 职责

- [`command.ts`](command.ts)：`chorus pre-read summary submit|approve|deprecate|list` 的参数解析、文件读取、输出与退出码。
- 调用 `src/daemon/pre-read/` 的 store；不重复实现校验/hash/存储。

## 边界

- P0 最小开发入口，无 UI/HTTP API；不改 Decision API、不写 `.chorus/decisions.jsonl`。
- 不做认证/签名；`--by` 仅作为 owner 审计字段，consumer 不能 approve 由 store 的 owner-only 检查保证。
- 不输出摘要正文/密钥到 stdout；不伪造成功。

## 依赖

- [`../../daemon/pre-read/summary-store.ts`](../../daemon/pre-read/summary-store.ts)
- [`../../contracts/pre-read/`](../../contracts/pre-read/README.md) 的 schema/stale 语义（经 store 使用）
- Node 标准库 `node:fs`/`node:path`。

## 设计取舍

- 退出码复用项目约定：0 成功 / 1 业务拒绝 / 2 用法或 IO 错误。
- `--protocol` 可传现有 Protocol 文件（自动算 protocol_hash，id 取 basename 或 `--protocol-id`），也可传 id + `--protocol-hash`；避免强制新增 flag。
- submit 读摘要文件并 trim 作为 canonical summary_text；hash 与落盘一致。
- 所有成功输出标注“S1–S5 pending, MVP defaults — 待拍板可回退”，防止把默认当最终拍板。

## 约束

- 单文件 ≤300 行；不写 stdout 密钥；错误信息包含 code/detail 便于审计。
- 只写注入的 workspace root；测试可注入 root 和 now。
