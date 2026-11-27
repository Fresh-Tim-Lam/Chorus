# D-244：非 hover 状态被无关悬停关闭

> **用途**：记录用户点检发现的浮窗生命周期 bug。
> **用户原话**：当鼠标悬停到别的按钮，当前非“悬停”状态的小窗会消失。
> **决策**：[`../../todo/decisions.md`](../../todo/decisions.md) D-244。

## 根因

当前 `agent-tools-ui.js` `onPointerOver` 对所有 `[data-tool-id]` 无条件：

```text
popover.show(tool, button, true)
```

`controller.js` 的 `transition('show', transient=true)` 会把任何已有窗口重置为 hover 生命周期，并 `scheduleHoverClose()`。因此 pinned/unpinned/minimized 小窗在悬停其他按钮时被降级为 hover，随后 120ms 自动关闭。

## 修复目标

```text
1. pinned/unpinned/minimized 窗口在悬停其他工具按钮时保持不变
2. hover 只在没有持久窗口时创建临时预览
3. 点击其他工具按钮仍可显式替换内容
4. 补测试：非 hover 状态下 hover 别的按钮不关闭、不替换、不排程关闭
```

## 边界

此修复不改变 D-241/D-242/D-243 的视觉、去连线、拖拽性能决策。Lead 不直接写产品代码。
