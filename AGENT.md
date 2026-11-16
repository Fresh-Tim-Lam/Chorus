# AGENT.md — Agent 接入指南

> **用途**：任何 AI Agent 或新维护者进入 Chorus 的第一站，给出仓库定位、技术栈、命令、架构导航、边界与已知陷阱。
> **目标读者**：新接入的 Agent、模块 owner、协助排查的维护者。
> **关联文档**：[`AGENTS.md`](AGENTS.md)（团队契约，强制）、[`docs/README.md`](docs/README.md)（文档总索引）、[`docs/guides/operations.md`](docs/guides/operations.md)（命令详源）。

## 1. Role

Chorus 是面向 DSH 的多 Agent 协作 harness，目标是替换现有 Agent Teams 插件：L0 可靠性底座 + L1 群体智能涌现层 + L2 项目参数。当前处于 P0 骨架阶段，**尚无可运行的团队能力**。

Agent 在本仓库的职责是：按任务板接活、在写域内实现、留证据、同步索引与 README、不把提案写成现状。改动前必读：`AGENTS.md`（尤其 §0.5 派发不变量与 §7 涌现层规则）、本文件 §6 Boundaries、任务涉及的模块 README。

## 2. TechStack

| 项 | 值 | 状态 |
|---|---|---|
| 语言 / 运行时 | TypeScript 5.7 / Node.js ≥ 20 | 配置已建，依赖未安装 |
| 包管理 | pnpm（锁文件待 `pnpm install` 生成） | 未执行 |
| 构建 | `tsc`（ESM，`dist/` 生成物） | 未验证 |
| 测试 | vitest（单测 / 集成；端到端待建） | 未建立 |
| 文档 | Markdown（中文权威）+ README.en.md 同步摘要 | 已建 |
| 版本 | `src/version.ts` 单一事实源，`package.json` 由脚本同步 | 已实现 |

## 3. Commands

| 目的 | 命令 | 状态 |
|---|---|---|
| 版本一致校验 | `node scripts/check-version.mjs` | 无第三方依赖，可用 |
| 布局 / 文档索引自检 | `node scripts/check-layout.mjs` | 无第三方依赖，可用 |
| 合并自检 | `pnpm check`（= version + layout） | 需要 `node` 在 PATH |
| 安装依赖 | `pnpm install` | 未执行 |
| 静态检查（验收 L0） | `pnpm typecheck` | 依赖安装后可用，未验证 |
| 单测（验收 L1） | `pnpm test` | 无测试，未建立 |
| 构建（验收 L4） | `pnpm build` | 依赖安装后可用，未验证 |
| 版本同步 | `pnpm version:sync` | 已实现（改完 `src/version.ts` 后执行） |

> 命令的权威说明与状态以 [`docs/guides/operations.md`](docs/guides/operations.md) 为准；未验证的命令不得报告为「已通过」。

## 4. Architecture

| 目录 | 职责 |
|---|---|
| [`src/runtime/`](src/runtime/README.md) | 宿主接入层（DSH 会话 / 进程 / 工具桥） |
| [`src/team/`](src/team/README.md) | 团队编制、生态位、派发不变量与策略 |
| [`src/tasks/`](src/tasks/README.md) | 任务板、就绪判定、CAS 认领、写域 |
| [`src/mechanisms/`](src/mechanisms/README.md) | M1–M6 状态机、开关、健康检查 |
| [`src/metrics/`](src/metrics/README.md) | 事件日志、G 指标计算、基线 |
| [`src/traces/`](src/traces/README.md) | 痕迹存取、schema 校验、注入预算 |
| [`src/review/`](src/review/README.md) | quorum、盲评 payload、verdict 汇总 |
| [`src/policy/`](src/policy/README.md) | 策略表加载 / 校验 / 变更记录 |
| [`src/cli/`](src/cli/README.md) | 命令行入口（`chorus`） |
| [`docs/`](docs/README.md) | 文档中心 |
| [`.chorus/`](.chorus/README.md) | 指标与开关、事件日志、痕迹、评审 |

核心数据流：任务板状态变化 → 追加事件到 `.chorus/metrics/events.jsonl` → 指标计算与门禁读取 → 机制状态机决定是否放权（M2 只测）。宿主接入的运行时形态（DSH 插件 vs 独立进程）尚未定稿，见 [`todo/decisions.md`](todo/decisions.md) D-006。

