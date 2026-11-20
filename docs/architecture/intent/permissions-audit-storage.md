# Intent Contract 权限、审计与存储

> **用途**：定义谁能对契约做什么（principal/权限矩阵/执行层）、审计层与可见层如何分离（评论 resolved/retracted/redacted）、append-only 事件存在哪、如何保留/导出/重放，以及与任务/Design Lab 的存储级绑定。
> **目标读者**：dev-implementer、dev-reviewer、Lead、design-lead（UI 需要知道的可见性规则）、后续运维/合规维护者。
> **关联文档**：[`domain-model.md`](domain-model.md)、[`event-schema-and-state-machine.md`](event-schema-and-state-machine.md)、[`open-questions.md`](open-questions.md)（权限/存储待拍板项）；先例 `src/daemon/decisions/decision-store.ts`（append-only + 幂等）、`src/tasks/board-lock.ts`（跨进程锁）。
> **状态**：定义 v0.1（2026-11-20，product-architect，task-142/143）；**存储与权限均未实现**；P0/P1/P2 分层见 §9。**用户身份信任模型已拍板（task-143）：P0 = A（loopback + actor 协议，明确标注非安全权限）；P1 = B（Electron IPC/一次性 token）。** 见 §1.1 与 [`open-questions.md`](open-questions.md) Q8。

## 1. Principal（谁在行动）

| principal | 定义 | MVP 来源 | 说明 |
|---|---|---|---|
| `user` | 用户本人 | 用户通道（Chorus UI / DSH 会话确认） | **唯一**可 confirm/reject；用户不是“某个 agent 冒充” |
| `agent` | 任一 Agent 进程（Lead/owner/dev 等） | daemon 内部调用方 | 可 draft/submit/comment；`owner` 是 agent 在契约上的角色 |
| `owner` | 契约的业务 owner（agent 身份） | 创建契约时记录 | 拥有 revision 操作权；不等于“可以确认” |
| `system` | daemon/投影/迁移等系统动作 | 系统内部 | 只能产生系统类事件（P1 过期等）；**不得**产生用户决策 |

### 1.1 用户身份信任模型（已拍板，2026-11-20）

**拍板结论（用户通过 Lead，task-143）**：**P0 = A**（loopback + `actor` 协议约定，明确标注“非安全权限”，不阻塞 MVP）；**P1 = B**（Chorus UI 专用通道：Electron 主进程 IPC/一次性 token，daemon 只接受来自用户通道的 `actor=user` 写请求）。P2 才考虑 OS 账户/多用户隔离。

| 阶段 | 信任模型 | 能保证 | 不能保证 |
|---|---|---|---|
| **P0 = A（当前）** | daemon 只监听 loopback，无认证；`actor=user` 是**协议约定** | 流程正确：UI 不暴露 Agent 确认入口、API 拒绝 agent actor、审计记录 actor 字符串 | **不防本机任意进程伪造 user**；不是安全边界 |
| **P1 = B** | daemon 启动生成一次性 token，只注入 Electron 渲染进程；用户通道写请求带 token；agent/API 只能发 agent 事件 | 非用户通道调用无法写入 `review.confirmed/rejected`（403/拒绝）；token 不落日志/不进导出 | 不防 OS 级/内核级攻击（P2 范围） |
| **P2** | OS 账户/多用户隔离 | 多用户/角色权限 | 不在当前范围 |

**P0 限制声明（必须原样保留；对外说明/UI 帮助/交付报告不得省略）**：

1. P0 **没有用户认证**：`actor=user` 只表示“调用方声明自己是用户”，daemon 无法证明真实人类身份；本机任意进程理论上可伪造。
2. 因此“仅用户可确认”在 P0 是**产品流程约束**，**不是安全权限**；不得写成“已实现身份权限/已实现用户认证/安全审批”。
3. 审计能证明“事件记录里 actor=user + 时间 + 内容 hash”，**不能**证明“某个真实人点击了确认”；对外审计表述须区分这两件事。
4. 该限制不阻塞 P0 的 DSH 过渡与 MVP 验证；但**任何对外宣称“仅用户确认”之前，必须满足 P1 升级条件**（见下）。

**P1 升级条件（B 的验收门槛，已拍板方向；具体实现另立任务）**：

