# evidence/D28-L5/ — D28 真实 DSH 会话冒烟证据

> **用途**：记录 D28 运行时接线后，真实 DSH SDK 在只读模式下完成单轮与恢复两轮会话的实测结果；用于 L5 门禁，不冒充 L6 用户点检。
> **目标读者**：用户、Lead、评审员、后续维护者。
> **关联**：[`../../docs/architecture/overview.md`](../../docs/architecture/overview.md) D28、[`../../src/runtime/README.md`](../../src/runtime/README.md)、[`../../AGENTS.md`](../../AGENTS.md) §4 L5。
> **状态**：已产出（2026-11-24）；owner=Lead；绑定 task `D28-L5`；写入后不修改，修正走 amendments。

## 职责

- `result.json`：实测结果，包含首次会话与恢复会话的脱敏输出；
- `env.json`：provider/model、权限模式、凭据来源（不写 key）、HEAD；
- `manifest.json`：源脚本 sha256 与结果文件清单；
- `limitations.md`：本证据不能证明的范围。

## 边界

- 只证明真实 DSH SDK 在只读模式下可起会话并恢复；
- 不证明 Electron GUI、六角色真实并发调度、团队自举或用户验收；
- 不含密钥、token 或个人数据；凭据只记来源 `.env`。

## 依赖

- 源脚本：`artifacts/real-dsh-smoke/smoke.mjs`（临时、可重建）；
- 配置：`.chorus/runtime.json` 的 provider/model（运行时事实，不提交密钥）；
- 会话状态写入隔离目录 `artifacts/real-dsh-smoke/`，未写仓库真实 `.chorus/runtime/`。

## 设计取舍

- 用隔离 dshHome/sessionFile，避免测试污染真实运行时状态；
- 只输出 `finalResponse` 前 200 字与状态字段，错误经 `redactSecrets` 脱敏；
- 正式证据落到 `evidence/`，临时脚本留在 `artifacts/`。

## 约束

- append-only；后续补充只能新增 amendments；
- 任何复核都必须能按 manifest sha 重算源脚本哈希；
- 不得把本证据表述为“团队已迁入 Chorus”或“L6 已通过”。
