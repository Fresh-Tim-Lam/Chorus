# MathJax vendor 子目录说明

## 职责

- 保存 MathJax 3.2.2 Apache-2.0 官方构建产物；Chorus 只读加载，不在此目录写业务代码。

## 边界

- 不是 Chorus 源码模块；不参与 L12 行数/FRAS 维护，第三方字节保持原样。

## 依赖

- 入口 `es5/tex-svg.js` 由 `src/desktop/renderer/reading/memoria-preview/loader.js` 按需加载。

## 设计取舍

- 保留 Memoria vendored 的完整 es5 产物与字体，避免运行时 CDN/额外网络。

## 约束

- 不修改 MathJax 文件；升级时整目录替换并更新 `NOTICE.md`。

- [input](input/README.md)

- [output](output/README.md)
