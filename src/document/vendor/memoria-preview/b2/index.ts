/**
 * Memoria vendor B2 — 模块聚合
 * 上游：Memoria markdown-preview.js / mermaid-theme.js / code-highlight.js / math-normalize.js
 * commit：bcb5df957e6ca63ad938e12de4647d165dc12680
 * 许可：AGPL-3.0（../LICENSE-MEMORIA-AGPL.txt）
 * 修改：TS 化聚合；只导出 B2 基础能力。
 */
export { protectMath, restoreMath, type MathBlock } from './math-protect.js';
export { mathjaxConfig, installMathJaxConfig, hasMathMarkup, typesetMath, type MathJaxLike } from './mathjax-runtime.js';
export { mermaidThemeOptions, type MermaidThemeVars } from './mermaid-theme.js';
export { initMermaid, renderMermaidBlocks, type MermaidLike } from './mermaid-runtime.js';
export { highlightCode, normalizeLanguage } from './highlight.js';
export { normalizeMathMarkdown, toLatex } from './math-normalize.js';
