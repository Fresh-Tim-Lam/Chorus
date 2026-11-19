---
reviewer: "dev-reviewer"
task: "task-93"
review_object: "task-92 uncommitted Markdown R4 fixes (worktree on HEAD 5db3a5e)"
head_at_review: "5db3a5e3f46836e09f3706a3eb88d34009855830"
verdict: approve
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
reasons:
  - "M4-R1 offset3 已真修：`a \\*q\\n` 的 source offset3（被转义 `*`）→ rendered offset2（`*`）→ source offset3；多点转义与转义对边界已有测试且行为明确，probe8 0 失败。"
  - "M4-R2/R3 根 range/gap 校验、M4-R4 source/rendered 转换与索引查询口径均与 README 一致；probe6 0 失败。"
  - "L12 D-101：旧入口 8 文件只减/持平，新内核文件最大 282/260/254 ≤300；document-position 198、document-ast 174 ≤400 且 README 记录测试例外。"
  - "复跑 probe2/3/6/8 全 0 失败；probe4/5 仅剩已裁决的索引查询旧口径（预期返回），不是回归；全门禁 50 files/399 tests、typecheck/build/check 全绿。"
  - "未发现新 correctness bug；原 R3 两项（offset3、README 文案）均已闭环，可 approve。"
---

# Markdown AST 内核 R4 最终复审（approve）

> 评审对象：task-92 未提交工作区改动（HEAD `5db3a5e`；内核提交 `3469acf`）。只写 `.chorus/reviews/` + `artifacts/`，未改 src/tests、未 commit。
> 结论：**approve**。R3 的两项要求均已修复；按 Lead 指示，不再把已声明旧口径/误报当作 blocker。

## 0. 门禁

| 命令 | 结果 |
|---|---|
| `pnpm typecheck` | 0 |
| `pnpm build` | 0 |
| `pnpm test` | **50 files / 399 tests 全过** |
| `pnpm check` | version/layout/granularity 全 OK |

node_modules 为最小修复形态，pnpm 全部可用，无环境失败。

## 1. M4-R1 转义位置（PASS）

`a \*q\n`：

- source offset 3（被转义的 `*`）→ **rendered 2（`*`）** → source 3；
- rendered→source→rendered 对所有 rendered offset 恒等；
- 多点转义 `\*a \_b\_ c\\d` 的每个被转义字符均映射到自己的 rendered 位置，并回到自己的 source offset；
- 反斜杠本身按 README 明确的「一对二」边界处理：映射到被转义字符的 rendered 位置，但不承诺反斜杠位置 source→rendered→source 恒等；这是已声明语义，不是未处理错误。

证据：`probe8.log` 0 失败。

## 2. README/导出契约（PASS）

- `source/rendered` 坐标换算函数（`renderedToSourceOffset` / `sourceToRenderedOffset` / `renderedOffsetToSource`）：越界/结构非法返回 `undefined`；
- 结构索引查询（`blockAtOffset` / `blockAtLine` / `inlineAtOffset` / `blockById` / `inlineEntriesForBlock`）按 M4-R4 裁决 B 命中即返回，结构校验由 `validateDocumentRanges` 负责；
- `position/README` 与 `validate/README` 口径一致，约束段已改为“所有 source/rendered 坐标换算函数…”，不再宣称所有导出函数都是 validator。

## 3. M4-R2/R3（PASS）

- root range：缺失/篡改/与 source 不一致均报 `missing-range` / `root-range-mismatch`；
- gap 元数据：`a\n\nb\n` 的 `gapBefore`/`gapText` 篡改均报 `gap-metadata-mismatch`；
- ListItem id 重复已报 `duplicate-item-id`；item id 的 renderer/source-map 语义一致性仍按 P1 后续（不阻塞）。

证据：`probe6.log` 0 失败。

## 4. M1/M2/M3/M5/M6 回归（PASS）

- M1 CRLF、M2 空/缩进/长闭合围栏、M3 canonical、M5 `RawListItem` alias、M6 thematic break 均通过；
- `probe2-r4.log` 0 失败，`probe3-r4.log` 0 失败。

## 5. L12 / D-101（PASS）

旧入口 8 文件（HEAD→当前）：

- `types.ts` 10→10、`index.ts` 12→9、`formats/markdown/lexer.ts` 21→19、`formats/markdown/parser.ts` 6→6、`formats/markdown/index.ts` 31→31、`render/html.ts` 7→7、`source-map/index.ts` 62→62、`compiler/index.ts` 44→44；
- 无旧入口增长。

新内核源码最大：`lexer/inline.ts` 282、`validate/ranges.ts` 260、`position/rendered.ts` 254、`ast/create.ts` 200，均 ≤300。

D-101 测试例外：

- `document-position.test.ts` 198 行、`document-ast.test.ts` 174 行，均 ≤400；README 已记录 D-101；
- 其他既有测试未无理由增长；新增 `document-boundaries` 210、`document-validate` 257，均 ≤400；
- 该例外仅在 review-driven 修复范围内，未扩成通用先例。

## 6. probe2–7 复跑说明

- probe2：0 失败（M1/M2/M6）
- probe3：0 失败（M3/validate/canonical）
- probe4：仅 `inlineAtOffset` 旧断言（M4-R4 B 预期返回，不是失败）
- probe5：仅 `inlineAtOffset/blockAtOffset/blockAtLine` 旧断言（同上）
- probe6：0 失败（M4-R4 B 契约/root/gap）
- probe7：offset3 已映射到 rendered2（详见 probe8）
- probe8：0 失败（M4-R1/R4 专项）

## 7. 证据

- `artifacts/markdown-kernel-review/probe2-r4.log`
- `artifacts/markdown-kernel-review/probe3-r4.log`
- `artifacts/markdown-kernel-review/probe4-r4.log`（仅旧口径预期）
- `artifacts/markdown-kernel-review/probe5-r4.log`（仅旧口径预期）
- `artifacts/markdown-kernel-review/probe6-r4.log`
- `artifacts/markdown-kernel-review/probe7-r4.log`
- `artifacts/markdown-kernel-review/probe8.log`

## 8. 结论

R3 指出的两项（M4-R1 offset3 实际实现、M4-R4 README 文案）均已闭环；M1–M3/M5–M6 无回归；L12 D-101 口径满足；未发现新 correctness bug。**approve**，可由 Lead 在 task-93 后按发布流程 commit；本评审不替代 Lead 的 L0–L6 亲跑。
