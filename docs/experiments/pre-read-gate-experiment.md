# Pre-Read Gate 实验协议（触发时机 × 内容分层）

> **用途**：为 Pre-Read Gate 的“何时触发”和“读什么/注入什么”提供先注册、可复现、可判定的实验设计；**本文只预注册，不代表已执行或已有结论**。
> **目标读者**：Lead、指标官、实验执行者、Reviewer、用户。
> **关联文档**：[`experiment-log.md`](experiment-log.md)（EXP-003 预注册块）、[`n1-experiment-protocol.md`](n1-experiment-protocol.md)（环境与复现纪律）、[`../../.chorus/metrics.yaml`](../../.chorus/metrics.yaml)（指标/事件唯一事实源）、[`../../.chorus/metrics/README.md`](../../.chorus/metrics/README.md)（新 event kind 登记规则）、[`../../docs/architecture/agent/`](../architecture/agent/)（Pre-Read 设计契约）。

## 1. 问题与假设

### 1.1 问题

Pre-Read Gate 已定义为“执行工作前强制读必读材料”。但两个关键参数尚未用实验确定：

1. **触发时机**：每个 task 开始读一次？每个事件前读？按节律心跳读？上下文压缩后读？还是混合触发？
2. **内容分层**：注入索引导读、全文，还是记忆/摘要？不同层级对协议遵守和质量/成本的影响未知。

### 1.2 假设

- H1：更密集的触发（per-event / hybrid）降低协议违规率，但增加上下文成本与延迟。
- H2：摘要/记忆层在多数任务中足够，全文层只在复杂/高风险任务带来可测收益。
- H3：上下文压缩后触发能降低 stale-read 率，但如果摘要失效判定不可靠，会产生“读了旧材料仍以为合规”的假通过。
- H4：只统计“读了多少 bytes/tokens”不能证明机制有效；必须同时看协议遵守、任务质量、stale-read 与人工抽检。

### 1.3 边界

- 本实验研究**参数选择**，不是新增或启用涌现机制；
- 不修改产品默认行为；实验臂只在实验 runner 中生效；
- 不修改 AGENTS / `metrics.yaml` 的机制状态；新 event kind 需由 metrics owner 按规则登记后才可开跑；
- 不把“读得多”当收益；不把复合分 F 用于个人或 agent 排名。

## 2. 实验编号与预注册

- 实验号：**EXP-003**；
- 名称：Pre-Read Gate 触发时机与内容分层；
- 状态：`planned`；
- 负责人：Lead（accountable）；执行：metrics owner + dev-reviewer；用户只拍板 §8 的参数与最终策略是否入表；
- 类型：机制/参数实验（不是产品能力实验），结论 `accept` 才允许改 `.chorus/metrics.yaml` 的策略表；
- 一次只改一个变量：阶段 A 只改 trigger，阶段 B 只改 content layer；
- 同一窗口不并行其它机制实验。

预注册字段沿用 [`experiment-log.md`](experiment-log.md) §2 的 8 项；本文是详细协议，实验日志 EXP-003 块是索引。两者冲突时以先写且未修订的预注册为准；修订必须另开 amendment，不覆盖。

## 3. 因素、臂与控制变量

### 3.1 阶段 A：触发策略（content layer 固定为 `index`）

| 臂 | 触发策略 | 定义 |
|---|---|---|
| A0 | `per_task` | 每个任务开始前执行一次 gate；作为基线对照 |
| A1 | `per_event` | 每收到一条与任务相关的关键事件前执行一次 gate（去重：同 task 同 event type 5 分钟内不重复） |
| A2 | `heartbeat` | 固定节律（默认每 10 分钟）检查一次；任务执行中不打断，只在模型回合边界生效 |
| A3 | `after_compaction` | 上下文压缩/刷新后强制执行一次；其它时机不额外触发 |
| A4 | `hybrid` | `per_task + after_compaction`；一次只作为一个组合臂，不再叠加 per_event |

> 最小方案允许只跑 A0/A1/A3（3 个触发策略臂），A2/A4 作为扩展臂；是否跑全量由 §8 参数决定。

### 3.2 阶段 B：内容分层（trigger 固定为阶段 A 的胜出策略；若 A inconclusive 则固定 `per_task`）

