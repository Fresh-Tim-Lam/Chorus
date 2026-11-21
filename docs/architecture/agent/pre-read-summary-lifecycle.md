# ProtocolSummary 工件与审批流程（MVP 最小 / P1 扩展）

> **用途**：定义 `ProtocolSummaryRef` 的**创建、审批、版本、失效、存储、证据绑定**与**owner / Lead / user 边界**；回答“摘要谁写、谁批、怎么变、何时 stale、何时允许回退全文、UI/API 预留什么”。是 task-174 任务 B 的落地设计；任务 A 的拍板数据包见 [`pre-read-decision-pack.md`](pre-read-decision-pack.md)。
> **目标读者**：dev-implementer、dev-reviewer、Lead、Protocol owner、design-lead（P1 UI）、用户。
> **关联文档**：[`pre-read-protocols.md`](pre-read-protocols.md) §4.8、[`pre-read-schema.md`](pre-read-schema.md)（`ProtocolSummaryRef` 字段）、[`pre-read-gate.md`](pre-read-gate.md) §6.2、[`pre-read-options.md`](pre-read-options.md)（S1–S5 待拍板）、[`../concepts/protocol-contract-spec.md`](../concepts/protocol-contract-spec.md)、[`../../../src/contracts/decision/protocol.ts`](../../../src/contracts/decision/protocol.ts)（Decision 协议）。
> **状态**：设计 v0（2026-11-21，product-architect，task-174）；**未实现**；MVP 最小流程已定义，P1 扩展待 S1–S5 拍板。

## 0. 一句话

> Protocol owner 编写并审批**关键条款摘要**；摘要按 `summary_version` 不可变、内容寻址存储；gate 只投递 `approved` 摘要并绑定 `protocol_hash + summary_version + summary_hash` 到 Read Evidence；摘要缺失/未审批/对不上原文 → **fail closed**（默认不回退全文）。

## 1. 工件模型（`ProtocolSummaryRef`）

| 字段 | 类型 | 规则 |
|---|---|---|
| `protocol_id` | string | 稳定 id；与 Protocol 源一致 |
| `protocol_hash` | sha256 | 权威 Protocol 原文 bytes 的 hash（完整性锚点） |
| `summary_ref` | path/ID | 摘要工件路径；MVP 建议内容寻址（§6） |
| `summary_version` | integer | 从 1 起单调递增；**不可复用/不可原地改版本内容** |
| `summary_hash` | sha256 | 摘要 bytes 的 hash |
| `summary_status` | enum | `draft` / `approved` / `deprecated`；仅 `approved` 可用于 gate |
| `clause_refs` | string[] | 关键条款定位（`path#anchor` / `§x` / 条款 id）；必须能指回原文；数量/长度上限由 S1 定 |
| `approved_by` | string | Protocol owner（或 P1 特批 user）；MVP 必填于 approved |
| `approved_at` | epoch ms | 审批时间 |
| `approval_note` | string? | 审批理由/变更说明（≤200 字，不写正文/密钥） |

- 摘要文本本体存于 `summary_ref` 工件；`ProtocolSummaryRef` 是引用 + 版本/审批元数据。
- 摘要是**派生工件，不是事实源**；与权威 Protocol 冲突时以原文 + `protocol_hash` 为准。

## 2. 创建流程（谁写）

1. **Protocol owner**（协议/规范 owner；团队契约=人/Lead，conventions=各自 owner）修改/确认 Protocol 原文；
2. owner 编写摘要：只写关键条款 + `clause_refs`，不复制全文；
3. owner 通过受控入口登记摘要工件（MVP：开发 CLI/文件；P1：UI/API），系统计算 `summary_hash`，状态默认 `draft`；
4. owner 审批（显式 `approve` 动作）→ `approved` + `approved_by/at/note`；写审计；
5. agent 配置引用 `protocol_id + protocol_hash + summary_ref/version/hash`；运行时校验 `approved` 后才能投递。

**禁止**：consumer agent 自写/自改摘要；agent 不能把摘要状态改为 approved；不能绕过 owner 直接改 `summary_ref` 内容（hash 校验失败）。

## 3. 审批边界（owner vs Lead vs user）

| 角色 | 可做什么 | 不可做什么 |
|---|---|---|
| **Protocol owner** | 编写/提交摘要；审批普通摘要；deprecate 旧版本；说明变更 | 不得越过自己 owner 范围批准他人协议；不得改用户已拍板条款语义 |
| **Lead** | 作为被指定的团队契约 owner 时按 owner 流程；协调/催办；可拒绝不完整摘要 | 默认不替其他 owner 审批语义；不替代用户对业务范围的拍板 |
| **user** | 对**用户可见/高风险/涉及范围变更**的摘要行使审批/否决；P1 UI 可 override | 不参与日常所有摘要逐条审批（避免瓶颈） |
| **consumer agent** | 只读 + 使用；可报告“摘要缺失/过期” | 不能写/批/改摘要；不能把“读过摘要”当理解/确认 |

**MVP 默认**：普通摘要由 owner 自批；仅当摘要对应 **用户可见契约/高风险/删除用户已确认条款** 时，需 user 审批（S2 待拍板）。
**P0 信任限制**：本地无认证，`approved_by` 是协议约定，不是密码学签名；P1 加认证/签名（§7）。

## 4. 版本与失效（stale）

