# Intent Contract 与现有实现的差距

> **用途**：审计“业务语义文档已定义、代码还没实现”的现状，列出可复用的既有先例、不能照搬的原因、P0/P1 实现切片与验收标准；供 Lead 排期、dev-implementer 施工、dev-reviewer 评审。
> **目标读者**：Lead、dev-implementer、dev-reviewer、product-architect（语义一致性验收）、后续维护者。
> **关联文档**：[`domain-model.md`](domain-model.md)、[`event-schema-and-state-machine.md`](event-schema-and-state-machine.md)、[`permissions-audit-storage.md`](permissions-audit-storage.md)、[`../../design/brand/intent-alignment.md`](../../design/brand/intent-alignment.md)（UI 输入）、[`../../../artifacts/design/main-state-v06/index.html`](../../../artifacts/design/main-state-v06/index.html)（FAKE 原型）。
> **状态**：差距审计 + 规划（2026-11-20，product-architect，task-142）；**未实现**。核验时间 2026-11-20。

## 0. 一句话现状

- **业务语义**：本目录已定义（事件是唯一事实源、状态机、权限、审计、存储、Task/Design Lab 关联）。
- **产品实现**：**零**。没有 `src/intent/`、没有 intent 事件存储、没有 reducer/projection、没有 API、没有真实 UI；现有 `artifacts/design/main-state-v06/index.html` 的 Intent 演示是 **FAKE（内存演示、不写存储）**。
- **既有相邻能力**：任务板持久化 + 跨进程锁（B0-1）、运行时 Decision 存储/API（D-069）可复用**工程模式**，但**语义不同，不能照搬**。
- **门禁**：当前“未 confirmed 不派 dev”只靠 Lead/人工会话确认，**无机器校验**。

## 1. 现状核验（证据）

| 项 | 现状 | 证据（workspace 相对路径） |
|---|---|---|
| Intent 业务代码 | 不存在 | `src/` 下无 `intent/`；`src/daemon/` 无 intent 路由/存储（2026-11-20 核验） |
| Intent 原型 | 仅 FAKE 演示：状态/评论/确认/拒绝都在浏览器内存，刷新即丢；不接后端 | `artifacts/design/main-state-v06/index.html`（`intentDemo` 内存对象、`intentEvent()` 仅拼字符串） |
| 设计协议 | v1.3，含事件模型/评论治理/权限草案，放在 brand 文档（业务 owner 错位） | `docs/design/brand/intent-alignment.md` §6.5/§6.6/§10 |
| 概念定义 | v0 概念文档仍写 v1.1、owner=design-lead（漂移） | `docs/architecture/concepts/intent-decision-design.md` |
| 任务板 | 持久 JSONL + 锁内重读；**无** `intent_ref` 字段/契约门禁 | `src/tasks/task-store.ts`、`src/tasks/board-lock.ts`、`.chorus/tasks/board.jsonl` |
| Decision 存储 | append-only **快照**（同 id 后写覆盖读取）+ idempotencyKey + revision + 锁；resolve 仅 user（HTTP 403） | `src/daemon/decisions/decision-store.ts`、`src/daemon/http/decision-routes.ts` |
| daemon API | `src/daemon/http/api.ts` 负责 `/api/*` 分发；已有 read/runtime/decision/dev 路由模块 | `src/daemon/http/api.ts`、`src/daemon/http/*-routes.ts` |
| UI 壳 | MainState 壳已存在；Intent 入口/抽屉未接线 | `src/desktop/renderer/`；原型只在 `artifacts/` |
| 导出/重放 | 无 Intent 导出/重放；Decision 也无（可借鉴任务板 smoke 证据模式） | — |
| 测试 | 无 intent 测试；单测/集成基线以当时 `pnpm test` 输出为准，不得引用旧数字 | `tests/` |

## 2. 差距表（能力 → 目标）

