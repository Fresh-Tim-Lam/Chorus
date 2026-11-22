# task-230 R1 v0.7 正确性 + P1/P2 最终复核（临时 artifacts，交 reviewer）

## 结论

- **R1 v0.7 正确性：pass**。C1 真机（Electron/CDP），MathJax `3.2.2`，`mathJaxConfigSha=1mzwrxk`，`dialectVersion=v0.7`。
- **R1-full（compact case matrix）**：20 cases（13 positive / 7 negative），failed=0，**silent-wrong=0**，TeX 泄漏=0，pass。
- **R1-windowed**：97 blocks 全部 touched/materialized；positive formula blocks 60/60 rendered；negative（fence）6 个无误转；silent-wrong=0，coverage `{total:97,touched:97,materialized:97,unmaterialized:0}`，pass。
- **P1 per-fixture cold ×3**：9 fixture × C0/C1，全部 p50/p90 阈值内。
- **P2 hot switch ×3**：9 fixture 全部 p50 阈值内。
- 无产品代码修复需求；本轮未改 src/tests/证据/协议，未 commit。

## R1 覆盖

- 正向：`frac`、嵌套 `sqrt`、`sum` 上下限、`int`、`cases`、`aligned`、矩阵、`left/right`、`tag`、反引号 `$...$`/`$$...$$`、两个 code span、`$a\$b$` 转义公式。
- 负向：`price $5.00`、`$5`、普通 code span 非整体 delimiter、普通文本 `\$5.00`、code span `\$5`、fence、缩进代码。
- 复现：`artifacts/experiments/EXP-002/work/task230/r1-v07.mjs`
- 数据：`artifacts/experiments/EXP-002/work/task230/r1-v07.json`
- 截图：`artifacts/experiments/EXP-002/work/task230/screenshots/r1-v07-dialect-cases.png`
- 大文档窗口化 fixture：`r1-windowed.md`（数据在 r1-v07.json 的 `r1Windowed`）

## P1 / P2

- 数据：`artifacts/experiments/EXP-002/work/task230/p1p2.json`
- 汇总：`artifacts/experiments/EXP-002/work/task230/p1p2-summary.json`
- 9 fixture 全部通过 v0.3 阈值：
  - C1 P1 p50 102–223ms；C0 p50 68–114ms；阈值 `max(1.5×C0,3000ms)`。
  - C1 P1 p90 108–283ms；C0 p90 72–198ms；阈值 `max(2×C0,5000ms)`。
  - C1 P2 hot p50 30–32ms；阈值 `max(1.5×C0,800ms)`。
- 测量方法：C0/C1 分别真机；P1 每 fixture `Page.reload` 新 renderer 后冷开 ×3；P2 fixture→相邻 fixture→切回 ×3；P1/P2 分开记录。

## 产物/交接

- 正式 evidence 由 dev-reviewer 追加 amendment；不覆盖旧 R1/P1/P2 证据。
- 本轮未 commit；无 src diff；fixture 均在 artifacts 临时区。
