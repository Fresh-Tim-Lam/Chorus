# 2026-11-18 工作笔记：单 agent skill 沉淀与日志撰写机制

> **状态**：`decision-candidate`（提议已落 `docs/design/0013-agent-skill-and-worklog.md`，待用户/Lead 裁决）
> **来源**：用户 2026-11-18 原话（逐字见 [`todo/requests.md`](../../todo/requests.md)）；Lead 派发 task-42；现有载体 `team/memory/`、`team/trajectory/`、`.chorus/metrics/events.jsonl`、`docs/working/`。
> **关联**：[`0013`](../design/0013-agent-skill-and-worklog.md)、[`plan.md`](../../todo/plan.md) D20–D27、[`0007`](../design/0007-leader-capabilities.md)、[`0009`](../design/0009-collective-judgment-and-memory-hygiene.md)。

## 1. 背景

用户要求后续开发“单 agent skill 沉淀 + 日志撰写机制”，既辅助团队组织，也总结积累经验。本轮把它落成规划提案（不改代码），核心判断：现有载体覆盖“事实/事件/结论”，缺“程序性知识”（skill）与“叙事记录”（worklog）。

## 2. 已规划要点（摘要）

- **skill**：`team/skills/`；定义 = 触发条件 + 步骤 + 验证 + 失败模式 + 证据；生命周期 candidate→draft→review→active→deprecated；晋升门槛 = 2 次成功 + 1 次失败复盘 + 非作者评审 + 证据；owner/TTL 90 天/作用域 `global-dev`、`domain:*`、`task-class:*`；与 DSH 全局 skill 库人工隔离。
- **worklog**：`team/worklog/`；逐任务/日/周三层；固定字段 intent/actions/result/evidence/lessons/failures/next/open；append-only、90 天热存、脱敏；与 memory card/trajectory/events 互链不互抄。
- **组织落点**：任务卡 `skill_refs` / `prior_worklogs` / `expected_failure_modes`；交接注入顺序；评审只把 worklog 当自述；周摘要重复失败 ≥2 升级任务。
- **经验落点**：事件→worklog→（memory card + skill）→周摘要的知识漏斗；复用/晋升/降级路径。
- **MVP**：P0 模板+手动 → P1 完成自动追加骨架 → P2 周报/摘要 → P3 skill 晋升评审 + 派单推荐；对应 plan D20–D27。

## 3. 设计缺口

1. **写域未登记**：`team/` 目前是 Lead 写域；成员写 `team/skills/<member>/`、`team/worklog/<member>/` 需要 Lead 改 `AGENTS.md` §2/§7.3 与 `team/README.md` 登记（本轮不改 AGENTS）。
2. **complete 钩子边界**：P1 自动生成 worklog 骨架要确定由任务板 CLI 还是 Lead done 记录触发；不能由系统伪造 `lessons/next`。
3. **skill 检索**：MVP 只靠 `INDEX.md` + 标签；任务量大后是否需要检索工具未定（引入检索需另立 ADR）。
4. **保留期缺真实 volume 数据**：90 天/1 年先按提案执行，需按实际日志量再调。
5. **与 0009 记忆卫生的接口**：worklog 是审计/复习层（压缩归档），active skill/memory card 是可注入层（垃圾物理清理）——实现时需明确两者删除语义。

## 4. 待用户/Lead 裁决（详见 0013 §10）

- Q1 “单 agent skill”语义：成员私有 vs 团队共享（建议个人 owner + 团队可见 + 评审后进 shared）；
- Q2 是否接受 `team/skills/` + `team/worklog/` 并扩写域；
- Q3 P1 是否允许系统自动生成骨架；
- Q4 保留期数值；Q5 指标是否入 `.chorus/metrics.yaml`；Q6 是否晋升 DSH 全局库；Q7 周报频率。

## 5. 候选去向

- **升级为决策**：本机制整体（建议 Lead 裁决后登记 `todo/decisions.md` D-0xx，或转 ADR）；
- **转实现任务**：D20–D27（见 plan）；
- **暂不处理**：DSH 全局 skill 库晋升（Q6 另行确认）。

## 6. 冲突与边界

- 与 0009 无冲突，方向一致（可注入层 vs 审计层分离）；
- 不改 `AGENTS.md`、不改代码、不写密钥；`team/` 下的实际目录创建属后续 D20，不在本轮。

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-18 | 初始化工作笔记；记录提案摘要、缺口、待裁决与候选去向（todo-curator，task-42）。 |
