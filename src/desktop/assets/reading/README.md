# reading 静态 vendor 资产

## 职责

- 存放 B1/EXP-002 实验阅读引擎按需加载的第三方本地脚本；当前包含 marked v15.0.12、MathJax 3.2.2、Mermaid 11.16.0。
- 由 `/assets/reading/...` 只读路由提供；默认 vendor 按需加载，显式 s1a 回滚时不加载。

## 边界

- 不存放 Chorus 自己的业务逻辑；不写内联脚本、不引 CDN、不改 CSP 白名单。
- B2 已加入 MathJax/Mermaid 本地产物；只在 `memoria-vendor` 富渲染路径按需加载。

## 依赖

- `src/desktop/renderer/reading/memoria-preview/loader.js` 通过 `<script src="/assets/reading/vendor/marked.min.js">` 按需加载。
- 来源/sha256/许可见 [`NOTICE.md`](NOTICE.md) 与 [`LICENSE-marked.txt`](vendor/LICENSE-marked.txt)。

## 设计取舍

- 保持 marked 官方 UMD 产物原样（不手改），便于升级与校验 sha256。
- 文件放在 assets 而非 document 构建目录，因为 marked 是经典脚本，不是 tsc 构建的 ESM。

## 约束

- 只允许本地文件；不得改名为 `.js` 后内联；loader 必须可超时/失败回退 S1a。

- [endor/README.md](vendor/README.md)：marked 官方产物与 MIT 许可。

- [vendor/NOTICE.md](NOTICE.md)：B2 第三方资产/许可/体积。
