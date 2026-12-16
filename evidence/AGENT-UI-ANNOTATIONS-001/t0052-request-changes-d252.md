# T-0052 request-changes（D-252）

> **用途**：记录 T-0052 dev-reviewer 发现的 minimized dedup 视图未刷新 bug。
> **评审**：[`../../.chorus/reviews/REV-T-0052-dev-reviewer.md`](../../.chorus/reviews/REV-T-0052-dev-reviewer.md)。

## 必修

当前 `manager.js` dedup 分支恢复 state，但没有调用 `record.view.rerender()`：

```text
DOM 仍 data-popover-state="minimized"
窗口仍 42px 折叠头栏
正文隐藏
resize handle 隐藏
```

违反 ADR-0031 §18.5 N4 与 §5.2“刷新正文”。

修复：

```text
1. transition 恢复后调用现有 rerender()
2. 点击路径保持 focusHead()
3. 补 DOM 级断言：
   minimized 标记消失
   正文可见
   resize handle 恢复
4. 旧测试只查 state，不够；新断言必须能在本 bug 上失败
5. manager 240/300、shell.css 1991、无新模块/CSS
```

## 边界

T-0052 / D-247 / D-250 未关闭。修复后 Lead 重跑门禁并派窄复审，再谈 L5/L6。
