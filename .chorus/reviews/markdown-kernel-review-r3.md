---
reviewer: "dev-reviewer"
task: "task-91"
review_object: "task-90 uncommitted Markdown R3 fixes (worktree on HEAD 5db3a5e)"
head_at_review: "5db3a5e3f46836e09f3706a3eb88d34009855830"
verdict: request-changes
checklist:
  acceptance: partial
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
reasons:
  - "M1/M2/M3/M5/M6 通过；M4-R2/R3 根 range/gap 校验通过；M4-R4 代码行为按裁决 B 通过。"
  - "M4-R1 仍有 source→rendered 的转义字符内部位置问题：`a \\*q\\n` 的 source offset 3（被转义的 `*`）→ rendered 3（q）→ source 4；作者测试显式排除了该位置，未满足 task-90 的 source→rendered→source 全覆盖。"
  - "M4-R4 README 仍有一处口径冲突：position README 约束段仍写「所有导出映射函数...必须 undefined」，与前面「结构索引查询不做守卫」及 validate README 不一致；需改文案。"
  - "L12 旧入口 8 文件全部只减/持平、新内核文件≤300，达标；但既有测试文件 document-position 121→173、document-ast 167→174，D-100 未覆盖测试文件增长，需 Lead 明确例外或移到新测试文件。"
  - "门禁全绿（50 files/399 tests），但上述契约/测试边界不能以门禁通过替代。"
---

# Markdown AST 内核 R3 复审（M4-R1..R4 + L12）

> 评审对象：task-90 未提交工作区改动（基于 HEAD `5db3a5e`；内核提交 `3469acf`）。只写 `.chorus/reviews/` + `artifacts/`，未改 src/tests、未 commit。
> 方法：原 probe2/probe4/probe5 复跑 + 新 probe6（M4-R4 B 契约/root/gap）+ probe7（source→rendered 转义边界）+ 全门禁亲跑。
> 结论：**request-changes**。M1/M2/M3/M5/M6 已通过；M4-R2/R3/R4 代码行为通过，但 M4-R1 的 source→rendered 转义内部位置仍有缺口，M4-R4 README 口径未完全统一。

## 0. 门禁与范围

| 项 | 结果 |
|---|---|
| `pnpm typecheck` | 0 |
| `pnpm build` | 0 |
| `pnpm test` | **50 files / 399 tests 全过** |
| `pnpm check` | version/layout/granularity 全 OK |

node_modules 为最小修复形态，但全部命令可用，无环境因素导致的失败；本次不按环境免责。

## 1. 逐项结果

| 项 | 结果 | 证据 |
|---|---|---|
| M1 CRLF | **PASS** | `probe2-r3.log` 0 失败；CRLF 多行段落/引用/列表、尾随/空白空行、lineBreak raw/range 全过 |
| M2 code fence | **PASS** | 原 probe2 0 失败；空/缩进/长闭合围栏、空 code 行数、未闭合语义全过 |
| M3 canonical | **PASS** | `probe3-r3.log` 0 失败；删除保真字段后空 code、含围栏内容、未闭合状态可重解析 |
| M4 position/validate | **PARTIAL** | R2/R3 通过；R4 代码行为通过；R1 转义内部位置缺口 + R4 README 文案冲突（见 §2） |
| M5 RawListItem | **PASS** | alias + `document-boundaries` 旧类型 import；typecheck 通过 |
| M6 thematic break | **PASS** | 整行原文（前导/尾随空白）往返通过；原 probe2 0 失败 |

## 2. M4 详细结果

### M4-R2（root range）：PASS

独立 probe6 验证：

- 根 range 篡改（`startOffset:5,endOffset:6`）⇒ `root-range-mismatch`；
- 删除 root range ⇒ `missing-range`；
- README 明确 root range 必需/缺省口径，parser 总填充。

### M4-R3（gap 元数据）：PASS

独立 probe6 验证 `a\n\nb\n`：

- `gapBefore=0` ⇒ `gap-metadata-mismatch`；
- `gapText=['WRONG']` ⇒ `gap-metadata-mismatch`；
- 重复 ListItem id ⇒ `duplicate-item-id`（本轮已实现；P1 的 renderer/source-map 语义一致性仍未做，非阻塞）。

### M4-R4（索引查询/转换契约）：代码 PASS，README 未完全一致

- **代码行为**按 D-100/M4-R4 B 通过：`renderedToSourceOffset/sourceToRenderedOffset/renderedOffsetToSource` 对越界/结构非法返回 `undefined`；`buildPositionIndex(...).inlineAtOffset/blockAtOffset/blockAtLine` 是结构查询，命中即返回，由 `validateDocumentRanges` 负责结构校验（probe6 全部通过）。
- **原 probe4/probe5 的 1/3 个失败均为旧口径预期的 index query 返回**：probe4 的 inlineAtOffset、probe5 的 inlineAtOffset/blockAtOffset/blockAtLine；这是 M4-R4 B 的设计结果，不是代码回归。
- **README 冲突**：`position/README.md` 前文写明“越界仅限 source/rendered 换算函数”“结构索引查询不做结构守卫”，但约束段仍写 **“所有导出映射函数对越界/结构非法必须返回 undefined”**。这句话与 M4-R4 B、`validate/README` 的“不是 POSITION 索引的守卫”矛盾，需改为“所有 source/rendered 坐标换算函数…”，否则不能算 M4-R4 文案一致。

