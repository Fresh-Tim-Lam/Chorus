# src/desktop/renderer/shell/main-state/singleton/ — UI-52 单例 Page 状态

> **状态**：UI-52（task-150）v0.8 每类 Page 全局唯一；纯 MainState 状态，不碰 DOM/API。

## 职责

- `triggerSingleton`：Empty/Single/Dual 下的 singleton trigger；目标类型已存在时只更新唯一页（Agent 替换 identity、File 加/聚焦 tab、Architecture 切 workspace）；不存在时按 Empty/Single/Dual 规则建页或替换对侧。
- `normalizeSingletonMainState`：修复历史遗留的同类型 Dual（File 合并 tabs，Agent/Architecture 保留 active 页），保证不出现两个同类型 Page。
- 双页仍允许，但只能两个不同类型；第三类型替换对侧，不产生第三页。

## 边界

- 不渲染、不发 action、不读写 archive/网络；archive 由 options 注入。
- 不实现 File/Agent 业务数据；只处理 Page/PageTab 身份、tabs、activeSide、transition。
- 非 singleton 模式（旧测试/backstop）沿用原 MainState 规则。

## 依赖

`page.js` tab/scene 原语、`scene.js` archive save、`selectors.js` canFitDual/isTransitioning/otherSide、`tab-id.js` 身份。

## 设计取舍

- 独立子模块避免 main-state.js 继续膨胀，也避免主状态纯函数依赖 DOM。
- Agent/Architecture 替换保留原有 side 与 active 方向；File 唯一页允许跨 workspace 的 tabs，符合“唯一 FilePage + 多文件 tabs”。
- 旧同类型 Dual 在 normalize 时收敛为 Single；File 尽量合并 tabs，不静默丢已打开文件。

## 约束

- 源码 ≤300 行；纯函数；不改变 Contract/Surface 文件树/详情 tabs/scene 原有职责。
- 双页必须两类型；AgentPage 只一个 agent identity；关闭最后一个 File tab 才移除 FilePage。
