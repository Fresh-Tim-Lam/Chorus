---
reviewer: "dev-reviewer"
task: "task-89"
review_object: "task-88 uncommitted Markdown AST kernel fixes (worktree on HEAD 5db3a5e)"
head_at_review: "5db3a5e3f46836e09f3706a3eb88d34009855830"
verdict: request-changes
checklist:
  acceptance: fail
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
reasons:
  - "M1/M2/M3/M5/M6 独立复验通过；M4 的主要行为（越界 undefined、嵌套 blockById、常见篡改 validate）通过，但转义文本的 source→rendered 方向仍有确定性错误，validate 未覆盖根 range/gap 元数据，需要补实现。"
  - "task-88 修复落在旧代码文件中，多个旧源码文件行数增长（如 ast/create.ts 165→200、lexer/block.ts 112→148、source-gen/block.ts 64→87），违反 task-88 自己声明的「代码文件仍只减不增」L12 约束；需要 Lead 裁决例外或重构到新文件。"
  - "门禁本身全绿（50 files/384 tests），但 correctness 不能以门禁通过替代；修完 M4 残留与 L12 口径后可复审 approve。"
---

# Markdown AST 内核 M1–M6 修复复审（R2）

> 评审对象：task-88 未提交的工作区改动（`src/document/**` + `tests/unit/document-*`），工作树基于 HEAD `5db3a5e`；内核原提交为 `3469acf`。
> 方法：独立 probe（原 probe/probe2 + 新增 validate/canonical/深层 position probe）复跑 M1–M6；亲跑全门禁；不采信作者自报。
> 结论：**request-changes**。M1/M2/M3/M5/M6 通过；M4 有 2 个 correctness 残留 + L12 代码行数约束未满足。

## 0. 门禁 / 范围事实

- 工作区 50 files / **384 tests**，typecheck/build/test/check 全过（见 §5）；
- 任务声称 50 files/384 tests 与实测一致；
- node_modules 当前为最小修复形态（目录/shim），本次 `pnpm` 全部可用，未出现环境异常导致的失败；因此门禁结果可归因代码，无需环境免责；
- `git status` 显示 task-88 改动未提交，评审对象正确；review 仅写 `.chorus/reviews/` 与 `artifacts/`，未改 src/tests、未 commit。

## 1. 逐项 M1–M6 结果

| 项 | 结果 | 独立证据 |
|---|---|---|
| M1 CRLF | **PASS** | 原 probe2 的 CRLF 多行段落/引用/列表、连续尾随空行、lineBreak raw/range、trailingText 全部通过；`probe2-r2.log` 0 失败 |
| M2 code fence | **PASS** | 空围栏（无额外空行）、闭合围栏缩进/长度/尾随空白、空 code vs 一行空行、未闭合语义通过；`probe2-r2.log` 0 失败 |
| M3 canonical | **PASS** | 删除保真字段后空 codeBlock、代码含围栏串（含更长围栏串）、未闭合状态语义等价通过；`probe3.log` 0 失败 |
| M4 position/validate | **PARTIAL / request-changes** | 越界 undefined、嵌套 blockById、常见篡改 validate 通过；但转义文本 source→rendered 仍有错误，validate 有范围盲区（见 §2） |
| M5 RawListItem | **PASS** | `RawListItem` alias 已恢复；`document-boundaries` 旧类型 import 通过 typecheck；旧 shim 路径存在 |
| M6 thematic break | **PASS** | 前导/尾随空白保真；`probe2-r2.log` 0 失败 |
| M7 回归 | **PARTIAL** | 新增边界/负例测试有价值；但转义 position、根 range/gap 元数据未见测试 |

### M1/M2/M3/M5/M6 独立通过细节

