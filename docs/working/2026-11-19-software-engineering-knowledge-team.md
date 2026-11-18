# 2026-11-19 工作笔记：软件工程知识团队

> **状态**：`decision-candidate`（提议已落 `docs/design/0014-software-engineering-knowledge-team.md`，待用户/Lead 裁决）
> **来源**：用户 2026-11-19 原话（逐字见 [`todo/requests.md`](../../todo/requests.md)）；Lead 派发 task-44；现有资产 `team/trajectory/`、`team/dispatch-log.jsonl`、`.chorus/metrics/events.jsonl`、`.chorus/command-results.jsonl`、`.chorus/reviews/`、`benchmarks/`、`docs/experiments/`。
> **关联**：[`0014`](../design/0014-software-engineering-knowledge-team.md)、[`plan.md`](../../todo/plan.md) D29–D35、[`research/README.md`](../../research/README.md)、[`0013`](../design/0013-agent-skill-and-worklog.md)。

## 1. 背景

用户要求在“调研论文的研究团队”之外，再建一个**懂开发协作流程的软件工程知识团队**：分析真实事例、内部研讨系统化分析方法，服务基准/实验基础设施。本轮把它落成规划提案（不改代码、不建目录、不 spawn）。

## 2. 已规划要点（摘要）

- **分工**：论文团队读文献/提假设；SE 知识团队分析我们自己的过程数据（轨迹/派发/事件/评审/命令结果/基准），产出案例与方法；交界 = 假设→操作化测量→基准任务→实验预注册。
- **定位（建议）**：开发团队下的常设**研讨/知识小组**（AGENTS §2 研讨小组形态），2–3 人起步；不立即做 Chorus 任务团队。
- **角色**：case curator、SE methodologist（兼 seminar 召集）、benchmark & experiment liaison、reviewer（兼任）；最小 2 人起步。
- **数据边界**：原始数据只读、案例库只存引用+摘要+编码；脱敏（key/路径/用户输入）；窗口+commit 可复核；必含失败案例；不做个人绩效；命令输出/模型输出原文不入库、附录 lead-only。
- **方法**：案例研究协议、编码/扎根（双人）、过程挖掘（events）、失败模式分类、对照/消融、预注册；方法卡需案例支撑。
- **接口**：`benchmarks/`、`docs/experiments/`、`.chorus/metrics.yaml`、`research/` 均为“输入只读 + 输出提案”，定稿归各自 owner。
- **节奏**：双周案例/方法研讨 + 月度“案例→方法→任务”gate + 给 Lead 的 1 页简报。
- **MVP**：P0 模板/协议 + 3 真实案例（B0-1 并发、S3-3a read-only、S3-3b drain/resume）→ P1 案例库/编码手册 + 1 基准任务规格 → P2 1 个 EXP 草案 + metrics 口径提案 → P3 自动采集/回放；对应 plan D29–D35。

## 3. 设计缺口

1. **团队定位未裁决**：是开发团队下的研讨小组，还是 Chorus 任务团队？影响写域与调度方式（Q1）。
2. **存储位置未定**：`team/knowledge/`（建议）vs `research/se-knowledge/` vs `docs/se-knowledge/`；`team/` 现为 Lead 写域，成员子目录需 Lead 登记（Q3）。
3. **数据边界细则**：`command-results` 的模型输出、`memory` 卡能否引用、案例库可见性与保留期（Q4）。
4. **与论文团队术语冲突**：`research/README` 把“团队”定义为研究任务团队；SE 知识团队若称“团队”，需在 `lexicon.md` 明确是“知识/研讨小组”，否则术语漂移。
5. **基准/实验 owner 的最终 say**：需明确 SE 团队只提案、owner 定稿，否则会出现双源（Q5）。
6. **案例数量与样本**：P0 只 3 个案例，方法结论只能是“假设/信号”，不能宣称统计显著。

## 4. 待用户/Lead 裁决（详见 0014 §11）

- Q1 定位：研讨小组（建议）vs 任务团队；
- Q2 起步人数/方式：独立 spawn 2 人 vs 现有成员兼任；
- Q3 存储与写域：`team/knowledge/`（建议）；
- Q4 案例数据边界与可见性；
- Q5 基准/实验/指标 owner 定稿权；
- Q6 研讨频率；Q7 何时迁移为 Chorus 任务团队。

## 5. 候选去向

- **升级为决策**：Lead 裁决后登记 `todo/decisions.md`（提议 D-0xx）并同步 `docs/README.md` 索引（我的写域外）；
- **转实现/组建任务**：D29–D35（见 plan）；
- **暂不处理**：P3 自动化与任务团队迁移，等 Chorus 运行时事件导出就绪。

## 6. 冲突与边界

- 与 0013 无冲突：0013 的 worklog/skill 是执行者视角，本提案的案例是第三方系统分析，二者互补；
- 与 0009 一致：先独立后讨论、去署名、保留反例；
- 本轮未建 `team/knowledge/`、未 spawn、未改 benchmarks/experiments/metrics；`docs/README.md` 总索引待 Lead 挂 0014。

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-19 | 初始化工作笔记：提案摘要、设计缺口、待裁决 Q1–Q7、候选去向（todo-curator，task-44）。 |
