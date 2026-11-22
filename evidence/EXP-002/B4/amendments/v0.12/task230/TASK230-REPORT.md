# task-230 R1 v0.7 正确性 + P1/P2 最终复核（临时 artifacts，交 reviewer）

## 结论

- **R1 v0.7 正确性：pass**。C1 真机（Electron/CDP），MathJax `3.2.2`，`mathJaxConfigSha=1mzwrxk`，`dialectVersion=v0.7`。
- **R1-full（compact case matrix）**：22 cases（14 positive / 8 negative），failed=0，**silent-wrong=0**，TeX 泄漏=0，pass。
- **R1-windowed**：97 blocks 全部 touched/materialized；positive formula blocks 60/60 rendered；negative（fence）6 个无误转；silent-wrong=0，coverage `{total:97,touched:97,materialized:97,unmaterialized:0}`，pass。
- **P1 per-fixture cold ×3**：9 fixture × C0/C1，全部 p50/p90 阈值内。
- **P2 hot switch ×3**：9 fixture 全部 p50 阈值内。
- 本轮修复 1 个真实 R1 缺陷（普通文本 `\$y$` 在 Markdown 去反斜杠后被 MathJax 误当公式）；只改 vendor math/protect，未改阈值/安全/Math 能力。

## R1 覆盖

- 正向：`frac`、嵌套 `sqrt`、`sum` 上下限、`int`、`cases`、`aligned`、矩阵、`left/right`、`tag`、反引号 `$...$`/`$$...$$`、两个 code span、`$a\$b$` 转义公式、偶数反斜杠 `\\$z$`。
- 负向：`price $5.00`、`$5`、普通 code span 非整体 delimiter、普通文本 `\$5.00`、code span `\$5`、**奇数转义 `\$y$`**、fence、缩进代码。
- 数据：`artifacts/experiments/EXP-002/work/task230/r1-v07.json`
- 脚本：`artifacts/experiments/EXP-002/work/task230/r1-v07.mjs`
- fixture：`fixtures/r1-cases-compact.md`、`fixtures/r1-windowed.md`
- 截图：`screenshots/r1-v07-dialect-cases.png`、`screenshots/r1-v07-windowed.png`

### 修复 before/after

- before：`CASE-backslash-odd: \$y$` 在 Markdown 后反斜杠被吞，MathJax 把 `$y$` 当公式；case ownerMath=1（silent-wrong）。
- after：`math-protect` 先把普通文本中奇数反斜杠后的 `\$` 保护为不可被 Markdown 吞掉的 placeholder，`restoreMath` 还原为 `\$`；MathJax `processEscapes:true` 将其当字面美元。case ownerMath=0，R1 full silent-wrong=0。
- 单测：`reading-vendor-b2.test.ts` 增加 literal-dollar 断言。

## P1 / P2

- 数据：`artifacts/experiments/EXP-002/work/task230/p1p2.json`
- 汇总：`artifacts/experiments/EXP-002/work/task230/p1p2-summary.json`
- 9 fixture 全部通过 v0.3 阈值：
  - C1 P1 p50 102–223ms；C0 p50 68–114ms；阈值 `max(1.5×C0,3000ms)`。
  - C1 P1 p90 108–283ms；C0 p90 72–198ms；阈值 `max(2×C0,5000ms)`。
  - C1 P2 hot p50 30–32ms；阈值 `max(1.5×C0,800ms)`。
- 方法：P1 每 fixture `Page.reload` 新 renderer 后冷开 ×3；P2 fixture→相邻 fixture→切回 ×3；P1/P2 分开记录。

## 门禁

- `pnpm test`: 100 files / 721 tests passed
- `pnpm typecheck` / `pnpm build` / `pnpm check`: 0
- `git diff --check -- src tests`: 0
- 未 commit；正式 evidence 由 reviewer 追加 amendment，不覆盖旧证据。
