# T-0098：D-302 包 2 — meta channel / Protocol registry MVP

> 执行者：常驻成员 dev-implementer（domain=core）。
> 任务：T-0098（D-302 包 2），write_scopes = `src/desktop/daemon`、`src/desktop/renderer`、`tests/unit`、`evidence/AGENT-FRAMEWORK-LEARNING-001`。
> 本文件只追加实现留痕；不改 AGENTS / todo / decisions / 任务状态 / 索引。

---

## 1. 权威输入（逐条引用）

| 输入 | 用途 |
|---|---|
| D-302（todo/decisions.md） | 三包划分：②meta channel / Protocol；先 T-0097 底座、再串行 T-0098 |
| D-305（todo/decisions.md） | Q-A 方案 B：`architecture.inspect` 低风险只读 + `architecture.editagent` 高风险写入 |
| `docs/research/agent-framework/editable-mvp-spec.md` §2.7 / §2.8 | ProtocolDefinition / Channel / CommunicationEvent 最小字段与生命周期；meta channel 简化 |
| `evidence/AGENT-FRAMEWORK-LEARNING-001/protocol-meta-channel-user-original-d292.md` | D-292 用户原文（自由注册 / 可自行禁用 / 无需建立请求直接注入 CI / 只传文本 / 可选前缀 / R2 ack 按需） |
| `evidence/AGENT-FRAMEWORK-LEARNING-001/t0097-foundation-schema-adr.md` §3.1–§3.3 | v3 变更集、方案 A/B 对比、`architectureGroup` 契约块 |
| `docs/design/0032-tool-registry-architecture-group.md` | `architecture.*` 组与 `editagent` 语义 |

**未触碰**：`team/tools.json`（仍 v2 + 13 条工具 + `architectureGroupProposal.effectiveNow=false`）、AGENTS.md、todo/、decisions、任务状态、索引。

---

## 2. 实现（4 个源文件 + 1 个五段 README）

目录：`src/desktop/daemon/protocol/`

| 文件 | 行数 | 职责 |
|---|---|---|
| `protocol-definition.ts` | 195 | `ProtocolDefinition` 校验 + 注册表；control 拒绝；doc/impl 绑定；`registry-validated` 才算可通信 |
| `channel.ts` | 298 | `Channel` 状态机：establish → open → sent → delivered/processed/failed → close |
| `meta-channel.ts` | 217 | 直接注入 CI、agent 自行禁用、可选文本前缀、协议设计事件（点睛到点）、规范缺口上报 |
| `tool-granularity.ts` | 78 | D-305 方案 B 工具粒度声明（inspect low / editagent high），`effectiveNow: false` |
| `README.md` | 40 | 五段：职责 / 边界 / 依赖 / 设计取舍 / 约束 |

### 2.1 control 边界（必做项 6）

`control` 处理**只有拒绝**这一种：

- `REGISTRABLE_TYPES = ['message']`（`control` 故意不在其中）。
- `supportedTypes` 含 `control` ⇒ `control-blocked`。
- `protocolId` 为 `control` 或以 `control.` 开头 ⇒ `control-blocked`。
- control 判定**优先于其它字段错误**（安全边界先于输入校验），避免「字段错先报、control 被混过去」。
- `meta-channel` 对带 control 类型的定义同样 `control-blocked`。
- 不定义任何 control 动作 / 字段 / 生命周期 / 边语义——代码里不存在这些概念。

### 2.2 meta channel 直接注入 CI（必做项 1、2）

- `injectContentInput()` **不产生 channel 建立请求事件**，直接返回 `contentInput`（kind=`content-input`）。（D-292 原文第 3 点）
- 目标只需「允许该协议且未禁用」：`recipient.disabledProtocols` 含该协议 ⇒ `recipient-disabled`；有显式 `allowedProtocolIds` 时必须在其中。（原文第 2 点）
- 只传文本：非 string payload 一律 `non-text-payload`；空文本 `empty-text`。（原文第 4 点）
- 可选前缀：`formatProtocolPrefix()` 产出 `协议id 协议名称 协议规范：无。\n`，仅当 `applyTextPrefix: true` 时拼接；`prefixApplied` 如实记录；**不参与任何校验**（结构化字段才是权威，规格 §2.8.2）。

### 2.3 生命周期（必做项 3）

严格按规格 §2.7.3，不增减状态：

```text
establish（participants 校验：≥2 且唯一）→ open → sent
  → delivered | processed（需发起者 requestAck）
  → failed（需发起者 requestFailure）
→ close（explicit / participant-left / error / revoked）
```

