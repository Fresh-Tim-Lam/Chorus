# docs/refs/ — 参考资料摘录

> **用途**：外部参考资料摘录与笔记（官方文档、论文、工具手册），供实现时按需引用。
> **目标读者**：实现模块的 Agent、需要外部依据的维护者。
> **关联文档**：[`../README.md`](../README.md)（docs 总索引）、[`../reference/architecture.md`](../reference/architecture.md)。

## 文档

### DSH 官方源码参考（只读）

- 路径：`.refs/dsh/`（gitignore，不入库；官方 `deepseek-harness` 浅克隆）
- commit：`39163dd30f703a79079e2d2446545cff3c453738`（2026-11-13，master）
- 用途：核对 DSH 插件/扩展能力、agent loop、session、subagent、team、UI slot 等实现，作为能力 spike 与架构决策的证据来源
- 优先阅读：
  - `.refs/dsh/docs/architecture.md`（尤其「Where new behavior goes」扩展点表）
  - `.refs/dsh/packages/preset/agent-preset/skills/dsh-doc/references/plugin-development.md`
  - `.refs/dsh/packages/preset/agent-preset/skills/dsh-doc/references/host-plugin.md`
  - `.refs/dsh/packages/preset/agent-preset/skills/dsh-doc/references/ui-plugin.md`
  - `.refs/dsh/docs/subsystems/agent-team.md`
- 本项目核对笔记：[`dsh-capability-notes.md`](dsh-capability-notes.md)（C1–C10 静态证据与风险）
- 纪律：引用时写「DSH 源码 + 相对路径 + commit」；不得把源码推测当本项目事实；源码目录不修改、不提交。

### 待补参考资料

- Covenant / AOCI / XERJ 接入说明摘录（P0-7）；
- 多 Agent 协作与指标设计参考（只作输入，不替代本项目预注册）。

## 纪律

- 摘录必须标注来源链接与摘录日期；不得把外部结论当本项目事实；
- 与 `docs/reference/` 的区别：reference 写「本项目是什么」，refs 写「外部资料说了什么」；
- 新增文件在 `../README.md` 与本文件登记。
