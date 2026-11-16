# docs/experiments/ — 机制实验

> **用途**：机制/参数变更的实验预注册与结论记录；本目录是实验日志的唯一事实源。
> **目标读者**：Lead、指标官、实验负责人。
> **关联文档**：[`../conventions/../../AGENTS.md`](../../AGENTS.md) §7（涌现层规则）、[`../../.chorus/metrics.yaml`](../../.chorus/metrics.yaml)（指标与策略表）、[`../guides/collaboration.md`](../guides/collaboration.md)（治理节拍）。

## 文档

| 文档 | 用途 |
|---|---|
| [`experiment-log.md`](experiment-log.md) | 实验日志：预注册字段、结论、回滚与复盘（当前 EXP-001 planned） |
| [`n1-experiment-protocol.md`](n1-experiment-protocol.md) | N1 基线实验协议：环境、资源档位、基准集、指标、复现性与判定 |

## 规则

- 先预注册，后跑实验；预注册字段不完整不得开跑；
- 一次只改一个变量；同一窗口不并行两个实验（除非正交且预先声明）；
- 结论只有 `accept` / `reject` / `inconclusive`；`inconclusive` 保持现状；
- 只有 `stable` 指标可作为 accept 判据；改策略表必须引用 `EXP-` id；
- 失败与 inconclusive 同样记录，不允许只记成功。