- **触发**：Chorus Intent Confirm UI 接线（实现切片 I3）之前或同时；首次对用户/外部宣称“仅用户确认”之前必须完成。
- **机制**：daemon 启动时生成一次性/会话 token（随机、足够熵），仅通过 Electron 主进程 IPC 注入渲染进程；token 不写入日志、不进入导出的 manifest/事件、不落 `.chorus`；写接口校验 token 后才接受 `actor=user`，否则 403。
- **验收（负例必测）**：① 普通 HTTP/agent 调用携带 `actor=user`（无 token/错 token）→ 403 且不追加事件；② 正确 token 的确认/拒绝 → 成功且事件 actor=user；③ 日志/导出/错误信息中不出现 token；④ token 失效/daemon 重启后旧 token 不可用。
- **降级/回退**：若 P1 token 机制延期，产品保持 P0 并继续标注限制，不得提前对外宣称安全；不得用“UI 隐藏按钮”冒充认证。

> 业务权限矩阵（§2）不因 A→B 改变：变的只是“user 声明的可信来源”，不是谁能确认。决策记录与用户原话由 Lead 在 `todo/decisions.md` / `docs/chronicle/` 登记（本文件只落业务规则）。

## 2. 权限矩阵（MVP）

| 动作 | user | owner agent | 其他 agent | system | 执行层 |
|---|---|---|---|---|---|
| 创建契约（首版 revision.opened） | — | ✅ | — | — | API 校验 owner 声明 |
| 开新 revision / submit / withdraw | — | ✅ | — | — | API + reducer |
| **confirm / reject** | **✅** | ❌ 403 | ❌ 403 | ❌ | API + reducer（双保险） |
| comment.added | ✅ | ✅ | ✅ | — | API + reducer |
| comment.resolved | ✅ | ✅（只 resolve） | ❌ | — | 按 Q2 拍板前默认：user/owner |
| comment.retracted | ✅（任意） | ✅（仅自己的） | ✅（仅自己的） | — | author 校验 |
| comment.redacted（P1） | ✅ | — | — | — | 仅 user（合规动作） |
| 读取投影/审计视图 | ✅ | ✅ | ✅ | ✅ | GET |
| 导出（P1） | ✅ | ✅ | ❌ | — | 读权限 |
| 设置 status / 改历史事件 | ❌ | ❌ | ❌ | ❌ | **无接口**（405/不存在） |

- **UI 层**：Agent 视角不显示/禁用确认按钮（design-lead 规范）；但**UI 隐藏不算权限**，API/reducer 必须拒绝。
- **reducer 双保险**：即使 API 被绕过，重放时发现 `review.confirmed` 的 actor.kind≠user → 视为非法事件并告警（fail-closed 写入，fail-soft 读并报告）。
- **P0/P1 信任边界**：P0 的 `user` 判定是 actor 协议（非安全，见 §1.1）；P1 升级为 Electron IPC/一次性 token 后，同一权限矩阵不变，只是 `user` 声明的来源受信。任何实现都不得用 UI 隐藏替代 API/reducer 校验。

## 3. 执行层与失败模式

| 层 | 检查 | 失败表现 |
|---|---|---|
| UI（design-lead） | 只给用户显示确认/拒绝；Agent 视角禁用 | 无按钮；但不得作为安全边界 |
| API（daemon） | 从请求推导 actor；校验 principal×动作；draining 503 | 403/409/503；优先级：403 > body 校验 |
| Reducer（投影） | 校验事件 actor/状态/hash/终局唯一 | 写入拒绝；读时告警 |
| 审计工具 | 事件不可变、supersede 无手工、I1–I10 不变量 | 报告违反（不静默修复） |

## 4. 审计层与可见层

### 4.1 两层定义

| 层 | 内容 | 是否可改 |
|---|---|---|
| **审计层** | 全部事件（含评论正文、作者、时间、revision/hash、actor、seq） | **不可改、不可硬删** |
| **可见层** | 由最新事件派生的评论可见性（open/resolved/retracted/redacted）与可见正文 | 随新事件变化，可重建 |

### 4.2 评论治理规则

| 规则 | 说明 |
|---|---|
| 不可编辑 | `comment.added` 后无 edit；更正用新评论或 retract + 新评论 |
| resolve | 表示“已处理/已答复”；新建 `comment.resolved` 事件；不删除正文；UI 默认隐藏/可筛选 |
| retract | 作者撤回（软删除）；新建 `comment.retracted`；UI 显示“已撤回”占位，不显示正文 |
| redact（P1） | 合规 tombstone：`comment.redacted` 记录 `reason` + `content_hash`，可见正文替换为 `[redacted]`；原正文仍在审计层（除非采用 §7.4 的可选加密擦除） |
| 硬删除 | **MVP 不做**；是否永远不做/如何合规，见 Q4 |
| 可见性默认 | open 显示；resolved 默认隐藏；retracted 占位；审计视图可看全部（权限 Q3） |
| 评论不改状态 | 任何评论/治理事件都不改变契约/revision 状态（用户拍板 #10/#11） |