### M4-R1（转义文本）：部分缺口

已修复的方向：

- `mapInlineSourceToRendered` text 分支已改用 `valueOffsetForRawOffset`；`a \*q\n` 的 rendered→source→rendered 全 offset 通过（probe6）；
- source offset 0/1/2/4（a、空格、反斜杠、q）均往返一致（probe7）。

仍未覆盖：

- source offset **3** 是转义后的 `*` 字符；当前 `sourceToRenderedOffset` 得 rendered 3（字符 `q`），再回 source 得 4；即 source `*` 没有映射到 rendered `*`（index 2），而映射到了后面的 q。
- task-90 要求 `source→rendered→source` 回归；作者在 `document-position.test.ts` 中显式排除该位置并锁定 `3→3→4`（注释“转义字符内部位置除外”）。这属于把未覆盖边界写成已通过；task-91 的“双向往返”若要求所有源代码位置，这里仍失败。
- 需要 Lead 明确：是修映射（把转义后的 source 字符映射到其 rendered 字符，并处理 backslash/字符一对二的自然歧义），还是把“转义对内部位置”作为明确的边界写入 README/验收并删掉“所有双向恒等”的表述。当前二者不一致。

## 3. L12 结果

### 旧入口 8 文件：PASS

实际检查（HEAD→当前）：

- `types.ts` 10→10、
- `index.ts` 12→9、
- `formats/markdown/lexer.ts` 21→19、
- `formats/markdown/parser.ts` 6→6、
- `formats/markdown/index.ts` 31→31、
- `render/html.ts` 7→7、
- `source-map/index.ts` 62→62、
- `compiler/index.ts` 44→44。

无旧入口增长；D-100 例外记录在 `src/document/README.md`。

### 新内核文件：PASS（≤300）

最大文件：`lexer/inline.ts` 282、`validate/ranges.ts` 260、`position/rendered.ts` 254、`ast/create.ts` 200；均 ≤300；`pnpm check` granularity 通过。

### 既有测试文件：需 Lead 口径

- `tests/unit/document-position.test.ts` 121→173（+52）、`document-ast.test.ts` 167→174（+7）；
- 两个新测试文件 `document-boundaries.test.ts` 210、`document-validate.test.ts` 257（均 ≤400）。
- D-100 只覆盖旧入口与 task-86 新内核源码，未覆盖既有测试增长；若 L12 对所有存量文件生效，需要 Lead 补充例外，或把新增用例放进新的 test 文件。此项不改变 M4 功能结论，但不能默默当成已授权。

## 4. 最小复现

```powershell
pnpm build
node artifacts/markdown-kernel-review/probe2.mjs   # M1/M2/M6
node artifacts/markdown-kernel-review/probe3.mjs   # M3/validate/canonical
node artifacts/markdown-kernel-review/probe4.mjs   # 转义/root/旧 index 断言
node artifacts/markdown-kernel-review/probe5.mjs   # root/gap/index 断言
node artifacts/markdown-kernel-review/probe6.mjs   # M4-R4 B 契约（0 失败）
node artifacts/markdown-kernel-review/probe7.mjs   # source→rendered 转义边界
```

## 5. 证据

- `artifacts/markdown-kernel-review/probe2-r3.log`（M1/M2/M6，0 失败）
- `artifacts/markdown-kernel-review/probe3-r3.log`（M3/validate/canonical，0 失败）
- `artifacts/markdown-kernel-review/probe4-r3.log`（1 个旧 index 口径预期失败）
- `artifacts/markdown-kernel-review/probe5-r3.log`（3 个旧 index 口径预期失败）
- `artifacts/markdown-kernel-review/probe6.log`（M4-R4 B/root/gap，0 失败）
- `artifacts/markdown-kernel-review/probe7.log`（source→rendered 转义边界：`3→3→4`）

## 6. 验收建议

- **不 approve**，需两处小修/裁决：
  1. M4-R1：转义字符内部 source 位置的双向策略与 README/测试一致；若要修映射，补覆盖 offset 3 的测试；若要保留边界，删除“所有双向恒等/全部源代码位置”的表述并让 Lead 确认。
  2. M4-R4：把 `position/README` 约束段改为“所有 source/rendered 坐标换算函数…”（索引查询按 M4-R4 B 由 validate 负责）。
- L12 旧入口/新内核源码通过；既有测试文件增长请 Lead 补例外或移到新测试文件。
- 修完后按原 probe4/probe5 + probe6/probe7 复跑；通过可 approve。