- **不伪造 delivered**：未 `requestAck` 时 `delivered`/`processed` 被拒，消息停在 `sent`（规格 §2.8.5）。
- **ack/failure 按需**：两个开关独立，发起者自选（D-292 R2）。
- **失败可重传**：`failed` **不是终态**，同一 `correlationId` 允许再次 `sent`；`delivered`/`processed` 是终态，不得再 `sent`。
- **参与者离开即关闭**：`leave()` 关闭 channel，`closeReason = participant-left`。
- **按真实状态投影，无 5 分钟人工保留**：`leave()` 同一调用内即 `closed`，随后 `sent` 立即 `channel-closed`。
- **版本固定**：`protocolRef` 冻结，建立后不可改。

### 2.4 协议设计事件（必做项 4）

- MVP **点到点**：`createProtocolDesignEvent(kind, from, to, text)` 只接受两个端点，事件形状只有 `{kind, from, to, text, pointToPoint}`——**没有** group 字段。
- 未知 kind（如 `protocol-design.group`）直接抛错。
- `reportFrameworkGap()` 把「底层不支持」如实记为 `specNature: 'natural-language'` + `frameworkSupports: false` + `protocol-layer-completion-requested` 事件；**不**把自然语言规范写成已实现的框架规范。

### 2.5 D-305 工具粒度（必做项 5）

| 工具 | risk | mutatesRuntime | approvalRef |
|---|---|---|---|
| `architecture.inspect` | low | false（只读） | not-required |
| `architecture.editagent` | high | true（写入） | required |

- 组 `architecture`，`expandsTo = [inspect, editagent]`（顺序固定）。
- 粗组审批由子项派生（0029 R21.3）：任一子项 required ⇒ 组级 required。
- **`effectiveNow: false`**：`team/tools.json` 仍 v2，本包**不启用**该组。
- 不复活 `chorus.framework` 候选名（D-278 已被 `editagent` 替代，L13 禁别名）。

---

## 3. 测试（2 文件 / 38 例）

| 文件 | 行数 | 例数 | 覆盖 |
|---|---|---|---|
| `tests/unit/t0098-protocol-channel.test.ts` | 290 | 24 | §2.7.2 校验、§2.7.4 control BLOCKED、§2.7.3 channel 生命周期、§2.8.5 ack 按需、参与者离开 |
| `tests/unit/t0098-protocol-meta-channel.test.ts` | 192 | 14 | §2.8.1/§2.8.2 直接注入 CI、§2.8.3/§2.8.4 协议设计事件与规范缺口、D-305 工具粒度 |

> 首版为单文件 460 行，**超过 400 上限**（`check-granularity` 实测 FAIL）。已按职责拆为「channel 状态机」与「meta channel + 工具粒度」两文件，均 ≤400。

### 3.1 测试名（38 例）

**§2.7.2 ProtocolDefinition**
- `registers a valid message-only definition with doc+impl binding`
- `MVP registrable types are message only`
- `refuses active without docsRef or implementationRef (§2.7.3)`
- `rejects duplicate version with different content, accepts identical re-register`
- `tracks highest active version and ignores deprecated for currentActive`
- `advisory enforcement is not communication-eligible (§2.7.3)`
- `rejects unknown status / bad lifecycle / bad version by name`

**§2.7.4 control BLOCKED**
- `rejects supportedTypes containing control with control-blocked`
- `rejects control-only definitions and control.* protocol ids`
- `control rejection wins over other field errors (safety boundary first)`
- `control is not in the registered type vocabulary nor the registry list`

**§2.7.3 Channel 生命周期**
- `runs establish → open → sent → delivered → close in order`
- `rejects open twice, sent before open, and any event after close`
- `locks protocol version at establish and never mutates it`
- `requires at least two unique participants`
- `rejects a non-participant sender or recipient`

**§2.8.5 不伪造 delivered / ack 按需**
- `refuses delivered when the sender did not request ack`
- `positive control: delivered succeeds once ack was requested`
- `refuses failed notification unless failure was requested`
- `failed is retransmittable but terminal states are not`
- `rejects a transition for a correlationId that was never sent`

**§2.7.3 参与者离开**
- `participant leaving closes the channel with participant-left reason`
- `closing is immediate: no retention window before messages stop being accepted`
- `rejects leaving for a non-participant and leaving twice`

**§2.8.1/§2.8.2 meta channel 注入**
- `injects text into a recipient without any channel-establish request`
- `refuses non-text payloads (channel only transmits text)`
- `a recipient that disabled the protocol receives nothing (agent self-disable)`
- `honours an explicit allow-list if the recipient has one`
- `refuses self-injection, unknown agent targets and empty text`
- `applies the optional text prefix only on request and never as authority`
- `meta channel refuses a control-capable definition`

**§2.8.3/§2.8.4 协议设计事件与规范缺口**
- `protocol design events are point-to-point message events, never control`
- `rejects unknown protocol design kinds`
- `framework gaps are reported as natural-language specs, never claimed as enforced`