| 臂 | 内容层 | 定义 |
|---|---|---|
| B0 | `index` | 只读索引/导读/关键条款摘要；不注入全文 |
| B1 | `full` | 读完整必读文档全文 |
| B2 | `memory` | 读 versioned 关键条款摘要 + source hash + clause_refs；stale 时 fail closed |

> 内容层不是“读多读少”的工程开关，而是**注入给模型的上下文语义层级**。每臂记录 bytes/tokens 作为成本，不用成本当效果指标。

### 3.3 控制变量

| 变量 | 固定口径 |
|---|---|
| 模型 / provider / reasoning | 冻结并记录；运行中途变更则本次作废，另开 run |
| 任务集 | 使用 N1 冻结任务集 `benchmarks/n1/tasks.jsonl` 的预注册子集；不得临场换任务 |
| 预算 | 与 N1 同档位（`.chorus/runtime.json`）；每臂相同 max output / max turns / tool calls |
| agent 数与并发 | 固定，记录实际值；不得因臂不同而调整 |
| 内容版本 | 必读文档 sha256 冻结；stale 规则一致 |
| 顺序 | 臂交替执行，避免时段/缓存偏差；每臂独立会话 |
| 评分 | 评审 blind；不看臂标签，只看产出与证据 |

## 4. 样本、重复与停止条件

### 4.1 样本与重复（最小可执行方案）

- 阶段 A：`A0` 对照 + 2–4 个实验臂；每臂 9 个任务 × 3 次重复 = 27 runs/臂；
- 阶段 B：`B0/B1/B2`；每臂同样 9 个任务 × 3 次重复 = 27 runs/臂；
- 总计最小 5 臂 × 27 = 135 runs；扩展 7 臂 × 27 = 189 runs；
- 失败/inconclusive 不靠补跑至绿；补跑只能作为新 run 并保留旧数据。

### 4.2 停止条件

任一即 stop，结果按当时数据判 `inconclusive` 或 `reject`，不得继续后补：

- 预算 / 墙钟超限；
- 新 event kind 未登记就产生事件，或事件 schema 被判 `schema_error`；
- 任务板一致性违规（重复 claim / owner 覆盖 / 证据路径造假）；
- 必读文档 sha 漂移且未记录；
- 出现数据污染 / 越权写 / 用户数据丢失风险（按 AGENTS I4 规则直接上报人类）；
- 评审发现 blind 被破坏（看到臂标签）。

## 5. 指标与数据来源

### 5.1 主指标（stable，只有登记后才可作 accept 判据）

| 指标 | 公式 | 数据来源 | 方向 |
|---|---|---|---|
| 协议违规率 | `violations / checked_decision_points` | 协议校验结果 + 事件日志；每条违规可回溯到 task/run | 越低越好 |
| stale-read 率 | `stale_presented / summaries_used` | `pre_read.stale_detected`（待登记） + summary ref 记录 | 越低越好 |
| 任务成功率 | `accepted_tasks / attempted_tasks` | 任务板 completed + acceptance evidence | 越高越好 |
| 上下文成本 | `context_bytes` / `input_tokens`（若 provider 返回 usage） | runtime 记录；无 usage 时 token 写“未能量化” | 成本约束，不当效果 |
| 触发到可读延迟 p50/p90 | `gate_ready_at - trigger_at` | runner 事件时间戳 | 越低越好 |

### 5.2 辅助指标（experimental，只观测）

- 每任务 output token 估算；
- gate 触发次数、去重次数；
- 人工抽检一致率：盲评“摘要是否覆盖关键条款”；
- 用户主观负担（如果有）：只记录原话，不参与阈值判定。

### 5.3 明确不作为效果指标

```text
读了多少 bytes/token
读了多少文档
触发了多少次
```

这些只是**暴露/成本**，不证明 agent 更守协议或产出更好。

### 5.4 新 event kind（先登记再使用）

本实验需要但不能在本文直接写入 metrics；由 metrics owner 在 `.chorus/metrics/README.md` 登记后再开跑：

