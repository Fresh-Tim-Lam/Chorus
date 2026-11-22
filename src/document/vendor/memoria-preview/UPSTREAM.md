# UPSTREAM —— Memoria vendor 预览骨架

## 上游来源

- 仓库：Memoria（本地只读引用 `.refs/memoria`）
- commit：`bcb5df957e6ca63ad938e12de4647d165dc12680`
- 版本：Memoria v0.4.18（2026-11-15）
- 上游许可：AGPL-3.0，全文见 [`LICENSE-MEMORIA-AGPL.txt`](LICENSE-MEMORIA-AGPL.txt)
- 用户长期决定：D-107（AGPL 风险已书面接受；保留许可/来源仅作留痕，不阻塞实验）

## 原文件

| 原文件 | 行数 | SHA-256 |
|---|---:|---|
| `src/memoria/ui/static/app/js/markdown-preview.js` | 2545 | `80b1bff6f2ec80e83d1576ac94dbf9f75b5e716c10bbe49ea76ee060293cabd6` |
| `src/memoria/ui/static/vendor/marked.min.js` | 70 | `742ee84b0d5a1f6376aeda1bb495c3bf35ddfc7e332f20d3698e9e676b99f714` |

## 拆分映射（本目录）

| 本文件 | 上游行范围 | 原始职责 | 修改点 |
|---|---:|---|---|
| `dom-utils.ts` | 873-907 | escAttr / 行分类 | TS 化；新增 escapeHtml/safeHref；不再保留 Memoria 私有命名 |
| `block-scan.ts` | 908-1069 | splitSourceBlocks | TS 化；B1 删除 math/blank 分支；保留 frontmatter/fence/heading/hr/blockquote/list/paragraph |
| `line-attrs.ts` | 1070-1101 | attachLineAttrs | 改为 Chorus block id + `data-src-start-line/end-line`；无映射标 `data-chorus-unmapped` |
| `render-block.ts` | 1472-1489 | renderMarkdownBlock | TS 化；删 math/highlight/image/link 后处理；安全 renderer 接管 |
| `index.ts` | 1550-1617 | renderHtml | TS 化；删除 MathJax/Mermaid/灯箱/编辑入口；只返回基础预览 HTML |
| `safety.ts` | 1550-1617（思路） | marked 入口 | 新写 Chorus 安全层：raw HTML 转义、URL 白名单、图片降级、标题 id |

## 未 vendor

- `app.js` / `agent-panel.js` / `mapper.js` / `edit-handler.js` / 图谱/FSRS/搜索/编辑器/产品 UI。
- MathJax / Mermaid / `image-tools.js` / `preview-cache-policy.js`：B2+ 再按需纳入。
- 上游 CSS/主题/图标。

## marked 第三方

- v15.0.12，MIT；文件 `src/desktop/assets/reading/vendor/marked.min.js`（逐字节复制，未修改）。
- 许可全文：`src/desktop/assets/reading/vendor/LICENSE-marked.txt`；NOTICE：`src/desktop/assets/reading/NOTICE.md`。
