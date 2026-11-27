# D-259 / D-260：前端按批注修正 accordion

> **用户指令**：叫前端看我批注。
> **决策**：[`../../todo/decisions.md`](../../todo/decisions.md) D-259、D-260。

## 原批注

```text
ann-mwz04iy0:
  不需要单独一栏装起来，保持一致就行
  指向 #agent-tools-region-2

ann-mwz04rtv:
  我说了用角标
  指向 span.agent-tool-badge，文本“2 项”
```

## 前端必读现状

```text
accordion.js:
  .agent-tool-region 包含展开细项
  badge markup = <span class="agent-tool-badge">${count} 项</span>

shell.css:
  .agent-tool-region {
    margin: 6px 0 8px;
    padding: 6px 0 0 12px;
    border-left: 2px solid var(--color-border);
  }
  .agent-tool-badge {
    margin-left / padding / border-radius pill
    font-size --fs-2xs
  }
```

## 修正

```text
D-259:
  删除 region 的 border-left / padding-left / 独立 margin 视觉
  展开项与顶层按钮同一层级
  语义容器只服务 aria-controls / hidden / focus

D-260:
  badge 改右上角数字角标
  可见文本只是数字，例如 2
  aria-label 保留“组名，2 项”
  删除“2 项”文本胶囊
```

## 边界

L13 革命式替换，不做兼容 shim。冻结预算：
agent-tools-ui.js 147/182，shell.css 1988/1989，tools/ 子目录模块 ≤300。
