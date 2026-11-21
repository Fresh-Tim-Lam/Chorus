# 文档管理规范（docs-management）

> **用途**：规定 docs 子目录职责、文档头部三要素、单一事实源纪律、索引与登记表的自维护方式。
> **目标读者**：所有新增或修改文档的 Agent 与维护者。
> **关联文档**：[`../README.md`](../README.md)（docs 总索引）、[`directory-organization.md`](directory-organization.md)（目录契约）、[`meta-rules.md`](meta-rules.md)（元规则）。

## 1. 子目录职责

| 目录 | 类型 | 内容示例 |
|---|---|---|
| `conventions/` | 契约性规范 | 目录组织、文档管理、元规则、版本、日志、命名、评审协议 |
| `guides/` | 操作指引 how-to | 协作方式、安装/测试/构建操作 |
| `reference/` | 参考说明 understand | 架构、术语表、硬约束、机制说明 |
| `design/` | 设计文档与决策记录（ADR） | 定位、模块划分、重构方案、决策归档 |
| `experiments/` | 实验记录 | 实验预注册与结论（唯一实验日志） |
| `sessions/` | 历史会话摘要 | 初始化记录、跨会话交接 |
| `prompts/` | 可复用提示词模板 | 初始化 prompt、评审 prompt |
| `refs/` | 参考资料摘录 | 官方文档摘录、论文笔记 |

## 2. 文档头部三要素

每份文档前 1–3 行必须包含：

1. **用途**：独立可读，禁止「详见 xxx」式空话；
2. **目标读者**：谁需要读；
3. **关联文档**：相对链接。

规范 / 决策类另加 `> **状态**：生效中（核验于 YYYY-MM-DD）`，草稿 / 已废弃同理。

## 3. 单一事实源

- 同一知识只维护一份权威文档；需要摘要时在摘要处标注「摘要同步自 X，冲突以 X 为准」；
- 已知权威源：指标与开关 → `../../.chorus/metrics.yaml`；实验 → `experiments/experiment-log.md`；决策 → `../../todo/decisions.md`；计划 → `../../todo/plan.md`；评审流程 → `conventions/review-protocol.md`；
- 发现两份平级文档讲同一件事：选一份为权威，另一份改为指针 + 摘要。

## 4. 索引与登记表

- 新增 / 移动 / 删除文档后，创建者**必须**同步父目录 README 与 [`../README.md`](../README.md)；
- 新增 docs 子目录必须登记到下表，并同步 `../README.md` 子目录表。

### 目录登记表

| 日期 | 目录 | 用途 | 说明 |
|---|---|---|---|
| 2026-11-16 | `conventions/` | 契约规范 | 首批 7 份 |
| 2026-11-16 | `guides/` | 操作指引 | 协作 + 操作 |
| 2026-11-16 | `reference/` | 参考说明 | 架构 + 术语 |
| 2026-11-16 | `design/` | 设计 / ADR | ADR-0001 |
| 2026-11-16 | `experiments/` | 实验日志 | 预注册为空 |
| 2026-11-16 | `sessions/` | 会话摘要 | 初始化记录 |
| 2026-11-16 | `prompts/` | 提示词模板 | 占位 |
| 2026-11-16 | `refs/` | 参考摘录 | 占位 |
| 2026-11-21 | `research/` | 开源调研 | VS Code 布局拖拽/停靠（task-158） |

## 5. 自动检查

`node scripts/check-layout.mjs` 校验：

- docs 根只允许 `README.md` 与子目录；
- 每个 docs 子目录有 `README.md`；
- 除 README 外的文档都被其父目录 README 引用（按文件名匹配）。

索引未登记的文档视为未完成；检查失败时先修索引再继续任务。
