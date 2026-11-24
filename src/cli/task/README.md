# src/cli/task/ — 显式角色任务执行 CLI

> **用途**：提供 `chorus task run --id <task-id> --role <roster-role-id> [--timeout-ms <n>]` 与 `chorus task schedule [--limit <n>] [--timeout-ms <n>]`：前者显式指定角色，后者按 writeScopes 确定性路由 ready 任务。
> **目标读者**：Lead、用户、评审员。
> **关联文档**：[`../../README.md`](../../README.md)、[`../../../todo/decisions.md`](../../../todo/decisions.md) D-149、`src/daemon/commands/task-orchestrator.ts`。
> **状态**：已实现；不自动选人，不接 UI。

## 职责

- 解析 taskId / roleId / timeout；
- 用冻结 roster 校验角色 id；
- 调用显式角色任务执行器，输出 JSON 结果。

## 边界

只读单轮；不调用工具、不改工作区文件；失败不 complete 任务；不自动选择角色。

## 依赖

- `src/daemon/commands/task-orchestrator.ts`：claim → run → evidence → complete；
- `src/daemon/commands/slice-factories.ts`：生产角色 runtime 工厂；
- `.chorus/runtime.json` 提供 provider/model，`.env` 或环境提供 key。

## 设计取舍

放在 `task/` 子目录而不是 CLI 根层，既守 G3 根文件数，也让“任务板管理”和“任务执行”职责分离。CLI 只做参数与输出，不复制执行语义。

- [`args.ts`](args.ts)：共享参数解析；
- [`create.ts`](create.ts)：create 实现，含 `--assignee-role` 冻结 roster 校验；
- [`run.ts`](run.ts)：run/schedule 分发。

## 约束

退出码：0 成功、1 执行失败、2 用法错误；不打印 key/token；正式长期证据走 `evidence/`，执行中间结果写 workspace-relative `artifacts/runtime-tasks/`。
