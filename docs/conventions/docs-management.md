# 文档管理规范（docs-management）

> **用途**：规定 docs 子目录职责、文档头部三要素、单一事实源纪律、索引与登记表的自维护方式。
> **目标读者**：所有新增或修改文档的 Agent 与维护者。
> **关联文档**：[`../README.md`](../README.md)（docs 总索引）、[`directory-organization.md`](directory-organization.md)（目录契约）、[`meta-rules.md`](meta-rules.md)（元规则）。

## 1. 子目录职责

放置规则唯一口径见 [`../README.md`](../README.md) 的「决策表（新文档放哪）」；写域 owner 唯一口径见 [`../../AGENTS.md`](../../AGENTS.md) §2.1。本表只列类型与 owner 摘要，冲突时以两处为准。

| 目录 | 类型 | owner | 内容示例 |
|---|---|---|---|
| `conventions/` | 契约性规范 | team-architect | 目录组织、文档管理、元规则、版本、日志、命名、评审协议 |
| `guides/` | 操作指引 how-to | docs-curator | 协作方式、安装/测试/构建操作 |
| `reference/` | 参考说明 understand | open-source-researcher | 架构、术语表、硬约束、机制说明 |
| `design/` | 设计文档与决策记录（非 brand ADR） | product-architect | 定位、模块划分、重构方案、决策归档 |
| `design/brand/` | 品牌与前端设计体系 | design-lead | 品牌叙事、token/控件/布局规范、视觉评审 |
| `experiments/` | 实验记录 | team-architect（代管） | 实验预注册与结论（唯一实验日志） |
| `sessions/` | 历史会话摘要 | docs-curator | 初始化记录、跨会话交接 |
| `working/` | 工作笔记与想法规范化 | docs-curator | 临时想法、未定结论、需求草稿规范化 |
| `chronicle/` | 用户原话时间戳档案（append-only） | todo-curator | 逐字原话、时间戳、来源 |
| `architecture/` | 运行态 overview / 团队 / 概念 / 业务语义 / Agent / Skill / Memoria 方案 | 按子目录分 owner（见 `../architecture/README.md`） | 当前事实与定义导航 |
| `slow-leader/` | 慢 leader 记忆工作区 | slow-leader | 立场、待验证项、第二意见草稿 |
| `requirements/` | 需求分类、路由规则、评测与演练 | slow-leader | 场景表、分流规则、演练 |
| `fast-leader/` | 快 leader 指针记忆（提案骨架，未启用） | 未启用（无 active 写者） | 只存指针，不复制事实 |
| `prompts/` | 可复用提示词模板 | docs-curator | 初始化 prompt、评审 prompt |
| `refs/` | 参考资料摘录 | open-source-researcher | 官方文档摘录、论文笔记 |
| `migration/` | 迁移冻结包与 parity 记录 | team-architect | DSH 过渡 / chorus-dev 迁移档 |
| `research/` | 开源调研 | open-source-researcher | 外部项目机制、术语与实现方案映射 |
| `../todo/` | 活跃计划 / 决策索引 / 用户原话处理 | todo-curator | `plan.md`、`decisions.md`、`requests.md` |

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
- 新增 docs 子目录必须登记到下表，并同步 `../README.md` 子目录表与 `../../AGENTS.md` §2.1 写域 owner；`docs/README.md` 由 docs-curator 维护。

### 目录登记表

| 日期 | 目录 | 用途 | 说明 |
|---|---|---|---|
| 2026-11-16 | `conventions/` | 契约规范 | 首批 7 份 |
| 2026-11-16 | `guides/` | 操作指引 | 协作 + 操作 |
| 2026-11-16 | `reference/` | 参考说明 | 架构 + 术语 |
| 2026-11-16 | `design/` | 设计 / ADR | ADR-0001；`brand/` 归 design-lead |
| 2026-11-16 | `experiments/` | 实验日志 | 预注册为空 |
| 2026-11-16 | `sessions/` | 会话摘要 | 初始化记录 |
| 2026-11-16 | `prompts/` | 提示词模板 | 占位 |
| 2026-11-16 | `refs/` | 参考摘录 | 占位 |
| 2026-11-21 | `research/` | 开源调研 | VS Code 布局拖拽/停靠（task-158） |
| 2026-12-20 | `working/` | 工作笔记规范化 | docs-curator 维护 |
| 2026-12-20 | `chronicle/` | 用户原话档案 | todo-curator 维护，append-only |
| 2026-12-20 | `architecture/` | 运行态事实与定义导航 | 子目录分 owner（见其 README 索引） |
| 2026-12-20 | `slow-leader/` | 慢 leader 工作区 | slow-leader 维护 |
| 2026-12-20 | `requirements/` | 需求路由/评测 | slow-leader 起草 |
| 2026-12-20 | `fast-leader/` | 快 leader 指针记忆 | 提案骨架，未启用 |
| 2026-12-20 | `migration/` | 迁移冻结包 | team-architect 维护 |

## 5. 自动检查

`node scripts/check-layout.mjs` 校验：

- docs 根只允许 `README.md` 与子目录；
- 每个 docs 子目录有 `README.md`；
- 除 README 外的文档都被其父目录 README 引用（按文件名匹配）。

索引未登记的文档视为未完成；检查失败时先修索引再继续任务。
