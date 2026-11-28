# D-268：T-0066 常驻 design-lead 唤醒运行时阻塞

## 事实

```text
用户明确授权 T-0065 改派常驻 design-lead
已按 D-263/D-264：
  list_agents 确认 design-lead 常驻
  task show 确认 T-0066、owner、write_scopes
  dispatch-log 写 lead-spawn
  send_message 唤醒 design-lead

随后未登记 background agent b74f403c 失败：
  无 closing message
  不在常驻成员表
  不在 dispatch-log
  T-0066 目标写域无 diff
```

## 结论

```text
不是设计失败
不是代码失败
不是 T-0066 完成

是常驻 design-lead 唤醒路径的运行时执行失败
```

## 处理

```text
不再重复唤醒
不再改派给其他成员（用户只授权 design-lead）
不拉临时 subagent
T-0066 保持 in_progress / blocked by runtime
```

## 影响范围

```text
D-265 外部点击语义不变
D-266 顶部 UI 范围不变
T-0065 保留原 visual-designer runtime block 审计
T-0066 为当前正式任务，等待可用执行环境
```
