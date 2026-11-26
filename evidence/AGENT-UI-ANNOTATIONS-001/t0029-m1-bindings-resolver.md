# T-0029 — M1 per-agent bindings store + resolver（foundation only）

> schema: chorus/evidence-note/v1
> task: T-0029（M1 foundation；**不是**双栏 UI / 计数 / 悬浮窗实现）
> decisions: D-233 / D-234 / D-235 / D-236
> date: 2026-11-26
> status: implementation-written-gates-partly-blocked-**not-accepted**
> design basis: `docs/design/0029-tool-registry.md` R17–R24；`evidence/AGENT-UI-ANNOTATIONS-001/t0028-design-review-gate.json`（`design-reviews-complete-m1-ready-with-contract-preconditions`）
> commit: 见本轮 git log 中 T-0029 提交（message 含 `Decision:` / `Why:`，不变量 L10）

## 1. 实际写入（全部为新增，无既有文件被改动）

| 文件 | 内容 |
|---|---|
| `team/agent-bindings.json` | 权威 per-agent store：`schema=chorus/agent-bindings/v1`、`bindingKey=agent.id`、集中 write/audit/rollback 入口、owner（Lead 维护 / dev-reviewer 审核 / R1 门禁）、条目 schema（含 per-fine-item 审批与 `decisionRef` 要求）。`materialized=true` 但 `agents={}`：零 agent、零批准、零 fabricated approval。 |
| `src/desktop/renderer/shell/content/agent-bindings.js` | 只读 resolver（184 行 ≤300）：纯数据函数、无 DOM/IO/UI。`BINDING_STATE`（四态）、`REASON_CODE`（闭集六码）、`REASON_STATE`、`REASON_DISPLAY`（固定文案）、`resolveAgentBindings`。 |
| `tests/unit/t0029-agent-bindings.test.ts` | 21 个用例：六个 reason code 全数、四态互斥、group→child 派生、store schema、无伪造/无 runtime 声明。 |
| 本证据 | 实现痕迹（design trace，**不是**验收）。 |

`team/tools.json` 未改（13 条 tools[] 仍为 `declared`，本体未动）；未改 CSS、todo、任务状态、manifest、索引或既有证据；未新建子目录。

## 2. resolver 的诚实判定（可机器复核）

- 四态：`present` / `explicit-none` / `unknown` / `failed`；闭集六码 = 五码落 `unknown` + `READ_FAILED` 落 `failed`。
- 固定文案逐字 pin 自 `tools.json` R21.2：`BINDING_ID_UNRESOLVED` 专用「绑定 ID 未解析：<id>」；`BINDING_NOT_APPROVED`=「绑定未获批准」、`BINDING_REVOKED`=「绑定已撤销」，二者均不含「未解析」。
- 判定优先级：读取失败/无 agent.id/schema 不可信 → `failed/READ_FAILED`；无 store 条目 → `unknown/BINDING_ABSENT`（**绝不** explicit-none、也绝不读 tools.json 示意数据兜底）；`toolIds=[]` → `explicit-none`；注册表不可用 → `unknown/REGISTRY_NOT_LOADED`；任一 id（含粗组 `expandsTo` 子项）按 id 精确解析失败 → `unknown/BINDING_ID_UNRESOLVED` 并显式列出；高风险子项已撤销 → `unknown/BINDING_REVOKED`；未获批 → `unknown/BINDING_NOT_APPROVED`；其余 → `present`。
- group→child（N1/R21.3）：粗组审批按其展开细项派生，`approvalGranularity=per-resolved-fine-item`；`chorus.decision` / `chorus.task` 的 `*.create` / `*.claim` 高风险子项须绑定时获批；`chorus.evidence` / primitive 无需审批。
- 反伪造：批准记录 `state=approved` 但无可复查 `decisionRef` 时**不视为已批准**（落 `BINDING_NOT_APPROVED`）；present 投影只透传 `verification=declared`，本 resolver 不产生 runtime-verified；不生成工具项、不计数、不接 UI。

## 3. 门禁结果（执行者自报，**须 Lead 复跑**；验收 L0–L6 不因自报通过）

