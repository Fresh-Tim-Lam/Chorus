# D-261 / D-262：前端 DOM 与颜色返工

> **用户指令**：跟前端团队说，点击组后插入的 tool 是插入到按钮容器里面，重新排列，而不是换行；组按钮和 tool 按钮颜色得有区分。

## 当前错误

```text
accordion.js:58
  <div id="agent-tools-region-N" class="agent-tool-region">
    ... tool buttons ...
  </div>

shell.css:948
  .agent-tool-buttons { margin: 8px 0 0; }

块级 div 导致展开细项换行/单独成块。
D-259 只移除了边框视觉，未改变 DOM 结构。
```

## D-261 修正

```text
展开细项 button 直接插入 .agent-tool-buttons
与组按钮、顶层 tool 按钮一起重新排列
删除 agent-tool-region 块级包装

可访问性：
  aria-controls / hidden / focus 管理改为直接按钮集合方案
  或等价的无视觉包装可访问方案
不得因此新增可见分隔 / 缩进 / 新行
```

## D-262 颜色

```text
组按钮与 tool 按钮视觉颜色必须可区分
背景 / 边框 / 文字色至少一项明显不同
使用现有 Chorus token
新 token 需 Lead R1
```

## 约束

```text
L13 无 shim
保留 numeric corner badge / aria-label 完整计数
保留 accordion state / focus / capability derivation
保留 Q11 / vector buttons / 10-window / rAF

冻结预算：
  agent-tools-ui.js 147/182
  shell.css 1988/1989
  accordion.js 99/300
```
