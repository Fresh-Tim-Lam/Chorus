# D-250：ADR-0031 多窗口设计返工项

> **用途**：记录 dev-reviewer 对多窗口设计的 request-changes。
> **评审**：[`../../.chorus/reviews/REV-T-0048-dev-reviewer.md`](../../.chorus/reviews/REV-T-0048-dev-reviewer.md)。
> **状态**：不可派实现，先修 ADR。

## 必修 M1–M6

```text
M1 forceNew / replaceId 的调用路径：
   明确 API-only 还是新增 UI 触发；L5 的显式替换步骤必须可执行

M2 ownerId 贯通：
   agent-tools-ui.js 的 open 需带 ownerId
   stop() 需 closeByOwner() 而不是 popover.hide()

M3 测试迁移：
   t0034 源正则、t0040/t0041/t0044/t0045 单例断言需显式重写并保留覆盖

M4 10 窗标题与 a11y：
   title+ordinal 可见
   id 不可硬编码 cvn-title，aria-labelledby 需逐窗唯一

M5 cascade 调用点：
   不能只把 %8 改 %10；controller 传 occupied.size≤3，
   调用点必须改为窗口序号/实例序，测试 1..10

M6 aria-live：
   单一 portal-level live node
   删除/不使用 per-window live span
```

## 行数风险

```text
controller 295/300，L12 棘 ratchet only-decrease
ADR 必须明确 ~250 行 per-window DOM/gesture/focus 逻辑落到哪些新模块
新模块每个 ≤300，职责单一
测试每个 ≤400
shell.css 不增长
```

## 边界

设计返工先做；实现任务在复审通过后派。T-0047 美工按钮组为另一条独立线。
