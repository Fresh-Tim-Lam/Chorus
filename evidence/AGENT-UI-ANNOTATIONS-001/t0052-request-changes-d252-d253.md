# T-0052 request-changes（D-252 / D-253）

> **用途**：汇总 T-0052 两类评审发现的两个必修 bug。
> **评审**：
> - [`../../.chorus/reviews/REV-T-0052-dev-reviewer.md`](../../.chorus/reviews/REV-T-0052-dev-reviewer.md) N1
> - [`../../.chorus/reviews/REV-T-0052-visual-designer.md`](../../.chorus/reviews/REV-T-0052-visual-designer.md) N1

## D-252：minimized dedup 未重渲染

```text
manager.js dedup 分支恢复 state，但没调用 record.view.rerender()
DOM 仍 data-popover-state="minimized"
窗口仍 42px 折叠头栏，正文隐藏
```

修：

```text
恢复 state 后 rerender()
点击路径保留 focusHead()
补 DOM 级断言：minimized 标记消失 / 正文可见 / resize handle 恢复
```

## D-253：背景窗控件点击导致 DOM 顺序与 activeId 不一致

```text
window-node.js rerender() remove + appendChild 把窗移到 DOM 末尾
但没有 registry.activate()
背景窗 pin/minimize 点击不先激活
DOM order != registry.order
activeId 不是视觉最上层
Esc / 外部点击打到错误窗口
```

修（二选一，但必须机器可验）：

```text
1. 会触发 rerender 的控件点击走统一 activate 路径
2. rerender 保持 DOM 槽位，不隐式置顶
```

补测试：

```text
DOM 末节点 == activeId
背景窗控件点击后 activeId 更新
Esc / 外部点击作用域正确
```

## 边界

T-0052 / D-247 / D-250 未关闭。修复后 Lead 重跑门禁、窄复审，再谈 L5/L6。
