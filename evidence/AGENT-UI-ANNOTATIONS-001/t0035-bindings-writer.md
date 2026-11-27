# T-0035 — D-238 per-agent 绑定写入器 API 与矩阵落盘

> schema: chorus/evidence-note/v1
> task: T-0035（**未**在任务板标记 complete）
> decisions: D-228 / D-230 / D-233 / D-238；不变量 L10 / L12 / L13
> date: 2026-11-27
> status: implementation-written-gates-green-self-reported-**not-accepted**
> basis: `todo/decisions.md` D-238、`evidence/AGENT-UI-ANNOTATIONS-001/per-agent-bindings-approval-d238.md`、`docs/design/0029-tool-registry.md` R11/R17/R21、`team/tools.json`（chorus/tool-registry/v2）、`team/agent-bindings.json`（chorus/agent-bindings/v1）

## 1. 实际写入

| 文件 | 内容 | SHA-256 / 行数 |
|---|---|---|
| `src/team-bindings/README.md` | 职责 / 边界 / 依赖 / 设计取舍 / 约束 五段语料 | `76f7d1f8…` / 39 行 |
| `src/team-bindings/writer.ts` | 唯一程序化写入器：精确 id + 细项校验、高风险审批校验、原子写、追加审计、同入口回滚 | `074e4ff2…` / 250 行（≤300） |
| `src/team-bindings/d238.ts` | D-238 批准的 12-agent 矩阵、3 条高风险用户批准、store 元数据（数据，不是权限来源） | `bc82ac86…` / 58 行（≤300） |
| `tests/unit/t0035-bindings-writer.test.ts` | 14 个用例：校验拒绝、审批伪造拒绝、原子/审计/回滚、矩阵与仓库不变量 | `e27a032f…` / 246 行（≤400） |
| `team/agent-bindings.json` | 经 API 落盘：12 个 agent、9 条高风险批准、24 条 append-only 审计、回滚快照、状态元数据 | `ab197ca4…` / 940 行 |
| `tests/unit/t0029-agent-bindings.test.ts` | 两处陈旧断言随 D-238 事实更新（零绑定→12 绑定；已绑定 id 不再 BINDING_ABSENT） | `d8a16808…` |
| `src/README.md` | 新增一行模块索引 `team-bindings/README.md`（G8 强制，dev-implementer `src/` 写域） | `a669a56b…` |

`team/tools.json` 未改（13 条 `declared` 工具本体字节稳定）；未改 CSS、`todo/`、任务状态、manifest、其它证据或索引；未写 `docs/`。后两项（更新 t0029 断言、src 索引）是 `pnpm check` 与既有测试对新事实的必然要求，已在派发前告知 Lead，**不是**对原始写域枚举的扩张。

## 2. API 契约（可机器复核）

`src/team-bindings/writer.ts` 导出 `writeAgentBinding` / `applyApprovedMatrix` / `rollbackAgentBinding` / `BindingsWriterError` / `AuditRecord` 及 `DECISION_REF='D-238'`、`STORE_SCHEMA`。

1. **校验**：`toolIds` 逐项在 `team/tools.json` 的 `tools[]` 按精确 id 索引（Map，不受原型链污染）；未知 id → `TOOL_ID_UNRESOLVED` 并列出原值；粗组 → `COARSE_TOOL_ID`；重复 → `DUPLICATE_TOOL_ID`；任何一项失败时零写入。
2. **高风险审批**：仅 `riskLevel=high && autoAuthorize!==true` 的细项（本轮恰为 `chorus.decision.create` / `chorus.task.create` / `chorus.task.claim`）要求调用方提供 `{state:'approved', decisionRef:'D-238', ts, actor:'user'}`；缺失或字段不符 → `HIGH_RISK_NOT_APPROVED`，整次写入失败；落盘只保留 `{state, decisionRef, ts}` 三字段，低/中风险工具**不生成**批准记录。
3. **原子写**：先全量校验，再同目录临时文件 + `renameSync` 替换；按 `agent.id` 精确键控，重写某 agent 不影响其它 agent；失败清理临时文件且不改 store。
4. **审计**：每条恰好 `{ts, actor, agentId, action, toolIds, decisionRef, sha256}` 七字段，`sha256` = 写入后 `agents` 规范 JSON 的 SHA-256；只追加不改写，纠错走新条目 + supersede（L10）。
5. **回滚**：`rollbackAgentBinding` 走同一原子/审计路径，从 `revisions[agentId]` 恢复上一版本（含恢复到无绑定）并追加 `action='rollback'` 审计；无快照 → `NO_ROLLBACK_TARGET`，不猜测上一版本。
6. **不伪造 / 不升级 / 无 role 权威**：`decisionRef` 仅接受 D-238；含 `roleTemplate` / `bindingSource` / `role` / `roleBindings` 的输入被 `ROLE_TEMPLATE_NOT_AUTHORITATIVE` 拒绝；没有任何字段被写成 `runtime-verified`；`tools[].verification` 仍为 `declared`。

