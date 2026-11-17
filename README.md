# Chorus

> 面向 DSH（DeepSeek Harness）的多 Agent 协作 harness。目标：用可测量、可回滚的「群体智能涌现层」重构现有 Agent Teams 插件——先保证可靠性（L0），再逐项启用机制（L1），项目参数与基线归本仓库所有（L2）。

**状态（2026-11-17）**：**开发团队（DSH 过渡）= 用户 + Lead + docs-curator + dev-implementer + dev-reviewer + design-lead + visual-designer**；没有运行中的任务团队。P0 骨架初始化完成；架构方向已定为 **C'：集群原生 orchestrator + DSH SDK 作为个体 agent runtime**（ADR-0004 采纳），N0 能力 spike 通过。**N1 垂直切片已通过**：orchestration 基准（3 runs 复现）+ integration_smoke（真实 DSH 3 sessions，3/3 任务完成、证据可验证），报告见 `benchmarks/n1/results/2026-11-17T12-29-39-314Z-integration-smoke/report.html`。**B0-1 已通过**：持久任务板 + `chorus task` CLI，独立评审发现并修复跨进程 lost-update（board.lock + 锁内重读），复审 approve；4 files / 19 tests。**MVP 壳路线已确认 A（自建薄壳）**；设计小组已建立，图标/品牌由 design-lead + visual-designer 负责。研究任务团队（计划中，未 spawn）、B0-2/B0-3/B0-4、真实 12 任务 baseline、UI/L0 验收仍未完成。术语见 [`docs/conventions/lexicon.md`](docs/conventions/lexicon.md)。

- 机制：M2 适应度 = `measure`（只采集，不影响决策）；其余机制 `off`（M6 关闭时行为 = hub）；
- 基线：尚未采集。P1 完成 ≥10 个同类任务后回填 [`.chorus/metrics.yaml`](.chorus/metrics.yaml)；
- 运行时：每个 agent = DSH 独立 session（经 SDK 驱动）；Chorus 负责团队层 / 调度 / 任务板 / 指标；
- CLI、Covenant/AOCI/XERJ 工具链、常驻团队成员：尚未接入，见 [`todo/plan.md`](todo/plan.md)；
- 因此本仓库当前**不具备**任何可运行的 Agent 团队能力，只有契约、骨架、测量口径与 N0 验证证据。

## 为什么存在

现有 DSH Agent Teams 插件不完善，在其上继续改造会累积难以收敛的 slop。Chorus 的做法是：

1. **L0 可靠性底座**：目录/索引/图示/团队四契约 + 验收阶梯 + 写域 + 证据 + 审计（来自 `index-first-project-kickoff` 与 `dsh-agent-team-governance`）；
2. **L1 涌现层**：M1 自组织、M2 适应度、M3 痕迹、M4 共识、M5 策略更新、M6 通信拓扑，每个机制有状态机、指标、失效条件与 kill switch；
3. **L2 项目参数**：生态位、任务类、阈值、基线，只写在本仓库的契约与指标文件里。

## 核心原则

1. **先测量后放权**：没有 `stable` 指标基线，任何机制不得进入 `active`；
2. **不伪造涌现**：每个机制上线前必须写清「新增了哪个决策（Δ）、用哪个 stable 指标/基线证明、变差怎么回滚、新失效模式是什么」；
3. **L0 优先**：任何 L1 规则与 L0 团队契约冲突时，以 L0 为准（见 [`AGENTS.md`](AGENTS.md)）；
4. **单一事实源**：指标与开关只在 [`.chorus/metrics.yaml`](.chorus/metrics.yaml)，实验只在 [`docs/experiments/experiment-log.md`](docs/experiments/experiment-log.md)，决策只在 [`todo/decisions.md`](todo/decisions.md)。

## 目录导航

| 目录 | 职责 |
|---|---|
| [`src/`](src/README.md) | 正式源码；每个子目录是一个语义模块（文件夹即身份） |
| [`tests/`](tests/README.md) | 单元 / 集成 / 端到端测试 |
| [`docs/`](docs/README.md) | 文档中心：契约、指引、参考、设计、实验、会话 |
| [`team/`](team/README.md) | 团队运行痕迹：派发日志、成员记忆卡 |
| [`todo/`](todo/README.md) | 计划、决策索引、用户原话（需求解读角色维护） |
| [`.chorus/`](.chorus/README.md) | 指标与开关唯一事实源、事件日志、痕迹、评审 |
| [`arch/`](arch/README.md) | 图示契约（Covenant 看板，待接入） |
| [`scripts/`](scripts/README.md) | 可复用开发脚本（版本同步、布局自检） |
| [`benchmarks/`](benchmarks/README.md) | 基线与基准数据 |
| [`research/`](research/README.md) | 多智能体论文科研线：团队、议程、来源地图、复现与论文 |
| [`resources/`](resources/README.md) | 随项目分发的静态资源 |
| [`config/`](config/README.md) | 本机配置样例（真实配置不入库） |
| [`packaging/`](packaging/README.md) | 打包发布脚本与配置（待建立） |
| [`artifacts/`](artifacts/README.md) | 全仓唯一临时区（gitignore） |
| [`logs/`](logs/README.md) | 调试日志（gitignore） |

## 快速开始（规划中）

```bash
pnpm install          # 依赖安装（尚未执行）
pnpm check            # 版本一致 + 布局自检（当前可用，无第三方依赖）
pnpm typecheck        # 依赖安装后可用
pnpm build            # 依赖安装后可用
```

> 以上命令的可用状态以 [`docs/guides/operations.md`](docs/guides/operations.md) 为准；未验证的命令不得在汇报中写成「已通过」。

## 文档入口

- 团队与派发契约：[`AGENTS.md`](AGENTS.md)（含 L1–L12 派发不变量、验收 L0–L6、A1–A8 审计、涌现层追加段）
- Agent 接入指南：[`AGENT.md`](AGENT.md)
- 文档总索引：[`docs/README.md`](docs/README.md)
- 指标字典与机制开关：[`.chorus/metrics.yaml`](.chorus/metrics.yaml)
- 实验预注册：[`docs/experiments/experiment-log.md`](docs/experiments/experiment-log.md)
- 评审协议：[`docs/conventions/review-protocol.md`](docs/conventions/review-protocol.md)
- 术语表：[`docs/reference/glossary.md`](docs/reference/glossary.md)
- 研究线：[`research/README.md`](research/README.md)（多智能体论文科研团队与议程）

## 语言约定

中文文档为权威版本；[`README.en.md`](README.en.md) 是同步摘要，冲突时以中文为准。
