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
| [`tasks/`](tasks/README.md) | 任务板、就绪、CAS 认领、写域、证据 | 部分实现（task-board） |
| [`mechanisms/`](mechanisms/README.md) | M1–M6 状态机、开关、失效条件、健康检查 | 骨架 |
| [`metrics/`](metrics/README.md) | 事件日志、G 指标计算、基线、窗口切片 | 部分实现（event-log；指标在 benchmarks） |
| [`traces/`](traces/README.md) | 痕迹存取、schema 校验、TTL、注入预算 | 骨架 |
| [`review/`](review/README.md) | quorum、盲评 payload、verdict 汇总、审计抽样 | 骨架 |
| [`policy/`](policy/README.md) | 策略表加载 / 校验 / 变更记录（M5） | 骨架 |
| [`cli/`](cli/README.md) | 命令行入口（`chorus`） | 骨架 |
| [`desktop/`](desktop/README.md) | Electron dev 壳：主进程、daemon 客户端、五屏 UI 桥（B5 已拆 app/shell/daemon；HTTP 归 daemon/http） | 部分实现（B5） |
| [`daemon/`](daemon/README.md) | Chorus 数据层与 `/api/*`：workspace/tasks/team/timeline/commands（B4 已拆 http/lifecycle/workspace/commands/decisions/annotations） | 部分实现（B4） |

## 文件

| 文件 | 职责 |
|---|---|
| [`index.ts`](index.ts) | 公共入口（当前只导出版本号） |
| [`version.ts`](version.ts) | 版本唯一事实源 |

## 纪律

- 当前所有模块只有 README，**没有实现**；不得在汇报中声称「已支持」；
- 新文件源码 ≤300 行、测试 ≤400 行；一个文件一个可命名职责；
- 跨模块依赖必须显式：不通过「随手 import 内部文件」绕过模块边界；
- 改动后按验收阶梯（`AGENTS.md` §4）跑 L0/L1；索引接入后先 `index --write` 再 verify。
