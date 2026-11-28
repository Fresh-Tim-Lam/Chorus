# D-267：T-0065 改派常驻 design-lead

## 用户授权

```text
明确允许改派给常驻 design-lead（仍是现有成员，不是新人）
```

## 背景

```text
T-0065 原 owner：visual-designer
失败路径：cefa9629 / e684b439 两次未登记后台执行失败
结果：无 closing message、无目标写域改动
```

## 处理

```text
Chorus task CLI 无 reassign/release
新建 T-0066 承接 T-0065 的：
  acceptance
  write_scopes
  screenshot
  D-266 范围

T-0065 保留 in_progress + runtime block 证据
不重复唤醒 visual-designer
不拉新 subagent
```

## 新 owner

```text
design-lead（常驻成员）
```

## 范围不变

```text
D-265：外部点击语义不改，只有 pinned 不被外部点击关闭
D-266：只重做小窗顶栏
```

截图：

```text
evidence/AGENT-UI-ANNOTATIONS-001/screenshots/popover-header-2026-11-27.png
```
