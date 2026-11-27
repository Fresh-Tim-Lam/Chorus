# T-0065 常驻美工派发运行时阻塞

## 事实

```text
用户要求：
  顶部 UI 交给常驻美工 visual-designer，不拉新人

已按 D-263/D-264 操作：
  list_agents 确认 visual-designer 为常驻成员
  task create/show 确认 T-0065 与 write_scopes
  dispatch-log 写 lead-spawn
  send_message 唤醒 visual-designer

随后出现两个未登记 background subagent 失败：
  cefa9629-62f3-4d46-98ca-01bb323e453f
  e684b439-b426-4e0e-aacc-2f6e2b6606d9
  均无 closing message
  均不在常驻成员表
  均不在 dispatch-log 作为 owner/target
  目标写域无 diff
```

## 结论

```text
不是设计失败
不是产品代码失败
不是 T-0065 完成

是派发运行时阻塞：
  常驻 visual-designer 被唤醒后，后台执行失败且无结果
```

## 处理

```text
不再拉新 subagent（D-263）
不再重复唤醒同一失败路径
T-0065 保持 in_progress / blocked by runtime
等待用户或运行环境给出可用执行通道
```

## 边界

```text
D-265 外部点击语义不改
D-266 只重做小窗顶栏
截图：evidence/AGENT-UI-ANNOTATIONS-001/screenshots/popover-header-2026-11-27.png
```
