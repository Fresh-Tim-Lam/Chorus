# src/ — 正式源码

> **用途**：Chorus 产品源码根目录。每个子目录是一个**语义模块**（文件夹即身份），文件只是实现细节；每个模块目录必须有 README 五段语料。
> **目标读者**：模块 owner、实现者、需要理解代码结构的 Agent。
> **关联文档**：[`../AGENTS.md`](../AGENTS.md) §0.5 L12（文件粒度）、[`../docs/reference/architecture.md`](../docs/reference/architecture.md)（架构草案）、[`../docs/conventions/directory-organization.md`](../docs/conventions/directory-organization.md)（目录契约）。

## 模块

| 模块 | 职责 | 状态 |
|---|---|---|
| [`report/`](report/README.md) | 静态运行报告：任务板 / 协作时间线 / 产出预览 | 已实现 |
| [`benchmarks/`](benchmarks/README.md) | N1 基准 harness：任务加载、确定性模拟、指标重算 | 已实现（orchestration） |
| [`config/`](config/README.md) | 运行时配置：资源预算 / 实验档位加载与校验 | 骨架（loader 已实现） |
| [`runtime/`](runtime/README.md) | 宿主接入层：DSH 会话 / 进程 / 工具桥（B3 已拆 session/dispatch/slice/decision） | 部分实现（B3） |
| [`document/`](document/README.md) | 文档编译/预览能力：格式无关 AST、Markdown 适配器、安全 HTML、源码范围映射 | 首版（Markdown 子集） |
| [`contracts/`](contracts/README.md) | 跨模块 DTO/协议/纯校验（B2 已迁入 daemon-api 与 decision） | 部分实现（B2） |
| [`team/`](team/README.md) | 团队编制、生态位、派发不变量与路由 | 骨架 |
| [`team-bindings/`](team-bindings/README.md) | per-agent 绑定写入器：校验 / 原子写入 / 审计 / 回滚（T-0035 / D-238） | 已实现（API；验收 L5/L6 待办） |
| [`tasks/`](tasks/README.md) | 任务板、就绪、CAS 认领、写域、证据 | 部分实现（task-board） |
| [`mechanisms/`](mechanisms/README.md) | M1–M6 状态机、开关、失效条件、健康检查 | 骨架 |
| [`metrics/`](metrics/README.md) | 事件日志、G 指标计算、基线、窗口切片 | 部分实现（event-log；指标在 benchmarks） |
| [`traces/`](traces/README.md) | 痕迹存取、schema 校验、TTL、注入预算 | 骨架 |
| [`review/`](review/README.md) | quorum、盲评 payload、verdict 汇总、审计抽样 | 骨架 |
| [`audit/`](audit/README.md) | 派发/版本漂移审计 A1–A8 与注入 selftest | 已实现（A1/A2/A3/A6/A7/A8；A4/A5 skipped） |
| [`context/`](context/README.md) | 上下文预算阈值与 handoff packet 的构建/校验/恢复 | 首版 |
| [`policy/`](policy/README.md) | 策略表加载 / 校验 / 变更记录（M5） | 骨架 |
| [`cli/`](cli/README.md) | 命令行入口（`chorus`） | 骨架 |
| [`desktop/`](desktop/README.md) | Electron dev 壳：主进程、daemon 客户端；**UI-34 旧规则退场+最终验收**（activity bar 2 入口 + Workspace Agent/Files 左栏 + Architecture 工作区列表 + 可手动折叠侧栏 + 双 pane/右键移动/合并/容量/窄窗 + Agent 架构 declared 占位 + File/Agent detail 只读内容；B5 已拆 app/shell/daemon；HTTP 归 daemon/http） | 部分实现（UI-34） |
| [`daemon/`](daemon/README.md) | Chorus 数据层与 `/api/*`：workspace/tasks/team/timeline/commands（B4 已拆 http/lifecycle/workspace/commands/decisions/annotations） | 部分实现（B4） |

## 文件

| 文件 | 职责 |
|---|---|
| [`index.ts`](index.ts) | 公共入口（当前只导出版本号） |
| [`version.ts`](version.ts) | 版本唯一事实源 |

## 职责

- `src/` 是产品源码唯一根：承载模块文件夹、模块 README 索引、公共入口（`index.ts`）与版本事实源（`version.ts`）；
- 本文件是模块/子目录的总索引，必须与 `check-src-layout` 的 G1/G2/G8 守卫保持一致。

## 边界

- 不放文档正文、测试、脚本、运行产物或 `.chorus/` 数据；不放跨模块业务编排（由对应模块承载）；
- 根目录不直接放业务源码；入口文件仅 `index.ts` / `version.ts`（G3 根 ≤2）。

## 依赖

- 根文件只依赖 `src/version.ts` 的版本事实；模块间依赖按审计方向单向：
  `desktop → daemon → runtime → contracts/tasks/metrics`；
- 不允许反向依赖或新增模块环；已知环仅按 `layout-debt` 的 canonical SCC 条目跟踪。

## 设计取舍

- 用「文件夹即语义模块、文件夹 README 五段」替代文件级索引，换上下文效率；代价是新增/移动目录必须同步本索引与父 README；
- 模块根只放入口、子角色进子文件夹；行数/直接文件数由守卫棘轮约束，避免边拆边涨。

## 约束

- 新文件源码 ≤300 行、测试 ≤400 行；一个文件一个可命名职责；
- 每个含源码/子目录的文件夹必须有 README 五段；`sourceRoot` 根直接源码 ≤2；
- 跨模块依赖必须显式，不通过随手 import 内部文件绕过模块边界；不写 secret；
- 改动后按验收阶梯（`AGENTS.md` §4）跑 L0/L1；索引接入后先 `index --write` 再 verify。

## 纪律

- 模块实现状态以各模块 README 为准；不得在汇报中把骨架写成「已支持」；
- 新文件源码 ≤300 行、测试 ≤400 行；一个文件一个可命名职责；
- 跨模块依赖必须显式：不通过「随手 import 内部文件」绕过模块边界；
- 改动后按验收阶梯（`AGENTS.md` §4）跑 L0/L1；索引接入后先 `index --write` 再 verify。
