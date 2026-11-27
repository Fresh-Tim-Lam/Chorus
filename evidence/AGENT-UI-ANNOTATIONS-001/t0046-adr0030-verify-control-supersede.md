# T-0046 — ADR-0030 §17（核验控件删除的文档口径同步）写入证据

> schema: chorus/evidence-note/v1
> task: T-0046（design-only / 文档同步；**不是**任务关闭、D-239 关闭、评审通过、验收 L0–L6 或实现授权）
> decision: [`../../todo/decisions.md`](../../todo/decisions.md) D-245（用户拍板 2026-11-27）
> basis: [`verify-control-removal-d245.md`](verify-control-removal-d245.md)（用户否定与剩余同步任务）；[`t0045-popover-hover-persistence.md`](t0045-popover-hover-persistence.md) §2（T-0045 shipped fact）；T-0045 实现提交 `64c91eb2b2c0a613d01528e5b4ccc5e31d0b29a3`
> date: 2026-11-27
> status: docs-sync-written-self-checked-not-implemented-no-gates-run-not-accepted
> 读者：Lead、design-lead、dev-reviewer、dev-implementer、用户（L6 点检）、todo-curator
> 关联：[`../../docs/design/0030-popover-covenant-style.md`](../../docs/design/0030-popover-covenant-style.md) §17；[`verify-control-removal-d245.md`](verify-control-removal-d245.md)；[`t0045-popover-hover-persistence.md`](t0045-popover-hover-persistence.md)

## 1. D-245 是什么（本证据要解释的决定）

用户对悬浮窗头栏的「核验」按钮批注「这玩意干嘛用的」，拍板**删除**。该按钮在 shipped 实现里只是一个本地 `aria-pressed` 视觉 toggle，**不具真实验证语义**；继续保留会误导用户。因此口径是**删除**，不是改名、不是迁移、不是隐藏。

D-245 的落地分两步：

1. **T-0045（开发侧，已完成）**：`markup.js` 删按钮节点、`controller.js` 删 action 分支（仅余 pin / minimize）、`state.js` 删 `verified` 标志与 `verify` reducer 分支、`shell.css` 删只服务该按钮的 `.cvn-btn.is-on`（1992 → 1991，净 −1）、单测改为负向断言、旧证据 t0040/t0041/t0044 的现行措辞更正并指向 T-0045 证据。
2. **T-0046（本轮，文档侧）**：`verify-control-removal-d245.md` §「剩余同步任务」指出 ADR-0030 仍写「保留核验/复制」，必须在 ADR 内追加**显式 SUPERSEDE**，不能只靠 dispatch-log / task acceptance 留痕。本证据记录这一步。

## 2. 只读核对的 shipped fact（锚点）

| 事实 | 锚点 |
|---|---|
| 用户原话与删除拍板、禁止改名 | `evidence/AGENT-UI-ANNOTATIONS-001/verify-control-removal-d245.md:4-10,26-28`；`todo/decisions.md:239` |
| T-0045 五处删除（markup / action / state / CSS / tests+证据） | `t0045-popover-hover-persistence.md:26`；实现提交 `64c91eb2b2c0a613d01528e5b4ccc5e31d0b29a3` |
| `src/desktop/renderer/shell/content/popover/` 已无 `verify` / `核验` 残留 | 本轮 `grep -r 'verify\|核验' src/desktop/renderer/shell/content/popover` → 0 命中（只读） |
| 单测只留负向断言 | `tests/unit/t0045-popover-hover-persistence.test.ts:291-300`（`not.toMatch(/verify\|核验\|verified/)`、无-op `transition(...,'verify')`） |
| ADR 历史冲突点仍在（待本轮覆盖） | ADR §2.4 第 58 行 `.verify-top-btn`、§6 第 132 行头栏草图、§11 第 212 行 Q6、§14.4 第 315 行 Q6；另 §15.6/§15.7、§16.6/§16.7 的 Q6 默认态 |
| 坐标更正：D-245 所称「§2.2」实际是 §2.4 | ADR §2.2（第 31–43 行）为窗口外壳，不含核验；`.verify-top-btn` 在 §2.4 控件表第 58 行 |

