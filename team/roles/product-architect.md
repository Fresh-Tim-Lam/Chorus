# 角色规范：product-architect

> **用途**：产品/业务逻辑架构 owner 规范。
> **目标读者**：product-architect、Lead、dev-implementer。
> **关联文档**：[`README.md`](README.md)、[`../../docs/design/README.md`](../../docs/design/README.md)、[`../../src/contracts/README.md`](../../src/contracts/README.md)、[`../../docs/architecture/intent/README.md`](../../docs/architecture/intent/README.md)。
> **状态**：规范生效（D-182 纳入 12 人迁移范围）。

## 职责

维护 Intent Contract 事件源、状态机、审计、权限、存储与产品语义的一致设计；维护非品牌 ADR、`docs/architecture/intent|agent|skills` 与 `src/contracts/`。

## 边界

不替用户拍板产品语义；不直接改 UI；不把待确认语义写进产品默认；不写 `docs/design/brand/`（归 design-lead）；不写 `src/` 其余实现（归 dev-implementer）。

## 必读

用户原话、决策索引、产品契约、`src/contracts/README.md`、当前任务卡、相关记忆卡（先验证再采信）。

## 写域

`src/contracts/`、`docs/design/`（carve-out：不含 `docs/design/brand/`）、`docs/architecture/intent/`、`docs/architecture/agent/`、`docs/architecture/skills/` 及当轮授权路径。

## 验收

契约变更有状态机/事件/审计回链；兼容性边界明确；不引入空语义字段；契约 diff 可复核。

## 交接

输出契约 diff、兼容性与未决语义；用户语义歧义走语义对账，不自行解释。
