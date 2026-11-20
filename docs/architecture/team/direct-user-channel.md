# 成员→用户直通通道：硬需求、当前限制与 Chorus 规划

> **状态**：**用户硬需求 + 规划能力（未实现）**。2026-11-20，team-architect（task-138）。
> **用途**：把用户“成员对用户的回复必须直通用户、不经过 Lead 转述”的硬需求记录清楚，定义当前 DSH 过渡期**唯一合法做法**（Lead 原样转发 + 标注，不得改写），并给出 Chorus 后续必须实现的能力（身份/权限/审计/预算/离线处理）与验收；避免把规划写成现状。
> **目标读者**：用户、Lead、所有成员、后续实现该能力的 dev/design/reviewer。
> **关联**：[`operating-model.md`](operating-model.md) §6、[`../../design/0018-fast-slow-leadership-and-requirement-triage.md`](../../design/0018-fast-slow-leadership-and-requirement-triage.md)（C0–C4 通道）、[`../../design/0019-human-facing-communication-skill.md`](../../design/0019-human-facing-communication-skill.md)（唯一人面通道）、[`../../design/0021-dialectical-review-and-feedback.md`](../../design/0021-dialectical-review-and-feedback.md)（下游直连/升级）、[`../../design/0012-self-iteration-and-daemon-lifetime.md`](../../design/0012-self-iteration-and-daemon-lifetime.md)（daemon/离线）。

## 1. 用户硬需求（不可降级）

> 来源：task-138 描述中 Lead 的转述（用户原话待 todo-curator 归档到 `docs/chronicle/`；**归档前本处不冒充逐字原文**）。要点：
>
> 1. **成员对用户的回复必须直通用户，不经过 Lead 转述**；
> 2. **当前 DSH 只能由 Lead 原样转发并标注，不得改写**；
> 3. **Chorus 后续必须实现成员→用户直连通道**，至少覆盖：身份、权限、审计、预算、离线处理；
> 4. 该能力是**规划能力**，不得写成“已实现”。

**为什么是硬需求（不是偏好）**：0018 §1.3 已记录“Lead → 下游 → 再转述”导致限定词丢失；0019 §2/§3 把“翻译质量责任在快 leader”作为设计前提。用户的判断是：**转述本身就是失真源**，所以成员原文必须能到达用户；Lead 的角色是标注与风险提示，不是重写。

## 2. 当前事实（DSH 过渡期，2026-11-20）

| 事实 | 证据 |
|---|---|
| 当前会话里 teammate 只能给 Lead / 同组 peer 发消息，**没有“发给用户”的 target** | `send_message` 工具契约；本会话 `list_agents` 无 user target |
| 因此“成员→用户直连”在 DSH 中**没有传输层** | 同上；team-architect 自身也通过 `send_message(target: lead)` 汇报 |
| 唯一能做到的是 Lead 收到成员消息后**原样转发**给用户 | 本会话 Lead 的行为；无机器保证，只能靠规则+审计 |
| Chorus 运行时目前也**不能**调度多角色团队：S3-3a 只有单 Lead 只读单轮 Command | `docs/architecture/overview.md` §3；`src/runtime/README.md`；S3-3b-3b/D28 未开始 |
| Chorus 现有 Command 结果由 Lead session 产出，用户看到的是 Lead 的输出，不是成员原文 | 同上；`src/runtime/command-dispatcher.ts` 边界 |

**结论**：当前**只能是“Lead 原样转发 + 标注”**，任何“成员已经能直接回复用户”的说法都是假的。这是能力缺失，不是设计选择。

## 3. 当前可执行规则（P0：Lead 原样转发协议）

在 DSH 过渡期，Lead 转发成员回复必须遵守：

