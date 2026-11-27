# D-265 / D-266：小窗外部点击语义与顶栏重做

> **用户原话**：小窗从未钉住到消失，触发条件是点击除了小窗内的任何地方；看我图谱，小窗的顶部的 ui 得重做样式，交给我们的美工（不是新人），这个批注点选不了，所以只能截图。

## 截图

```text
evidence/AGENT-UI-ANNOTATIONS-001/screenshots/popover-header-2026-11-27.png
```

截图中顶栏现状：

```text
橙色边框
点阵抓手
方框小图标
橙色身份点
task.create #9
复制 / 最小化 / 关闭
```

## D-265 外部点击

用户确认选择：

```text
只有钉住的小窗不被外部点击关闭
```

因此保持现行设计：

```text
isCloseable(state) only false when pinned
unpinned 点击外部关闭
```

这不是 bug，不派修复。

## D-266 顶部 UI 重做

范围：

```text
只重做小窗顶部
改：
  抓手
  身份色点 / 图标
  标题
  复制 / 最小化 / 关闭控件的视觉层级、间距、状态

不改：
  tools 列表
  正文详情
  多窗口管理器逻辑
  外部点击语义
```

执行：

```text
常驻 visual-designer 出设计稿 / 规范
design-lead 评审
评审通过后派 dev-implementer 实现
不用字符 glyph
不拉新 subagent
```

## 派发纪律

按 D-263/D-264：

```text
list_agents 已确认常驻 visual-designer
创建 task T-0065
dispatch-log 写 lead-spawn
send_message 唤醒常驻 visual-designer
```
