# render —— 安全 HTML 渲染

## 职责

- `html.ts`：`DocumentAst` → 转义 HTML；每个 block 输出 `data-block-id`/`data-src-start`/`data-src-end`；
- 导出 `escapeHtml`、`sanitizeHref` 供 UI/测试复用。

## 边界

- 不渲染 raw HTML、不加载外部图片/脚本、不执行公式/Mermaid；
- 不做布局/样式系统；renderer 预览负责视觉 token 与容器。

## 依赖

- `../types`；纯字符串、浏览器/Node 通用。

## 设计取舍

- 先转义再拼标签，文本/属性全部 escape；链接只放行 http(s)/mailto/相对路径/fragment；
- `javascript:`/`data:`/`vbscript:`/未知 scheme 一律降级为文本；
- 空文档输出空字符串，由 UI 显示 empty 状态。

## 约束

- 任何新 block/inline 渲染必须补 XSS 测试（`<script>`、属性注入、`javascript:` 链接）；
- 不引入 `innerHTML` 之外的 DOM API；不依赖 Node。
