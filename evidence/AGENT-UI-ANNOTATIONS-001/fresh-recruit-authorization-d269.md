# D-269：用户授权重新招募

## 用户原话

```text
不管了直接重新招募
```

## 授权范围

```text
仅用于小窗顶部 UI 设计任务
不扩展到实现 / 评审 / 文档任务
```

## 失败路径

```text
T-0065 visual-designer：
  cefa9629 / e684b439 运行时失败，无写域改动

T-0066 design-lead：
  b74f403c 运行时失败，无写域改动
```

## 新成员

```text
name: header-art-designer
description: 小窗顶部 UI 专项美术/设计执行者
domain: design
mode: standard
task: T-0067
```

## 写域

```text
docs/design/0030-popover-covenant-style.md
artifacts/brand/ui/popover-header
evidence/AGENT-UI-ANNOTATIONS-001/popover-header-redesign-reassign-d267.md
```

## 边界

```text
D-265 外部点击语义不改
D-266 只重做小窗顶栏
不拉临时 subagent；新成员是常驻 roster 成员
T-0065/T-0066 保留失败审计，不复用
```
