# 协作指引（collaboration）

> **用途**：把团队契约落到日常动作：怎么接任务、怎么认领、怎么交证据、怎么形成记忆；以及当前 P0 阶段哪些动作还不存在。
> **目标读者**：Lead、所有执行成员、需求解读角色。
> **关联文档**：[`../../AGENTS.md`](../../AGENTS.md)（团队契约）、[`../reference/architecture.md`](../reference/architecture.md)（架构）、[`../../todo/plan.md`](../../todo/plan.md)（当前计划）。

## 1. 进入仓库的固定动作

1. 读 [`../../AGENTS.md`](../../AGENTS.md)（尤其 §0.5、§4、§7）；
2. 读 [`../../todo/plan.md`](../../todo/plan.md) 与 [`../../todo/decisions.md`](../../todo/decisions.md)，确认现在做到哪；
3. 读任务涉及的模块 README（`src/<module>/README.md`）与相关规范；
4. 确认自己的写域与任务在飞上限（`AGENTS.md` §7.3），与在飞任务不重叠。

## 2. 任务生命周期

```text
创建（Lead/需求解读）→ 就绪 → 认领（CAS）→ 执行 → 证据 → 完成 → 事件落盘
```

- **创建**：任务必须带 `task class`（五类之一）、`write_scopes`、`evidence` 验收口径；未指派时留 `unassigned_reason`；
- **就绪**：`blocked_by` 清零才算就绪（G06/G07 口径）；
- **认领**：域匹配 → 写域不重叠 → CAS `claim`（冲突重读，不抢写）；跨域需 borrow 三要素；
- **执行**：只写自己的写域；改文件先读后改；不手改生成物；
- **证据**：完成时附 workspace 相对路径（文件 / 结果 / 日志），自报全绿必须贴输出；
- **完成**：更新任务板 + 追加事件 + 同步索引 / README；被重开要记 `reopen`（G02）。

## 3. 当前 P0 阶段能做什么

- ✅ 写契约、文档、脚本、目录与 README；
- ✅ 运行 `node scripts/check-version.mjs`、`node scripts/check-layout.mjs`；
- ⛔ 尚不能：spawn 常驻成员、CAS 认领、真实任务板、事件采集（P0-6/10 完成后才有）；
- ⛔ 尚不能：开任何 M1/M3/M4/M5/M6 机制（必须等 P1 基线与实验预注册）。

> 在 harness 实现前，Lead 可以手工维护任务与证据，但必须在 `team/dispatch-log.jsonl` 留痕，并如实说明「手工流程，不是平台能力」。

## 4. 机制状态如何影响协作

| 机制 | 当前状态 | 对协作的实际影响 |
|---|---|---|
| M2 适应度 | `measure`（只采集） | 追加事件日志用于以后算基线；不用于奖惩、不阻断任务 |
| M1 自组织 | `off` | 任务仍由 Lead 指派；不开放自由认领 |
| M3 痕迹 | `off` | 不注入历史结论；协调靠任务描述与文档 |
| M4 共识 | `off` | 验收仍由 Lead + 人类；不启用同行评审 |
| M5 策略更新 | `off` | 派发规则不改；策略表只读 |
| M6 拓扑 | `off`（hub） | 所有协调经 Lead；组内 peer 直连不启用 |

**任何成员不得把「协议已写」当成「机制已启用」。**

## 5. 记忆与交接

- 任务完成 / 退役时写有界记忆卡 `team/memory/<member>.md`：确认事实（带证据）/ 失败路径 / 留下的坑 / 推翻的假设；
- 记忆卡不是客观事实，注入时必须带「先验证再采信」；
- 跨会话交接读「索引 + 文件夹 README + 决策」，不读聊天记录；
- 派发与裁决追加到 `team/dispatch-log.jsonl`（append-only）。

## 6. 升级路径与治理节拍

- 升级：owner → 领域 owner → Lead → 人类；R2+ 才允许直接升级人类；
- 每轮 Lead 固定动作：看成员状态 → 看就绪/在飞任务 → 处理例外 → 追加事件 → 每 10 个任务做一次指标切片与治理检查（30 分钟）；
- 治理检查结论写进 `docs/experiments/experiment-log.md`；无调度器时按状态文件 + 手动节拍执行。
