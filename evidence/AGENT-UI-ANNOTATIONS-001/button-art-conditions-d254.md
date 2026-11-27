# D-254：按钮矢量实现的 C1–C5 前置条件

> **评审**：[`../../.chorus/reviews/REV-T-0047-design-lead.md`](../../.chorus/reviews/REV-T-0047-design-lead.md)。
> **裁决**：approve_with_conditions；Q12 有条件签核，C1–C5 未满足则签核失效。

## C1 tracked authority

```text
artifacts/* 被 gitignore
磁盘 SVG 不能当运行时权威

实现必须：
  把精确 SVG element strings 写入 tracked src module
  （extend ui/icons.js 或 content/popover icon factory）
  并带 §18.3 anchor + source SHA-256
或：
  把 8 个 SVG + manifest force-add 入库

禁止运行时读取 artifacts 路径
```

## C2 aria

```text
保持现有稳定 aria-label：钉住 / 关闭 等
§18.3 的长名称只是描述，不强制改名
```

## C3 close hover

```text
18% danger tint 太强（约 3.55:1）
实现 10%
ADR §18.4 补组合对比度行
更强 tint 需要 Lead R1
```

## C4 16px optical variants

```text
L6 前必须有 7 个 16px 独立光学版
copy@16 复用 tracked 版本
resize 用小 viewBox 专门绘制
grip 原生 6×16 不缩放
```

## C5 CSS 清理

```text
命中 >=32x32
resize 命中 24px
删除 .cvn-grip font-size
删除 .cvn-pin.is-on::after
删除 rotate(-30deg)
删除 opacity:.6
forced-colors / reduced-motion 扩到按钮
```

## 边界

设计概念通过，但当前 markup 仍是字符 glyph。C1–C5 写入 ADR 并复审后才能派实现。
