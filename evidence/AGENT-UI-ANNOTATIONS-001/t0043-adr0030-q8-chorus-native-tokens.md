# T-0043 — ADR-0030 §16（Q8 Chorus-native 浮层令牌/几何定稿）写入证据

> schema: chorus/evidence-note/v1
> task: T-0043（design-only；**不是**任务关闭、D-239 关闭、评审通过、验收 L0–L6 或实现授权）
> basis: `todo/decisions.md` D-242（Q8/Q9/Q10 归属拍板）；`evidence/AGENT-UI-ANNOTATIONS-001/popover-q8-q9-rulings-d242.md`；ADR-0030 §15.7 Q8（OPEN）；`.chorus/reviews/REV-T-0042-design-lead.md` N3
> date: 2026-11-27
> status: design-proposal-written-self-checked-not-implemented-not-reviewed-by-design-lead-gates-not-run-not-accepted
> 读者：Lead、design-lead、用户（L6 点检）、dev-implementer、dev-reviewer、todo-curator
> 关联：[`../../docs/design/0030-popover-covenant-style.md`](../../docs/design/0030-popover-covenant-style.md) §16；[`popover-q8-q9-rulings-d242.md`](popover-q8-q9-rulings-d242.md)；[`t0042-adr0030-chorus-adapted-rework.md`](t0042-adr0030-chorus-adapted-rework.md)（§15 历史原文与保留项）；[`popover-l6-rework-d241.md`](popover-l6-rework-d241.md)（D-241 否决留痕）

## 1. 只读核对的事实（锚点）

| 事实 | 锚点 |
|---|---|
| D-242：Q8 由 visual-designer 提案、design-lead 评审、必要时 Lead 守 R1；dev-implementer 不得自造 token/几何；Q9 由 Lead 在 L5 前固定参考环境；Q10 归 L6 | `todo/decisions.md:236`；`popover-q8-q9-rulings-d242.md:9-21,24-26` |
| §15.7 Q8 仅 OPEN、未给数值；§15.1 明令不得逐项照抄且「不造新数值」 | ADR §15.7（Q8 行）、§15.1「Chorus-native 要求」；`REV-T-0042-design-lead.md:77` N3 |
| Chorus 令牌唯一来源与具体值：`--color-bg-raised #1b2e2a`、`--color-border-strong rgba(...,.22)`、`--color-focus-ring #f2a93b`、`--shadow-2 0 8px 24px rgba(0,0,0,.35)`、`--panel-radius=--radius-xl 12px`、`--space-12 32px`、`--btn-height-md 32px`、`--dur-fast 120ms`、`--dur-base 160ms`、`--z-popover 100` | `src/desktop/renderer/ui/tokens.css:10,13,23,76,93,48,90,77-80,82` |
| shell 既有浮层先例：history-menu / history-detail / file-toc 用 `--color-bg-raised` + 1px `--color-border-strong` + `--radius-md` + `--shadow-2` | `src/desktop/renderer/shell/shell.css:1132,1138,1955` |
| 当前实现仍为 Covenant 字面值（360px / 38px / 10px / 2px / `0 14px 36px` / 12–15px / `#fff`），且仍有 guide CSS 与 `--cvn-guides z=49` | `shell.css:955-979`；`content/popover/README.md:9,30,33` |
| 品牌规范：语义用色、禁渐变/发光、不透明底校验、动效白名单、字号阶梯 | `docs/design/brand/frontend-system.md:69,84,89,98` |
| D-241 与 §15 的强约束：Covenant 参考源、去 guide、rAF 流畅拖拽、z=49 退役、T-0041 三修复语义保留 | `todo/decisions.md:235`；ADR §15.2/§15.3/§15.4；`REV-T-0042-design-lead.md:58-62` |

**路径更正（只记录，不改文件）**：派发文字写 `src/desktop/renderer/shell/ui/tokens.css`，仓库中实际唯一令牌文件是 `src/desktop/renderer/ui/tokens.css`（ADR §14.3 亦如此引用）；§16 统一使用实际路径。

结论：Q8 缺的不是「再参考一次 Covenant」，而是把 Chorus 已有令牌映射成可复现的窗口几何；数值必须来自令牌推导，且不得触碰 §15 已锁定的去 guide / rAF 拖拽口径。

## 2. 本轮写入（仅两处）

