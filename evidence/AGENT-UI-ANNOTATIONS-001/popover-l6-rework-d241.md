# D-241：悬浮窗 L6 再次失败后的重做

> **用途**：记录用户对 D-239 当前实现的二次否决。
> **用户原话**：没让你完全照抄 Covenant 的样式；Covenant 的连线不用搬过来；拖拽卡顿。
> **决策**：[`../../todo/decisions.md`](../../todo/decisions.md) D-241。

## 结论

T-0040/T-0041 不是通过基线。

```text
1. Covenant 只作参考，不是逐项照抄
2. Covenant 连线 / 引导线不要
3. 拖拽卡顿必须修
4. 先改 ADR-0030，再实现
```

## 已知卡顿来源

当前 controller 在 `pointermove` 中同步：

```text
dragPosition()
place()
guide SVG 更新
```

引导线本身是用户明确不要的负担；删除连线后，拖拽应改为 rAF 合帧 + transform/直接定位，避免每次 pointermove 重渲染无关 DOM。

## 边界

这不是局部调色或参数调整；按 L13 革命式替换不合格视觉与交互。Lead 不直接写产品代码。
