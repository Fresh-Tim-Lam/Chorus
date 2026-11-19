/** 文档编译/预览公共入口（浏览器通过 `/document/index.js` 使用构建产物）；只做聚合再导出，实现按职责在子文件夹。 */
export * from './contract/index.js';
export * from './ast/index.js';
export * from './formats/markdown/index.js';
export * from './render/index.js';
export * from './source-map/index.js';
export * from './position/index.js';
export * from './validate/index.js';
export * from './compiler/index.js';
