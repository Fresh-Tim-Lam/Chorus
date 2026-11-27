# T-0040 request-changes（D-239）

> **用途**：汇总 T-0040 三类评审后必须修复的源码级问题。
> **状态**：request-changes；D-239 未关闭，T-0035 L6 仍失败。

## 必修项

1. **焦点行为**（design-lead N1）
   - 点击打开时 focus 进入 header handle
   - 关闭时 focus 返回触发元素
   - 证据不得写“焦点已实现”，除非有测试与实现

2. **窗口色头栏渐变**（visual-designer N1）
   - ADR §2.3 / Covenant `paintWin()` 要求 head gradient 与 border / dot / guides 同色
   - 当前 shell.css 硬编码 `rgba(37,99,235,.16)`，只注入 `--cvn-accent`
   - 必须改成使用窗口色，不得留硬编码蓝

3. **body 滚动误关**（visual-designer N2）
   - `window.addEventListener('scroll', onViewport, true)` 会捕获 `.cvn-body` 滚动
   - hover/unpinned/minimized 下 `isCloseable()` 可能为真，滚动详情内容会关闭窗口
   - 必须排除 `.cvn-body` 内部滚动

4. **证据诚实**
   - 移除“焦点/播报”过度声明
   - 不宣称多窗口色 / cascade / 400ms memo 已验证

## 边界

不改无关视觉。继续遵守 D-240：新模块在 `content/popover/`，shell.css ≤1995，z 映射固定。
