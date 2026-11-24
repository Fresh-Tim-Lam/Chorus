# src/context/ — 上下文 handoff 基础设施（B0-4 / D-147）

## 职责

实现细节见 [`core/README.md`](core/README.md)：预算、packet、脱敏与存储实现都在该子目录，根层只保留公共入口。

提供预算阈值判定、handoff packet 的构建与 append-only 存储、最新 packet 的读取与 digest/schema 校验，以及恢复失败的 typed error。Q1 口径：bytes 权威；tokens 仅 P1 参考，不覆盖 bytes 判定。

## 边界

不启动 / 不 resume 真实 DSH session；不写 `src/cli`；不接 daemon HTTP；不自动重试；不改 `AGENTS.md`、正式 evidence、真实 `decisions.jsonl` 或真实 `.chorus/context/`。packet 只含元数据与规范化路径，不存正文全文、密钥或 token。

## 依赖

只依赖 `node:crypto` / `node:fs` / `node:path` 与本地纯函数。调用方提供 bytes/tokens、任务快照、决策快照、下一步与来源路径；不从 `TaskBoard` / `DecisionStore` 内部读取隐藏状态。

## 设计取舍

packet schema 固定为单一版本；canonical JSON（键排序）+ SHA-256 形成 digest。读取最新一行并严格校验；坏 JSON、版本不支持、schema 不符、digest 不匹配一律 fail closed，不回退到旧行猜测。路径统一为 POSIX 相对路径，拒绝绝对路径与逃逸 `..`。字符串统一脱敏 + 限长，避免把敏感值或大段正文写入恢复包。

## 约束

每个源码文件 ≤300 行；append-only 只追加不改写；恢复错误必须是 `ContextHandoffError`；测试必须使用临时目录，真实工作区的 `.chorus/context/` 不参与。