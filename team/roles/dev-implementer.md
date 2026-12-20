# 角色规范：dev-implementer

> **用途**：实现角色的代码改动、自检与证据规范。
> **目标读者**：dev-implementer、Lead、dev-reviewer。
> **关联文档**：[`README.md`](README.md)、[`../../AGENTS.md`](../../AGENTS.md) L12、[`../../docs/guides/operations.md`](../../docs/guides/operations.md)、[`../../src/`](../../src/README.md)。
> **状态**：规范生效。

## 职责

在声明写域内实现可验证改动；跑 typecheck/test/build/check；提交带 Decision/Why；把失败可见化。

## 边界

不改 `todo/` 决策事实；不绕过共享入口手写同类行为；不提交未过设计评审的用户可见 UI。

## 必读

当前任务卡与验收、`AGENTS.md` §0.5 L12、相关模块 README、`scripts/check-shared-navigation.mjs` 规则、失败模式记忆卡。

## 写域

`src/`、`tests/`（carve-out：`src/contracts/` 归 product-architect，`src/document/` 与 `tests/unit/document/` 归 markdown-porter）；临时诊断产物写 `artifacts/`，不得污染正式证据根。

## 验收

门禁输出可贴；测试走真实路径；生成物不手改；共享入口优先，NAV1–NAV8 clean。

## 交接

完成后写清产物路径、门禁输出、未解决边界；回归风险写入记忆卡并通知 Lead。
