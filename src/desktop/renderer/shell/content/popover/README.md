# content/popover/ — T-0040 / D-239/D-240 Covenant 风格悬浮小窗

> 状态：T-0040 实现层。唯一视觉/交互口径为 `docs/design/0030-popover-covenant-style.md` §1–§14；D-240 固化本落点与 z 映射。`minimized` / `resizable` 是 Chorus 扩展，不声称从 Covenant viewer 借用。Q2（跨进程持久化）保持 OPEN；L5 真实会话 / L6 用户点检由 Lead 组织，本目录不代替。

## 职责

- `geometry.js`：唯一权威 z 映射、8 色调色板、窗口尺寸常量，以及拖拽/缩放/键盘/引导线的纯几何函数（无 DOM）；
- `state.js`：五态词汇与生命周期/能力标志分离的状态机（`hover`/`unpinned`/`pinned` 互斥，`resizable` 可叠加，`minimized` 遮蔽但不销毁生命周期）；
- `markup.js`：Covenant 窗口外壳、38px 渐变头栏、点阵抓手、色点、控件、同色虚线引导线覆盖层，以及只读可证字段的详情正文；
- `controller.js`：进程级 portal 的 DOM 编排——指针捕获、3px 曼哈顿阈值、260ms 封印、视口钳制、键盘等价、五态切换；点击打开焦点进入头栏抓手、关闭归还触发元素，hover 打开不抢焦点；aria-live 播报；捕获期滚动只在 `.cvn-body` 之外触发视口关闭。

## 边界

- 详情窗只读：不提供审批、调用、派发、恢复删除或任何写回；只显示可证字段，缺失显示「未记录」，证据路径脱敏且不出现绝对本机路径；
- 不在 `content/` 下新增直接 `.js`（该目录仍为 10/10 = G3 硬上限），净新增职责一律留在本子目录；不在 `ui/`（16/16 债务登记）塞入模块；
- 不保留旧 `.agent-tool-detail` 的兼容 shim、双语义或补丁式调色；旧视觉规则在 `shell.css` 中删除/替换；
- 不做最大化/吸附/平铺/自动避让、移动端专属手势、主题覆盖、跨进程位置持久化（D-236 Q22）；不修改 `tool/covenant/viewer/*`。

## 依赖

- `geometry.js` / `state.js`：无 DOM、无副作用，可在 node 环境直接单测；
- `markup.js` → `../../../render-utils.js`（`escapeHtml`）+ 本目录 `geometry.js` / `state.js`；
- `controller.js` → 本目录三个纯模块 + 浏览器 DOM / Pointer Events / `aria-live`；无第三方框架；
- 样式由 `shell.css` 中的 `.cvn-*` 规则提供（原 `.agent-tool-detail` 规则已删除）。

## 设计取舍

- 把几何与状态机抽成纯函数，让曼哈顿阈值、视口钳制、键盘步长、状态转换可在无 jsdom 的 `vitest` 环境逐项证明；controller 只做事件编排；
- 拖拽钳制**有意偏离** Covenant 原文（Covenant 允许拖出边界）：Chorus 详情窗无缩放/平移找回手势，故整窗留视口并保留 8px 边距，下界优先；
- z 值只用 D-240 权威带：popover=50、dragging=60（临时）、guides=49；置顶靠 DOM 移到末尾，不在带外取 `20+(++zSeq%1000)` 无界值，也不占用 42/100/300/301；
- `minimized` 仅折叠到 38px 头栏并保留原生命周期态与尺寸；`resizable` 作为能力标志与四态叠加，最小化时手柄隐藏但标志不丢；
- 指针捕获替代 Covenant 的 window 级监听，在 `pointerup`/`pointercancel`/`lostpointercapture` 统一释放；未达 3px 阈值只置顶、不移动、不触发头栏动作。
- 头栏浅色渐染由 `headGradient(color)` 从当前窗色派生到 `--cvn-head-bg`（对应 Covenant `paintWin()` 的 `colorAlpha(色,.16)`），CSS 不再硬编码蓝色；边框、头栏、内嵌色条、色点、引导线共用同一 `--cvn-accent`。当前仍为单窗实现：多窗并存、级联偏移与 400ms 同色记忆均未实现，不得据此声称。

## 约束

- 每个模块 ≤300 行（G4 / L12）；本目录直接 `.js` 数为 4（G3 软上限 6、硬上限 10）；README 保持五段语料（G2）；
- `shell.css` ≤1995 行且净减或持平：新增 `.cvn-*` 规则由同提交内删除旧规则与其他行的等价压缩抵消；不得静默 re-baseline；
- `content/` 直接 `.js` 保持 10/10，不得新增直接源码或登记新 G3 debt；
- 键盘回退强制（§13.1）：头栏 `tabindex="0"`，`Alt+方向` 16px、`Shift+Alt+方向` 64px，边界无动作不回绕，`aria-live` 播报；缩放手柄同理；
- 门禁：L0 typecheck / L1 test / `pnpm check` / L4 build 由实现者跑并贴输出；D-239 未关闭前 T-0035 L6 仍记失败，本目录不声称用户确认。
