# FRONTEND-RUNTIME-002 — runtime already closed 与 worker 空输出修复

> **用途**：记录用户 C-0042 失败后的根因、修复与连续复测。
> **目标读者**：用户、Lead、评审员。
> **关联文档**：[`../../todo/decisions.md`](../../todo/decisions.md) D-189/D-190、[`../../src/daemon/commands/slice-factories.ts`](../../src/daemon/commands/slice-factories.ts)。
> **状态**：正式证据，created 2026-11-24。

## 职责

- `result.json`：C-0042 失败、C-0043/C-0044 中间发现、C-0045/C-0046 连续通过；
- 本 README：索引。

## 边界

DDD 三条命令走的是前端同款 HTTP runtime 路径；不是完整 CDP 自动点击。用户图形界面已重启并保持可见。

## 依赖

runtime factory、RoleSession、OpenAI-compatible runtime、worker token budget、腾讯云 hy4-flash。

## 设计取舍

每命令新建 runtime，持久上下文来自 session 文件；worker 保留 8192 token；推理模型只给 reasoning_content 时用可见 fallback，不静默失败。

## 约束

append-only；不记录 API key；不把连续两条通过夸大成长期稳定性证明。
