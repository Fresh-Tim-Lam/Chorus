# content/popover/ — T-0052 多窗口悬浮小窗（D-247 / ADR-0031）

> 状态：T-0052 实现层。按 D-237/L13 革命式替换单例 portal+单 state+单 windowNode 为进程级 `WindowManager`：keyed registry（`windowId=toolId#ordinal`）、单调不复用序号、`CAPACITY=10`、`windowOrdinal` 最小空闲槽 1..10、单一 portal-level aria-live。去引导线（无 guide SVG / z=49，无 shim）、rAF 合帧拖拽、D-244 逐窗不变式、Chorus 令牌/Q11 浅染、五字段详情渲染沿用 T-0051/T-0053 不变。Q2（跨进程持久化）保持 OPEN；验收 L5（真实会话 + CDP bridge + D-243 四指标）与 L6（用户点检）由 Lead 组织，本目录不代替。

## 职责

- `ids.js`：纯身份原语——`windowId=toolId#ordinal` 格式化/解析、按 toolId 单调递增且不复用的 ordinal、`slug()`/`titleId` 生成、`windowOrdinal` 最小空闲槽 1..10；无 DOM；
- `registry.js`：无 DOM 的 keyed 权威——`Map<windowId,Record>` + `order[]` + 单一 `activeId` + `touchSeq`；`isPersistent(record)` / `hasPersistent()` 逐窗谓词，`CAPACITY=10` 与开/关的纯决策；
- `geometry.js`：唯一权威 z 映射（guide=49 已退役）、三个既有语义令牌轮换、Chorus-native 几何常量、拖拽/缩放/键盘纯几何，以及覆盖 1..10 的 `cascadeOffset`（不再 `%8`）；无 DOM；
- `state.js`：五态词汇与生命周期/能力标志分离（`hover`/`unpinned`/`pinned` 互斥，`resizable` 可叠加，`minimized` 遮蔽但保留 `previous`）；无 DOM；
- `frame.js`：一次性坐标槽 + rAF 合帧；`schedule()` 覆盖写入、`flush()` 末帧同步提交、`cancel()`；无 DOM/布局读取；
- `markup.js`：单窗外壳模板——每窗可见 `#ordinal`、逐窗唯一 `titleId` 与自匹配的 `aria-labelledby`；删逐窗 live span；只读五字段详情正文不变；不输出 z-index/guide/live；
- `window-node.js`：单个 `.cvn-win` 的 DOM 与焦点——建节点、逐 record 绑定/解绑、`place(record)`、`focusHead(record)`、`raise()`/`rerender()`/`destroy()`；唯一 DOM 权威；
- `interactions.js`：单窗指针/键盘手势——逐窗 drag/resize 快照、3px 阈值、260ms 封印、rAF 调度委托、键盘等价；帧边界只写本窗 left/top/box；
- `manager.js`：进程级编排——唯一 portal + 唯一 `.cvn-live`、创建 record（frame/timer/ownerId/titleId/windowOrdinal）、驱动 registry 决策阶梯（去重激活→瞬态回收→显式拒绝/显式 replaceId）、`announce()`、`closeByOwner()`、卸载清空、`snapshot()` 只读 CDP 视图；
- `controller.js`：事件→manager API 的薄适配（document click / Esc / 视口 resize / capture-phase scroll）+ `createPopoverController()` 公开工厂；不持有逐窗 DOM/手势/焦点。
- `tools/capability.js`（T-0061 / D-255）：renderer-only 组级能力标签派生——`registry.tools` 纯 id 精确解析，operation→parent 组 name、group→自身 name、primitive→`primitive`、未解析→`未记录`；无细项能力串回退、无字符串前缀截取、不写回注册表；
- `tools/accordion.js`（T-0061 / D-256）：单容器 accordion 的状态/标记/局部 DOM 更新与焦点恢复——`expandedGroupId` 每 mount 一份、组按钮角标=D-234 叶子数、受控区 `hidden`、`aria-expanded`/`aria-controls`；toggle 不走整体 `innerHTML`。两模块置于 `tools/` 子目录以保持本目录直接源码 10/10（G3 硬上限）。

## 边界

