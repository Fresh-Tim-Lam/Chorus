# T-0052 门禁 WARN 实测更正

## Lead 亲跑结果

```text
pnpm test:       160 files / 1141 tests pass, exit 0
pnpm typecheck:  exit 0
pnpm build:      exit 0
pnpm check:      exit 0
```

## 实测 WARN

```text
src-layout OK: 25 debt WARN（G3:7 G6:4 G7:1；登记 12 项，G1–G9）
```

执行者报告的“24 pre-existing WARN”不准确。实际新增 1 条 G3 软上限 WARN：

```text
src/desktop/renderer/shell/content/popover/ 直接 .js 由 5 增至 10
软上限 6，硬上限 10
```

这是 ADR-0031 §18.2 已分配的新模块落点；没有触发硬上限，也没有登记新 debt / re-baseline。该软 WARN 留痕进入评审与 L5/L6，不能写成“无任何新增 WARN”。

## 行数

```text
controller 295 → 43
ids 46 / registry 77 / window-node 94 / interactions 162 / manager 240
markup 89 / geometry 140 / agent-tools-ui 182
shell.css 1991
content/ 直接 .js 10/10
```

全部在 ADR 分配预算内。
