# L5 拖拽性能预注册（D-243）

> **用途**：固定 Q9 的 L5 性能参考环境，避免用错误帧源证明“流畅”。
> **决策**：[`../../todo/decisions.md`](../../todo/decisions.md) D-243。

## 参考环境

```text
平台：当前用户 Windows 桌面
宿主：Chorus Electron 真实窗口
记录项：Electron 版本、DPR、窗口尺寸、显示器刷新率（如可得）
范围：仅同环境比较；不跨设备 / DPR / 浏览器比较
```

## 帧源

```text
使用 Chromium DevTools / compositor frame trace
不得用 controller 的 on-demand rAF 回调 p95 作为帧间隔来源
```

## 拖测口径

```text
时长：至少 2 秒
输入：真实用户拖拽，或 >=120 moves/s 的合成指针轨迹
若使用真实轨迹，记录实际 moves/s
```

## 指标

```text
p95 帧间隔 ≤16.7ms
>50ms long task = 0
连续丢帧 ≤2
窗口位置相对指针偏差 ≤1 帧
```

## 边界

这是 L5 性能口径，不是实现完成证明。轨迹、帧统计和环境字段必须在 L5 证据中记录。
