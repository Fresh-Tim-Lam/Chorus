# D-240：Covenant 风格悬浮窗实现前置决策

> **用途**：记录 dev-reviewer NO-GO 后的前置拍板：文件结构与 z-index 映射。
> **决策**：[`../../todo/decisions.md`](../../todo/decisions.md) D-240。
> **状态**：生效，待写入 ADR-0030 后允许实现。

## 事实

dev-reviewer B1/B2/B3：

```text
agent-tools-ui.js 243/300，无足够预算
shell.css 1995/1995，存量只许减
content/ 直接 .js 10/10，已达 G3 硬上限
Covenant z-band 与 Chorus 实际 z 映射冲突
```

## 决策

```text
1. 新模块放 src/desktop/renderer/shell/content/popover/
   带五段 README，模块 ≤300 行
   不新增 content/ 直接 .js

2. 删除/替换现有 .agent-tool-detail CSS
   shell.css 净减或至少不增
   不登记 G3 debt

3. z-index 映射：
   tab-context-menu = 20
   history-menu = 40
   history-detail = 41
   tool-detail = 42
   popover = 50
   dragging popover = 60（临时）
   file-toc = 100
   toast = 300
   tooltip = 301
   拖拽辅助线 = 49
```

## 边界

未写入 ADR-0030 前不得开始实现。T-0035 L6 仍失败，D-239 仍 open。
