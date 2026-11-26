# D-223–D-227 工具注册表裁决留痕

> **用途**：记录用户对 ADR-0029 的拍板。
> **决策**：[`../../todo/decisions.md`](../../todo/decisions.md) D-223 / D-224 / D-225 / D-226 / D-227。
> **状态**：生效，待 ADR/registry 修订。

## 用户裁决

| 决策 | 原话 / 选择 | 落地含义 |
|---|---|---|
| D-223 | “粗细分级” | wrapped 工具同时有粗粒度工具组与细粒度操作项；角色可绑定粗组或细项，UI 按层级展开 |
| D-224 | `team/roles/manifest.json` 的 `toolIds` 字段 | 角色工具绑定权威放角色契约；`team/tools.json` 的 `roleBindings` 降级为示意 |
| D-225 | team-architect + Lead 审核 | `team/tools.json` 日常由 team-architect 维护，Lead 守 R1 门禁 |
| D-226 | unknown + 明确原因 | 未解析 toolId 不伪造、不静默跳过，显示 unknown 并说明绑定 ID 未解析 |
| D-227 | “安全等级分级，可以给用户提审（拍板）” | 工具带 risk level；高风险绑定/调用可升级到用户明确批准，不默认自动授权 |

## 边界

这些是注册表模型与设计约束，不是产品代码实现完成证明。ADR-0029 与 `team/tools.json` 需按本裁决修订，再进入评审与实现决策。