## 3. 矩阵应用（经 API，非手改 JSON）

调用：`applyApprovedMatrix({ matrix: D238_MATRIX, approvals: D238_APPROVALS, meta: D238_STORE_META, actor:'dev-implementer' })`。结果：12 个 agent 全部写入，`Object.keys(agents)` 与 D-238 12 个 id 完全一致；9 条高风险批准（lead 3 / dev-implementer 2 / todo-curator 1 / team-architect 3）；全部 12 个 agent 经 T-0029 只读 resolver 解析为 `present`。

审计共 24 条（12 次初次应用 + 12 次元数据措辞修正重放，均为真实 API 写入，append-only 留痕；末条 sha256 = `e0887255477783c4ba815e56394df4b5d30d846df6da65bd2880f61b5c374187`）。`revisions` 保留每次写入前的快照，回滚可用。`status=authoritative-store-materialized-12-agent-bindings-9-approvals`，`verification.bindings=declared-12-agent-bindings-9-approvals-not-runtime-verified`。

## 4. 门禁结果（执行者自报，**须 Lead 亲跑复验**；验收 L0–L6 不因自报通过）

| 命令 | 结果 |
|---|---|
| `pnpm test` | PASS — 153 files / 1051 tests（含本任务 14 tests） |
| `pnpm typecheck` | PASS（exit 0） |
| `pnpm build` | PASS（exit 0；先 `tsc`，再 copy-renderer-contracts） |
| `pnpm check` | PASS — version OK / layout OK / granularity OK / src-layout OK（24 debt WARN：G3:7 G6:4 G7:1，均存量登记）/ shared navigation OK / role contracts OK |

## 5. 明确未做 / 不得误读

- 这只是数据与写入 API 的落地，不是审批流 UI、双栏计数、悬浮窗、调用时拦截或运行时工具桥；高风险批准在调用前已由用户给出，写入器不判定「谁点的批准」。
- 未把任何 tool 升为 `runtime-verified`；未给任何 D-238 之外的 agent 写入绑定；未伪造批准、工具 id 或 decisionRef；role 模板仍不权威。
- D-238 只解决「谁有哪些工具」的数据来源；评审、验收 L0–L4 的 Lead 亲跑、验收 L5 真实 DSH GUI 剧本与验收 L6 用户点检仍 outstanding。
- **T-0035 未在任务板标记 complete**；本证据与门禁自报不构成关闭依据。T-0024 的 L6 关闭按 D-222 仍无效。

## 6. 剩余风险 / 开放参数

- Q20/Q21：审计 TTL、`auditMaxRecords` / `auditMaxBytes` / 归档落点格式在 store 中仍为 `null + explicit-open-parameter`；本轮审计已增长到 24 条，长期有界归档未实现。
- Q22/Q23：悬浮窗跨进程重启持久化、审批执行者（用户 vs Lead）与写入者分工未定；写入器仅以 `actor='user'` + `decisionRef='D-238'` 作为用户提供批准的机器可核条件，不替代治理裁决。
- 24 条审计含一次元数据重放；若评审要求「一次应用一条审计」的纯净历史，需由 Lead 决定是否用同一 API 回滚后重放（会再追加审计，不删除历史）。
- `evidence/README.md` 总索引未登记本文件（该目录不在本任务写域），由 Lead 统一补登。
- 模块索引 `src/README.md` 的新增行与 t0029 两处断言更新已披露；如 Lead 认为应回到原字面写域清单，需在 R1 评审中明确裁决，但 G8 门禁与既有测试将无法通过。
