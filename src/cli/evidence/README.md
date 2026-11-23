# src/cli/evidence/ — 证据重绑命令

## 职责

提供 `chorus evidence rebind --path <path>`，扫描工作区内引用该文件的决策证据并触发程序化重绑传播。

## 边界

只调用 daemon 层纯逻辑与文件读取；不直接修改 `.chorus/decisions.jsonl`，不写正式 evidence/docs/AGENTS，不连接网络。

## 依赖

`../../daemon/decisions/evidence-rebind.js` 与 `evidence-binding-overlay.js`；root 默认当前工作目录，workspaceId 默认从 `.chorus/workspace.json` 派生。

## 设计取舍

CLI 放在子目录而非 `src/cli` 根，避免根级源码数超过 G3 硬上限；命令只输出结果 JSON，重绑记录的 append-only 落盘由 daemon 层负责。

## 约束

- `--path` 必须保持在工作区内；
- 文件读取失败退出码 2；
- 输出不把“事件已发”写成“团队已执行”；
- 单文件 ≤300 行。

## 文件

- `command.ts`：参数解析、路径校验、调用 rebind 并输出 JSON。