## 5. Conventions

| 何时必读 | 文档 |
|---|---|
| 新增 / 移动 / 删除任何文件 | [`docs/conventions/directory-organization.md`](docs/conventions/directory-organization.md) |
| 新增 / 移动 / 删除 docs 文件 | [`docs/conventions/docs-management.md`](docs/conventions/docs-management.md) |
| 讨论产生结论后落盘 | [`docs/conventions/meta-rules.md`](docs/conventions/meta-rules.md) |
| 改源码 / 文档 / 指标口径 | [`docs/conventions/naming.md`](docs/conventions/naming.md)、[`docs/conventions/logging.md`](docs/conventions/logging.md) |
| 改版本号 | [`docs/conventions/version.md`](docs/conventions/version.md) |
| 评审 / 共识 | [`docs/conventions/review-protocol.md`](docs/conventions/review-protocol.md) |
| 机制开关 / 指标口径 | [`AGENTS.md`](AGENTS.md) §7 与 [`.chorus/metrics.yaml`](.chorus/metrics.yaml) |

## 6. Boundaries

**Always（必须主动做）**

- 改动前读任务、写域与本模块 README；不确定先问（带选项与推荐）。
- 文档增删后同步父目录 README 索引与 [`docs/README.md`](docs/README.md)。
- 任务收尾做文件组织自检：正式文件是否归位、根目录是否出现兜底模式产物、索引是否同步。
- 改了指标定义 / 开关口径：先改 `.chorus/metrics.yaml` 并 `metrics_version` +1，再改实现。
- 任何「完成」结论附 workspace 相对路径证据；自报全绿必须贴命令输出。

**Ask First（先问用户 / Lead）**

- 结构性重构、移动 / 删除正式文件、改目录组织。
- 打包 / 发布 / 新增依赖 / 改构建链。
- 修改机制状态（`off → measure/shadow/active`）或阈值；修改 quorum、风险分级。
- 动版本号、LICENSE、git 远端；任何跨工作区写入。

**Never（禁止）**

- 手改 `dist/` 等生成物；提交 secrets。
- 擅自 push / 强推 / 破坏性 git 操作。
- 在无基线时把机制写成 `active`，或用 `experimental` 指标做门禁 / 放行 / 冻结判据。
- 把 mock / 单测结果冒充真实 DSH 会话验证。
- 越过写域并发修改同一文件。

## 7. Common Pitfalls

1. **索引攒着不更新**：门禁红、检索被误导；改文件后先 `index --write` 再 verify。
2. **图与代码漂移**：图画了不校验比不画更糟；接入 Covenant 前以文档为临时基准并登记决策。
3. **把「检索没找到」当「不存在」**：报告必须写查询范围，缺证据写「未核实」。
4. **模板抄了但没用**：M2 写着 `measure` 却没有事件日志，等于没采集；见 `.chorus/metrics/README.md`。
5. **用 experimental 指标做门禁**：G10/G11/G12/G14/G15/G16/G17/G19/G23/G26/G27 永远只能观测。
6. **先跑后补预注册**：实验结论作废；预注册后不得改指标 / 阈值 / 窗口。
7. **自报全绿不贴输出**：验收 L1/L3 必须 Lead 亲跑并贴输出。
8. **提案写成现状**：未启用写「未启用」，未证明写「未证明」，候选机制写「候选，观测中」。

## 8. References

- [`AGENTS.md`](AGENTS.md)：团队契约（L0 规则 + L1 追加段）
- [`docs/README.md`](docs/README.md)：文档总索引
- [`docs/reference/architecture.md`](docs/reference/architecture.md)：架构草案
- [`docs/reference/glossary.md`](docs/reference/glossary.md)：术语表
- [`docs/conventions/`](docs/conventions/README.md)：契约规范
- [`docs/guides/`](docs/guides/README.md)：操作与协作指引
- [`todo/plan.md`](todo/plan.md)：当前计划与阶段
- [`.chorus/metrics.yaml`](.chorus/metrics.yaml)：指标字典与机制开关
- [`docs/experiments/experiment-log.md`](docs/experiments/experiment-log.md)：实验预注册
