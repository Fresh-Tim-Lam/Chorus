# content/popover/ — T-0044 Chorus-native 悬浮小窗（D-239/D-240/D-241/D-242）

> 状态：T-0044 实现层。现行口径为 `docs/design/0030-popover-covenant-style.md` §15–§16：Covenant 仅参考，Chorus 自适应视觉；去引导线（无 guide SVG / `updateGuides()` / `guideGeometry()` / z=49，无 shim）；rAF 合帧拖拽。`minimized` / `resizable` 是 Chorus 扩展。Q2（跨进程持久化）保持 OPEN；L5 真实会话 / L6 用户点检由 Lead 组织，本目录不代替。

## 职责

- `frame.js`：一次性坐标槽 + `requestAnimationFrame` 合帧器；`schedule()` 覆盖式写入，`flush()` 末帧同步提交，无 DOM、无布局读取；
- `geometry.js`：唯一权威 z 映射（guide=49 已退役）、三个既有语义令牌的身份轮换、Chorus-native 几何常量，以及拖拽/缩放/键盘纯几何函数（无 DOM）；
- `state.js`：五态词汇与生命周期/能力标志分离的状态机（`hover`/`unpinned`/`pinned` 互斥，`resizable` 可叠加，`minimized` 遮蔽但不销毁生命周期）；
- `markup.js`：40px 同源浅染头栏 + 独立滚动正文 + 可选缩放手柄；只读可证字段正文；不输出 z-index、guide 节点或渐变；
- `controller.js`：进程级 portal 的 DOM 编排——`pointermove` 只写坐标槽、rAF 帧边界一次定位写、指针捕获、3px 曼哈顿阈值、260ms 封印、视口钳制、键盘等价、五态切换；点击打开焦点进入头栏抓手、关闭归还触发元素，hover 打开不抢焦点；aria-live 播报；`.cvn-body` 内滚动不触发视口关闭；D-244：持久窗口（pinned/unpinned/minimized）不被无关 hover 替换、降级或重排关闭，hover 预览只在无持久窗口时创建，点击仍可显式替换内容。

## 边界

- 详情窗只读：不提供审批、调用、派发、恢复删除或任何写回；只显示可证字段，缺失显示「未记录」，证据路径脱敏且不出现绝对本机路径；
- 不绘制任何连接线 / 引导线 / 锚点 overlay；不设 `#insp-guides`、guide 几何或 z=49，不留兼容开关或「暂时隐藏」实现（D-237/L13）；
- 不在 `content/` 下新增直接 `.js`（该目录仍为 10/10 = G3 硬上限），净新增职责留在本子目录；不塞入 `ui/`（16/16 债务登记）；
- 不做最大化/吸附/平铺/自动避让、移动端专属手势、主题覆盖、跨进程位置持久化（D-236 Q22）。

## 依赖

- `frame.js` / `geometry.js` / `state.js`：无 DOM、无副作用，可在 node 环境直接单测；
- `markup.js` → `../../../render-utils.js`（`escapeHtml`）+ 本目录 `geometry.js` / `state.js`；
- `controller.js` → 本目录四个纯模块 + 浏览器 DOM / Pointer Events / rAF / `aria-live`；无第三方框架；
- 样式由 `shell.css` 的 `.cvn-*` 规则提供：令牌来自 `ui/tokens.css`，z 由 D-240 带给出（popover=50、dragging=60）。

## 设计取舍

- 把几何、状态与帧调度抽成纯函数，让阈值、钳制、步长、合帧语义可在无 jsdom 的 `vitest` 环境逐项证明；controller 只做事件编排；
- 拖拽 `pointermove` 只覆盖一次性坐标槽；每个 rAF 回调用 `dragPosition()` + `clampPosition()` 求位后**至多一次** `left/top` 直接定位写；宽高 / zIndex / 布局读取 / DOM 重建全部不进每帧路径；`pointerup` / `pointercancel` / `lostpointercapture` 先 `flush()` 末帧再释放捕获，避免「松手位置 ≠ 显示位置」；
- 拖拽钳制**有意偏离** Covenant 原文（Covenant 允许拖出边界）：Chorus 详情窗无缩放/平移找回手势，故整窗留视口并保留 8px 边距，下界优先；缩放同理套用合帧，下限 288×160（S6/S7 已替代 280×200 占位）；
- 逐窗身份只用 `--color-highlight` / `--color-success` / `--color-action` 三个既有语义令牌轮换到局部 `--popover-identity`，`--color-danger` 保留给严重度；头栏用 Q11 纯色浅染 `color-mix(in srgb, var(--popover-identity) 12%, var(--color-bg-raised))`，无渐变、无硬编码蓝、无新全局令牌；焦点环始终 `--color-focus-ring`；
- z 值只用 D-240 权威带：popover=50、dragging=60（临时）；置顶靠 DOM 移到末尾，不在带外取无界值，也不占用 42/100/300/301；49 已退役；
- 指针捕获在 `pointerup`/`pointercancel`/`lostpointercapture` 统一释放；未达 3px 阈值只置顶、不移动、不触发头栏动作；键盘回退强制（§13.1）。

## 约束

- 每个模块 ≤300 行（G4 / L12），测试 ≤400 行；本目录直接 `.js` 数为 5（G3 软上限 6、硬上限 10）；README 保持五段语料（G2）；
- `shell.css` ≤1993 行且净减或持平：新增 `.cvn-*` 规则由同提交内删除旧规则抵消；不得静默 re-baseline、不得登记新 G3 debt；
- `content/` 直接 `.js` 保持 10/10；门禁 L0 typecheck / L1 test / `pnpm check` / L4 build 由实现者跑并贴输出；
- 验收 L5 性能口径按 D-243：compositor 帧源、≥120 moves/s、p95 ≤16.7ms；本目录的 rAF 单测**不是**帧率证明；
- D-239 未关闭前 T-0035 L6 仍记失败；T-0044 与 D-239 未标记 complete，本目录不声称用户确认。
