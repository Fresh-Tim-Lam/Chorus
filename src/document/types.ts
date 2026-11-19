/**
 * 兼容再导出面板（旧入口 `src/document/types.ts`）：契约已按职责迁入
 * `contract/`（跨格式契约）、`ast/`（节点契约）、`compiler/`、`source-map/`。
 *
 * 保留全部旧导出名；本文件只做再导出（L12 棘轮：只减不增）。
 */
export * from './contract/index.js';
export * from './ast/index.js';
export * from './compiler/result.js';
export * from './source-map/types.js';
