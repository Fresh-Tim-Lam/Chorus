# D-258：accordion 实现前阻塞

> **评审**：[`../../.chorus/reviews/REV-T-0057-dev-reviewer.md`](../../.chorus/reviews/REV-T-0057-dev-reviewer.md)。
> **状态**：T-0057 设计本身可实现，但 B3–B5 必须在实现派发前写进 ADR。

## B3：旧测试正向锁定 retired 语义

```text
t0031 正向断言 agent-tools-columns / left / right / empty right column
t0031 断言 CSS grid / right:empty
t0051:63 断言 capability = tags.capability.join(' / ')
```

必须删除/重写，不允许“新增 accordion 测试，同时保留旧测试”。

## B4：组级能力派生落点

`toolDetailMarkup(tool)` 只有单个 tool，无法按 parent id 精确解析 group.name。

可选：

```text
在 popover.open 边界预计算 derived capability display value
或安全传入 registry/byId 查找上下文
```

禁止：

```text
前缀截取冒充派生
未解析时回退 tags.capability
伪造 group name
```

未解析必须是“未记录”。

## B5：预算与 focus

```text
冻结预算：
  agent-tools-ui.js 182/300
  shell.css 1989/1995
测试当前 pin 300/1995，不足以证明 L12

accordion state / aria / badge / focus 必须明确模块归属
full-innerHTML setHostInner 会丢 focus，冲突 R31 focus retention
需 surgical update 或 focus restore
```

## B6：验收边界

```text
L5 当前 CDP blocked，Lead 无法执行真机脚本
L6 用户点检未做
```

不是源码实现前置，但不允许写成通过。
