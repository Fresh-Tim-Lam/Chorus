# todo/tools/ — todo 看板数据生成工具

> **用途**：从 `todo/` 的 markdown 视图源文件生成稳定 JSON，供人读或后续看板页面消费；只做派生视图，不新增事实源。
> **目标读者**：todo-curator、看板实现者、需要刷新或核对看板数据的成员。
> **关联文档**：[`../README.md`](../README.md)、[`../todo-map.md`](../todo-map.md)、[`../cognition-gaps.md`](../cognition-gaps.md)、[`../dashboard-data.json`](../dashboard-data.json)。

## 职责

- `build-dashboard-data.mjs`：读取 `todo/todo-map.md` 与 `todo/cognition-gaps.md`，解析其中的约定表格，生成 `todo/dashboard-data.json`。
- 输出覆盖：汇总计数、进行中、阻塞（按等决策 / 等证据 / 等依赖 / 等权限分组）、待认领、最近完成、已确认决策、认知差台账、用户确认记录、agent 列表、最后更新时间与解析警告。

## 边界

- 只读两个源文件，只写 `todo/dashboard-data.json`；不改 `plan.md`、`decisions.md`、`requests.md`、`todo-map.md`、`cognition-gaps.md`。
- 不做页面、不启服务、不新增事实源；页面消费方另立任务。
- 源文件缺表或阻塞类型不认识时写入 `warnings` 并打印到 stderr，不臆造条目。
- 不替代 `todo-map.md` / `cognition-gaps.md` 的人工判断；两者与 `plan.md` / `decisions.md` 冲突时仍以原文件为准。

## 依赖

- 运行环境：Node.js ≥ 20，零第三方依赖（仅 `node:crypto` / `node:fs` / `node:path` / `node:url`）。
- 输入：`todo/todo-map.md`（§1、§2、§2.1、§3、§3.1、§4 表格）、`todo/cognition-gaps.md`（§4、§5 表格）。
- 输出：`todo/dashboard-data.json`（UTF-8、2 空格缩进、末尾换行）。
- 下游：未来看板页面或人工核对；脚本本身不被产品源码引用。

## 设计取舍

- **解析 markdown 表格而非复制粘贴 JSON**：源文件是唯一事实源，自动生成避免双份漂移；脚本按表头中文列名取值，表格结构变化会通过 `warnings` 或空字段暴露。
- **固定 schema 键名**：`blocked.byType` 始终包含 `等决策` / `等证据` / `等依赖` / `等权限` 四组（空组也在），未知类型另开 `其他`；便于 UI 稳定消费。
- **`cognitionGapEntries` 与 `unclaimed` 分开**：`todo-map` §3.1 的 CG 条目已由用户确认，只是负责人仍为提议；单独计数避免把已确认项误当待认领。
- **`dataAsOf` 不取复核日期**：复核日期是未来计划，取它会把数据时间推到未来；`dataAsOf` 只从条目日期 / 决策日期 / 确认记录中取最新值，复核日期保留在各条目的 `reviewDate` 字段。
- **agent 列表内嵌固定角色表**：markdown 中 owner 是自由文本，用已知 id 做词边界匹配并集中维护角色名；未在源文件出现的常驻角色也保留，`referenced` 与各项计数区分是否活跃。
- **`generatedAt` 每次刷新变化**：这是唯一非确定性字段；其余字段在源文件不变时重复运行完全一致。

## 约束

- 运行命令（在仓库根执行，任意 cwd 均可，因为脚本按自身位置定位仓库根）：

```bash
node todo/tools/build-dashboard-data.mjs
```

- 源文件表格表头必须保留脚本读取的列名；改名需同步改脚本映射。
- 新增阻塞类型时需同步脚本的 `BLOCK_TYPES` 归一化映射，否则会落入 `其他` 并产生 warning。
- 不要手改 `todo/dashboard-data.json`；要改数据就改源文件后重跑脚本。
- 无页面、无网络、无写 `.chorus/`；不触碰 `dist/` 与密钥。

## 字段说明（schemaVersion 1.0.0）

| 字段 | 类型 | 说明 |
|---|---|---|
| `schemaVersion` | string | JSON 结构版本，当前 `1.0.0`；字段破坏性变更时升级 |
| `lastUpdated.generatedAt` | string | 脚本运行时间，ISO 8601 带本地时区偏移（Asia/Shanghai 为 `+08:00`） |
| `lastUpdated.dataAsOf` | string \| null | 源文件条目中出现的最新事实日期（`YYYY-MM-DD`），不含未来复核日期 |
| `lastUpdated.sources[]` | object | 两个源文件的 `path` / `sha256` / `bytes`，用于核对生成时读取的版本 |
| `summary.inProgress` | number | 进行中条目数 |
| `summary.blocked` / `blockedByType` | number / object | 阻塞总数与四类计数 |
| `summary.unclaimed` | number | 待认领条目数（不含 §3.1 认知差台账条目） |
| `summary.recentlyCompleted` | number | 最近完成条目数 |
| `summary.confirmedDecisions` | number | 已确认决策数（§2.1 与台账已确认项合并去重） |
| `summary.cognitionGaps` / `cognitionGapEntries` | number | 认知差台账条目数 / 地图 §3.1 台账条目数 |
| `summary.agents` / `agentsReferenced` | number | agent 列表总数 / 至少关联 1 个条目的 agent 数 |
| `inProgress[]` | object[] | `id`、`title`、`owner`、`nextAction`、`dependency`、`source`、`date` |
| `blocked.total` | number | 阻塞总数 |
| `blocked.byType` | object | 键为 `等决策` / `等证据` / `等依赖` / `等权限`（未知类型为 `其他`），值为阻塞条目数组 |
| `blocked.byType.*[]` | object | `id`、`title`、`blockType`（归一化）、`blockTypeRaw`、`reason`、`owner`、`releaseCondition`、`escalateTo`、`nextReview`、`source` |
| `unclaimed[]` | object[] | `id`、`title`、`suggestedOwner`、`status`、`source`、`date` |
| `recentlyCompleted[]` | object[] | `id`、`title`、`date`、`evidence`、`source` |
| `confirmedDecisions[]` | object[] | `id`（BL 编号）、`gapId`（CG 编号）、`title`、`status`、`quote`（用户原话逐字）、`date`、`owner`、`direction`、`needsUser`、`reviewDate`、`source` |
| `cognitionGaps[]` | object[] | `id`、`title`、`direction`、`status`、`basis`、`impact`、`needsUser`、`owner`、`date`、`reviewDate` |
| `cognitionGapEntries[]` | object[] | 地图 §3.1：`id`、`title`、`suggestedOwner`、`status`、`source`、`date` |
| `userConfirmations[]` | object[] | `date`、`items`（CG 编号数组）、`quote`、`recorder` |
| `agents[]` | object[] | `id`、`role`、`referenced`、`counts`、`items`；`counts`/`items` 键为 `inProgress`、`blocked`、`unclaimed`、`cognitionGapEntries`、`confirmedDecisions`，值为数量 / 条目 id 数组 |
| `warnings[]` | string[] | 解析缺口（缺表、未知阻塞类型等）；正常应为空数组 |
