# D-247 / D-248：多窗口上限与工具详情来源

> **用途**：记录用户新一轮批注与追问结果。
> **决策**：[`../../todo/decisions.md`](../../todo/decisions.md) D-247、D-248。

## 用户批注

```text
悬浮小窗显示上限调高到 10
```

追问确认：

```text
上限 10 = 最多同时显示 10 个小窗
详情信息 = 从 team/tools.json 声明字段补
```

另有批注：

```text
ann-mwyolarh：Tools 区“改成双栏列表”
ann-mwyon10h：显示信息不够详细，补充工具作用以及 agent 怎么使用
```

## D-247 多窗口

当前架构是：

```text
单例 portal
单 state
单 windowNode
```

不能把上限常量从 1 改成 10。必须设计多窗口管理器：

```text
稳定窗口 id
独立 lifecycle / geometry / state
统一 z 顺序
焦点策略
满 10 策略
不得静默关闭已固定窗口
```

## D-248 详情字段

来源限定为 `team/tools.json` 的声明字段：

```text
description / capability / usage 或等价字段
缺失显示 未记录
不编造 runtime 使用事实
不把 agent-bindings 当本轮来源
```

schema 变更属 R1，Lead 亲跑门禁。

## 边界

本轮只登记与派设计；产品代码由 dev-implementer 实现。按钮组视觉仍属 D-246 美工任务。
