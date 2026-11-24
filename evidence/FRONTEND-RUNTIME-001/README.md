# FRONTEND-RUNTIME-001 — 前端命令空结果故障与修复

> **用途**：记录用户实机前端命令 C-0039 失败的根因、复现、修复与验证。
> **目标读者**：用户、Lead、评审员。
> **关联文档**：[`../../todo/decisions.md`](../../todo/decisions.md) D-188、[`../../src/runtime/session/openai-compat-runtime.ts`](../../src/runtime/session/openai-compat-runtime.ts)。
> **状态**：正式证据，created 2026-11-24。

## 职责

- `result.json`：故障链、修复与门禁；
- 本 README：索引。

## 边界

CDP 自动化前端点击在本机 CDP 连接上超时，未把“CDP 自动点击”写成已通过；验证走的是前端同款 HTTP runtime 路径 + 单测 + 真机前端恢复。

## 依赖

daemon buildFingerprint、OpenAI-compatible runtime、旧 DSH session 格式、腾讯云 hy4-flash。

## 设计取舍

旧 session 不直接覆盖：先归档 `.legacy-<ts>`，再写新格式；保持可审计与可回滚。

## 约束

不记录 API key；append-only；不把字符编码问题误判为 runtime 失败。
