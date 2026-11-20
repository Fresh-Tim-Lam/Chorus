# src/desktop/renderer/shell/surface/ — UI-47 Surface / Intent Contract

## 职责

- `surface-controller.js`：IC 按钮开关 `Surface.pages | contract`；contract 占满主区时隐藏 `.main-panes`，关闭恢复 pages；订阅 ShellState 渲染。
- `contract-view.js`：Intent Contract 全宽占位表面；明确“业务未实现”，不伪造确认/评论/业务状态；关闭按钮 dispatch `surface/close-contract`。
- `contract.css`：主区全宽排版、占位面板、IC badge。

## 边界

- Contract 不是 Page、不是右侧抽屉；不改变 MainState/returnTo 页面；A6 页面导航由 `shell-state` 先返回 pages 再 apply action。
- 不实现 Intent 业务事件/权限/审计/存储；不展示伪造业务数据。

## 依赖

- `../state/index.js` 的 store/actions/selectors；`../../render-utils.js` 的 escapeHtml。
- 挂载点：`index.html` 的 `[data-contract-host]` 与 `[data-surface-contract]`；由 `shell.js` 调用。

## 设计取舍

- 独立 surface 组件而非在 tabs-view 内堆条件，保持 Page 渲染与 Contract 表面解耦。
- 无业务 API 时保留 loading/empty/占位，不用 demo 数据填满表面。

## 约束

- 新源码 ≤300 行；表面全宽、窄窗内自适应；F12/主题 token 沿用；关闭恢复原 MainState/activeSide。
