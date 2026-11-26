# D-237：工具注册表不做兼容，一律革命式替换

> **用途**：记录用户对“resolver 没读 tools.json 旧标记”的纠正。
> **用户原话**：“啥意思，兼容吗，我们不做兼容，一律革命式”。

## 结论

`team/tools.json` 里的 `authoritativeSource.status = DEFINED-PATH-NOT-MATERIALIZED` / `materialized=false` 不是可以保留的“兼容旧标记”。

按 D-237：

```text
直接删除或改写为现行事实
不做兼容 shim
不保留双语义
不让旧 reader 反向污染现行 schema
```

现行事实：

```text
权威绑定文件 = team/agent-bindings.json
状态 = materialized
真实 agent 无绑定 → unknown + BINDING_ABSENT
```

## 边界

这是注册表与 schema 语义决策，不是产品代码实现证明。后续所有 tools registry 变更都不得用“兼容旧状态”作为保留过时字段的理由。