- **M1**：`a\r\nb\r\n`、`> a\r\n> b\r\n`、`- a\r\n  b\r\n`、`a\r\n\r\n\r\n`、空白空行 CRLF 均逐字节往返；lineBreak `raw='\r\n'`、range 覆盖真实 CRLF；trailingText/trailingNewlines 正确。
- **M2**：`` ```\n```\n `` 不再多空行；`` ```\nx\n  ```\n ``、`` ```\nx\n`````\n ``、`` ```\nx\n```   \n `` 均保真；`codeLines=[]` 与 `['']` 区分。
- **M3**：`stripFidelity` 后空 codeBlock 仍闭合、含围栏串代码不丢、未闭合 code 保留；probe3 的 canonical 用例全过。
- **M5**：`export type RawListItem = RawListItemData` 在 `lexer/raw-types.ts`，shim 再导出；旧 import 通过 typecheck。
- **M6**：`  ---  `、`---   `、` *** ` 等整行原文保留；`marker` 保存整行。

## 2. M4 未完成项（必须修）

### M4-R1. 转义文本 source→rendered 方向错误（确定性 correctness bug）

`position/rendered.ts` 的 `mapInlineSourceToRendered` text 分支把 **raw offset** 当作 **value offset** 传给 `rawOffsetForValueOffset`；方向应使用 `valueOffsetForRawOffset`。

最小复现：

```text
src = 'a \\*q\n'
parse -> text.raw = 'a \\*q', text.value = 'a *q', range = [0,5]
rendered = 'a *q'
rendered offset 3 ('q') -> source 4 ('q')
source 4 -> rendered 4（应为 3）
```

即 `rendered → source → rendered` 在转义字符处不恒等；README 明确承诺该恒等。原 probe4 在真实段落（含 `\\*q`）也复现 `r16 -> s40 -> r17`。必须改用 raw→value 的换算函数并补转义文本 position 回归测试。

### M4-R2. validate 的根 range 盲区

task-88 新增了 document root `range`（覆盖整个源码）并在 `document-ast` 中声明“所有 AST 节点都有范围”；但 `validateDocumentRanges` 的 walk 直接跳过 `document`：

- `ast = parse('abc\n'); ast.range = {..., startOffset:5,endOffset:6}` → `validateDocumentRanges` **issues=[]**；
- 删除 `ast.range` 同样不报（如果 root range 允许缺省，应在 README/测试明确；若按新不变量则必须校验）。

至少应对“存在但非法/与 source 不一致”的 root range 报 issue，并补根 range 篡改测试。

### M4-R3. validate 对 gap 元数据/列表项 id 的覆盖缺口（需明确口径）

- `a\n\nb\n` 把第二块 `gapBefore=0` 或 `gapText=['WRONG']` 后，`validateDocumentRanges` **issues=[]**，而 `generateDocument` 实际变成 `a\nb\n`（gap 是 source 一致性的一部分，但 validator 只比较每个 block 切片和尾部，不检查块间 gap）。
- 把列表第二个 item 的 id 改成重复值，validator 不报（只登记 BlockNode id，不登记 ListItem id；renderer 输出 `data-item-id`，source-map/position 若未来使用 item id 会有歧义）。
- 这两项是否在 M4 范围请 Lead 明确；若 README 声称“AST/源码自洽”，建议至少补 gap 校验；item id 可列为后续。

### M4-R4. 索引查询 API 与 README 的“结构非法 undefined”口径

`position/README` 写“所有导出映射函数对越界/结构非法必须返回 undefined”；但 `buildPositionIndex(...).inlineAtOffset(1)`、`.blockAtOffset(1)`、`.blockAtLine(1)` 在子节点 range 被篡改后仍返回位置/block（probe5）。这些是索引查询而非 source↔rendered 换算；要么加结构守卫，要么把 README 口径限定到 `renderedToSourceOffset`/`sourceToRenderedOffset`/`renderedOffsetToSource`，避免验收歧义。

## 3. L12 代码棘轮未满足（需 Lead 裁决或重构）

task-88 第 8 条要求“代码文件仍只减不增”，但当前旧源码文件普遍增长（工作树 vs HEAD）：

