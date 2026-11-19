/**
 * 兼容 facade：渲染实现已迁至 `render/`（sanitize / inline / block）。
 * 保留旧 import 路径 `render/html.js` 与全部旧导出名；本文件只做再导出（L12 棘轮：只减不增）。
 */
export { escapeHtml, renderInline, renderInlineNodes, type RenderOptions } from './inline.js';
export { renderBlock, renderDocumentHtml } from './block.js';
export { sanitizeHref } from './sanitize.js';
