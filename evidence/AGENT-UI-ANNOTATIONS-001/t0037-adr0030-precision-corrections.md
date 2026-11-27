# T-0037：ADR-0030 precision corrections — design-lead N1/N2/N3/N5 落地证据

> **用途**：记录 visual-designer 对 ADR-0030 的 **append-only** 更正：design-lead 评审 `.chorus/reviews/REV-T-0036-design-lead.md` 的 N1 / N2 / N3 / N5 四条非阻塞意见已落到 `docs/design/0030-popover-covenant-style.md` 新增 §13；原 §1–§12 逐字保留。
> **任务**：T-0037（mode=mechanical；派发见 `team/dispatch-log.jsonl` 的 `lead-spawn` T-0037 两行：先 N1/N2/N3、后 N1/N2/N3/N5）。
> **决策**：D-239（Covenant 风格可拖拽悬浮窗重做）；D-237（不做兼容、一律革命式，L13 的用户裁决依据）；D-236（程序级多窗基础设施 ⇒ N5 取 `.cvn-win` 变体）。
> **状态**：设计文档更正证据（created 2026-11-27）；**非验收证据**。L5 真实 GUI / L6 用户点检未做；不关闭 D-239 / T-0037，不改变 T-0036 任务状态，不替代评审或门禁。

## 1. 更正对照（评审 note → ADR §13 现行节）

| note | 被覆盖的历史点（原文仍在 §1–§12） | 覆盖标记 | 现行口径（§13） |
|---|---|---|---|
| N1 | §4 第 6 项「键盘回退（if feasible）」 | `SUPERSEDES` §4.6 限定语 | 键盘回退强制（mandatory）；16px/64px/`aria-live` 全部必做；§5.4 键盘等价同强制 |
| N2a | §6「回收桶（有删除项时才出现）」 | `SUPERSEDES` §6 回收桶行 | 只读已删除记录视图；无恢复/写回/撤销；与 §8「详情窗只读」一致 |
| N2b | §7.5 `aria-expanded`（折叠表单/整条边） | `SUPERSEDES` §7.5「整条边」从句 | 只用于本布局折叠区块；「整条边」是 Covenant 边批注控件，Chorus 布局无此对象，措辞删除 |
| N3 | §关联 决策列表缺 D-237 | `SUPERSEDES` §关联列表 | 补全 D-215/218/220/229/236/237/239；D-237 为 L13 革命式替换的用户裁决依据 |
| N5 | §2.2 的 2px 边框未钉变体 | `SUPERSEDES` §2.2 变体歧义 | 2px 钉在 `.cvn-win`（:123，头栏下边框 2px :126）；`#inspector`（:38）1px 不作基线，禁止混用 |

## 2. 只读来源核对

| 来源 | 锚点 | 核对事实 |
|---|---|---|
| `.chorus/reviews/REV-T-0036-design-lead.md` | `non_blocking_notes` N1 :21、N2 :22、N3 :23、N5 :25；正文 §4 :76–80 | verdict=approve、零 blocker；四条 note 为本轮更正依据 |
| `tool/covenant/viewer/covenant.html`（只读） | :38 / :123 / :126 | `#inspector` `border:1px solid var(--line)`；`.cvn-win` `border:2px solid var(--line)`；`.cvn-win .insp-head` `border-bottom-width:2px` |
| `todo/decisions.md` | :231 D-237 / :233 D-239 | D-237「我们不做兼容，一律革命式」；D-239 Covenant 视觉重做 + 拖拽移动 |
| `docs/design/0030-popover-covenant-style.md` | §1–§12 / 新增 §13 | §1–§12 逐字保留；§13 仅四处 `SUPERSEDES` 覆盖（C1/N1、C2/N2、C3/N3、C4/N5） |

核对方式：只读 `read`，未修改 `.chorus/reviews/*`、`tool/covenant/viewer/*.html` 或 `todo/decisions.md`。

## 3. 未改边界

未改：`src/**`、`tests/**`、`shell.css` 及任何产品代码/CSS、`todo/**`（含 decisions 与任务状态）、`.chorus/tasks/board.jsonl`、任何索引（含 `docs/design/README.md`、`evidence/README.md`）、既有证据文件、`tool/covenant/viewer/*.html`、`.chorus/reviews/*`。只写两处：`docs/design/0030-popover-covenant-style.md`（追加 §13）与本证据文件。N4（T-0036 由执行者自报 completed）与 N6（门禁复跑 / L5 真实 GUI / L6 用户点检）属 Lead 动作，本轮未触碰。两文件同批提交，提交信息带 `Decision:` / `Why:`（L10）；commit 以 `git log --grep T-0037` 为准。

## 4. 边界声明

本文是设计文档的 append-only 更正证据，**不是实现证据、不是评审 verdict、不是 L5/L6 通过证明**。任何「键盘回退可用」「回收桶只读」「边框已按 `.cvn-win` 实现」的结论必须由后续真实 GUI 截图/日志、实现与用户点检支撑；Agent 自报不算验收（验收 L5/L6、L2）。D-239 未关闭、T-0035 L6 仍记失败，T-0037 不因本证据而标记完成。
