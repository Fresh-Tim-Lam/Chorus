---
reviewer: "dev-reviewer"
task: "task-87"
review_object: "3469acf feat(document): port the Memoria Markdown AST kernel"
head_at_review: "5db3a5e3f46836e09f3706a3eb88d34009855830"
verdict: request-changes
checklist:
  acceptance: fail
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
reasons:
  - "核心 happy path 可用，但 CRLF 多行/尾随空行 round-trip、空围栏代码块/闭合围栏保真、canonical code 生成、position 越界/嵌套 block 负例均有可复现错误；不满足 source-gen 声明的逐字节契约与 task-87 的负例要求。"
  - "旧 API 兼容有一处实质破坏：上游 `RawListItem` 导出被改名为 `RawListItemData`，旧 import 会失败；其余旧 shim/路径与 48 files/313 tests 门禁均通过。"
  - "修复面集中在边界/负例，不需要推翻内核架构；但当前不能 approve，需补实现与回归测试。"
---

# Memoria Markdown AST 内核独立评审

> 评审对象：task-86 交付、提交 `3469acf` 的 `src/document/` Markdown AST 内核（clean-room 移植）。
> 评审时 HEAD 已前进到 `5db3a5e`（并发 desktop 重构）；`git diff 3469acf..HEAD -- src/document tests/unit/document-*.test.ts` 为空，Markdown 代码与内核测试未变，故门禁按当前 HEAD 复核。
> 方法：只读代码 + 独立 probe（不复用作者测试结论）+ clean worktree 跑门禁；probe 脚本与日志在 `artifacts/markdown-kernel-review/`。
> 结论：**request-changes**。功能骨架与安全渲染通过；边界真值、round-trip 硬契约、position 负例、旧导出兼容仍有必须修复的问题。

## 0. 门禁与事实

clean worktree（当前 HEAD `5db3a5e`，node_modules junction）亲跑：

| 命令 | 结果 |
|---|---|
| `pnpm typecheck` | 0 |
| `pnpm build` | 0 |
| `pnpm test` | **48 files / 313 tests 全过**（2.55s） |
| `pnpm check` | version/layout/granularity 全 OK |

补充事实：

- 内核提交 `3469acf` 自身是 **46 files / 301 tests**；多出的 2 个测试文件（`app-lifecycle`、`app-root`）来自后续 desktop 提交 `5db3a5e`。当前 HEAD 的 48/313 可复现；但“内核提交自身 = 48/313”不成立，汇报/基线请按 HEAD 与内核提交分开写。
- `src/document` 旧代码文件净行数明显下降（lexer 246→21、parser 160→6、types 148→10、render/html 92→7、document/index 39→12），旧路径 shim 存在且现有测试不回归；但若干 README/UPSTREAM 文件行数增加（例如 `src/document/README.md` 23→25、`UPSTREAM.md` 20→34、`render/README.md` 16→21）。若 L12 棘轮按“每个存量文件”执行，这些文档扩行需要 Lead 例外/裁决；按“净行数只减”口径则通过。
- 新文件行数限制通过 `pnpm check` 的 granularity（src ≤300、tests ≤400）。

## 1. 已独立确认通过的部分

- **基础 AST/range（LF）**：heading（含收尾井号）、paragraph、blockquote、list 的 block/inline range 与源码切片一致；嵌套 strong/emphasis/link/code 的 inline range 逐字符正确；`sourceTextForRange` 与 range 半开切片一致。
- **空文档/前导空行/LF 尾随空行**：`parse('')`、`'\n'`、`a\n\n\n` 的 `trailingNewlines` 与 `generate(parse(src))` 正确。
- **LF round-trip**：支持矩阵内的 LF 基本用例（标题/段落/引用/列表/围栏代码/水平线/空行/文件尾/转义/嵌套强调）逐字节通过；嵌套引用 `> >` 内容也保留。
- **能力矩阵计数**：`MARKDOWN_CAPABILITIES` 为 **13 supported / 10 degraded / 3 unsupported**，与 task-87 声明一致；`degraded` 并入旧 `MARKDOWN_SYNTAX` 的兼容视图存在。
- **渲染安全**：raw HTML 被转义、javascript/data/vbscript 链接降级为文本、没有 inline event handler；`inlineAnchors` 不改变安全语义。
- **position 正例**：paragraph/list/blockquote 的 LF/CRLF rendered↔source 全 offset 往返通过；缺 `range` 的节点返回 `undefined`；codeBlock/thematicBreak 不提供行内映射（不伪造）。
- **旧路径/测试兼容**：`src/document/formats/markdown/{lexer,parser}.ts`、`src/document/render/html.ts`、`types.ts`、`index.ts` 等旧 import 路径存在；旧测试全部通过。

## 2. 必须修复（按严重度）

### M1. CRLF 硬契约被破坏：尾随换行、跨行段落/引用/列表 round-trip、lineBreak range

`source-gen/index.ts` 的注释声明“LF/统一 CRLF 逐字节满足 generate(parse(src))===src”；实际 probe：