| 能力 | 当前 | 目标（P0） | 差距 |
|---|---|---|---|
| 事件模型 | 无 | `ContractEvent` envelope + 10 类事件 + schema_version | 从零实现 |
| 状态机 | 只有文档/原型内存 | 契约 4 状态 + revision 6 派生状态的 reducer | 从零实现 |
| 唯一事实源 | 原型内存/设计文档 | `.chorus/intent/events.jsonl` append-only | 从零实现 |
| 幂等/并发 | 无 | event_id 去重 + client_nonce + 终局唯一 + 锁内重读 | 复用锁模式，业务逻辑新 |
| projection | 无 | 契约摘要/revision/评论可见层/badge/审计视图可重放 | 从零实现 |
| 权限 | 无（原型无后端） | user-only confirm/reject 403；owner agent 校验；无 status 接口 | 复用 decision-routes 的 403 模式 |
| 评论治理 | 原型列表 | added/resolved/retracted 可见层 + 审计层不可改 | 从零实现 |
| 存储 | 无 | `.chorus/intent/` + 内容 blob + projection 缓存 | 从零实现 |
| 导出/重放 | 无 | 导出 JSONL+manifest；replay 校验（P1 可先做最小版） | 从零实现 |
| Task 门禁 | 人工 | 任务/派发校验 confirmed + hash 一致 | 任务板 schema 改动（P1） |
| Design Lab 关联 | 无 | `prototype_refs` + 语义变更重确认 | P1/P2（Design Lab 规划中） |
| UI | FAKE 原型 | 真实面板接线 projection；确认/评论/拒绝；Agent 视角禁用 | 需 design-lead UI 规范 + dev 实现 |

## 3. 可复用 vs 不可照搬

### 3.1 可复用（工程模式）

| 先例 | 可复用点 | 注意 |
|---|---|---|
| `src/tasks/board-lock.ts` | 跨进程锁：`wx` 创建、重试、finally 释放；**获锁后重读**（B0-1 F1 lost-update 修复） | Intent 用独立锁文件 `.chorus/intent/events.lock`；不要复用 board 锁路径 |
| `src/daemon/decisions/decision-store.ts` | append-only JSONL、mkdir、坏行跳过、idempotencyKey、revision、重启恢复 | **它存的是快照（last-write-wins），不是事件**；Intent 必须事件化 + reducer，不能照抄 |
| `src/daemon/http/decision-routes.ts` | `actor=user` 校验返回 403、`draining` 503、状态码映射、body 校验 | 可复用路由/错误风格；Intent 需额外 hash/stale/终局唯一校验 |
| `src/daemon/http/api.ts` | `/api/*` 分发与路由模块拆分 | 新增 `intent-routes` 挂载点 |
| `artifacts/design/main-state-v06/index.html` | 面板结构/字段/交互顺序（confirm/comment/reject、badge、事件日志） | **只作 UI 输入**；不得把 FAKE 内存当实现，不得让 UI 定义业务状态 |
| `artifacts/s3c`/`s3b2` 等证据模式 | 真实 Electron/L5 证据、日志/截图路径规范 | 验收证据沿用 |

### 3.2 不可照搬（语义不同）

1. **不要扩展 DecisionStore 承载 Intent**：Decision 是“选项待拍板”，Intent 是“整版确认/拒绝 + 版本历史 + 评论治理”；Decision 的“快照后写覆盖读取”会丢掉 Intent 审计所需的历史。
2. **不要复用 `.chorus/metrics/events.jsonl`**：那是指标/流程事件；Intent 需要 hash 绑定、权限、终局唯一、逐契约 seq。
3. **不要复用 `/api/decisions` 的 status 字段语义**：Intent 没有可写 status；确认/拒绝是终局事件。
4. **不要用“手工 status 字段 + 直接写投影”走捷径**：违反业务硬约束（README §5），会导致无法重放/审计。

## 4. P0 实现切片（建议顺序）

> 每片独立可验收；Lead 可拆任务/并行，但 **I1 必须先于 I2/I3**（语义内核先固化），I2 先于 I3（UI 依赖真实投影）。

### I1 领域内核（无 API/UI）

- 内容：`src/intent/` 的 event 类型/校验、canonical content + hash、append store（锁内重读）、reducer/projection、replay；`.chorus/intent/` 初始化。
- 必须覆盖：状态机转换表（T1–T10）、非法转换、幂等（event_id/client_nonce）、终局唯一、stale/hash-mismatch、seq 连续、坏行/重放确定性。
- 验收：`pnpm typecheck` + `pnpm test`；新增单测覆盖上述边界；同一事件序列两次重放 projection 摘要一致；**不接 API/UI**。

### I2 daemon API