| 建议 kind | 用途 | 最小字段 |
|---|---|---|
| `pre_read.gate_evaluated` | 一次触发判定结果 | `ts, kind, task, agent, arm, trigger, contentLayer, decision, sha256, note` |
| `pre_read.stale_detected` | 摘要/必读材料失效 | `ts, kind, task, agent, sourceSha256, expectedSha256, note` |
| `pre_read.protocol_violation` | 协议校验失败 | `ts, kind, task, agent, ruleId, note`（不含原文） |

若现有 kind 已覆盖同一语义，优先复用，不得制造第二套口径。未登记即不得进入 `running`。

## 6. 判定与决策

### 6.1 accept 条件（需用户/Lead 在 §8 确认具体阈值）

- 至少一个触发臂在**协议违规率**上稳定优于 A0，且效应区间不跨 0；
- stale-read 率不恶化；
- 任务成功率不下降；
- 上下文成本/延迟不超过预注册上界；
- 人工抽检未发现“读了但没用”的系统性假通过；
- blind review 与机读指标一致。

### 6.2 reject / inconclusive

- `reject`：某臂显著恶化主指标或触发停止条件；
- `inconclusive`：样本不足、区间跨 0、事件口径不成立、或臂间无法归因；保持现状，不改策略表；
- `accept` 才允许把胜出 trigger / content layer 写入 `.chorus/metrics.yaml` 策略表并回填 `EXP-003`；`reject` / `inconclusive` 不改表。

### 6.3 复合分限制

- 不构造 F = 加权总分作为 accept 判据；
- 不按 agent 排名；
- 只允许逐指标判定 + 明确取舍说明。

## 7. 执行步骤（最小可跑）

1. **P0 准备**：metrics owner 登记 §5.4 event kind；冻结 N1 任务子集与必读文档 sha；记录模型/provider/reasoning；
2. **P1 dry run**：每个臂 1 个任务，只验证事件 schema、blind 流程、证据路径，不纳入结果；
3. **P2 阶段 A**：A0 + 2–4 个 trigger 臂，交替执行，臂间清空会话；
4. **P3 阶段 B**：固定胜出 trigger，跑 B0/B1/B2；
5. **P4 盲评**：抽取每臂若干产出与 gate 记录，评审不知道臂标签；
6. **P5 汇总**：args/数据按 arm 分组；写出 `summary.json`、指标表、反例表；
7. **P6 决策**：在 `experiment-log.md` EXP-003 结果块写 accept/reject/inconclusive；只有 accept 才改策略表。

证据根建议：`evidence/EXP-003/`（正式证据）与 `artifacts/experiments/EXP-003/`（runner 临时产物）；append-only，不覆盖。

## 8. 需要用户/Lead 拍板的参数

| 编号 | 参数 | 本文默认建议 | 影响 |
|---|---|---|---|
| Q1 | 阶段 A 跑哪些臂 | A0/A1/A3（最小），A2/A4 可选 | 决定实验规模与可归因性 |
| Q2 | 每臂任务数与重复 | 9 任务 × 3 次 | 样本不足则 inconclusive |
| Q3 | 协议违规率目标 | 相对 A0 下降且区间不跨 0 | 不写死绝对阈值，避免不同任务集不可比 |
| Q4 | 上下文成本上界 | p95 不超过 A0 的 1.3× | 防止用无限上下文换合规 |
| Q5 | 延迟上界 | gate ready p95 ≤ 2s（可配置） | 防止心跳/事件触发拖慢回合 |
| Q6 | 内容层是否可组合 | 阶段 B 只单层；组合另开 EXP | 一次只改一个变量 |
| Q7 | accept 后是否立即改策略表 | 否，先由用户确认新默认值 | 防止实验结果直接变生产默认 |
| Q8 | 新 event kind 登记 | 由 metrics owner 执行，本文不代写 | 单一事实源纪律 |

## 9. 回滚与不变式

- 实验代码只在 runner / feature 层；不改产品默认；
- 若 accept 后改策略表，必须保留 `experiment: EXP-003` 与旧值；回滚改回一个配置值，不删数据；
- 所有事件 append-only；错行用 correction 事件，不改写；
- 不因为一次实验通过就宣称“Pre-Read 机制已证明有效”；只说“在冻结任务集与预算下，某参数臂达到预注册判据”。
