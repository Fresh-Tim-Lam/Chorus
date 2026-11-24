# docs/experiments/ — 机制/能力实验

> **用途**：机制/参数/能力实验的预注册与结论记录；本目录是实验日志的唯一事实源。
> **目标读者**：Lead、指标官、实验负责人。
> **关联文档**：[`../conventions/../../AGENTS.md`](../../AGENTS.md) §7（涌现层规则）、[`../../.chorus/metrics.yaml`](../../.chorus/metrics.yaml)（指标与策略表）、[`../guides/collaboration.md`](../guides/collaboration.md)（治理节拍）。

## 文档

| 文档 | 用途 |
|---|---|
| [`experiment-log.md`](experiment-log.md) | 实验日志：预注册字段、结论、回滚与复盘（EXP-001 decided；EXP-002 accept/能力候选；EXP-004 记忆抽样 completed-sampled；EXP-005 记忆矩阵 6/6；EXP-006 12 人迁移矩阵 12/12；含 uses_skills 追溯登记） |
| [`n1-experiment-protocol.md`](n1-experiment-protocol.md) | N1 基线实验协议：环境、资源档位、基准集、指标、复现性与判定 |
| [`exp-002-memoria-preview-protocol.md`](exp-002-memoria-preview-protocol.md) | EXP-002 协议（v0.6）：B vendor 预览栈 vs S1a；fixtures/指标/CDP/安全/引用；**B4 执行契约 R1–R5 + windowing-aware R1 / P3 位置×速度矩阵 / P1 per-fixture 冷开 + 真机凭证 + 正式证据根 `evidence/EXP-002/B4/`**；真实公式语料/派生 fixture/L6 sample2；**§13 uses_skills 追溯登记**；停止条件/回滚/B1+B4 前置 |
| [`exp-002-v0.7-amendment.md`](exp-002-v0.7-amendment.md) | EXP-002 **v0.7 amendment**（不覆盖 v0.6）：公式文档 P3 **C0-math=S1a+MathJax 能力等价基线**（C1 vendor；并列原 C0；B 阈值不变）；反引号 `$...$`/`$$...$$` 方言 + `\$` 字面美元 + fence/code span/转义优先级（R1 输入，不放宽 P3）；L6 sample2 记录 |
| [`pre-read-gate-experiment.md`](pre-read-gate-experiment.md) | EXP-003 预注册协议：Pre-Read Gate 触发策略（per-task / per-event / heartbeat / after-compaction / hybrid）× 内容分层（index / full / memory）；先登记 event kind 后跑；stable 指标判定，不把读取量当效果；最小方案与待拍板参数 |

## 规则

- 先预注册，后跑实验；预注册字段不完整不得开跑；
- 一次只改一个变量；同一窗口不并行两个实验（除非正交且预先声明）；
- 结论只有 `accept` / `reject` / `inconclusive`；`inconclusive` 保持现状；
- 只有 `stable` 指标可作为**机制/策略** accept 判据；改策略表必须引用 `EXP-` id；
- 产品能力实验（如 EXP-002）不修改 metrics/策略表，使用预注册的**实验级门槛**；其 `accept` 只表示“通过能力候选”，不自动成为生产默认，也不得据此改指标字典；
- 失败与 inconclusive 同样记录，不允许只记成功。
