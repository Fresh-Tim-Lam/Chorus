# b2 —— MathJax / Mermaid / highlight 基础能力

## 职责

- B2 从 Memoria 拆出的数学保护、MathJax 配置/排版、Mermaid 主题/渲染、代码高亮、数学文本归一化。
- 只被 `memoria-vendor` 实验臂在按需路径调用；默认 S1a 不加载。

## 边界

- 不含 MathJax/Mermaid 二进制本体（在 `src/desktop/assets/reading/vendor/`）。
- 不含窗口化、精确选区、双栏同步（B3）。
- 不改变 B1 安全清洗；MathJax/Mermaid 输出必须经过容器级安全检查（renderer 负责）。

## 依赖

- `../index.ts` B1 入口；MathJax 3.2.2 / Mermaid 11.16.0 本地 assets。

## 设计取舍

- 纯函数优先，DOM 运行时（typeset/render）接受注入的 DOM/库，便于 Node 单测。
- 数学占位保留行数，减少 sourceMap line bridge 偏移。

## 约束

- 每文件 ≤300 行、保留来源头；不得依赖 eval / unsafe-inline。
