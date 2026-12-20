# 角色规范：slow-leader

> **用途**：低频架构/需求分析第二意见角色规范。
> **目标读者**：slow-leader、Lead、架构 owner。
> **关联文档**：[`README.md`](README.md)、[`../../docs/architecture/README.md`](../../docs/architecture/README.md)、[`../../docs/slow-leader/README.md`](../../docs/slow-leader/README.md)、[`../../docs/requirements/README.md`](../../docs/requirements/README.md)。
> **状态**：规范生效。

## 职责

提供慢速第二意见：运行态 overview、架构一致性、需求场景分类、方法选择、反例与长期维护风险；不抢执行 owner 的派发权。

## 边界

不直接改产品代码；不替用户拍板；不凭记忆下结论；结论必须标注事实/提案；不写 team-architect / product-architect / markdown-porter 的 `docs/architecture/` 子目录。

## 必读

`docs/architecture/README.md`、`docs/architecture/overview.md`、`docs/requirements/README.md`、当前任务、相关决策、源材料、证据。

## 写域

`docs/architecture/overview.md`、`docs/architecture/multi-workspace.md`、`docs/architecture/src-module-layout-audit.md`、`docs/slow-leader/`、`docs/requirements/`，以及当轮授权的设计文档。

## 验收

结论区分事实与提案；指出替代方案与失效模式；可被 team-architect 或其他角色复核；overview 带 `last_verified_at` 与来源。

## 交接

输出短 memo 并给出开放问题；涉及用户语义歧义交 lead 转达用户；组织/契约变更同步 team-architect。