| 命令 | 结果 |
|---|---|
| `pnpm test` | PASS — 150 files / 1018 tests（含本任务 21 tests） |
| `pnpm check` | PASS — version / layout / granularity / src-layout（登记内 G3/G6/G7 WARN）/ shared navigation / role contracts 全部通过；本任务新源码 184 行、测试 ≤400 行 |
| `pnpm typecheck` | FAIL — `TS2307 Cannot find module 'electron'` 及随之而来的 implicit-any（desktop/*.ts），**前置环境问题**：`node_modules/electron` 是指向 harness shim 的符号链接，只有 `dist/` 与 `path.txt`，没有 `electron.d.ts` / `package.json`。本任务只新增 `.js` + `.json`（tsc `include` 仅 `src/**/*.ts`），与该失败无因果关系。 |
| `pnpm build` | FAIL — 同一根因（脚本首步即 `tsc -p tsconfig.json`）。 |

自报不算验收（L2/L3）；R1 级门禁由 Lead 亲跑。评审（dev / design-lead / visual-designer）尚未请求；L5 真实 GUI、L6 用户点检未做；**T-0029 未在任务板标记 complete**。

## 4. 明确未做 / 不得误读

- 未实现双栏 UI、`Tools.<组数>.<项数>` 计数、悬浮详情窗、审批流或写入器（均属后续任务）。
- 未把任何 `team/tools.json` 条目升为 runtime-verified；未给任何真实 agent 写入绑定或批准。
- 任何真实 agent 在当前 store 下解析为 `unknown + BINDING_ABSENT`，不是「未声明可调用 tools」（D-233/R17 + gate `do not treat absent store as explicit-none`）。
- T-0024 的 L6 关闭按 D-222 仍无效；本证据不构成 tools 批注关闭依据。
- 有意未实现 role-template 兜底：role `toolIds` / tools.json 示意数据不权威，兜底会制造「已绑定」的假象（D-228/R9、D-233/R17）。

## 5. 剩余风险 / 开放参数

- Q20/Q21：审计 TTL 与 `auditMaxRecords` / `auditMaxBytes` / 归档落点格式仍为 `null + explicit-open-parameter`，store 中未臆造数值。
- Q22：悬浮窗跨进程重启持久化未定；Q23：审批执行者（用户 vs Lead）与程序化写入者分工未定——因此 resolver 只消费批准记录，不判定谁批准。
- 审批记录结构（`state` / `decisionRef` / `ts`）是本任务为「不伪造批准」设的读取契约，尚待 Q23 归属任务与评审确认；`decisionRef` 必填是可复核性守卫，可能被后续审批流任务细化。
- 本环境的 electron 类型 shim 缺失，阻断 typecheck/build；须由 Lead/环境维护方修复依赖安装后复跑，不应改本任务源码去规避。

## 6. 追加纠错（append-only）：electron 类型 shim 环境修复后门禁复跑（2026-11-26）

> 本节**只追加**，不改写上文 §3 / §5 的原始自报记录：当时的 FAIL 行按现场如实保留，最终归因与复跑结果以本节为准。

- **原始 FAIL 定性（已确认为环境性）**：实现证据记录 `pnpm typecheck` / `pnpm build` FAIL（`TS2307 Cannot find module 'electron'` 及连带 implicit-any），根因是当时 `node_modules/electron` 为一个 harness shim junction，缺少 `electron.d.ts`。
- **Lead 核验事实（环境性，非产品代码）**：
  - `node_modules/electron` junction 目标为 `C:\Users\LAMTIM~1\AppData\Local\Temp\chorus-electron-shim\node_modules\electron`，其下**只有 `dist/` + `path.txt`**，没有 `electron.d.ts` / `package.json`。
  - pnpm store 中的 `electron@44.7.0` 同样**没有 `electron.d.ts`**。
- **修复动作**：Lead 执行 `pnpm install --offline --frozen-lockfile --ignore-scripts`；`node_modules/electron` 恢复为指向 `.pnpm/electron@44.7.0/node_modules/electron` 的符号链接，`electron.d.ts` 随之恢复；`git status` 确认**无 tracked 文件发生变化**。
- **修复后 Lead 亲跑复验（验收 L0/L1/L4）**：`pnpm test` PASS — 150 files / 1018 tests；`pnpm typecheck` PASS；`pnpm build` PASS；`pnpm check` PASS。
- **明确归因**：原始 typecheck/build FAIL 是**环境性**的（依赖安装被 harness shim junction 污染），**不是**由 T-0029 新增的 `.js` / `.json` 文件引起——本任务只新增 `team/agent-bindings.json` 与 `src/desktop/renderer/shell/content/agent-bindings.js`（tsc `include` 仅 `src/**/*.ts`），与 `electron` 模块解析无因果关系。
- **边界不变**：本节仅纠正环境性失败的事实归因；不改变 §1–§5 关于实现范围、未做项、开放参数，以及「评审与 L5/L6 待办、T-0029 未在任务板标记 complete」的判定。

## 7. 追加纠错（append-only）：resolver 行数更正（2026-11-26）

> 本节**只追加**，不改写上文 §1 / §3 的原始记录：当时的「184 行」按现场如实保留，正确行数以本节为准。

- **触发**：dev-reviewer 独立评审（`.chorus/reviews/REV-T-0029-dev-reviewer.md` N1，非阻塞）指出 §1 / §3 的「184 行」为陈旧计数。
- **更正事实**：resolver `src/desktop/renderer/shell/content/agent-bindings.js` 实际为 **203 行**（从已提交产物重新计数，与 §1 / §3 记载的 184 行不一致）。上文「184 行 ≤300」「新源码 184 行」应读作「203 行 ≤300」「新源码 203 行」。
- **预算结论不变**：203 ≤ 300（不变量 L12：新文件源码 ≤300 行）仍满足约束；测试文件 290 ≤ 400 行、「exactly 4 新增文件」的结论也不变。验收 L0/L1/L4 的 `pnpm check` 结果（PASS）不受影响。
- **边界不变**：本节仅更正证据中的行数这一个事实；不涉及产品代码、测试、CSS、决策、任务状态或其他文件；源码内已有的行数断言按真实 203 行校验，无需改动。评审通过 ≠ 验收通过，**T-0029 未在任务板标记 complete**，验收 L5/L6 仍待办。

## 8. 追加纠错（append-only）：状态措辞 superseded、验收仍 pending、design-lead N1 登记（2026-11-26）

> 本节**只追加**，不改写上文任何行：第 7 行 status 头、§3 原始自报 FAIL 行、§6 / §7 纠错均按现场逐字保留。本节仅澄清措辞时效并登记非阻塞观察，**不改变**实现范围、门禁事实、开放参数或验收结论；不替代验收 L0–L6。

- **status 头措辞已 superseded（仅措辞，非真实性缺陷）**：第 7 行 `status: implementation-written-gates-partly-blocked-**not-accepted**` 的 `partly-blocked` 片段已过时——§6 已记录 electron 类型 shim 环境修复后由 Lead 亲跑复验的四项门禁**全绿**（`pnpm test` PASS — 150 files / 1018 tests；`pnpm typecheck` PASS；`pnpm build` PASS；`pnpm check` PASS）。按 design-lead N4（`.chorus/reviews/REV-T-0029-design-lead.md` N4），该片段仅为措辞陈旧、`**not-accepted**` 结论仍成立，无须改写。为遵守「prior body verbatim / append-only」，本节不改动第 7 行：`partly-blocked` 应读作「已被 §6 全绿复验 superseded；当前门禁状态为 green」。
- **评审齐备但验收仍 pending**：dev-reviewer / design-lead / visual-designer 三方 verdict 均为 `approve`，Lead 已提交其 verdict 文件（`.chorus/reviews/REV-T-0029-dev-reviewer.md`、`REV-T-0029-design-lead.md`、`REV-T-0029-visual-designer.md`）。**评审通过 ≠ 验收通过**（`docs/conventions/review-protocol.md`；AGENTS.md §7.6：M4 只替代 Lead 初验，不替代验收阶梯）：**验收 L5**（真实 DSH GUI 会话剧本）与**验收 L6**（用户点检，Agent 不得替代）仍 outstanding。故 T-0029 保持 **not accepted**，**未在任务板标记 complete**，本证据与三方 verdict 均不构成关闭依据；T-0024 的 L6 关闭仍按 D-222 无效。
- **design-lead N1（非阻塞，登记备查）**：`team/tools.json`（:149–158）`bindingModel.authoritativeSource.status` 仍为 `DEFINED-PATH-NOT-MATERIALIZED`（`materialized: false`、note 仍写「本轮不创建 team/agent-bindings.json」），而 T-0029 已实际物化 `team/agent-bindings.json`（`materialized: true`、`status: authoritative-store-materialized-zero-bindings-zero-approvals`）。这是**有意的 T-0029 范围边界**（§1：tools.json 未改、`tools[]` 13 条字节稳定），非缺陷：resolver **不读取该 flag**，而是直接校验 `store.schema === STORE_SCHEMA` 并读取 `store.agents`，故**不改变 resolver 行为**，真实 agent 仍解析为 `unknown + BINDING_ABSENT`。该 flag 的口径陈旧留待**有门禁的后续任务**统一（owner = team-architect + Lead，R1：更新 registry flag 或在 store 中标注其有意陈旧）；本轮按指示不改 tools.json、不新建后续任务、不关闭任何 annotation。
- **边界不变**：本节仅为证据措辞澄清与观察登记；不改产品代码、测试、CSS、tools.json、decisions、任务状态或任何其他文件；不把任何 tools 升为 runtime-verified、不给任何真实 agent 写入绑定或批准、不替代验收 L0–L6。**T-0029 未在任务板标记 complete。**