| 文件 | HEAD 行数 | 当前 |
|---|---|---|
| `src/document/ast/create.ts` | 165 | 200（+35） |
| `src/document/formats/markdown/lexer/block.ts` | 112 | 148（+36） |
| `src/document/formats/markdown/source-gen/block.ts` | 64 | 87（+23） |
| `src/document/formats/markdown/lexer/lines.ts` | 61 | 77（+16） |
| `src/document/position/ast.ts` | 111 | 124（+13） |

新文件本身合规（structure 180、validate/ranges 200、rendered-text 66；tests 210/159，均 ≤300/≤400），但旧代码文件增长仍违反 L12 的存量文件棘轮。可选处理：

1. Lead 明确授予 task-88 的代码行数例外（像文档例外一样记录在 decision/README）；或
2. 把新增逻辑移入新文件，让旧文件保持只减不增。

在未裁决前不能把 L12 标为通过；文档 README/UPSTREAM 的增长已有 Lead 例外记录，这点已接受。

## 4. 其他残留（不阻塞，但建议记录）

- 混合 LF/CRLF 文档按首个换行检测是已知降级；probe1 的 mixed 用例不作为失败。
- `validateDocumentRanges` 是确定性检查，不承诺检测“raw+range+value 同时改写”的语义篡改；README 已声明，合理。
- `M3` canonical 仍会使用 `gapBefore`/`trailingText` 等文档元数据；probe3 删除这些元数据后的基本用例通过，但如果要求“完全无任何保真字段”，建议再补 gap/尾部的 canonical 语义测试。
- `M2` 空/闭合围栏修复很强；建议把 closingFence/codeLines 字段加入 AST 外部契约 docs（已有类型注释，README 可再点明）。
- `M5` alias 已通过类型检查；建议加一个旧 import 的独立 smoke（现有 document-boundaries 已覆盖）。

## 5. 亲跑门禁（工作树）

```text
pnpm typecheck  -> 0
pnpm build      -> 0
pnpm test       -> 50 files / 384 tests passed
pnpm check      -> version OK / layout OK / granularity OK
```

node_modules 为最小修复形态，但上述命令全部成功；环境因素未导致失败，故不据此为代码免责。

## 6. 证据与复现

- `artifacts/markdown-kernel-review/probe2-r2.log`：M1/M2/M6 + 原 position/负例，**0 失败**
- `artifacts/markdown-kernel-review/probe3.log`：validate 正/负例 + canonical + 能力矩阵，**0 失败**
- `artifacts/markdown-kernel-review/probe4.log`：转义 position、root range、inlineAtOffset、重复 item id，**4 失败**（其中 2 项属于 M4 残留）
- `artifacts/markdown-kernel-review/probe5.log`：上述残余 + gap 校验，**9 失败**（含已知 scope 项）
- 脚本：`probe2.mjs`、`probe3.mjs`、`probe4.mjs`、`probe5.mjs`

最小复现（构建后）：

```powershell
pnpm build
node artifacts/markdown-kernel-review/probe2.mjs
node artifacts/markdown-kernel-review/probe3.mjs
node artifacts/markdown-kernel-review/probe4.mjs
node artifacts/markdown-kernel-review/probe5.mjs
# 转义 position:
#   renderedToSourceOffset(parse('a \\*q\n').blocks[0], 3) === 4
#   sourceToRenderedOffset(..., 4) === 4（应为 3）
```

## 7. 验收建议

- **不 approve**；M1/M2/M3/M5/M6 + 门禁可保留，但 M4-R1/M4-R2 必须修（M4-R3/R4 明确口径/补校验），并补对应回归测试。
- L12 代码行数例外必须由 Lead 明确，或把实现迁到新文件；否则“修复完成”不能同时声称 L12 通过。
- 修复后按原 probe/probe2 + probe3–5 复跑；本评审不替代 Lead 的 L0–L6 亲跑。
