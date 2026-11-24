# src/report/ — 静态运行报告

> **用途**：把一个 run 目录（`run.json` / `events.jsonl` / `workspaces/`）生成单文件 `report.html`，让用户直接看到「任务、协作过程、开发过程、产出」。开发过程来自可选 `dev-events.jsonl`，只读且与 run 数据并列，不修改原 run。
> **目标读者**：项目负责人、实验执行者、评审员。
> **状态**：已实现（orchestration 结果已生成）。

## 职责

- `data.ts`：从事件构造任务状态、agent、产出文件与预览；
- `html.ts`：渲染无外部依赖的静态 HTML（任务表 / 协作时间线 / 开发过程时间线 / 产出预览 / 指标与验收 / 原始数据链接）；
- [`dev/`](dev/README.md)（原 `dev-view.ts`）：读取可选 `dev-events.jsonl`，过滤未知 / 非法事件并渲染开发过程时间线，所有文本转义与脱敏；
- 不做服务端、不发网络请求、不读密钥。

## 边界

- 只读 run 目录；不修改事件或产出；
- 不是实时 UI（后续可用同一数据模型做 Web 面板）；
- integration 真实运行复用同一报告格式。

## 依赖

- 上游：`src/benchmarks/tasks.ts`、run 目录约定；
- 下游：`src/cli/` 的 `chorus report`；`src/benchmarks/runner.ts` 自动生成。

## 设计取舍

- 单文件 HTML + 内联数据：用户双击即开，无需起服务；适合本机自用；
- 时间线用表格 + 过滤器，不做图谱：先保证可核对；图后续再加；
- 产出预览限制 8KB，避免报告过大。

## 约束

- 报告里的所有外部文本必须 HTML 转义；
- 不把报告写进根目录；跟随 run 目录；
- 后续接入真实 agent 时，产出链接指向 run 内相对路径，不能指向机器绝对路径。