| 输入 | 实际输出 |
|---|---|
| `a\r\nb\r\n` | `a\nb\r\n`（跨行段落内部 LF） |
| `> a\r\n> b\r\n` | `> a\nb\r\n`（引用第二行前缀丢失，内容变成普通行） |
| `- a\r\n  b\r\n` | `- a\n  b\r\n` |
| `a\r\n\r\n` | `a\r\n`（尾随空行丢失） |
| `a\r\n\r\n\r\n` | `a\r\n`（`trailingNewlines` 实际为 1） |

根因线索：

- `lexer/lines.ts` 的 `countTrailingNewlines` 只数连续 `\n`，CRLF 的尾部 `\r` 会中断计数；因此 CRLF 尾随空行被低估。
- `lexer/inline.ts` 对合成换行 token 固定写 `raw: '\n'`、`endOffset = offset + 1`；CRLF 时实际源码切片是 `\r`，range 只覆盖 `\r` 而 raw 是 `\n`（probe：`parse('a\r\nb\r\n')` 的 lineBreak range `[1,2)`、slice=`\r`、raw=`\n`），inline range 真值不一致。
- `source-gen` 跨行 inline 直接输出 `lineBreak.raw`，没有按 `DocumentAst.lineEnding` 生成 CRLF；引用/列表跨行内容因此混入 LF。

必改：CRLF 尾随计数、lineBreak 的 raw/range、以及跨行 block 生成的换行来源统一；补 CRLF 多行段落/引用/列表、连续尾随空行、lineBreak range 的回归测试。

### M2. 空围栏代码块与闭合围栏保真失败（supported code-block 的 round-trip 不成立）

probe：

| 输入（supported 语法） | 实际输出 |
|---|---|
| `` ```\n```\n `` | `` ```\n\n```\n ``（凭空多一个空行） |
| `` ```\r\n```\r\n `` | 同样多一个空行 |
| `` ```\nx\n  ```\n `` | 闭合围栏缩进 `  ` 丢失 |
| `` ```\nx\n`````\n `` | 闭合围栏长度 5 被改成 3 |
| `` ```\nx\n```   \n `` | 闭合围栏尾随空格丢失 |

`CodeBlock` 只保存 `fence/info/closed/indent`，没有闭合围栏原始切片；`source-gen/block.ts` 用 opener 的 fence/indent 生成 closing，并把 `code === ''` 当成“一行空 code”而输出额外换行。能力矩阵把 code-block 标为 supported 并承诺 round-trip；以上都是合法 supported 输入，必须补 `closingFence` 保真字段（或等价方案）并覆盖空 code、缩进/长闭合围栏、尾随空白。

### M3. 删除保真字段后的 canonical 生成会静默丢 code 内容

`source-gen` 的“非 raw 回显”路径在简单用例（作者测试）通过，但 code-block canonical 失败：

- 输入（4 个反引号围栏，代码内容是一行三个反引号）：

    ````md
    ```
    ````

  删除 `fence/info/closed` 后生成 ` ```md ` + 空行 + ` ``` `，重解析得到空 codeBlock；**代码内容静默丢失**。
- 空 codeBlock 删除保真字段后生成未闭合的 ` ``` `（opener 后无闭合围栏），重解析 `closed=false`，语义不等价。

必改：canonical code-block 应依据 `code` 内容选择足够长的围栏并保留 `closed` 语义；把“删保真字段 → 生成 → 重解析语义等价”的测试扩展到空 code、代码含围栏串、闭合状态。

### M4. position 负例不满足 task-87：越界被 clamp、篡改 range 仍产出映射、嵌套 blockId 不可解析

probe（同一文档）：

- `sourceToRenderedOffset(paragraph, 源码长度+999)` 返回 15（末尾），不是 `undefined`；
- `renderedToSourceOffset(list, 999)` 返回 25，`renderedToSourceOffset(blockquote, 999)` 返回 14；容器级 fallback 把越界渲染 offset 夹到最后一个节点/项末尾；
- 节点缺 `range` 正确返回 `undefined`（这一项通过）；
- 篡改首个子节点的 range 后，`renderedToSourceOffset(paragraph, 0)` 仍返回 0；task-87 要求“篡改 range 必须失败”，当前实现/`position/README.md` 选择“结果随 range 偏移、不静默修正”。两者口径冲突，需要 Lead 裁决：若按 task-87 字面要求失败，API 必须接收源码并校验 range；若接受偏移，task 验收文案要改。
- renderer 给嵌套 block（引用/列表项内段落）输出 `data-block-id`，source-map 也包含嵌套 block；但 `DocumentIndex.blockById` 只收顶层 block，`renderedOffsetToSource(index, nestedBlockId, 0)` 返回 `undefined`（probe 中 quoteInner=b3、listInner=b5 不在 map）。这是 renderer/source-map/position 三方契约的不一致。

