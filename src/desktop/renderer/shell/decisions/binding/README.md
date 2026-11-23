# src/desktop/renderer/shell/decisions/binding/ — 证据重绑前端桥

## 职责

提供证据文件写入通知 hook（`notifyEvidenceFileChanged`）与主进程重绑事件订阅（`onEvidenceRebound`），让 DecisionPage / 拍板侧栏在证据绑定更新后刷新。

## 边界

不做文件写入、不直接访问 daemon 存储、不把“事件已发”写成“团队已执行”。当前 FilePage 只读，本目录只暴露未来 editor 保存后可调用的接口，不伪造不存在的文件编辑。

## 依赖

`window.chorus.onEvidenceRebound`（preload 白名单）与 `window.CustomEvent`；不依赖具体决策页实现。

## 设计取舍

把桥接单独放子目录，避免 `shell/decisions` 直接源码数超过 G3 硬上限；事件语义只表达“绑定状态变化”，团队执行仍由任务/运行时另行消费。

## 约束

- 只转发 payload，不修改 payload；
- 订阅必须返回 unsubscribe；
- 单文件 ≤300 行；
- 不写 `.chorus/decisions.jsonl`、不写 docs/AGENTS/正式 evidence。

## 文件

- `evidence-rebind-bridge.js`：文件变更事件与重绑事件订阅。