### 4.3 可见性与角色

- 默认所有 principal 可见 open 评论；resolved/retracted 默认折叠；审计视图的查看权限待 Q3 拍板。
- Agent 读取投影时同样遵守可见层（不是“Agent 能看全部”）；审计视图是否对 Agent 开放由 Q3 决定，**默认推荐不开放给普通 agent**（避免把已撤回内容重新注入上下文）。
- 评论正文可能含敏感信息：导出/重放工具必须遵守同一可见性还是全量审计，见 Q5。

## 5. 存储（P0 本地 append-only）

### 5.1 目录布局（建议，工作区相对路径）

```text
.chorus/intent/
  events.jsonl              # ContractEvent 唯一事实源（append-only，一行一事件）
  events.lock               # 跨进程写锁（复用 withBoardLock 语义：wx 创建 + 重试 + 锁内重读）
  blobs/<sha256>.json       # revision 规范化内容（content-addressed；不可变）
  projection.json           # 投影缓存（可删；带 last_seq/projection_version）
  exports/<timestamp>/      # 手动导出（events.jsonl + manifest.json + projection 摘要）
```

- **workspace 作用域**：`.chorus/` 属于当前工作区；多工作区时各自独立，不跨工作区合并（P1 迁移用导出/导入 + 校验）。
- **不放进 metrics events**：`.chorus/metrics/events.jsonl` 是任务/流程指标流，语义与严格性不同；Intent 事件独立。
- **不放进 git**：`.chorus/` 为运行态；导出/备份走 `exports/` 或用户指定路径（是否入库由 Lead/用户决定，见 Q5）。
- **blob 内容不可变**：同一 hash 只写一次；写前若已存在则校验一致（不一致=冲突，拒绝）。

### 5.2 内容规范化与哈希（确认绑定算法）

1. 内容 = `domain-model.md` §3.4 的结构化字段；**不含** status/确认人/时间/changelog 之外的运行态。
2. JSON 规范化：UTF-8、NFC、对象键按字典序、无多余空白（`JSON.stringify` 后不依赖属性顺序的稳定序列化器）；数组保序。
3. `content_hash = "sha256:" + hex(sha256(canonicalBytes))`。
4. 同一内容不同人/时间生成必须得到同一 hash；哈希不覆盖 `changelog`、`status`、`confirmed_at/by`。
5. `review.confirmed/rejected` 事件必须携带 `revision_hash`，reducer 校验一致（否则 `hash-mismatch`）。

### 5.3 写路径与崩溃一致性

- 写入顺序：获锁 → 重读事件 → 校验守卫 → 分配 seq → 序列化 → **单次 append 一行 + 换行** → 释放锁。
- **不重写历史行**；不提供 truncate/delete API。
- 崩溃恢复：
  - 末行不完整（torn tail）→ 读取跳过并报告 `skippedLines`，**不自动截断**；
  - 修复必须显式执行恢复命令（P1），并记录审计（谁在何时截断了哪个字节区间）；
  - seq 空洞/重复 → 读取报告 `gaps/duplicates`，投影标记 degraded；需人工排查，不静默重排。
- 锁语义：与 `src/tasks/board-lock` 一致——`openSync(lock,'wx')`、有限重试、`finally` 释放；**获锁后必须重新加载**（B0-1 F1 教训：last-write-wins 会丢更新）。

## 6. 保留（Retention）

| 对象 | P0 | P1（待 Q5 拍板） | P2 |
|---|---|---|---|
| 事件 | 永久保留（体量小，审计必需） | 可按工作区导出归档；不删除 | 归档/冷存储 |
| revision 内容 blob | 永久保留（confirmed 契约必须可复核） | 同上 | 内容加密/密钥管理 |
| 评论正文 | 永久保留（审计层） | 可按 redact tombstone 处理敏感内容；是否真正擦除见 Q4 | 可选加密擦除 |
| 投影缓存 | 可随时删除/重建 | — | — |

- **原则**：审计需求优先于存储成本；MVP 不设自动过期，避免“到期后无法复核确认”。自动过期若要做，必须新增 system 事件且用户拍板（Q7 升级阈值之外）。

## 7. 导出与重放

### 7.1 导出（P1，MVP 可先做最小版）