```text
Protocol 原文变化 → protocol_hash 变
        ├─ owner 未更新摘要 → 摘要 stale（summary_hash 对不上/未 bump）→ fail closed
        └─ owner 更新摘要 → summary_version+1、新 summary_hash、重新 approved → 可投递
```

- **version 递增**：内容变更必 +1；`deprecated` 旧版本保留，不删除（§6）；不允许同版本改内容。
- **stale 判定**（任一成立）：
  1. `protocol_hash` ≠ 当前原文 hash；
  2. `summary_hash` ≠ 工件实际 hash；
  3. `summary_status != approved`（draft/deprecated）；
  4. `summary_version` < 当前 approved 版本（被新版本取代）；
  5. 配置引用的 version/hash 与当前工件不符。
- **证据绑定**：Read Evidence 记 `protocol_hash + summary_version + summary_hash + clause_refs? + summary_bytes`；完成校验时任一变化 → evidence `stale`，需重投（沿用 gate §4.3）。
- **不允许**：源变了但摘要/证据照用；静默回退旧摘要；把 stale 当 passed。

## 5. 回退全文（fallback）条件

**默认：不回退全文**；摘要缺失/未审批/stale → fail closed（不静默投全文）。

P1 可评估的**受控回退**（需 owner 显式设置 `fallback_full: true` + 用户/Lead 批准策略）：
1. 摘要缺失/未审批，但 Protocol 全文存在且完整；
2. 全文在本次 budget_profile 预算内（bytes）；
3. 该 Protocol 未被标记“仅摘要可投递”（如高敏/长文）；
4. Evidence 显式记 `delivery=full`、reason、全文 hash、truncated；
5. 回退仍不得绕过 owner/审批（没有 approved 摘要不等于可以随便投全文）。

> 回退条件本身是待拍板项 **S3**（见 decision pack）；MVP 建议 A（不回退，fail closed）。

## 6. 存储与保留

- **路径（MVP 建议）**：`.chorus/agents/pre-read/summaries/<protocol_id>/<summary_version>.json`，内容寻址 + 不可变；索引/投影可重建。
- 工件内容：`{protocol_id, protocol_hash, summary_version, summary_text, clause_refs, summary_hash, status, approved_by, approved_at, approval_note}`；不写密钥/正文以外的敏感信息。
- **append-only**：新版本新文件；旧版本保留；被 Read Evidence 引用的版本**不得删除**（保留期至少与 evidence 保留期一致）。
- 可导出/审计：按 protocol_id/version 列出、校验 hash、追踪审批人/时间；P1 可接对象存储/签名。
- `.chorus/**` 是运行数据（gitignored）；摘要工件的**来源/审批记录**需可重建（审批记录另行登记/审计）。

## 7. MVP 最小流程（6 步）

1. owner 确认 Protocol 原文 → 得 `protocol_hash`；
2. owner 写摘要（关键条款+clause_refs）→ 登记为 `draft`；
3. owner `approve` → `approved`（记录 approved_by/at/note，审计）；
4. agent 配置引用（protocol_id+hash+summary_ref+version+hash）；
5. gate 校验 approved + hash 匹配 → 投递摘要 + 写 Read Evidence（绑定 protocol_hash+summary_version+summary_hash）；
6. 原文/摘要变化 → 版本+1/重新审批；旧 evidence stale；未更新则 fail closed。

**P1 扩展**：摘要编辑/评审 UI、diff（关键条款变更）、自动检测原文变化并提醒 owner、签名/认证、多级审批（高风险→user）、回退全文策略、摘要质量指标、跨工作区同步。

## 8. 审批 UI/API 预留（P1，不实现）

| 动作 | API（P1 预留） | UI（design-lead） |
|---|---|---|
| 列出摘要/版本 | `GET /api/pre-read/protocols/:id/summaries` | Protocol 摘要列表 + 状态 |
| 提交 draft | `POST /api/pre-read/protocols/:id/summaries`（owner only） | 摘要编辑器（条款选择） |
| 审批 | `POST /api/pre-read/protocols/:id/summaries/:version/approve`（owner；高风险 user） | 审批卡/理由/证据 |
| 废弃 | `POST .../:version/deprecate`（owner） | 版本时间线 |
| 校验/差异 | `GET .../diff?from=&to=` | 关键条款 diff/stale 告警 |

> MVP 不建 UI；owner 通过开发 CLI/受控文件登记（P0）。API/UI 只定义契约，具体交互归 design-lead；不得新增未定义状态。

## 9. 待拍板（S1–S5 摘要审批细节）

| # | 问题 | MVP 建议 | 决策包 |
|---|---|---|---|
| S1 | 关键条款粒度/数量/维护者 | owner 选条款 + clause_refs，数量/bytes 上限 | decision pack `S1` |
| S2 | 审批边界：owner vs user | 普通 owner 自批；用户可见/高风险需 user | `S2` |
| S3 | 何时允许回退全文 | MVP 不回退，fail closed | `S3` |
| S4 | 存储/保留 | 内容寻址 append-only，引用版本不删 | `S4` |
| S5 | 审批 UI/API 何时做 | P1；MVP 无 UI | `S5` |

## 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-21 | v0 | 首版（task-174）：ProtocolSummaryRef 创建/审批/版本/失效/存储/回退/证据绑定、MVP 6 步流程、P1 UI/API 预留、S1–S5 待拍板 | product-architect |
