# position —— source ↔ AST ↔ rendered 三坐标映射

## 职责

- 建立 **AST 位置索引**：block 与 inline 节点的 `range` → 可按源码 offset/行号二分查找；
- 提供三坐标换算的纯函数：
  - source 坐标：绝对 offset / `{line, column}`（1-based 行、0-based 列）；
  - AST 坐标：`{blockId, nodePath, offsetInNode}`；
  - rendered 坐标：block 在预览中的**纯文本偏移**（不含 Markdown 标记）；
- 是编辑↔预览双向同步（光标同步、跳转、选区对齐）的基础设施；P0 只做映射，不做编辑回写。

## 边界

- **不做** DOM 操作：tsconfig 的 `lib` 无 DOM 类型；与 DOM 的契约是 renderer 输出的 `data-block-id` / `data-src-*-offset` 锚点 + `renderedTextForBlock()`，DOM 侧自行取 textContent 偏移后调用本模块。
- **不做**解析/渲染：输入必须是 parser 产出的带 `range` 的 AST。
- 不处理绕过 AST 的「裸文本编辑」——编辑必须先重解析（P1 才讨论增量）。

## 依赖

- 上游：`contract/range.ts`、`ast/`（节点类型与遍历）；
- 下游：`compiler/readonly.ts`（对外暴露只读映射 API）、未来桌面适配层。

## 设计取舍

- **range 是唯一位置事实源**：Memoria 的 mapper 用「每类节点前缀/后缀长度公式」推导列位置（1628 行且易漂移）；Chorus 的 parser 直接写 range，映射只需线性/二分查找，节点类型增减不再影响映射公式。
- rendered 偏移采用**纯文本**口径（text 值、inlineCode 值、链接子节点文本；lineBreak 计 0 个字符但保留为边界），与 DOM `textContent` 天然对齐；不试图模拟 HTML 空白的视觉折叠。
- 文本节点含转义时 `raw` 与 `value` 不等长：映射时按 `raw` 逐字符解码，保证 `rendered → source → rendered` 恒等；`raw` 缺省时按 1:1 处理。
- **渲染坐标无法表示 Markdown 定界符**：容器（strong/em/link）与 inlineCode 的渲染边界映射到**内容起点**；因此 `source → rendered → source` 只在内容字符上恒等，定界符附近不承诺恒等（`rendered → source → rendered` 始终恒等）。
- 列表项边界（渲染偏移恰好等于上一项末尾）优先归属**下一项开头**，符合「在两项之间继续输入」的编辑直觉。
- 嵌套 block（引用/列表项内段落）的 `range` 是**行连续**的，可能包含中间行的 `> ` 前缀；其 inline 节点 `range` 仍精确到内容。
- 不引入 DOM 依赖是为了让 `document/` 能在浏览器 ESM 与 Node 单测里用同一份代码。

## 约束

- 文件 ≤300 行（L12）；本目录单文件目标 ≤140 行；
- 所有映射函数对「节点缺 `range`」必须显式返回 `undefined`（不伪造位置，不允许「缺失即空串」式假通过）；
- 边界语义写死并测试：offset 落在嵌套节点边界时归属**更深的节点**；跨 lineBreak 映射到换行符 offset；篡改 range 必须让映射结果随之变化（不静默修正）。
