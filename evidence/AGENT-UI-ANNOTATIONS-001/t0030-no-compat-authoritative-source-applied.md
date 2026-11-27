# T-0030：权威源革命式替换已落地（D-237 / 不变量 L13）

> **用途**：记录 T-0030 把 `team/tools.json` 中设计期的权威源标记直接改写为现行事实的执行结果。
> **依据**：D-237（[`../../todo/decisions.md`](../../todo/decisions.md)，用户 2026-11-27：“我们不做兼容，一律革命式”；原话留痕 [`tool-registry-no-compat-d237.md`](tool-registry-no-compat-d237.md)）；[`../../AGENTS.md`](../../AGENTS.md) 不变量 L13（禁止补丁式设计）；不变量 L10（提交带 `Decision:` / `Why:`）。
> **任务**：T-0030（派发模式 mechanical，见 `team/dispatch-log.jsonl`）。本证据**不**关闭 T-0030，**不**改变任何任务状态。

## 替换前后（革命式，非兼容）

| 字段 | 替换前（设计期） | 替换后（现行事实） |
|---|---|---|
| `bindingModel.authoritativeSource.status` | `DEFINED-PATH-NOT-MATERIALIZED` | `MATERIALIZED` |
| `bindingModel.authoritativeSource.materialized` | `false` | `true` |
| `bindingModel.authoritativeSource.path` | `team/agent-bindings.json` | `team/agent-bindings.json`（不变，权威落点仍为 D-233 / R17） |
| `bindingModel.authoritativeSource.basis` | `D-233/R17 (closes Q15)` | `D-233/R17 (closes Q15); D-237; 不变量 L13` |
| `bindingModel.authoritativeSource` 附加字段 | `historicalNote` + “本轮不创建权威文件”的 `note` | 删除；改为 `schema=chorus/agent-bindings/v1`、`state`、`unboundAgentResolution`，以及一条 `supersedes` 留痕 |
| `roleBindings.authoritativeSource` | `OPEN (Q15) …` | 指向同一现行事实（manifest role toolIds 仅模板；权威 = `team/agent-bindings.json`，materialized） |
| `agentBindings.authoritativeSource` | `OPEN (Q15): per-agent binding store not yet defined` | `MATERIALIZED: team/agent-bindings.json (chorus/agent-bindings/v1), keyed by agent.id` |

按 D-237 / L13：旧标记被删除或直接改写为现行事实；不做兼容 shim、不保留双语义、不以“旧 reader 还需要”为理由。旧状态字串只出现在 `supersedes` 留痕中（L13 允许的历史留痕位置），不再作为现行配置生效。

与 [`team/agent-bindings.json`](../../team/agent-bindings.json) 一致：`status = authoritative-store-materialized-zero-bindings-zero-approvals`、`materialized = true`、`agents = {}`；真实 agent 无绑定落 `unknown + BINDING_ABSENT`，不落 `explicit-none`，不伪造批准。

## 机器核验（本轮执行）

```text
team/tools.json JSON 解析        : PASS (ConvertFrom-Json)
schema                            : chorus/tool-registry/v2（未升版）
tools 条数 / 唯一 id / declared   : 13 / 13 / 13
tools[] 段 SHA-256（前 = 后）     : 206e91cc1a33432022c444ab438020eeacc0adcc2512caa1ec444644ab36163b
bindingModel.authoritativeSource  : status=MATERIALIZED, materialized=true, path=team/agent-bindings.json
现行 DEFINED-PATH-NOT-MATERIALIZED / materialized=false / OPEN (Q15) 标记 : 0（仅 supersede 留痕）
```

`tools[]` 本体逐字节未改；13 条工具仍全部 `verification: declared`，无任何条目被提升为 `runtime-verified`。

## 边界

- 仅写三处：`team/tools.json`、`docs/design/0029-tool-registry.md`（追加 R25–R26 与变更记录行）、本证据短注。
- 未改产品代码、CSS、测试、todo、`todo/decisions.md`、任务状态、`team/roles/manifest.json`、`team/agent-bindings.json`、既有证据、索引或 AOCI 索引。
- 这是注册表/schema 语义决策，不是产品实现证明：L5 真实 GUI 与 L6 用户点检仍未做；T-0024 关闭按 D-222 仍无效。
- T-0030 **未标记完成**；验收与关闭权不在本执行者。
