# 当前计划（plan.md）

> **用途**：Chorus 当前阶段、任务清单与验收状态。本文件是活跃计划的唯一事实源。
> **目标读者**：Lead、需求解读角色、所有执行成员。
> **关联文档**：[`decisions.md`](decisions.md)（决策索引）、[`../AGENTS.md`](../AGENTS.md)（团队契约）、[`../.chorus/metrics.yaml`](../.chorus/metrics.yaml)（指标与开关）。

## 阶段总览（chorus-meta-spec 08-adoption）

| 阶段 | 内容 | 状态 | 进入下一阶段条件 |
|---|---|---|---|
| P0 | L0 可靠性底座（四契约、验收阶梯、审计） | **进行中**（骨架已建，工具链/CLI/审计未完成） | L0 自检通过 + 任务板字段规范 |
| P1 | 基线测量（M2 collect） | 未开始 | ≥10 个同类任务，基线可重算两次一致 |
| P2 | 痕迹 shadow（M3） | 未开始 | P1 基线齐 |
| P3 | 评审 shadow→active（M4） | 未开始 | P2 稳定 |
| P4 | 拓扑实验（M6） | 未开始 | P3 稳定 |
| P5 | 自组织 active（M1） | 未开始 | P4 结论明确 |
| P6 | 策略更新 shadow（M5） | 未开始 | P5 稳定 |
| P7 | 个体适应度 / 淘汰 | 未计划（默认不启用） | P6 稳定 + 人类同意 |

**硬约束**：P0/P1 强制；无基线不开任何机制；样本不足保持现状并标 `experimental`。

## P0 任务清单

| ID | 任务 | 状态 | 验收 |
|---|---|---|---|
| P0-1 | 目录骨架 + 每目录 README + 根文件 | **已完成（2026-11-16）** | 布局自检通过 |
| P0-2 | 团队契约 L0 + 涌现层追加段 | **已完成（2026-11-16）** | `AGENTS.md` 落盘，生态位表无空行 |
| P0-3 | 指标字典 / 实验日志 / 评审协议 / 痕迹 schema | **已完成（2026-11-16）** | 文件存在且交叉链接 |
| P0-4 | 版本单一事实源 + 布局自检脚本 | **已完成（2026-11-16）** | `node scripts/check-version.mjs`、`node scripts/check-layout.mjs` 通过 |
| P0-5 | `pnpm install` + typecheck / test / build 跑通，记录基线 | **部分完成（2026-11-16）** | install/typecheck/build/check 通过；测试基线未建 |
| P0-6 | CLI 骨架（`chorus` 入口）与最小任务板 / 事件日志实现 | 未开始 | 真实命令可跑，事件落盘 |
| P0-7 | 工具链接入：Covenant（看板）、AOCI（FRAS 索引）、XERJ（检索） | 未开始 | 看板可构建、索引可维护、检索可用 |
| P0-8 | 架构图 + 批注规范 + L0–L4 校验 | 未开始 | 图校验全绿 |
| P0-9 | 漂移审计命令（A1–A8）+ selftest | 未开始 | 注入假违规能被判定 |
| P0-10 | 团队常驻成员建立（按 `AGENTS.md` §2/§7.3） | 未开始 | spawn 带 mode/task/write_scopes |
| P0-D1 | 产出形态能力 spike：静态核对 DSH 扩展点（C1–C10） | **已完成（2026-11-16）** | 每个 C 有源码证据，见 `docs/refs/dsh-capability-notes.md` |
| P0-D2 | 最小 bundle 安装进一次性 `chorus-spike` profile | 未开始 | 插件行激活且能力可观察 |
| P0-D3 | 动态验证 C2–C9，填 `docs/design/0003-capability-spike.md` §5 | 未开始 | 每项 pass/fail + 证据路径 |
| P0-D4 | 依 spike 结论更新 ADR-0002（A/C/B） | 未开始 | 决策有证据、用户确认 |
| P0-N0 | N0 spike：DSH SDK 多 session / 并发 / 独立 cwd / 事件 / 唤醒 / 恢复 / 资源 | **已完成（2026-11-16 通过）** | `docs/design/0005-sdk-worker-spike.md` §5、`benchmarks/n0-sdk/2026-11-16/` |
| P0-N1 | 集群 MVP（3–5 agent + scheduler + 任务板 + 事件 + CLI） | 未开始 | 垂直切片可跑、事件可算指标 |
| P0-N2 | 复核 D-013：C'（orchestrator + SDK）是否采纳 | 未开始 | 用户确认 + N0 证据 |

## P1 准备

- 任务类固定为 `doc` / `code-small` / `code-large` / `review` / `research`（见 `.chorus/metrics.yaml`），不得临时新造；
- 每个任务状态变化追加一行事件到 `.chorus/metrics/events.jsonl`；
- 完成 ≥10 个同类任务后，把 **G02/G03/G05/G08** 基线回填 `.chorus/metrics.yaml`（G01/G09/G20 依赖 M4，P3 后回填）；
- 基线必须带 `{value, n, window, commit, date}`，且可重算两次一致。

## 开放问题（需用户确认）

1. 产出形态：先做能力 spike（D）；用户判断 A（插件）可能行不通，最终 A/C/B 由证据决定。见 `decisions.md` D-011、`docs/design/0003-capability-spike.md`。
2. LICENSE 与 git 远端：未定，暂不创建 LICENSE、不配置远端。
3. 团队常驻成员的起始编制（先最小 3 人还是直接按生态位全建）。
4. must-have 能力清单（spike §2）是否需要增删：尤其是「自定义工作台 UI」「替换 agent loop」是否属于自用必需。
