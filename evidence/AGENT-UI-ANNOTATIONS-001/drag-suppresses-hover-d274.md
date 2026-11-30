# D-274：拖拽期间禁止其他小窗 hover

> 用户原话：关于 tool 小窗状态机，拖拽状态下不应该触发别的小窗的悬停。

## 现状证据

```text
window-node.js:46
  node.addEventListener('pointerenter', () => ctx.onPointerEnter(record));

manager.js:28
  suppressed(record) = record.state.suppressedUntil > Date.now()

interactions.js:47
  beginDrag: record.state.dragging = true

interactions.js:88/91
  endDrag: suppressedUntil = Date.now() + SUPPRESS_MS; dragging = false
```

问题：

```text
suppressed(record) 只作用于当前 record；
拖拽其他窗时，另一个窗的 pointerenter 仍会调用 manager.onPointerEnter。
```

## D-274 要求

```text
拖拽期 = manager/registry 级全局门控。
任一 record.state.dragging === true 时：
  所有窗的 pointerenter 不得启动 hover 预览 / 替换 / 关闭流程。

拖拽结束：
  被拖窗继续保留短期逐窗 suppress（现有语义）。
  全局门控解除。

不得：
  关闭被拖窗
  隐式 pin
  改 D-265 外部点击 pinned-only 语义
  新增第二个 manager / 全局 DOM 副作用
```

## 实现方向

```text
manager 提供 hasDragging() / isHoverSuppressed() 一类只读查询；
window-node 的 pointerenter 先过 ctx.suppressed(record) 或新增的全局门控；
tests 必须覆盖：
  A 拖 B hover => B 不出现/不替换/不关 A
  drag end 后短期 suppress 仍有效
  非拖拽 hover 仍工作
  10 窗上限与 D-244 持久窗不回归
```