1. `docs/design/0030-popover-covenant-style.md`：**追加 §16**，§1–§15 共 442 行逐字保留、无删除、无行内改写；新增内容全部位于原文末尾之后。§16 含：
   - §16.0 SUPERSEDE S6/S7/S8（280×200 占位 → 具体值；Q8 OPEN → RESOLVED）与「明确不覆盖」清单（§15.2 去 guide、§15.3 rAF、§14.1/§14.2、§14.3 z map、§13.1、T-0041 语义、Q1/Q3–Q6/Q2/Q7/Q9/Q10）；
   - §16.1 令牌来源优先级 + 新令牌判定：**不新增全局令牌**；唯一本地变量 `--popover-identity` 值域限于三个既有语义令牌，提升为全局令牌须 Lead R1；
   - §16.2 角色 → Chorus 令牌映射表（不透明 `--color-bg-raised` 底、1px `--color-border-strong`、12px `--panel-radius`、`--shadow-2`、2px+2px `--color-focus-ring`、字号/间距/动效令牌、popover=50 而非 `--z-popover:100`）；
   - §16.3 几何定稿：默认宽 320px = `--space-12×10`、范围 288–448px、头栏 40px = `--btn-height-md + --space-4`、最小化 42px、正文 12/16/16px、圆角 12px、1px 边框、4px 身份条、`--shadow-2`、**缩放下限 288×160px**、上限视口-16px；
   - §16.4 逐窗身份三令牌轮换（danger 保留给严重度）、头栏纯色浅染需 design-lead 签核（Q11）、「一眼可辨 Chorus」判定；
   - §16.5 与 D-241 兼容：零 guide / z=49 退役、拖拽无 CSS transition、几何常量不得进入每帧布局读取；
   - §16.6 动效（120/160ms、仅 opacity/transform、reduced-motion 归零）+ design-lead / 验收 L5 / 验收 L6 三套清单；
   - §16.7 开放问题状态（Q8 RESOLVED by T-0043；Q9/Q10 不变；新增 Q11；Q1/Q3–Q6/Q2/Q7 维持）；§16.8 `Decision:` / `Why:`（L10）。
2. 本证据文件（新建，append-only）：`evidence/AGENT-UI-ANNOTATIONS-001/t0043-adr0030-q8-chorus-native-tokens.md`。

## 3. 未改（边界自查）

- 未改产品代码：`src/**` 零改动；`content/popover/`、`shell.css`、`tokens.css` 仅被**只读引用**；所有几何/颜色留给后续实现任务。
- 未改 CSS / 测试：`shell.css`、`tests/**` 零改动；未跑门禁（design-only，无实现可跑）。
- 未改决策 / 任务状态 / 索引：`todo/decisions.md`、`.chorus/tasks/board.jsonl`、`team/dispatch-log.jsonl`、任何 index/AOCI 文件零改动。
- 未改既有证据：`evidence/AGENT-UI-ANNOTATIONS-001/` 下其他文件（含 `popover-q8-q9-rulings-d242.md`、`t0042-adr0030-chorus-adapted-rework.md`）零改动；证据目录 README 未改。
- 未关闭 D-239 / T-0043；未认定 T-0040 / T-0041 为通过基线；L5 / L6 仍由 Lead / 用户执行；**本提案未经 design-lead 评审，不构成实现授权**。

## 4. 复核方法

```text
git show --stat HEAD                                   # 应只含 ADR 与本证据两个文件
git diff HEAD^ --numstat -- docs/design/0030-popover-covenant-style.md   # 仅增、0 删
grep -n "^## 16" docs/design/0030-popover-covenant-style.md
grep -n "SUPERSEDE\|RESOLVED by T-0043\|Q11" docs/design/0030-popover-covenant-style.md
git status --short -- docs/design/0030-popover-covenant-style.md evidence/AGENT-UI-ANNOTATIONS-001/t0043-adr0030-q8-chorus-native-tokens.md
```

## 5. 未决 / 开放问题

- Q8 已由 §16 定稿为 design proposal；实现前仍需 design-lead 评审、必要时 Lead 守 R1；dev-implementer 不得自造 token/几何。
- Q11（新）：头栏身份表现形式——纯色浅染（合品牌 §3.1⑤）vs 保留 T-0041 同色渐变（§15.4），待 design-lead 签核；两案均不得用 Covenant 数值或硬编码蓝。
- Q9（L5 参考环境/帧基线）、Q10（L6 拖拽手感）保持 OPEN；Q1/Q3–Q6 默认态待 L6；Q2 OPEN（跨进程持久化）；Q7 RESOLVED by D-240，唯 guides=49 退役。
- 门禁 L0/L1/`pnpm check`/L4 由 Lead 亲跑并贴输出；M4 评审不替代验收阶梯，Agent 不代替用户 L6 点检。
