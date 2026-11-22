# reading vendor 第三方资产（B2）

## MathJax 3.2.2（Apache-2.0）

- 上游：<https://github.com/mathjax/MathJax>
- 目录：`vendor/mathjax/`（完整 `es5/` 产物 + CHTML/SVG 字体；来自 Memoria v0.4.18 vendor）
- 体积：约 4.95 MiB / 28 files
- 许可：Apache-2.0，全文见 [`LICENSE-Apache-2.0.txt`](LICENSE-Apache-2.0.txt)
- 修改：无，逐字节复制。

## Mermaid 11.16.0（MIT）

- 上游：<https://github.com/mermaid-js/mermaid>
- 文件：`vendor/mermaid.min.js`
- 体积：约 3.40 MiB
- 许可：MIT，全文见 [`LICENSE-Mermaid-MIT.txt`](LICENSE-Mermaid-MIT.txt)
- 修改：无；仅由 Chorus B2 loader 按需加载。

## marked v15.0.12（MIT）

- 文件：`vendor/marked.min.js`；许可见 `LICENSE-marked.txt`；sha256 `742ee84b…`。

## 来源仓

Memoria v0.4.18（commit `bcb5df957e6ca63ad938e12de4647d165dc12680`）的 `src/memoria/ui/static/vendor/**`；用户长期决定 D-107 已接受 AGPL 风险，仅留痕。

## marked 原字节 sha256

742ee84b0d5a1f6376aeda1bb495c3bf35ddfc7e332f20d3698e9e676b99f714
