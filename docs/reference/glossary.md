# 术语表（glossary）

> **用途**：统一 Chorus 专有名词、机制/指标/审计编号与 DSH 相关术语，减少歧义。
> **目标读者**：所有 Agent 与维护者；读其它文档遇到陌生缩写时查这里。
> **关联文档**：[`architecture.md`](architecture.md)（架构）、[`../conventions/lexicon.md`](../conventions/lexicon.md)（项目层极简术语）、[`../../AGENTS.md`](../../AGENTS.md)（契约）、[`../../.chorus/metrics.yaml`](../../.chorus/metrics.yaml)（指标定义）。

## 项目层术语（先看这个）

| 术语 | 定义 |
|---|---|
| **开发团队** | 开发/维护 Chorus 的人 + agent；当前为用户 + Lead（1 人 + 1 agent），无常驻成员 |
| **任务团队** | 由 Chorus 运行时组织起来完成任务的 agent 组合；研究任务团队 = 计划中的一个任务团队 |
| **运行** | 任务团队的一次执行；不是团队 |
| **开发成果** | 源码 / 文档 / 决策 / 测试 |
| **运行记录** | 一次运行产生的事件、报告、工作区文件、证据 |
| **研究成果** | 论文 / 综述 / 复现报告 / 研究基准 |

> 完整规则见 [`../conventions/lexicon.md`](../conventions/lexicon.md)。

| 术语 | 定义 | 出处 |
|---|---|---|
| **Chorus** | 本仓库：面向 DSH 的多 Agent 协作 harness，L0 可靠性 + L1 涌现层 | `README.md` |
| **harness** | 运行 Agent 团队所需的外壳：编制、任务板、事件、机制、接入层 | 本表 |
| **DSH** | DeepSeek Harness：本项目的宿主运行时 | 外部系统 |
| **L0 可靠性** | 四契约 + 验收阶梯 + 写域 + 证据 + 审计；来自方法包，不是本仓库发明 | `AGENTS.md` §0–§6 |
| **L1 涌现** | 六个机制（M1–M6）+ 指标 + 状态机 + 灰度/回滚 | `AGENTS.md` §7 |
| **L2 项目参数** | 生态位、任务类、阈值、权重、基线等项目实例值 | `AGENTS.md` §7.3、`.chorus/metrics.yaml` |
| **验收 Lx** | 验收阶梯 L0–L6：typecheck → 单测 → 黄金 → 索引 → 构建 → 真实会话剧本 → 人验 | `AGENTS.md` §4 |
| **不变量 Lx** | 派发不变量 L1–L12：写域、证据、人权限、回滚、压缩重查、粒度等 | `AGENTS.md` §0.5 |
| **M1 自组织** | 个体按生态位认领任务，Lead 只处理例外；默认 `off` | `AGENTS.md` §7.3 |
| **M2 适应度** | 只测不奖的指标采集；默认 `measure` | `AGENTS.md` §7.4 |
| **M3 痕迹（stigmergy）** | 协调信息落在环境（仓库 JSONL）里，不靠点对点转述；默认 `off` | `AGENTS.md` §7.5 |
| **M4 共识与互评** | 同行盲评 + quorum 替代 Lead 初验；默认 `off` | `AGENTS.md` §7.6 |
| **M5 策略更新** | 按经验改派发/记忆/角色/模板规则；默认 `off` | `AGENTS.md` §7.8 |
| **M6 通信拓扑** | hub / mesh / 分组 / 看板；默认 `off`（行为=hub） | `AGENTS.md` §7.7 |
| **Δ（新决策自由度）** | 机制上线新增的「谁做/怎么做」决策；写不出 Δ 不上线 | chorus-meta-spec |
| **状态机** | 机制状态 `off → measure → shadow → active → frozen` | `AGENTS.md` §7.1 |
| **kill switch** | `mechanisms.<id>.state: off`，置 off 即回滚，不改代码不删数据 | `AGENTS.md` §7.9 |
| **G01–G32** | 适应度指标；定义/公式/owner/基线唯一定义在 `.chorus/metrics.yaml` | `.chorus/metrics.yaml` |
| **stable / experimental / unsupported** | 指标分级；只有 stable 可做门禁 | `.chorus/metrics.yaml` |
| **F（群体适应度）** | 复合分，仅趋势展示，永不入门禁、永不排名个人 | `.chorus/metrics.yaml` |
| **事件日志** | `.chorus/metrics/events.jsonl`，一行一 JSON，追加不改写 | `.chorus/metrics/README.md` |
| **痕迹** | 带署名/scope/证据的短条目，用于共享协调信息 | `.chorus/traces/README.md` |
| **quorum** | 某风险级要求的最少独立评审数 | `docs/conventions/review-protocol.md` §6 |
| **R0–R3** | 风险级：R0 无评审，R1 1 人盲评，R2 2 人+人类确认，R3 走单向门 | `docs/conventions/review-protocol.md` §6 |
| **CAS 认领** | 用 revision 做 compare-and-set 认领，冲突则重读 | `AGENTS.md` §7.3 |
| **写域（write scope）** | 任务声明的可写路径前缀；重叠只告警，不是锁 | `AGENTS.md` §0.5 L1 |
| **生态位（niche）** | 角色 × 领域 × 写域 + 在飞上限 | `AGENTS.md` §7.3 |
| **证据（evidence）** | workspace 相对路径（可加 sha256），证明产物/结果真实存在 | `AGENTS.md` §0.5 L3 |
| **记忆卡** | 有界成员摘要，含确认事实/失败路径/坑/被推翻假设；非客观事实 | `AGENTS.md` §6 |
| **派发日志** | `team/dispatch-log.jsonl`，append-only 的 spawn/message/retire/done 流水 | `AGENTS.md` §3 |
| **实验预注册** | 开跑前写清假设/指标/阈值/窗口/灰度范围/判定人 | `docs/experiments/experiment-log.md` |
| **inconclusive** | 样本不足或方向不显著；保持现状，不得作为放行依据 | `docs/experiments/experiment-log.md` |
| **三契约** | 目录契约、索引契约、图示契约（+ 团队契约） | `index-first-project-kickoff` |
| **FRAS** | 文件/模块级摘要：F 职责、R 依赖、A 上层、S 隐性约束 | `arch/README.md` |
| **Covenant** | 图示契约工具：`.cvn.yaml` + 确定性看板 + 校验（待接入） | `arch/README.md` |
| **AOCI / XERJ** | 索引层 MCP / 底层混合检索（待接入） | `arch/README.md` |
| **单向门** | 不可逆操作（删除/发版/改 schema/强推），必须人类确认 + 回滚方案 | `AGENTS.md` §0.5 L5 |
