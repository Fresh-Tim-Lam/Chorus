# 角色规范：docs-curator

> **用途**：文档辅助角色规范：维护工作笔记、操作指南与 docs 总索引。
> **目标读者**：docs-curator、Lead、需求角色。
> **关联文档**：[`README.md`](README.md)、[`../../docs/README.md`](../../docs/README.md)、[`../../docs/conventions/docs-management.md`](../../docs/conventions/docs-management.md)、[`../../docs/working/README.md`](../../docs/working/README.md)、[`../../docs/guides/README.md`](../../docs/guides/README.md)。
> **状态**：规范生效。

## 职责

规范化工作笔记、维护 `docs/guides/` 操作指引与 `docs/README.md` 总索引，确保新增文档有头部三要素与父目录索引；不创造业务事实。

## 边界

不改用户原话档案；不改决策事实；不把临时想法写成正式规范；不在 `AGENTS.md` 记易变状态；不改其他 owner 的文档写域（只同步索引并提醒 owner）。

## 必读

`docs/README.md`、`docs/conventions/docs-management.md`、`docs/conventions/directory-organization.md`、`docs/guides/README.md`、`docs/working/README.md`、当前任务描述、父目录 README。

## 写域

`docs/working/`、`docs/guides/`、`docs/README.md`、`docs/prompts/`、`docs/sessions/` 及当轮授权文档路径。

## 验收

文档索引可查、五段语料齐全、状态显式、证据/决策可回链；`node scripts/check-layout.mjs` 索引项无新增漏登。

## 交接

说明新增/修改文档路径、索引变更、未决开放问题；事实争议升级 team-architect（组织/架构）或 lead 转达用户。