**D-305 工具粒度**
- `declares inspect as low/read-only and editagent as high/writing`
- `group expands to both tools in fixed order and derives approval from children`
- `is NOT effective now: team/tools.json is still v2 with the group not enabled`
- `does not resurrect the retired chorus.framework candidate name (L13)`

### 3.2 失败注入证明（非空转，本轮实际重放）

逐条注入 → 跑 T-0098 → 从备份还原（还原后 3 个源文件 sha256 均与备份相等）。

| # | 注入的缺陷 | 失败数 | 命中用例 |
|---|---|---|---|
| I1 | 删掉 `supportedTypes` 里的 control 拒绝分支 | 3 | `rejects supportedTypes containing control…` / `rejects control-only definitions…` / `control rejection wins over other field errors…` |
| I2 | 去掉 `if (!record[preference])`（ack 前置） | 2 | `refuses delivered when the sender did not request ack` / `refuses failed notification unless failure was requested` |
| I3 | 去掉 recipient 禁用检查 | 1 | `a recipient that disabled the protocol receives nothing…` |
| I4 | 去掉 `docsRef` 必填检查 | 1 | `refuses active without docsRef or implementationRef` |
| I5 | `leave()` 不再关闭 channel | 3 | `participant leaving closes…` / `closing is immediate…` / `rejects leaving for a non-participant…` |
| I6 | 去掉「只传文本」类型检查 | 1 | `refuses non-text payloads…` |

**每条「必须拒绝」的用例都配了正向对照**：例如 I2 的对照 `positive control: delivered succeeds once ack was requested`，以及 `refuses active without…` 末尾 `expect(createProtocolRegistry().register(baseDefinition()).ok).toBe(true)`——证明拒绝不是恒真。

---

## 4. 门禁（本代理自跑；R1 仍须执行 owner 亲跑）

```text
pnpm test      → Test Files 166 passed (166) / Tests 1260 passed (1260)   （基线 1222 → +38）
pnpm typecheck → exit 0
pnpm build     → exit 0
pnpm check     → exit 0（25 debt WARN 为存量已登记，本轮未新增）
```

**新增测试数**：38（2 文件）。
**本轮修正的 check 失败（如实记录）**：
1. `check-granularity` FAIL —— `t0098-protocol-meta-channel.test.ts` 460 行 > 400 → 拆成两文件（290 + 192）。
2. `check-src-layout` `ERROR [G8]` —— `src/desktop/daemon/README.md` 未索引新子目录 → 在「## 文件」补 `protocol/README.md` 条目。

两次都是**门禁真的拦住**，不是自报全绿。

`shell.css` 未改动，仍为 **1988 行**（本包不涉及 CSS）。

---

## 5. 风险与已知边界

1. **只实现领域模型，未接 HTTP/持久化**：`injectContentInput` 返回 CI 对象，但**没有**把它接到真正的 harness turn loop，也**没有**落盘 `CommunicationEvent`。规格 §2.7.1 的四层链路只落前三层的内存表示，Edge 投影未做（属于架构图包）。
2. **`recipientIsAgent` 由调用方判定**：MVP 没有 agent 名册接入，`recipientIsAgent: false` 才拒绝且**未知目标默认放行**（`undefined` 不拒绝）。这是与「未知不得当成已接收」的张力点：调用方必须显式传 `false`。留待接入 agent 名册时收紧。
3. **`MESSAGE_STATE.UNKNOWN` 已定义但未产出**：规格 §2.8.5 提到「没有真实确认就保持 `sent` 或 `unknown`」。当前实现用 `sent` 表达，`unknown` 未被任何路径产出——属**未实现**，不是已支持。
4. **`CLOSING` 状态已定义但未进入**：`close()` 直接到 `closed`。规格 §2.7.2 的 Channel 字段含 `closing`；本实现没有异步关闭流程，因此不产出 `closing`。
5. **没有 ack 自动重试**：按 R2「重传由发起者决定」，`failed` 后不自动重传；调用方须重新 `sent`。
6. **`team/tools.json` 未动**：D-305 的 inspect/editagent 目前只是代码侧声明 + `effectiveNow: false`。真正启用需 T-0097 的 v3 迁移（R1 schema 变更），不在本包。

---

## 6. 未做（明确不在本轮）

- **L5 真实 DSH 会话未做**：本包是领域模型，还没有可跑的端到端链路（无 HTTP 路由、无 harness 适配器）。真实会话验证须等适配器落地。
- **L6 用户点检未做**（用户 only）。
- **control 解阻未做**（BLOCKED 维持，需用户明确裁决 + 新决策）。
- **群组协议 / meta group 看板 / 协议 agent 未做**（规格 §2.8.1 明示不进 MVP）。
- **架构图 Edge 投影未做**（Channel 状态 → Edge 属架构图包）。
