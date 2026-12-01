# src/desktop/daemon/protocol/

> **状态**：D-302 包 2（T-0098）实现层。MVP **只做 message**；`control` 通信仍 **BLOCKED**。

## 职责

承载 agent 框架的通信层最小实现（规格 v0.8 §2.7 / §2.8）：

- `protocol-definition.ts`：`ProtocolDefinition` 注册表 + 校验。`supportedTypes` 只允许 `message`；`control` 是保留字，唯一处理是**拒绝**。`docsRef`/`implementationRef` 必填；`enforcement: registry-validated` 才允许正式通信。
- `channel.ts`：`Channel` 实例与 message 生命周期 `establish → open → sent → delivered|processed|failed → close`。**不伪造 delivered**，参与者离开即关闭，失败可重传。
- `meta-channel.ts`：meta channel 直接注入 CI（无需先发建立请求）、agent 自行禁用协议、可选文本前缀、协议设计事件（MVP 点到点）、自然语言规范 vs 框架规范的缺口上报。
- `tool-granularity.ts`：D-305 方案 B 的工具粒度声明（`architecture.inspect` 低风险只读 / `architecture.editagent` 高风险写入）。

## 边界

- **不做** control：不注册、不启用、不定义动作/字段/生命周期/边语义。任何 control 输入一律 `control-blocked` 拒绝。
- **不做** 群组协议 / meta group 看板 / 协议 agent（规格 §2.8.1：不进 MVP）。
- **不修改** `team/tools.json`：该文件仍是 `chorus/tool-registry/v2` + 13 条工具，`architectureGroupProposal.effectiveNow=false`；本目录的 `effectiveNow: false` 是现行事实，不是「已启用」。
- 不做 IO、HTTP 路由、持久化（本目录是纯领域模型；持久化/路由另立）。不定义 harness 的 `TurnState` / TCRR / ERR——通信事件是事实，不是 turn 状态。
- 不实现 ack 的自动重试：重传由发起者决定（D-292 R2）。

## 依赖

- 无运行时依赖（纯 TS，无 `node:fs` / 无时钟全局；时间与 id 通过 `EstablishOptions` 注入）。
- 上游权威：`docs/research/agent-framework/editable-mvp-spec.md` §2.7/§2.8；`evidence/AGENT-FRAMEWORK-LEARNING-001/protocol-meta-channel-user-original-d292.md`（D-292 原文）；`evidence/AGENT-FRAMEWORK-LEARNING-001/t0097-foundation-schema-adr.md`（D-305 方案 B）；`docs/design/0032-tool-registry-architecture-group.md`。

## 设计取舍

- **为什么 registry 与 channel 分成两个文件**：`ProtocolDefinition` 是定义层（规则/契约），`Channel` 是运行实例。规格 §2.7.1 明确「Channel 不直接等于 Edge」，两层分开后状态机不必知道注册表。
- **为什么 `isCommunicationEligible` 要求 `registry-validated`**：规格 §2.7.3 规定 `advisory` 仅研究/过渡；把它当正式通信会让「能用」和「被批准」混为一谈。
- **为什么 delivered 需要发起者 `requestAck`**：D-292 R2 明说确认按需（会影响上下文）。不加该前置就可以在无人请求时伪造确认——这正是规格 §2.8.5 禁止的。
- **为什么 failed 不是终态**：R2「失败可能得重传」；若把 failed 设成终态，重传只能另开 correlationId，会丢失「同一条消息重传」的可审计链路。
- **为什么文本前缀不参与校验**：规格 §2.8.2 说结构化字段才是权威，前缀仅兼容/展示；让它参与判定会产生第二语义（L13）。
- **为什么 `effectiveNow: false` 写进代码常量**：D-305 只拍板了工具粒度，`team/tools.json` 未迁移；把「已启用」写进代码会让 L5 用假事实核对。

## 约束

- 本目录文件 ≤300 行（L12）；无 RE-EXPORT shim、无兼容别名（如 `chorus.framework`，D-278 已由 `editagent` 替代）。
- 任何改变 `control` 状态、schema 版本、`team/tools.json` 的改动都**不是**本目录权限范围：须用户明确裁决 + 新决策 + R1 门禁。
- 发现框架不支持某协议操作时，调用 `reportFrameworkGap` 产出事件；**不得**把自然语言规范写成已实现的框架规范。
