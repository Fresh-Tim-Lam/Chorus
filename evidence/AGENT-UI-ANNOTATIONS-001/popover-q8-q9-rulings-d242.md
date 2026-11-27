# D-242：Q8/Q9 归属拍板

> **用途**：解除 ADR-0030 §15 的 Q8/Q9 实现前歧义。
> **决策**：[`../../todo/decisions.md`](../../todo/decisions.md) D-242。

## 裁决

```text
Q8 Chorus-native 令牌 / 几何：
  visual-designer 提案
  design-lead 评审
  必要时 Lead 守 R1
  dev-implementer 不得自行发明新 token / 几何数值

Q9 L5 性能参考环境：
  Lead 在验收 L5 前固定设备 / Electron / DPR / 帧统计口径并预注册
  无基线不跨环境比较

Q10 拖拽主观手感：
  用户 L6 判定
  Agent 只能提供 trace / 帧统计
```

## 边界

D-242 只定归属，不创作具体数值。具体 Chorus-native token 需由设计角色在后续任务中定稿。
