# D-246：悬浮窗按钮组交给美工团队

> **用途**：记录用户对我用字符替代按钮的否定。
> **用户原话**：不要用字符替代，我们有美工团队，做好这几个按钮。
> **决策**：[`../../todo/decisions.md`](../../todo/decisions.md) D-246。

## 结论

```text
不用 X / — / ▢ / ⋮ 等字符临时替代
不由 dev-implementer 顺手改 glyph
由 visual-designer / 美工团队设计整个按钮组
```

范围：

```text
pin / unpin
minimize / restore
close
resize grip
工具详情其余控件
```

## 边界

T-0045 只修 hover bug 与删除核验按钮。按钮视觉另立设计与实现任务。设计必须经 design-lead 评审，L5/L6 再点检。