结论：shipped UI 与 ADR 现行口径冲突，必须按既有「历史保留 + 覆盖标记」体例在 ADR 内收敛，且不得把旧口径当作仍可借用。

## 3. 本轮写入（仅两处）

1. `docs/design/0030-popover-covenant-style.md`：**追加 §17**，§1–§16 共 570 行逐字保留、无删除、无行内改写；新增内容全部位于原文末尾之后。§17 含：
   - §17.0 坐标更正（D-245 所称「§2.2」实为 §2.4 第 58 行）+ shipped fact + 禁止重命名 / 迁移 / shim；
   - §17.1 SUPERSEDE 索引 **S9–S14**（承接 §15 的 S1–S5、§16 的 S6–S8）与「明确不覆盖」清单；
   - §17.2 S9 / S10：§2.4 控件表「复制 / 核验」行只保留复制、核验整项删除；§6 头栏草图改为 `抓手 → 钉住 → ●色点 → 标题(省略) → 复制 → 关闭`，只删核验、不重排其余、不碰 D-246 最小化按钮重设计；
   - §17.3 S11–S14：Q6 收敛为 **RESOLVED by D-245 / T-0045**（复制保留、核验删除、连线仍去掉），覆盖 §11 Q6、§14.4 Q6 及摘要、§15.6/§15.7 与 §16.6/§16.7 的 Q6 默认态；Q1/Q3/Q4/Q5 仍默认待 L6、Q2 OPEN、Q7 RESOLVED by D-240、Q8/Q9/Q10/Q11 不变；
   - §17.4 `Decision:` / `Why:`（L10）。
2. 本证据文件（新建，append-only）：`evidence/AGENT-UI-ANNOTATIONS-001/t0046-adr0030-verify-control-supersede.md`。

## 4. 未改（边界自查）

- 未改产品代码：`src/**` 零改动；popover 目录、`shell.css`、`tokens.css` 仅作**只读引用**（grep）。
- 未改 CSS / 测试：`shell.css`、`tests/**` 零改动；本轮 design-only，无实现可跑门禁。
- 未改决策 / 任务状态 / 索引：`todo/decisions.md`、`.chorus/tasks/board.jsonl`、`team/dispatch-log.jsonl`、任何 index / AOCI 文件零改动。
- 未改既有证据：`evidence/AGENT-UI-ANNOTATIONS-001/` 下其他文件（含 `verify-control-removal-d245.md`、`t0045-popover-hover-persistence.md`、`t0043-adr0030-q8-chorus-native-tokens.md`）零改动；证据目录 README 未改。
- 未关闭 D-245 对应的 ADR 同步之外的任何任务：T-0045 / T-0046 / D-239 均未关闭；未认定 T-0040 / T-0041 / T-0044 为通过基线。
- 未做 L5 / L6：真实 DSH 会话与用户点检仍由 Lead / 用户执行，Agent 不代替；D-239 未关闭前 T-0035 L6 仍记失败。

## 5. 复核方法

```text
git show --stat HEAD                                   # 应只含 ADR 与本证据两个文件
git diff HEAD^ --numstat -- docs/design/0030-popover-covenant-style.md   # 仅增、0 删
grep -n "^## 17\|SUPERSEDE\|RESOLVED by D-245" docs/design/0030-popover-covenant-style.md
grep -rn "verify\|核验" src/desktop/renderer/shell/content/popover       # 0 命中
git status --short -- docs/design/0030-popover-covenant-style.md evidence/AGENT-UI-ANNOTATIONS-001/t0046-adr0030-verify-control-supersede.md
```

## 6. 未决 / 开放问题

- Q6 已由 D-245 / T-0045 收敛为 RESOLVED，但 ADR §17 只做文档口径同步；**不触发** D-239 关闭、不认定 L5 / L6 通过。
- D-246（按钮组视觉重设计，含最小化按钮「—」）属独立美术任务，本轮未触碰其字形或布局。
- ADR §17 已明确「核验不得改名 / 迁移 / 以 shim 保留」；若后续出现任何恢复核验语义的提案，须另立决策并按 L13 显式 supersede，不得在本 ADR 内回滚。
