# 机制实验日志（experiment-log）

> **用途**：Chorus 机制/参数变更的实验预注册与结论记录；**先预注册，后跑实验**，失败与 inconclusive 同样记录。
> **目标读者**：Lead、指标官、实验负责人、治理检查参与者。
> **关联文档**：[`../../AGENTS.md`](../../AGENTS.md) §7、[`../../.chorus/metrics.yaml`](../../.chorus/metrics.yaml)、[`../../todo/plan.md`](../../todo/plan.md)。

## 1. 记录规则

1. 每个机制 / 参数变更一个 `EXP-` 编号块，按时间顺序追加（最新在上或在下，项目自选但不得混用）；
2. 预注册字段（§2 前 8 项）必须在实验开始前写完；
3. 结论只有三种：`accept` / `reject` / `inconclusive`；
4. **`inconclusive` 定义**：样本量未达预注册 N，或预注册指标的效应区间跨 0 / 方向不显著。`inconclusive` 时保持现状，不得作为放行、冻结或改表的依据；
5. accept 才允许改 `.chorus/metrics.yaml` 的策略表，并回填实验 id；
6. 回滚必须记录：改回哪个文件/哪个值、谁执行、何时；
7. 同一窗口不并行两个实验（除非实验正交且预先声明）；
8. 口径变更（`metrics_version` +1）也要登记一行，说明旧结论不可与新口径混比。

## 2. 实验块模板（复制使用）

```markdown
## EXP-{NNN} {机制}：{一句话假设}

- 状态：planned | running | decided
- 日期：{start} → {end}
- 负责人：{owner}
- 机制/策略槽：{M1..M6 / dispatch.owner 等}
- 变更：{旧值 → 新值}（一次只一个变量）
- 灰度范围：{task class / 成员 / 批次}
- 新决策自由度（Δ）：{以前谁做，现在谁做}
- 预期收益：{指标} 从 {baseline} 到 {target}，样本 {N}
- 预注册指标与阈值：{指标 ID / 方向 / 阈值 / 显著性方法}
- 安全指标（不得恶化）：{G05 / G03 / ...}
- 反作弊/配对设计：{对照组 / 审计抽样 / 排除窗口}
- kill switch：{改哪个值}

### 结果（实验结束后填）
- 数据：{指标值 / 样本 / 区间}
- 结论：accept | reject | inconclusive
- 回归检查：{下一窗口 G02/G05/G08}
- 决策：{改表 / 保持 / 回滚}，依据 {实验 id}
- 回滚动作：{文件/值}，执行人 {who}，时间 {when}
- 复盘：{根因、是否重试、重试条件}
```

## 3. 当前实验

### EXP-001 N1 基线：orchestrator 垂直切片（baseline，非机制变更）

- 状态：decided（N1 垂直切片 accept；真实团队 baseline 尚未建立）
- 日期：2026-11-16 → 待执行
- 负责人：lead
- 类型：**baseline 测量**（不改变任何机制；M2 只采集，M1/M3/M4/M5/M6 = `off`）
- 机制/策略槽：无（不是机制实验；为后续 M1/M4 实验建立基线）
- 变更：无
- 基准集：`benchmarks/n1/tasks.jsonl`（12 任务：doc 3 / code-small 3 / code-large 2 / review 2 / research 2）
- 灰度范围：orchestration 档（fake worker，确定性）→ integration_smoke（3 任务）→ integration_baseline（12 任务，若预算允许）
- 新决策自由度（Δ）：无（本次只测量现状；Δ 留给后续机制实验）
- 预期收益：不是收益实验；验收「调度器可唤醒 idle agent、任务无需 Lead 指派即可认领、事件/证据完整可重算」
- 预注册指标与阈值：
  - G28 唤醒延迟（stable，p50/p90，仅记录）；
  - G29 认领时延（stable，p50/p90，仅记录）；
  - G30 事件完整率（stable，目标 ≥95%，按任务类型分层）；
  - G31 任务板一致性（stable，目标 0 违规）；
  - G02 返工率 / G03 证据覆盖率 / G05 写域冲突 / G08 周期时间（stable，记录基线）；
  - G32 每任务 token 估算（experimental，仅观测，不作门禁）。