```text
【成员原文 · <member> · <task-id> · <timestamp>】
> <成员回复的完整原文，逐字，不改写、不删减、不替换措辞>

【Lead 标注 · 非原文】
- 我的判断：同意 / 部分同意 / 不同意（理由一句话）
- 风险或不确定性：…（有就写，没有写“未发现”）
- 需要用户拍板的：…（≤3 条；没有写“无”）
```

硬规则：

1. **不得改写原文**：不润色、不合并、不删“不确定/未验证”措辞、不把“提案”改写成“已完成”；原文放引用块，Lead 的话放独立标注块。
2. **不得用摘要替代原文**：如篇幅必须压缩，先给原文（或全文附件/路径），再给**明确标注为 `【Lead 摘要（非原文）】`** 的摘要；摘要不能是用户唯一能看到的版本。
3. **不得隐藏 material dissent**：0021 §4.6 的 material dissent（安全/不可逆/改变用户决策/范围成本/与用户原话冲突/评审 request-changes/block）必须原样呈现；Lead 可以加自己的反对意见，但不能只给结论。
4. **黑话在源头治理**：如果成员原文含大量内部代号/黑话，正确做法是让成员按 0019 R1–R10 提供“用户面版本”，再原样转发；**不是 Lead 替它翻译**（那又变成转述）。
5. **留痕**：Lead 转发时在 `team/dispatch-log.jsonl` 追加 `phase=message`、`direction=member→user`、`source_member`、`verbatim=true`、`task`、`ts`；便于以后审计“是否改写”。
6. **用户面前的身份**：标明是谁说的（`dev-reviewer（评审）`、`slow-leader（架构顾问）`），不能让用户以为都是 Lead 的话。

> 该规则**与 0019 的默认“Lead 是唯一人面通道/负责翻译”冲突**（见 §4）。在用户/Lead 裁决前，本文件建议按“成员原文优先、Lead 只标注”执行；如果 Lead/用户选择保留 0019 的完整翻译权，则必须**明确记录该选择与代价**，不能在两者之间含糊。

## 4. 与现有设计的冲突和调和

| 文档 | 现有表述 | 与硬需求的冲突 | 调和建议 |
|---|---|---|---|
| 0018 §3.1/§3.2（C0–C4） | 用户消息经 Lead 分类；下游执行者不直接对用户 | 下游异议/回复只能经 Lead | 保留 C0–C4 的**分类与路由**，把“成员原文投递”作为 C4 的一个子通道；C0 仍先留痕 |
| 0019 §2 | “快 leader 是唯一人面通道”，执行 agent 不直接向用户下结论 | 与“不经过 Lead 转述”直接冲突 | **只对 Lead 自撰的综合/决策保留翻译权**；成员原文必须可直通。0019 的 R1–R10 转为**成员用户面输出的写作契约** |
| 0021 §4.7 | 升级给用户仍由快 leader 统一汇报；避免多声部 | 直通会造成“多声部” | 直通 ≠ 无路由：默认只投递**用户发起的线程/被指派的成员/材料性异议**；仍由系统/Lead 排序与去重，但不得改写内容 |
| 0021 §4.5 | 下游异议直连快 leader，不经 slow-leader | 与“直连用户”差一层 | 当前执行 §3 转发；规划期升级为直连用户，Lead 保留标注/熔断权 |

**判断**：用户的硬需求应**覆盖** 0018/0019/0021 的“唯一人面通道”在**成员原文投递**这一层；但“无路由、无预算、无审计的自由广播”不是用户要的，也会造成新的噪声与上下文问题。因此调和方案是：**原文直通 + 系统路由/预算/审计 + Lead 标注（不重写）**。

## 5. Chorus 规划能力（未实现，必须另行实现任务）

### 5.1 目标与非目标

**目标**：成员（agent）对用户的回复以**原文**到达用户；系统提供身份、权限、审计、预算、离线处理；用户能分辨“谁在说”、能回复到该成员/线程；Lead 仍可标注与熔断，但不能篡改。

