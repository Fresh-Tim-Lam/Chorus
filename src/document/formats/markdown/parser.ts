/**
 * 兼容 facade：解析实现已迁至 `parser/`（index + block/ + inline/）。
 * 保留旧路径与旧导出名（`parseMarkdown`/`ParsedMarkdown`/`parseInlineMarkdown`）；
 * 本文件只做再导出（L12 棘轮：只减不增）。
 */
export { parseMarkdown, parseInlineMarkdown, type ParsedMarkdown } from './parser/index.js';