必改：所有导出的 position 映射对越界必须返回 `undefined`；嵌套 block 的 id 索引/映射要补（或明确只支持顶层 block 并从 renderer/source-map 移除嵌套 id，二选一并写测试）；篡改 range 语义与 task/README 对齐。

### M5. 旧导出名兼容破坏：`RawListItem`

内核提交前 `src/document/formats/markdown/lexer.ts` 导出 `RawListItem`；当前 shim 只导出改名后的 `RawListItemData`，当前树中已无 `RawListItem` 标识符。旧消费者 `import type { RawListItem } from '.../lexer'` 会编译失败。task-87 明确要求旧导出名/路径不破。必改：保留 `export type RawListItem = RawListItemData`（或恢复旧名作为别名）并加 import 兼容测试；其余旧导入路径与现有测试均通过。

### M6. 支持的 thematic break 空白不保真（同类 round-trip 缺口）

probe：`generate(parse('  ---  \n'))` 输出 `'---\n'`，前导/尾随空白丢失；`---   ` 同样。`thematicBreak.marker` 用 `line.text.trim()`，没有保真字段。能力矩阵把 thematic-break 标为 supported 并声称保留原文标记；若缩进/尾随空白算“标记”的一部分，需要补 raw marker 或明确降级；至少要和 round-trip 契约一致。

### M7. 测试覆盖与验收口径（配合修复）

当前 document 测试对以下边界没有覆盖，导致上述问题全绿：CRLF 多行 block/尾随空行、空 code fence、闭合 fence 变体、thematic break 空白、canonical code-block、position 越界/list/quote、嵌套 blockId、`RawListItem` import。修复时同步补回归测试；能力矩阵的 supported 条目必须有对应边界测试，否则不能声称“supported”。

## 3. 已排除的非问题（避免误报）

- `document` 根节点没有 `range` 是设计（位置以 block/inline 为锚），不是缺陷。
- 混合 LF/CRLF 文档：`ast/document.ts` 明确“混合换行按首个检测，属已知降级”，probe 的混合用例不作为 bug。
- degraded/unsupported（frontmatter/mermaid/nested-list/table 等）用 `getNodeText` 去掉结构标记后检查“内容丢失”会产生误报；本次没有据此判失败，仍建议对 degraded 增加 source-gen 内容不丢测试。

## 4. 证据与复现

- 独立 probe：`artifacts/markdown-kernel-review/probe.mjs`（48 项；12 项失败，其中已排除 document-range/mixed-eol/degraded-text 误报）
- 独立 probe2：`artifacts/markdown-kernel-review/probe2.mjs`（21 项边界失败，含空围栏、闭合围栏、CRLF 尾随、position 负例、nested blockId、canonical code）
- 日志：`artifacts/markdown-kernel-review/probe.log`、`probe2.log`
- 门禁：clean worktree `5db3a5e`：typecheck 0、build 0、48 files/313 tests pass、check 0；当前工作区同样全绿。

最小复现（Node ESM，构建后）：

```powershell
pnpm build
node artifacts/markdown-kernel-review/probe.mjs
node artifacts/markdown-kernel-review/probe2.mjs
# 关键单项：
#   generate(parse('a\r\nb\r\n')) -> 'a\nb\r\n'
#   parse('a\r\n\r\n\r\n').trailingNewlines -> 1
#   generate(parse('```\n```\n')) -> '```\n\n```\n'
#   renderedToSourceOffset(parse('a\n').blocks[0], 99) -> 3（应 undefined）
```

## 5. 旧文件棘轮/兼容结论

- 旧代码入口（lexer/parser/types/index/render-html）全部 shim 化且行数净减；现有旧 import 路径与测试通过。
- 唯一硬兼容破坏是 `RawListItem` 导出名（M5）。
- 文档 README/UPSTREAM 扩行与“每个存量文件只减不增”的 L12 字面冲突，建议 Lead 给文档例外或要求拆分；本次不把它作为产品正确性 blocker，但必须留裁决。
- 内核提交 `3469acf` 为 46/301；48/313 是 HEAD `5db3a5e` 的数字；评审/发布记录应区分两者，避免把后续 desktop 测试算进内核提交。

## 6. 验收建议

- **不 approve**；修复 M1–M6 后复审，重点是新增边界回归测试与 clean HEAD 门禁。
- 若产品决定把 CRLF 多行/空 fence/position 嵌套 block 明确降级，必须同步改能力矩阵、README 与任务验收，不可保留“supported + round-trip”声明；本评审按 task-87 的硬契约要求判 request-changes。
- 本评审不替代验收 L0–L6 与 Lead 亲跑；HTML 安全只覆盖本次样本，未做完整 XSS 模糊测试。

## 7. 披露

- 只写 `.chorus/reviews/` 与 `artifacts/`；未改 `src/`、`tests/`、未 commit、未改历史。
- 为隔离工作区脏改动，在 `artifacts/review-worktree` 下建了临时 clean worktree 跑门禁；评审结束清理。probe 临时运行文件在 OS temp 已删除。
- 未引用作者自评；结论全部来自提交代码、独立 probe 与亲跑门禁。
