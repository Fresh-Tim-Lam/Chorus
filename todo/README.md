# todo/ — 计划、决策、用户原话

> **用途**：需求解读角色的工作区：保存当前计划、决策索引与用户原话。跨会话交接先读这里，再读索引与模块 README。
> **目标读者**：Lead、需求解读角色、所有需要知道「现在做到哪、为什么这么定」的 Agent。
> **关联文档**：[`AGENTS.md`](../AGENTS.md) §1（单一事实源）、[`docs/conventions/meta-rules.md`](../docs/conventions/meta-rules.md)（结论落盘规则）。

## 文件职责

| 文件 | 内容 | 写入纪律 |
|---|---|---|
| [`requests.md`](requests.md) | 用户原话（逐字保留，只追加） | 只追加，不改写；引用时注明日期 |
| [`plan.md`](plan.md) | 当前阶段、任务清单、验收状态 | 需求解读角色维护；状态变化当轮更新 |
| [`decisions.md`](decisions.md) | 决策索引（含被推翻记录） | 结论产生后 1 轮内追加；推翻不改旧行，新增行 |
| [`用户草稿区域.txt`](用户草稿区域.txt) | 用户直接在这里写草稿 | todo agent要是看到记得进行维护入库操作并清理草稿或者标记已经整理|
| [`todo-map.md`](todo-map.md) | 活跃 / 阻塞 / 待认领 / 最近完成 / 依赖与里程碑地图（视图，不新增事实源） | 需求解读角色维护；与源文件冲突时以源文件为准 |
| [`cognition-gaps.md`](cognition-gaps.md) | 团队认知差台账（待确认 / 已确认 / 已决策） | 团队只追加提议与确认记录；状态升格由用户确认 |
| [`dashboard-data.json`](dashboard-data.json) | 看板数据 JSON（由 `todo/tools/build-dashboard-data.mjs` 从地图与台账生成） | 生成物，不手改；改源文件后重跑脚本 |
| [`tools/`](tools/README.md) | 看板数据刷新脚本与字段说明 | 用法与字段表见 `tools/README.md` |

## 规矩

- 这里是**活跃计划**的唯一事实源；`docs/` 只放契约与长期参考，不再放并行待办。
- 任务完成后在此更新状态，并在任务板留 evidence；两处不一致时以任务板 + 证据为准并回填本文件。
- 用户原话不加工；结构化解读单独写进 `plan.md` 或 ADR，并注明「解读，非原话」。