**非目标（防止过度设计）**：
- 不是让 10 个成员自由群聊刷屏；
- 不是取消 Lead 的派单/验收/发布权；
- 不是取消不可逆操作的 R2/用户拍板；
- 不是把内部评审记录/长日志直接灌给用户；
- 不是复制一份聊天记录当第二事实源（应 append-only 审计，不是可编辑文档）。

### 5.2 通道对象模型（建议）

| 对象 | 字段（建议） | 说明 |
|---|---|---|
| `ChannelThread` | id、workspaceId、topic、createdBy、status（open/waiting/closed）、taskRefs、expiresAt | 用户发起或 Lead 指派的会话线程；一个 thread 一个主题 |
| `ChannelMessage` | id、threadId、sender{memberId,role,sessionId}、audience、body、bodySha256、kind（answer/dissent/status/escalation）、replyTo、createdAt、delivery{state,attempts,deliveredAt} | 成员→用户/用户→成员的消息；**原文不可改**，修订用新消息 + supersedes |
| `ChannelBudget` | memberId、threadId、window、maxMessages、maxBytes、used、resetAt | 防刷屏；按成员/线程/时间窗 |
| `ChannelAudit` | append-only jsonl：sender、thread、task、hash、状态变化、投递回执 | 可审计；用户/Lead 可查 |

### 5.3 五项必备能力

1. **身份（identity）**：消息 sender 由**运行时签发**（memberId + sessionId + role），成员不能自称“用户”或冒充其他成员；UI 显示发送者徽标与角色；Lead 的标注与成员原文在视觉上分离。
2. **权限（permission）**：默认成员只能在**用户已发起/已点名/任务已指派**的线程内回复；主动消息仅限 0021 的材料性异议/安全/不可逆风险，且需通知 Lead；Lead 可熔断（mute/close thread）但不可改写；不可逆操作仍需用户显式批准。
3. **审计（audit）**：所有消息 append-only 落盘（含 hash、sender、thread、task、投递状态）；支持“原文校验”（hash 对不上即告警）；Lead 标注单独记录；不得硬删（只能 tombstone/withdraw + 审计）。
4. **预算（budget）**：每成员/线程/窗口消息数与字节数上限；重复内容 dedupe；超限退化为摘要 + 请求展开；用户可静音成员/线程；单条消息默认 ≤ 一个屏幕（0019 R7）。
5. **离线处理（offline）**：用户离线→消息进入持久队列（TTL）；daemon 重启/崩溃恢复 pending；投递回执（queued/delivered/failed/expired）；成员退役时未投递消息标 `former member` 或撤回归档（必须审计）；过期不静默丢，状态可见。

### 5.4 UI / 入口（规划）

- 入口：Team 屏（成员列表 + 会话线程）或 Sessions 屏的“成员原文”分区；用户可直接回复某成员（回复路由回该成员/线程）；
- 显示：`成员原文`（等宽/引用块）与 `Lead 标注`（独立样式）严格分开；不把两者混成一段；
- 控制：用户可“只看某人/只看材料性异议”、可静音、可结束线程；
- 不新增第 7/8 个导航也可以先挂在现有 Team/Sessions 里（与 D-094/D-088 的 6–7 nav 决策兼容性由 design-lead 裁决）。

### 5.5 阶段与验收

| 阶段 | 内容 | 依赖 | 验收 |
|---|---|---|---|
| **P0（现在）** | Lead 原样转发 + 标注协议（§3）；dispatch-log 留痕 | 人工 | 至少 3 次成员汇报按协议转发；用户能看到原文与标注分离；无改写 |
| **P1** | Chorus 内显示成员原文与 Lead 标注（不要求新权限模型，可先只读投递 + 审计文件） | 需要 channel store/API 最小版；D28 至少部分角色可被调度 | 成员 reply 原文进入 UI；hash 可校验；离线队列可恢复 |
| **P2** | 完整直连通道：身份/权限/预算/离线/熔断/用户回复路由 | D28 6 角色迁入；daemon 持久队列；design-lead UI | 5 个能力逐项测试通过；用户能从 UI 回复；审计可回放；无冒名/无丢失 |

