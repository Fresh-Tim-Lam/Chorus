# D-255 / D-256：tools UI 二次返工

> **用途**：记录用户新批注对 tools 展示与详情的否决。
> **决策**：[`../../todo/decisions.md`](../../todo/decisions.md) D-255、D-256。

## 批注

```text
ann-mwyvoiyy：
  能力类别组是 evidence 不是 “evidence.read”

ann-mwyvth1g：
  不要双栏的设计了，改成点击组或者 tool 按钮，
  组按钮可以角标显示该组绑定数量，
  点击之后可以把其内部的显示在这个容器，
  点击别的组按钮/再次点击这个 tool 组按钮就收起
```

## D-255 能力类别

```text
toolDetailMarkup 的“能力类别”字段显示组级 ID
primitive / evidence / decision / task
不显示 evidence.read / evidence.append 等细项 ID
```

细项仍可在工具自身 id / description 中表达，不改 registry 粒度语义。

## D-256 accordion

```text
删除 agent-tools-columns / left / right 双栏语义
单一容器内：
  顶层组按钮
  顶层独立 tool 按钮
  组按钮角标 = 已绑定细项数

点击组：
  展开内部 tool 到同容器
点击另一个组：
  收起旧组，展开新组
再次点击同组：
  收起

点击 tool 仍打开浮窗详情
保留 D-244 / D-247 浮窗约束
```

## 边界

这是 L13 革命式替换，不做左右栏兼容层。Lead 不直接写产品代码。
