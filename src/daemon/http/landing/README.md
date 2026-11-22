# landing —— dev server landing HTML 注入

## 职责

- 为 `/` 与 `/index.html` 注入 `__CHORUS_STATE_JSON__`、端口与每次请求唯一的 CSP nonce。

## 边界

- 只处理 shell 初始 HTML；不实现 API、静态资源或业务路由。

## 依赖

- `src/daemon/http/server.ts`；`src/desktop/renderer/index.html` 的占位符。

## 设计取舍

- 独立小模块避免 server 行数棘轮增长；nonce 由 `randomBytes` 生成，不宽放 `script-src`。

## 约束

- 不缓存 nonce；不信任 state 中 `<`，JSON 注入转义为 `\u003c`。
