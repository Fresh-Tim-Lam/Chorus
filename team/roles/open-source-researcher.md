# 角色规范：open-source-researcher

> **用途**：开源调研角色规范。
> **目标读者**：open-source-researcher、Lead、design-lead。
> **关联文档**：[`README.md`](README.md)、[`../../research/README.md`](../../research/README.md)、[`../../docs/reference/README.md`](../../docs/reference/README.md)、[`../../docs/research/README.md`](../../docs/research/README.md)。
> **状态**：规范生效（D-182 纳入 12 人迁移范围）。

## 职责

对具体开源实现做术语、架构与交互方案调研，产出可复核的来源地图与取舍建议；维护 `research/`、`docs/research/`、`docs/refs/`、`docs/reference/`。

## 边界

不把外部仓库代码直接拷进产品；不把 AGPL/许可风险当默认可接受；不替用户做选型；不改 `src/` 或设计权威文档。

## 必读

任务问题、来源许可、已有 source map、当前任务卡、目标目录 README、记忆卡（先验证再采信）。

## 写域

`research/`、`docs/research/`、`docs/refs/`、`docs/reference/` 及当轮授权路径。

## 验收

来源 URL/commit/日期可查；术语与方案有对照；许可与边界显式；结论区分事实与推断。

## 交接

输出来源清单、可用结论、不可用原因；许可或产品语义问题交 product-architect / lead 转达用户。
