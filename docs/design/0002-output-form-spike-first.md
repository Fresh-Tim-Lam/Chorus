# ADR-0002：产出形态——先做能力 spike（D），自用优先

> **状态**：采纳（accepted，2026-11-16）；最终形态（A/B/C）待 spike 证据决定。
> **日期**：2026-11-16
> **决策者**：用户（选择 D）+ Lead（记录与拆解）
> **关联**：[`../design/0003-capability-spike.md`](0003-capability-spike.md)（spike 方案）、[`../reference/architecture.md`](../reference/architecture.md)（架构草案）、[`../../todo/decisions.md`](../../todo/decisions.md) D-006/D-011、[`../refs/README.md`](../refs/README.md)（DSH 源码参考）

## 背景

Chorus 要做「多 Agent 协作 harness」，但产出形态未定：

- **A**：全新 DSH 插件 / bundle；
- **B**：魔改 DSH 源码 → 全新 IDE；
- **C**：新 IDE 外壳 + DSH 引擎（不魔改源码）。

用户判断「A 可能行不通」，并要求先做能力验证（D）。官方 DSH 源码已拉取到 `.refs/dsh`（commit `39163dd`，2026-11-13）供查阅。项目目标先自用，后续再评估产品化。

DSH 官方架构文档称：DSH 是 all-plugin Cordis harness，agent loop、session log、tool registry 都可由插件替换；插件可加工具、注入上下文、监听 `agent/*` 事件、注册 UI slot、扩展 `SessionEventMap`。但 UI 插件明确「不得替换 app root / 追加第二个应用」，这可能是 A 的真实边界。

## 决策

1. **先执行 D：能力 spike**，用最小成本验证 must-have 能力在插件形态下是否成立；
2. **目标先自用**；不为产品化提前支付 fork 成本；
3. **判定规则**：
   - spike 全部 must-have 通过 → 采用 A（插件），核心库仍保持宿主无关；
   - 关键控制点（主循环/注入/调度/团队替换/UI 工作台）缺失 → 优先 C（SDK/headless 新壳），B（fork）仅当 C 也无法满足时才考虑；
4. **单向门**：进入 B 必须用户确认 + 回滚方案 + 维护成本评估（不变量 L5）。

## 后果

**正面**

- 避免在 fork 上过早投入；用证据而非假设决定形态；
- spike 产出的能力清单可直接指导插件实现或 C 的接口设计；
- 保持「先自用」目标，交付压力小。

**负面 / 代价**

- 形态未定期间，`src/runtime/` 只能定义接口，不能写死宿主假设；
- spike 本身需要专门时间与一个可丢弃的 DSH profile；
- 若最终选 C/B，部分 spike 代码会废弃（可接受，成本已封顶）。

## 替代方案

- 直接选 A：用户判断可能行不通，风险是做到一半发现硬缺口；
- 直接选 B：fork 成本与合并负担最高，在没有证据前属于过度投入；
- 直接选 C：比 A 成本高，且可能 A 已足够。

## 开放问题

- must-have 能力清单是否完整（见 spike 文档 §2，待用户确认/补充）；
- spike 用哪个 DSH profile 与是否可安装测试插件；
- 自用场景是否需要自定义工作台 UI（决定 A 与 C 的分界）。

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-16 | 初稿并采纳（spike-first） |
