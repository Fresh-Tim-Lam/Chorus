# D-245：删除核验按钮

> **用途**：记录用户对“核验”按钮的否定与 ADR 同步要求。
> **用户原话**：这玩意干嘛用的。
> **用户拍板**：删除核验按钮。
> **决策**：[`../../todo/decisions.md`](../../todo/decisions.md) D-245。

## 事实

`核验` 按钮只是本地 aria-pressed 视觉 toggle，不做真实验证。继续保留会误导用户，因此删除，不改名。

T-0045 已删除：

```text
markup node
controller action
state.verified + reducer
.cvn-btn.is-on CSS
相关测试 / 证据声明
```

## 剩余同步任务

ADR-0030 的历史口径仍写“保留核验/复制”，必须追加显式 SUPERSEDE。不能只靠 dispatch-log / task acceptance 留痕。

坐标更正（T-0046）：`.verify-top-btn` 实际位于 ADR-0030 §2.4（控件表，行 58），不是 §2.2；§2.2 是窗口外壳。该坐标差异保留为历史，由 ADR §17.0 supersede，不回写旧正文。

## 边界

不重设计其他按钮。按钮视觉由美工团队另行设计。
