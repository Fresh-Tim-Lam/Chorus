# 2026-11-16 初始化会话记录

> **用途**：记录 Chorus 首次初始化会话的产出、验证、决策与遗留项，供下次会话接续。
> **目标读者**：下一次会话的 Lead / 执行 Agent。
> **关联**：[`../../todo/plan.md`](../../todo/plan.md)（活跃计划）、[`../../todo/decisions.md`](../../todo/decisions.md)（决策索引）、[`../design/0004-cluster-native-orchestrator.md`](../design/0004-cluster-native-orchestrator.md)、[`../design/0005-sdk-worker-spike.md`](../design/0005-sdk-worker-spike.md)。

## 1. 会话目标

用 `chorus-meta-spec` 初始化空目录项目 Chorus（多 Agent 协作 harness），并在架构方向上做出可证据化的决策。

## 2. 产出

| 类别 | 内容 |
|---|---|
| P0 目录骨架 | `src/`（9 个语义模块 README + `version.ts`/`index.ts`）、`tests/`、`docs/`、`team/`、`todo/`、`.chorus/`、`arch/`、`scripts/`、`resources/`、`config/`、`packaging/`、`artifacts/`、`logs/`、`benchmarks/` |
| 团队契约 | `AGENTS.md`（L0 派发不变量、验收 L0–L6、A1–A8 审计、记忆机制、L1 涌现层追加段）、`AGENT.md` |
| L1 模板 | `.chorus/metrics.yaml`（G01–G27、机制开关、策略表）、`docs/experiments/experiment-log.md`、`docs/conventions/review-protocol.md`、`.chorus/traces/trace-entry.schema.json` |
| 文档体系 | `docs/{conventions,guides,reference,design,experiments,sessions,prompts,refs}` + 索引 |
| 脚本 | `scripts/{sync-version,check-version,check-layout}.mjs`；版本单一事实源 + 布局自检 |
| 架构决策 | ADR-0002（spike-first）、ADR-0004（C' 采纳）、N0 方案 0005；DSH 源码参考 `.refs/dsh` @ `39163dd` |
| 证据 | `benchmarks/n0-sdk/2026-11-16/`（N0 汇总、事件计数） |

## 3. 关键决策

- **产出形态**：先 spike（D）→ 排除 A（插件）作为核心架构 → 采纳 **C'：集群原生 orchestrator + DSH SDK 作为个体 agent runtime**；不 fork、不重写单 agent harness（D-011/D-013）。
- **N0 通过**：单 DSH runtime 承载 3/6 个独立 session 并发、独立 cwd、唤醒、`ask_user_question`、恢复均成立（D-014）。
- **Covenant**：只做 L0 图示契约/一致性基准/架构上下文；不进产品核心，不 fork（D-015）。
- **机制默认**：M2=`measure`，其余 `off`；基线留空（D-004/D-005）。

## 4. 验证

| 检查 | 结果 |
|---|---|
| `node scripts/check-version.mjs` | `version OK: 0.0.0` |
| `node scripts/check-layout.mjs` | `layout OK`（根白名单、目录 README、docs 索引、关键文件） |
| `pnpm install` / `pnpm typecheck` / `pnpm build` / `pnpm check` | 全部 exit 0（2026-11-16；install 需可启动子进程的环境） |
| `git init` + 初始提交 | `40d7e35`，82 个文件；`.refs/`、`artifacts/`、`node_modules` 未入库；密钥扫描无命中 |
| N0 spike `node artifacts/spike-sdk/n0.mjs` | S1–S7 pass；S8（6 session）pass；见 `docs/design/0005-sdk-worker-spike.md` §5；环境变量凭据单独验证可用 |

## 5. 遗留 / 未验证

1. **根依赖安装**：已完成（`pnpm install` / `typecheck` / `build` / `check` 通过）；`pnpm test` 仍无测试，基线未建。
2. **approval 路径**：N0 中未触发审批；需在 N1 用真实写操作测试。
3. **资源/token**：N0 未量化子进程内存与 token；6 session 只是可用性下限。
4. **N1 未开始**：集群 MVP（scheduler / 任务板 / 事件 / CLI）尚不存在。
5. **工具链未接入**：Covenant/AOCI/XERJ、架构图、规划门禁均未落地。
6. **License/远端**：未创建 LICENSE、未配置 git 远端（D-007）。
7. **测试 key**：仅通过环境变量传入，未写入仓库；临时 `dsh-home` 中由运行时写出的凭据文件已删除，后续用环境变量。

