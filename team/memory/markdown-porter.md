# 记忆卡：markdown-porter

<!-- team-memory-card/v1 · bounded to 8 KiB · omitted 0 older section(s) · truncated: false -->

## markdown-porter · 移植：Memoria Markdown AST 内核（双向同步基础）
<!-- task-id: task-86 -->
### 我确认的事实（带证据：file:line / commit / 命令输出）
authority: machine
- 完成任务 task-86「移植：Memoria Markdown AST 内核（双向同步基础）」：src/document/index.ts, src/document/README.md, src/document/UPSTREAM.md, src/document/contract/index.ts, src/document/ast/types.ts, src/document/ast/visit.ts, src/document/formats/markdown/lexer/block.ts, src/document/formats/markdown/lexer/inline.ts, src/document/formats/markdown/parser/index.ts, src/document/formats/markdown/parser/block/index.ts, src/document/formats/markdown/parser/inline/index.ts, src/document/formats/markdown/source-gen/index.ts, src/document/formats/markdown/capabilities/index.ts, src/document/position/index.ts, src/document/position/rendered.ts, src/document/render/block.ts, src/document/compiler/readonly.ts, tests/unit/document-ast.test.ts, tests/unit/document-source-gen.test.ts, tests/unit/document-position.test.ts, tests/unit/document-preview-contract.test.ts
### 我试过但失败的路（含失败原因 —— 比成功经验更省时间）
authority: machine
- 工具 write 失败：Error: cannot modify "D:\AAA_Project\Chorus\src\document\formats\markdown\lexer.ts": file has not been read — read the file, then retry
- 工具 write 失败：Error: cannot modify "D:\AAA_Project\Chorus\src\document\render\README.md": file has not been read — read the file, then retry
- 工具 write 失败：Error: cannot modify "D:\AAA_Project\Chorus\src\document\render\html.ts": file has not been read — read the file, then retry
- 工具 write 失败：Error: cannot modify "D:\AAA_Project\Chorus\src\document\compiler\README.md": file has not been read — read the file, then retry
- 工具 read 失败：Error: offset 45 is out of range for "D:\AAA_Project\Chorus\src\document\position\README.md" (34 lines)
### 我留下的坑 / 下一个人该从哪开始
authority: machine
（没有未完成任务；从本段会话的结论继续）
### 我推翻过的假设
authority: machine
- （未自动分类；复查上方机器事实时请人工标注被推翻项）




## markdown-porter · 修复：Markdown AST 内核 review request-changes（M1–M6）
<!-- task-id: task-88 -->
### 我确认的事实（带证据：file:line / commit / 命令输出）
authority: machine
- 完成任务 task-88「修复：Markdown AST 内核 review request-changes（M1–M6）」：src/document/formats/markdown/lexer/lines.ts, src/document/formats/markdown/lexer/inline.ts, src/document/formats/markdown/lexer/block-scanners.ts, src/document/formats/markdown/lexer/block.ts, src/document/formats/markdown/lexer/raw-types.ts, src/document/formats/markdown/source-gen/block.ts, src/document/formats/markdown/source-gen/index.ts, src/document/formats/markdown/source-gen/inline.ts, src/document/position/structure.ts, src/document/position/rendered-text.ts, src/document/position/rendered.ts, src/document/position/ast.ts, src/document/position/index.ts, src/document/validate/ranges.ts, src/document/validate/index.ts, src/document/ast/types.ts, src/document/ast/document.ts, src/document/ast/create.ts, src/document/formats/markdown/capabilities/index.ts, tests/unit/document-boundaries.test.ts, tests/unit/document-validate.test.ts, tests/unit/document-position.test.ts, tests/unit/document-ast.test.ts, tests/unit/document-source-gen.test.ts, src/document/README.md, src/document/UPSTREAM.md
### 我试过但失败的路（含失败原因 —— 比成功经验更省时间）
authority: machine
- 工具 read 失败：Error: cannot read "D:\AAA_Project\Chorus\artifacts\markdown-kernel-review\probe2.log": binary file
- 工具 write 失败：Error: cannot modify "D:\AAA_Project\Chorus\src\document\formats\markdown\lexer\inline.ts": file has not been read — read the file, then retry
- 工具 write 失败：Error: cannot modify "D:\AAA_Project\Chorus\src\document\formats\markdown\parser\context.ts": file has not been read — read the file, then retry
- 工具 write 失败：Error: cannot modify "D:\AAA_Project\Chorus\src\document\formats\markdown\parser\index.ts": file has not been read — read the file, then retry
- 工具 write 失败：Error: cannot modify "D:\AAA_Project\Chorus\src\document\formats\markdown\parser\block\code.ts": file has not been read — read the file, then retry
### 我留下的坑 / 下一个人该从哪开始
authority: machine
（没有未完成任务；从本段会话的结论继续）
### 我推翻过的假设
authority: machine
- （未自动分类；复查上方机器事实时请人工标注被推翻项）



## markdown-porter · 修复 R2：Markdown position 残留 + L12 例外记录
<!-- task-id: task-90 -->
### 我确认的事实（带证据：file:line / commit / 命令输出）
authority: machine
- 完成任务 task-90「修复 R2：Markdown position 残留 + L12 例外记录」：src/document/position/rendered.ts, src/document/validate/ranges.ts, src/document/validate/README.md, src/document/position/README.md, src/document/ast/document.ts, src/document/ast/README.md, src/document/README.md, tests/unit/document-position.test.ts, tests/unit/document-validate.test.ts
### 我试过但失败的路（含失败原因 —— 比成功经验更省时间）
authority: machine
- 工具 edit 失败：Error: cannot modify "D:\AAA_Project\Chorus\src\document\position\rendered.ts": file has not been read — read the file, then retry
### 我留下的坑 / 下一个人该从哪开始
authority: machine
（没有未完成任务；从本段会话的结论继续）
### 我推翻过的假设
authority: machine
- （未自动分类；复查上方机器事实时请人工标注被推翻项）


## markdown-porter · 修复 R3：转义位置映射 + README 口径 + 测试行数例外
<!-- task-id: task-92 -->
### 我确认的事实（带证据：file:line / commit / 命令输出）
authority: machine
- 完成任务 task-92「修复 R3：转义位置映射 + README 口径 + 测试行数例外」：src/document/ast/text.ts, src/document/position/README.md, src/document/README.md, tests/unit/document-position.test.ts
### 我试过但失败的路（含失败原因 —— 比成功经验更省时间）
authority: machine
（本段会话没有记录到失败的调用）
### 我留下的坑 / 下一个人该从哪开始
authority: machine
（没有未完成任务；从本段会话的结论继续）
### 我推翻过的假设
authority: machine
- （未自动分类；复查上方机器事实时请人工标注被推翻项）

## markdown-porter · Memoria Markdown 内核移植方案（阅读用）
<!-- task-id: task-175 -->
### 我确认的事实（带证据：file:line / commit / 命令输出）
authority: machine
- 完成任务 task-175「Memoria Markdown 内核移植方案（阅读用）」：docs/architecture/memoria-markdown/README.md, docs/architecture/memoria-markdown/migration-plan.md, docs/architecture/README.md
### 我试过但失败的路（含失败原因 —— 比成功经验更省时间）
authority: machine
（本段会话没有记录到失败的调用）
### 我留下的坑 / 下一个人该从哪开始
authority: machine
（没有未完成任务；从本段会话的结论继续）
### 我推翻过的假设
authority: machine
- （未自动分类；复查上方机器事实时请人工标注被推翻项）