- 导出内容：`events.jsonl`（按 contract/seq 排序的原始事件）+ `manifest.json`（导出时间、schema 版本、事件数、每 contract `last_seq`、文件 sha256）+ 可选 projection 摘要。
- 导出是**只读**操作；不改变事件/状态。
- 导出是否包含 retracted/redacted 正文：默认包含审计原文（审计完整性），但需 Q3/Q5 决定；若用于对外分享，提供“可见层视图”导出（不含已撤回正文）。

### 7.2 重放校验

- `replay(export)` 必须重建出与导出时相同的 projection 摘要（contract 状态、评论可见性、badge 计数、last_seq）。
- 重放工具不依赖当前时间/网络；冲突或不一致 → 报告，不“修正后继续”。
- 用途：审计复核、迁移、缓存重建、损坏恢复。

### 7.3 迁移（多工作区/P2）

- 导出 → 导入到目标工作区 → 重放校验 → 标记 source/target；**不合并不同工作区的同 contract_id**（ULID 理论上唯一，若冲突需人工裁决）。
- 迁移必须保留 actor 与时间（`at`），不重写事件。

### 7.4 可选：合规擦除（P2，未定）

若法律要求真正删除正文：可采用**每条评论独立加密密钥**，`comment.redacted` 只销毁密钥（crypto-erasure）；审计链与 hash 保留，正文不可恢复。该方案复杂、需用户拍板（Q4），MVP 不做。

## 8. 与 Task / Design Lab 的存储绑定

| 绑定 | P0 | P1 |
|---|---|---|
| Task → Intent | 任务描述/验收里写 contract path + revision/version/hash；Lead 人工门禁 | 任务板增加 `intent_ref` 字段；Gate 机器校验 projection；语义变更回写任务 stale 标记 |
| Intent → Task | 契约 `refs.tasks` 可手写任务 ID（可选） | 自动双向索引（由任务板写入） |
| Design Lab → Intent | `prototype_refs` 记录原型路径/版本/hash（讨论资产） | Design Lab 原型库与 revision 关联、回放；语义变更触发重确认 |
| Intent → Chronicle | `original_words` 存 chronicle ID，不复制原文 | 校验引用存在性与时间戳 |
| Intent → Decision | 确认/拒绝可被记为一条决策索引（P1），但 **intent events 是权威** | 统一审阅 inbox 视图（读投影，不合并存储） |

## 9. MVP / P1 / P2 分层

| 能力 | P0（MVP） | P1 | P2 |
|---|---|---|---|
| 事件存储/reducer/投影 | ✅ 本地 JSONL + 内存投影重建 | 导出/重放校验、恢复命令 | 归档/冷存储 |
| 权限 | actor 协议层 403；UI 不暴露 Agent 确认；**明确标注非安全权限（A，已拍板）** | **B：Electron IPC/一次性 token 绑定用户通道（已拍板；升级条件见 §1.1）** | OS 账户/多用户隔离 |
| 评论治理 | added / resolved / retracted（可见层） | redacted tombstone、审计视图权限、筛选 | crypto-erasure |
| 保留 | 永久保留、无删除 | 保留策略/归档/导出 | 合规擦除 |
| 关联 | 契约内 `refs` 字段 + 人工门禁 | 任务板 `intent_ref` 机器校验、Design Lab 关联 | 跨工作区迁移 |
| 状态 | 4 契约状态 + 6 revision 派生状态 | superseded 契约级、owner 变更、过期 | 多用户组织 |

## 10. 安全/隐私备注（必须如实呈现）

- P0 无认证（已拍板 A）：loopback 上任何本机进程可声称 `actor=user`；因此“仅用户确认”是**产品流程约束**，不是安全边界。对外说明不得写成“已实现身份权限”；P1（已拍板 B）按 §1.1 的升级条件补 UI 专用 token 通道后，才可宣称“仅用户通道可确认”。
- 事件/评论正文可能包含敏感信息；导出/审计视图需按 Q3/Q5 拍板限制。
- 不在日志/导出 manifest 中写密钥或用户通道 token；不记录完整本机绝对路径（沿用仓库“不写密钥/个人信息/绝对本机路径”约束）。

## 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-20 | v0 | 首版（task-142）：principal/权限矩阵/执行层、审计层与可见层、评论治理、存储布局/哈希/崩溃一致性、保留/导出/重放、Task/Design Lab 绑定、P0/P1/P2 分层、认证现实 | product-architect |
| 2026-11-20 | v0.1 | task-143：记录用户身份信任模型拍板（P0=A loopback+actor 协议、标注非安全权限；P1=B Electron IPC/一次性 token）；补 P0 限制声明、P1 升级触发/机制/负例验收/回退；修正旧 Q1→Q8 引用；同步 §2/§9/§10 | product-architect |
