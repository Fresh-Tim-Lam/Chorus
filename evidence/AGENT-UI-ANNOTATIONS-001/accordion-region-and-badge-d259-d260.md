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

## T-0062 实现记录（前端 implementer）

```text
D-260 角标：
  accordion.js:57 组按钮 badge 可见文本由 `${count} 项` 改为 `${count}`；
  aria-label="${name}，${count} 项" 原样保留完整可读名称与数量；
  badge 仍 aria-hidden="true"，不改变可及树播报。
  shell.css:949 .agent-tool-badge 从文本胶囊改为右上角数字角标：
    position:absolute; top:-6px; right:-6px; min-width:16px; height:16px;
    padding:0 4px; border-radius:var(--radius-pill); line-height:16px; text-align:center;
    删除 margin-left:6px 文本胶囊布局，无兼容 shim。
  shell.css:950 .agent-tool-item 增加 position:relative 作为角标定位上下文。

D-259 区域：
  shell.css:949 .agent-tool-region 由 `margin:6px 0 8px; padding:6px 0 0 12px;
    border-left:2px solid` 改为 `margin:0; padding:0; border:0`；
  无边框、无背景、无缩进、无独立 margin；展开细项与顶层按钮同一左对齐/同一按钮节奏；
  语义容器（id / role=group / aria-label / hidden / data-tool-region）保留，
  仅服务 aria-controls / hidden / focus 管理。
```

## 保留不变量

```text
accordion 状态 / aria-expanded / aria-controls / 折叠区焦点归还 / 组能力派生未改；
vector 按钮、Q11 视觉、10-window manager、rAF drag 未触碰；
agent-tools-ui.js 未修改（冻结 147/182）；toggleGroup 仍为局部 DOM 更新，无 innerHTML。
```

## 测试与预算

```text
tests/unit/t0031-agent-tools-ui.test.ts：
  D-260：新增 badge 可见文本仅数值断言 + 可见 badge 不含“项”断言；aria-label 完整计数断言保留；
  D-259：新增 .agent-tool-region 无 border/background/indentation/独立 margin 断言，
         新增 .agent-tool-badge 为 position:absolute 角标、无 margin-left 胶囊断言。
冻结预算实测：agent-tools-ui.js 147/182；shell.css 1988/1989；
  accordion.js 99/300；t0031 test 396/400。
```

## 验证（验收 L0–L4，实现者亲跑）

```text
pnpm test      : 161 files / 1164 tests passed
pnpm typecheck : passed（无错误）
pnpm build     : passed
pnpm check     : passed（version/layout/granularity/src-layout/nav/role 全 OK；
                  25 条 G3/G6/G7 为存量已登记 WARN，非本次引入）
```

## 边界

```text
未标记 T-0062 / D-259 / D-260 完成；验收 L5（CDP）与 L6（用户点检）由 Lead / 用户执行。
只写 tools/、shell.css、tests/unit、本 evidence 目录；提交信息带 Decision:/Why:。
```
