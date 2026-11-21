# tests/unit/document —— 阅读骨架测试

## 职责

- [`document-reading-blocks.test.ts`](document-reading-blocks.test.ts)：table/frontmatter/nested/task 的 AST、渲染、sourceMap、round-trip 与校验。
- [`document-reading-toc.test.ts`](document-reading-toc.test.ts)：heading anchors/TOC/复制/内部链接/安全/大文件上限。
- [`document-file-page.test.ts`](document-file-page.test.ts)：FilePage 阅读接线、复制/TOC/内部链接委托与 >256 KiB 降级提示。

## 边界

- 只测 document 阅读链与 FilePage 接线；不启动 Electron（截图证据在 `artifacts/memoria-reading-s1a/`）。
- 不测 S1b 数学/Mermaid/图片/高亮。

## 依赖

- Vitest；`src/document` 编译/解析/渲染；FilePage 源码字符串。

## 设计取舍

- 新能力放独立测试文件，避免继续膨胀既有 frozen 测试。
- 阅读 HTML 断言用包含关系，不锁死整段 HTML，给 CSS/属性增量留空间。

## 约束

- 单文件 ≤400 行；无网络/无计时依赖。