## 6. 下一步（N1）

1. 建最小 orchestrator：roster/角色、scheduler、任务板（认领/租约/心跳）、事件日志、CLI；
2. 3–5 个 DSH session agent 的垂直切片：调度器唤醒 → 认领 → 完成 → 事件 → 指标；
3. 接入 `.chorus/metrics/events.jsonl` 与 G02/G03/G05/G08 基线采集；
4. 再评估 UI、Covenant 图示契约、AOCI/XERJ。

## 7. N1 准备（同日续）

- **资源预算**：新增 `.chorus/runtime.json`（reasoning effort=`off`、max output 1024、2 轮/4 工具调用、并发/总 token/墙钟上限、三个实验档位）+ `src/config/runtime.ts` loader；单测 3 个通过。
- **指标口径**：`metrics.yaml` `metrics_version` 1→2，新增 G28 唤醒延迟、G29 认领时延、G30 事件完整率、G31 任务板一致性、G32 每任务 token 估算（experimental）。
- **实验规范**：`docs/experiments/n1-experiment-protocol.md`（环境、档位、基准集、复现性、判定、中止）；`experiment-log.md` 预注册 EXP-001（baseline，非机制变更）。
- **基准集**：`benchmarks/n1/tasks.jsonl` 12 任务（doc/code-small/code-large/review/research 五类），两层设计：orchestration fake（确定性、0 token）与 integration real（采样）；runner 待实现。
- **验收基线**：`pnpm test` 3 tests / 1 file 通过（vitest threads 池；受限沙箱需完全权限）。
- **边界**：N1 未开始实现；尚无 orchestrator 代码；integration 未跑。

## 8. N1 实现（同日续）

- 代码：
  - `src/metrics/event-log.ts`（append-only 事件日志）；
  - `src/tasks/task-board.ts`（add/ready/CAS claim/complete/reopen/skip）；
  - `src/benchmarks/`（任务加载、确定性 runner、指标重算）；
  - `src/cli/main.ts`（`chorus bench`）+ `package.json bin/scripts`。
- 基准结果：
  - `node dist/cli/main.js bench --profile orchestration --runs 3 --out benchmarks/n1/results/2026-11-16-orchestration-o1`；
  - 3 runs 复现一致；completed 11/12（RS-02 按场景拒绝认领）；G02=0.1818、G03=1、G05=0、G08 p50=99、G28 p50=29、G29 p50=190、G30=1、G31=0；写域告警 1 次、实际并发重叠 0；
  - 修复前失败对照：`o1-prerepair`（G31=2，reopen 后 owner 误报）。
- 验证：`pnpm typecheck` / `pnpm build` / `pnpm test`（6 tests / 3 files）通过；`pnpm check` 通过。
- 报告：`src/report/` 生成单文件 `report.html`（任务表 / 时间线 / 产出预览 / 指标验收）；O1 报告在 `benchmarks/n1/results/2026-11-16-orchestration-o1/report.html`，`chorus report --run <dir>` 可重生成。
- 边界：fake 档只验证 orchestration 逻辑，不产生真实模型质量结论；integration 档未跑；`metrics.yaml` 基线仍为 `null`。

## 9. 2026-11-17：integration smoke + 研究线启动

- **N1 垂直切片通过**：真实 DSH 3 sessions（DOC-01/CS-01/RV-01）3/3 完成、证据可验证；报告 `benchmarks/n1/results/2026-11-17T12-29-39-314Z-integration-smoke/report.html`；
- **EXP-001** 更新：N1 垂直切片 accept；integration_baseline 未跑，团队真实 baseline 仍为 `null`；
- **研究线**：新增 `research/`（README、roster、agenda、sources/source-map、notes/Feng-Feng Wei 笔记）；
- **起点人物**：Feng-Feng Wei（华南理工，EC × MAS；IEEE/CAA JAS 2025 综述）；区分同名相邻作者 Wei Feng（arXiv 2611.16661）；
- 待办：研究线 30 篇来源地图、2 篇复现计划、研究基准 v0；产品线 DSH worker 产品化与 12 任务真实基线。