- 内容：`src/daemon/http/intent-routes.ts` + `api.ts` 挂载；事件写入/查询/审计视图；403/409/400/503 映射；无 status 端点（负例测试）。
- 验收：HTTP 集成测试覆盖 user-only 403、非 owner 403、重复 nonce 幂等、并发 confirm/reject 只有一方成功、PATCH/PUT status 返回 405/404、draining 503。

### I3 Electron UI 接线（依赖 I2 + design-lead UI 规范）

- 内容：最左 Activity 栏入口 + badge（projection 计数）、面板/抽屉读 projection、confirm/comment/reject composer、评论治理操作、Agent 视角禁用确认。
- 约束：UI 只消费 projection；不新增业务状态；不直接写事件以外的东西。
- 验收：真实 Electron/L5 剧本（用户确认→状态变 confirmed→badge 消失；拒绝→回 draft；评论→刷新后仍在）；L6 用户点检。

### I4 审计/导出/重放

- 内容：导出 `events.jsonl + manifest.json`、replay 校验命令、坏行/seq 空洞报告、恢复流程（显式、有审计）。
- 验收：导出→重放摘要一致；构造 torn tail 后读取报告而不崩溃；恢复需显式命令。

### I5 任务门禁 + Design Lab（P1）

- 内容：任务板 `intent_ref`；Lead Gate 机器校验；Design Lab `prototype_refs` 关联与语义变更检测。
- 验收：未 confirmed 的任务派发被拒；confirmed 后放行；契约新版本 confirmed 后旧引用任务标记 stale。

## 5. 阻塞项 / 依赖（实现前必须确认）

| 项 | 影响 | 来源 | 建议 |
|---|---|---|---|
| **Q13 内容载体（JSON vs Markdown）** | 直接决定 I1 的 hash 算法与内容校验；**最应早拍板** | [`open-questions.md`](open-questions.md) Q13 | 推荐结构化 JSON；若暂不拍板，I1 先做“规范化 JSON”并标注可迁移边界 |
| **Q1 拒绝入口形态** | 影响 I3 composer 与事件产生路径 | 同上 Q1 | 推荐 composer 内 checkbox |
| **Q2 resolve/retract 权限** | 影响 I2 权限矩阵/I3 按钮可见性 | 同上 Q2 | 推荐 A |
| **Q8 用户身份信任模型** | 决定“仅用户确认”能否在 P0 宣称安全 | 同上 Q8 | P0 先协议层，P1 补 UI 专属通道 |
| **Q5 存储保留** | 影响导出/保留实现 | 同上 Q5 | 推荐 P0 永久的本地 JSONL |
| 任务板 schema 改动 | I5 依赖；涉及 `src/tasks/` | 任务板 owner/Lead | 另开任务 |
| Design Lab 未实现 | I5 后端到端阻塞 | `todo/plan.md` | 先做 `prototype_refs` 字段，不阻塞 I1–I4 |

## 6. 明确不做（MVP）

- 不做“设置 status”接口/按钮；不做评论编辑；不做硬删除（除 P1 redacted tombstone）。
- 不做自动过期/自动 supersede（P1 待拍板）。
- 不做逐项确认/blocked UI/diff 展开（P1 升级阈值见 Q7）。
- 不做跨工作区聚合/迁移（P2）。
- 不做多用户/角色体系（P2）。
- 不把设计原型当实现证据；FAKE 原型不得对外称“已实现”。

## 7. 验收用语义检查单（product-architect 评审）

1. 状态是否只由事件派生？是否存在任何直接写 `status` 的路径？
2. `review.confirmed/rejected` 是否只有 user 能产生（API + reducer 双保险）？
3. 确认是否绑定 `revision_id + version + hash`，且 hash 与内容一致？
4. 同一 revision 是否只有一次终局决策？冲突是否 409？
5. 重复点击/重试是否幂等（event_id/nonce）？
6. 并发 confirm/reject 是否最多一个成功（锁内重读）？
7. 评论是否不可编辑、审计不可删、可见层可重建？
8. 事件是否可完整重放并得到同一 projection？
9. 是否复用了 metrics/decisions 存储而混淆语义？
10. 是否越权改动 design/AGENTS/品牌文档（本业务域只写 `docs/architecture/intent/`）？

## 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-20 | v0 | 首版（task-142）：现状核验、差距表、可复用/不可照搬、I1–I5 切片与验收、阻塞项、MVP 不做清单、语义检查单 | product-architect |