> **当前状态**：P0（人工）；P1/P2 **未实现、未排期**，依赖 S3-3b-3b（D28）。在实现前，任何“Chorus 已支持成员直连用户”的表述都是错误的。

## 6. 风险与防护

| 风险 | 说明 | 防护 |
|---|---|---|
| 多声部噪声 | 10 个成员直接对用户说话，用户被淹没 | 线程/预算/dedupe/用户静音/默认只投递材料性消息 |
| 上下文撑爆 | 用户上下文被成员长报告占满 | 单条 ≤1 屏；预算；摘要+原文路径；用户可要求展开 |
| 冒名/身份伪造 | 成员自称用户/其他成员 | 运行时签发 sender；UI 徽标；hash/审计；禁止成员写 `from=user` |
| 离线丢消息 | 用户离线/daemon 重启 | 持久队列 + TTL + 投递回执 + 过期可见 |
| 与 Lead 判断冲突 | 用户同时收到 Lead 与成员不同结论 | Lead 标注（同意/不同意/风险）与成员原文并列；material dissent 不隐藏；用户拍板 |
| 第二事实源 | 通道消息被当权威 | append-only 审计，不替代 chronicle/decision；冲突回源 |
| 成员退役后遗留 | 未投递消息无人负责 | 退役前处理 pending；标 former member + 归档；不静默丢 |

## 7. 待用户/Lead 拍板

| # | 问题 | 建议 | 影响 |
|---|---|---|---|
| Q1 | “直通”的范围：是所有成员的所有回复，还是仅用户发起/被点名线程 + 材料性异议？ | 后者（防噪声）；材料性异议必须直通 | 决定 P2 权限模型 |
| Q2 | Lead 是否保留“原文旁的标注/反对/风险提示”权？ | 保留，但必须标 `【Lead 标注】`，不得改写原文 | 决定 §3 协议与 P2 UI |
| Q3 | 当前 DSH 过渡期是否立即执行 §3（原样转发 + 标注）？ | 立即执行；写入 `AGENTS.md` 或团队约定 | 决定今天的汇报行为 |
| Q4 | Chorus 通道的保留期/隐私：消息是团队可见还是仅用户+Lead+发送者？ | 默认用户+发送者+Lead 可见；审计全量；保留期另定 | 决定审计与存储设计 |
| Q5 | 预算默认值（消息数/字节/窗口）？ | 先按 0019 R7（≤1 屏/≤3 点）与 §5.3 的保守值，实测再调 | 防刷屏阈值 |
| Q6 | 0019“唯一人面通道”是否正式修订？ | 修订为“Lead 是默认综合与决策通道；成员原文可直通，Lead 只标注” | 决定与既有设计的一致性 |

## 8. 当前能做/不能做（诚实边界）

- **能做**：按 §3 由 Lead 原样转发；在 dispatch-log 留痕；把本文件作为任务依据；由 todo-curator 归档用户原话。
- **不能做**：本会话内无法让成员直接向用户发送；无法验证 Chorus 运行时“直连”；不能写产品代码/改 AGENTS（不在写域）；不能把 P1/P2 写成已实现。
- **下一步**：Lead/用户对 Q1–Q6 裁决 → 若采纳 §3，Lead 把它写入团队契约；P1/P2 另立任务，走 design-lead（UI）+ dev-implementer（API/store）+ dev-reviewer（安全/审计）评审。

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-20 | 首版（team-architect，task-138）：硬需求、DSH 限制、P0 原样转发协议、与 0018/0019/0021 冲突调和、Chorus 身份/权限/审计/预算/离线规划、P0–P2 验收、风险、Q1–Q6。 |