- 详情窗只读：不提供审批、调用、派发或任何写回；只显示可证字段，缺失显示「未记录」，证据路径脱敏且不出现绝对本机路径（T-0051/T-0053 五字段渲染逐字不变）；
- 不绘制引导线 / 连线 / 锚点 overlay；不设 z=49、不留兼容开关或「暂时隐藏」实现（D-237/L13）；
- `open()` 是唯一入口：旧 `show(tool,trigger,boolean)` 已删除且无 shim；全局 `hide()` 不再是 mount 清理原语；`forceNew`/`replaceId` 仅为 manager API（L5 经 `chorusTest=1` 的 `window.__CHORUS_POPOVER__()` 缝调用，无第二 manager）；
- 满窗不静默关闭：去重激活→回收唯一瞬态预览→`{ok:false,reason:'cap'}` 播报；仅显式 `replaceId` 才替换；hover 不触碰任何持久窗；
- 不在 `content/` 下新增直接 `.js`（仍 10/10 = G3 硬上限），新模块只在本子目录；不塞入 `ui/`（16/16 债务登记）；不做最大化/吸附/平铺/自动避让、移动端专属手势、主题覆盖、跨进程位置持久化。

## 依赖

- `ids.js` / `registry.js` / `geometry.js` / `state.js` / `frame.js`：无 DOM、无副作用，可在 node 环境直接单测；
- `markup.js` → `../../../render-utils.js`（`escapeHtml`）+ 本目录 `geometry.js` / `state.js` / `ids.js`；
- `window-node.js` → `markup.js` / `geometry.js` / `interactions.js`；`interactions.js` → `geometry.js` / `frame.js`；
- `manager.js` → 上述纯模块 + `window-node.js` + 浏览器 DOM / Pointer Events / rAF；`controller.js` → `manager.js`；
- 样式由 `shell.css` 的 `.cvn-*` 规则提供：令牌来自 `ui/tokens.css`，z 由 D-240 带给出（popover=50、dragging=60）；`.cvn-live`(:976) 复用为 portal 级唯一节点，零 CSS 增长。

## 设计取舍

- 把身份/决策/几何/状态/帧调度抽成纯函数，逐窗 DOM 与手势分别落在 `window-node.js` / `interactions.js`，使阈值、钳制、序号、满窗阶梯可无 jsdom 证明；`controller.js` 只剩事件编排（43 行，自 295 净减）；
- `windowId` 权威是 registry 的 Map key；DOM `data-window-id`、`titleId`、`aria-labelledby` 只用于显示 / a11y / 测试定位；可见 `#ordinal` 使 3 令牌轮换重复时仍可消歧；
- `windowOrdinal` 取最小空闲槽而非「持久窗计数+1」：关中间窗后新窗不撞槽；`occupied` 集合只服务颜色轮换，绝不进入位置计算；`cascadeOffset` 覆盖 1..10（最大 162px，仍钳制），不是自动避让；
- 拖拽 `pointermove` 只覆盖一次性坐标槽；每个 rAF 回调用 `dragPosition()` + `clampPosition()` 求位后**至多一次** `left/top` 直接写；宽高 / zIndex / 布局读取 / DOM 重建不进每帧路径；`pointerup`/`cancel`/`lostpointercapture` 先 `flush()` 再释放捕获；整窗留视口并保留 8px 边距；
- `activeId` 是最上层 / 最后激活的窗（Esc / 外部点击目标），键盘焦点跟随原生点击并由逐 record 的 `returnFocus` 归还；pointerdown 只置顶不抢焦点；关闭非活动窗不抢焦点；detach 的 trigger 跳过归还；
- z 只用 D-240 权威带：普通窗 50、拖拽窗 60、DOM 移末置顶；49 已退役；每窗独立 frame/timer，hover timer 全进程至多 1 个（唯一瞬态窗）。

## 约束

- 每个新模块 ≤300 行且单一职责；新测试文件 ≤400 行；`controller.js` ≤180（净减 ≥115，L12 棘轮）；`markup.js` ≤300；`agent-tools-ui.js` 冻结 182 行、`shell.css` 冻结 1989 行（只许减不许增，D-258 B5）；`content/` 直接 `.js` 保持 10/10；无新 G3 debt、无 re-baseline；
- README 保持五段语料（G2）；新模块不得塞入 `content/` 直接 `.js` 或 `ui/`；不得发明 `manager.js` 之外的第二个大杂烩模块；
- 验收 L0 typecheck / L1 test / `pnpm check` / L4 build 由实现者跑并贴输出；验收 L5 性能口径按 D-243 四指标逐条（compositor 帧源、≥120 moves/s、p95 ≤16.7ms、>50ms long task=0、连续丢帧 ≤2、位置偏差 ≤1 帧）；本目录 rAF 单测**不是**帧率证明；
- D-239 未关闭前 T-0035 L6 仍记失败；T-0052 / D-247 / D-250 未标记 complete，本目录不声称用户确认。