- 安全指标（不得恶化）：G03 不降、G05 = 0、无越权写。
- 反作弊/配对设计：orchestration 档用固定 seed 的 fake worker 重跑 3 次，事件序列应可复现；integration 档记录完整环境与版本，禁止改 prompt/预算/任务集后合并统计。
- kill switch：停止实验进程；不改任何机制状态（当前全部 off）。
- 判定规则：orchestration 档 S1–S8 全过 + integration_smoke 通过 → N1 垂直切片成立；integration_baseline 的指标只作基线，不作放行依据。
- 证据路径：`benchmarks/n1/`（任务集与 runner）、`benchmarks/n1/results/`（结果）；原始事件流按实验日志归档。
- 关联：`docs/experiments/n1-experiment-protocol.md`、`benchmarks/n1/README.md`、`.chorus/runtime.json`。

> 说明：本块是 P1 基线测量，不声称机制收益；任何机制实验必须另开 EXP 编号并预注册 Δ。

### 阶段结果（2026-11-16，orchestration O1）

- 运行：`node dist/cli/main.js bench --profile orchestration --runs 3 --out benchmarks/n1/results/2026-11-16-orchestration-o1`；
- 结果：**3 runs 复现一致**；completed 11/12（RS-02 按场景拒绝认领）；acceptance 全 true；
- 指标（fake 虚拟时间，仅作 orchestration 自检，**不是团队真实基线**）：G02=0.1818、G03=1、G05=0、G08 p50=99、G28 p50=29、G29 p50=190、G30=1、G31=0；写域告警 1 次、实际并发重叠 0；
- 证据：`benchmarks/n1/results/2026-11-16-orchestration-o1/summary.json`；
- 结论：orchestration 阶段 accept；EXP-001 整体仍为 `inconclusive`（integration_smoke 未跑，N1 功能验收第 4 条未满足）。

### 阶段结果（2026-11-17，integration_smoke I1）

- 运行：`node --env-file=.env artifacts/spike-sdk/integration.mjs`（真实 DSH SDK，3 sessions，reasoning=off，max_output_tokens=512）；
- 结果：3/3 任务完成且证据可验证（DOC-01 `answer.md`、CS-01 `src/sum.mjs`、RV-01 `verdict.json`）；
- 指标（真实 session，样本 3）：completed=3、G02=0、G03=1、G05=0、G08≈9861 ms、G28≈1 ms、G29≈26 ms、G30=1、G31=0；acceptance 全 true；
- 证据：`benchmarks/n1/results/2026-11-17T12-29-39-314Z-integration-smoke/`（`report.html`、`run.json`、`events.jsonl`、workspaces）；
- 结论：**N1 垂直切片 accept**（orchestration + integration_smoke 通过）；EXP-001 的 integration_baseline（12 任务真实基线）未跑，团队真实 baseline 仍为 `null`；不声称任何机制收益。

## 4. 常见错误

| 错误 | 后果 | 修法 |
|---|---|---|
| 先跑后补预注册 | 结论不可信 | 该实验标记 invalid，重做 |
| 中途换指标 | 事后择优 | 预注册冻结；新指标另开实验 |
| 同时改两个变量 | 无法归因 | 拆成两个实验 |
| 只记 accept | 组织学习偏差 | 失败 / inconclusive 必须记 |
| 用 F 或 experimental 指标做 accept 判据 | 假改进 | 只允许 stable 指标做判据 |
| accept 后不监控下一窗口 | 回归无人发现 | 回滚检查 + 每窗口治理检查 |

## 5. 与指标文件的关系

- 本日志记录**为什么改**；`.chorus/metrics.yaml` 记录**当前是什么**；
- 两者通过 `EXP-` id 双向可查：策略表 `experiment:` 字段 → 本日志；本日志「决策」→ 改表 commit；
- 口径变更（`metrics_version` +1）必须在本日志登记一行，说明旧结论不可与新口径混比。

## 6. 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-16 | 初始化模板（无实验） |
| 2026-11-16 | `metrics_version` 1→2：新增 G28 唤醒延迟、G29 认领时延、G30 事件完整率、G31 任务板一致性、G32 每任务 token 估算（G32 experimental）；旧结论不得与新口径混比 |
| 2026-11-16 | 预注册 EXP-001（N1 baseline，非机制变更） |
