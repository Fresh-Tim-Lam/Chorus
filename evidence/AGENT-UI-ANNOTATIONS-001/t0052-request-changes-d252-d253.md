# T-0052 request-changes（D-252 / D-253）

> **用途**：汇总 T-0052 两类评审发现的两个必修 bug。
> **评审**：
> - [`../../.chorus/reviews/REV-T-0052-dev-reviewer.md`](../../.chorus/reviews/REV-T-0052-dev-reviewer.md) N1
> - [`../../.chorus/reviews/REV-T-0052-visual-designer.md`](../../.chorus/reviews/REV-T-0052-visual-designer.md) N1

## D-252：minimized dedup 未重渲染

```text
manager.js dedup 分支恢复 state，但没调用 record.view.rerender()
DOM 仍 data-popover-state="minimized"
窗口仍 42px 折叠头栏，正文隐藏
```

修：

```text
恢复 state 后 rerender()
点击路径保留 focusHead()
补 DOM 级断言：minimized 标记消失 / 正文可见 / resize handle 恢复
```

## D-253：背景窗控件点击导致 DOM 顺序与 activeId 不一致

```text
window-node.js rerender() remove + appendChild 把窗移到 DOM 末尾
但没有 registry.activate()
背景窗 pin/minimize 点击不先激活
DOM order != registry.order
activeId 不是视觉最上层
Esc / 外部点击打到错误窗口
```

修（二选一，但必须机器可验）：

```text
1. 会触发 rerender 的控件点击走统一 activate 路径
2. rerender 保持 DOM 槽位，不隐式置顶
```

补测试：

```text
DOM 末节点 == activeId
背景窗控件点击后 activeId 更新
Esc / 外部点击作用域正确
```

## 边界

T-0052 / D-247 / D-250 未关闭。修复后 Lead 重跑门禁、窄复审，再谈 L5/L6。

## T-0054 实现记录（dev-implementer）

> **状态**：D-252 / D-253 两块阻塞已修；T-0052 / D-247 / D-250 仍未标记 complete，验收 L5（Lead 真实会话 + D-243 四指标）与 L6（用户点检）仍欠。本节只是实现记录，不替代窄复审、Lead 门禁亲跑（不变量 L2）或任何任务状态变更。

### D-252 — dedup 恢复同时刷新 DOM

- `manager.js` dedup 分支：`transition(...,'minimize')` 之后新增 `existing.view?.rerender()`，再 `activate()`、且 `intent === 'click'` 时保留 `focusHead()`。状态恢复与视图恢复在同一分支完成。
- `rerender()` 按当前 `record.state` 重建 `.cvn-win`：`data-popover-state` 回到 `unpinned`、`aria-expanded="true"`、五字段正文节点存在且不再被 `[data-popover-state="minimized"] .cvn-body` 隐藏、`[data-testid="cvn-resize"]` 去掉 `hidden`。
- `t0052-window-manager.test.ts`：`FakeNode.innerHTML` 解析补 `data-popover-state` / `hidden`；dedup 用例从「只查 state」改成同时断言 minimized 标记消失、正文可见、resize handle 恢复，以及新 head 收到 focus 且 `document.activeElement` 指向新 head。

### D-253 — 选择「控件点击走 activate()」路线

- `manager.js` `onAction()` 的 pin/minimize 分支在 transition/rerender 之前调用 `activate(record.id)`。`interactions.js` 的 `isControl()` 使 `beginPointer()` 对按钮短路，背景窗控件点击本来不会激活；显式 activate 同时推进 `registry.order` / `activeId` 并 `raise()` DOM 节点，随后 `rerender()` 的 append 仍落在同一末位。
- 因此 `activate()` 仍是唯一的 DOM 顺序变更来源：`DOM order == registry.order`、末节点 == `activeId`；Esc / 外部点击通过 `closeActiveIfCloseable()` 命中正确窗口。未采用「rerender 保留槽位」的替代路线，未新增模块，未改 `window-node.js` / `interactions.js` / `shell.css`。
- 新增测试：① 三窗 + 背景 head pointerdown 后末节点 == `activeId` 且 DOM 顺序 == `ctrl.ids()`；② 背景窗 pin/minimize 点击后 `activeId` 更新、DOM 顺序与 registry 一致；③ 背景控件点击后 document outside-click 与 Esc 都关闭新 active 窗而非旧 active 窗。

### 非空洞性验证（让失败可见）

- 临时将 `manager.js` 还原为 HEAD 原状后跑 `vitest run tests/unit/t0052-window-manager.test.ts`：11 项中 3 项失败（D-252 DOM 断言、D-253 背景控件点击、Esc/outside-click 作用域），证明新断言确实覆盖这两个 bug；恢复修复后 11/11 通过。
- 说明：D-253 的首条「末节点 == activeId」在旧代码下也通过（beginPointer 路径本就 activate），它是不变量守卫，不是 D-253 的回归探针。

### 预算与门禁（本轮实测）

| 项 | 实测 | 上限 |
| --- | --- | --- |
| `manager.js` | 251 行 | 300 |
| `shell.css` | 1991 行（未改） | 1991 |
| `content/` 直接 `.js` | 10 | 10 |
| `t0052-window-manager.test.ts` | 396 行 | 400 |

- `pnpm test`：160 files / 1144 tests 全绿（较上轮 +3 项）。
- `pnpm typecheck` / `pnpm build`：退出 0。
- `pnpm check`：version / layout / granularity / src-layout / shared-navigation / role-contracts 全 OK；`src-layout` 仍为 25 debt WARN（G3:7 / G6:4 / G7:1，登记 12 项），与修复前一致，无新增 WARN、无 re-baseline。
- 本轮只改 `manager.js`、`t0052-window-manager.test.ts` 与本证据文件；未改 docs / todo / decisions / task board / 索引 / README / shell.css，未关闭任何任务或决策。门禁由实现者亲跑并贴输出；Lead 验收 L2 与 L5 / L6 仍由 Lead 组织。
