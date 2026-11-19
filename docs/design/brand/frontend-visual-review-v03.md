# 前端视觉资产复审 v0.3（task-67）：M1–M5 修正 diff

> **用途**：对 visual-designer 的 v0.3 修正（新增 `decisions/card-states-v2.svg` 与 `preview/card-states-2x-v2.png`、README 升 v0.3、`_tools/gen_boards.py` 支持 `--v2`；共 94 文件）做独立复审；只核对 task-66 的 M1–M5 + O1/O2，并重跑机器校验；给出 verdict、是否可作 UI-6 依据、图标/插画/卡板三类集成边界。
> **目标读者**：Lead、visual-designer、dev-implementer、design-lead。
> **关联文档**：[`frontend-visual-review.md`](frontend-visual-review.md)（task-66 v0.2 request-changes）、[`frontend-visual-handoff.md`](frontend-visual-handoff.md)（v0.2 清单/§4/§6）、[`frontend-system.md`](frontend-system.md)（§3 token、§7 Decisions）、[`frontend-inventory.md`](frontend-inventory.md)、[`../brand/README.md`](README.md)、[`../../../AGENTS.md`](../../../AGENTS.md)（评审/L6）。
> **状态**：**v0.3 复审，verdict = approve（附一项非阻塞文字订正 C1，不改资产）**，2026-11-19；评审人 design-lead；**本评审未改任何资产/src、未 commit**。

```yaml
reviewer: "design-lead"
task: "task-67"
verdict: approve
checklist:
  acceptance: pass   # M1–M5 均已修；C1（README 两处 72→78）为非阻塞文字订正
  evidence: pass     # 94 文件、v0.2 关键哈希未变、v2 内容/机器校验可复核
  scope: pass        # 仅 artifacts/brand/ui/**；v0.2 保留；未改 src/CSS/JS/依赖；未 commit
  gate: pass         # 78 图标 SVG（36+42）+ manifest 36/42 + v2 XML/颜色/文案 + 预览尺寸重跑通过
  regression: pass   # 关键 v0.2 资产哈希与 task-66 快照一致；图标/光学版未重写（manifest/图标 sheet 未变 + mtime）；v2 为新增，不覆盖旧资产
reasons:
  - "M1 已修：v2 主 CTA 文本 #10201D 位于 #E4572E 实底上（选择 a、可用·批准）；批准/拒绝/请求修改为描边；无琥珀主 CTA"
  - "M2 已修：v2 板头/图例与 README §5 明确品牌色近似、运行时 rejected/error=--color-danger #E06C75、dev 不得硬编码板色；#E06C75 仅出现在文字标注中，0 个元素以其为 fill/stroke"
  - "M3 已修：v2 与 README §3 均为写入 resolution.note，无 history 字段/文案"
  - "M4 已修：README §7 面板折叠=opacity/translate 160ms，不做 height/width 动画"
  - "M5 已修：README §9 增机器校验摘要、§10.2 校验记录、§10.3 v0.2 哈希对照；仅 C1 计数笔误（72→78）需收口时订正"
  - "O1 维持现状可接受（resolved 多右上小点；如需再区分可下轮出 -v2 图标）；O2 同形复用已有说明、可接受；O4 external-link 按 Lead 通用 3 不交付、已说明"
  - "C1 非阻塞：README §9/§10.2 写「72 图标 SVG（36+42）」，实际 78；请在 task-61 收口时改 README（不改资产、不算 v0.4）"
evidence_refs:
  - "artifacts/brand/ui/README.md"
  - "artifacts/brand/ui/decisions/card-states-v2.svg"
  - "artifacts/brand/ui/preview/card-states-2x-v2.png"
  - "artifacts/brand/ui/manifest/icons.json"
  - "artifacts/brand/ui/decisions/card-states.svg"
  - "artifacts/brand/ui/preview/card-states-2x.png"
```

## 0. 结论（TL;DR）

**approve**：v0.3 已定点修完 M1–M5，**v0.2 资产未被覆盖**，v2 决策卡参考板可作 **UI-6 视觉依据**；图标/插画沿用 v0.2，可立即给 dev 集成。仅有一项**非阻塞文字订正**：README §9/§10.2 的「72 图标 SVG（36+42）」应为 **78**（36+42=78），请在 task-61 收口时顺手改 README，不需要 v0.4、不需要改资产。

- **M1**：v2 主 CTA（`选择 a`、`可用·批准`）为**朱砂 `#E4572E` 实底 + 深松墨 `#10201D` 文字**；`批准`/`拒绝`/`请求修改`为描边；无琥珀主 CTA。
- **M2**：v2 板头与 README §5 明确「品牌色近似；运行时 rejected/error 用 `--color-danger #E06C75`；朱砂仅主行动/不可逆/阻塞；dev 不得硬编码板色」；`#E06C75` 只出现在文字标注中，**0 个 SVG 元素以其作为 fill/stroke**（不违反 handoff §1「#E06C75 不进美术资产」）。
- **M3**：v2 与 README §3 均改为写入 `resolution.note`，无 history 概念。
- **M4**：README §7 已改为 opacity/translate 160ms、不做 height/width 动画。
- **M5**：README §9 增机器校验摘要，§10.2 有校验记录，§10.3 有 v0.2 哈希对照；除 C1 计数笔误外可复核。
- **O1**：维持 v0.2 现状（status-resolved 比 approved 多右上小点；16px 接近但可辨）；作为可选改进未做，**不阻塞**。
- **O2**：`action-request-changes` 与 `status-changes` 同形已说明为同概念有意复用（配文字/上下文），**可接受**。
- **O4**：`external-link` 按 Lead「通用 3」不交付，README §11 已说明，**不阻塞**。

## 1. 复审范围与方法（独立核验）

- **范围**：v0.2 → v0.3 diff：新增 `decisions/card-states-v2.svg`、`preview/card-states-2x-v2.png`；README 升 v0.3；`_tools/gen_boards.py` 支持 `--v2`；共 94 文件。**只复审 M1–M5 + O1/O2，不扩范围。**
- **方法**：
  1. 重算 v0.2 关键文件 sha256，与 task-66 评审快照对照（README 除外，本次应更新）；
  2. v2 SVG XML 解析、viewBox、颜色元素扫描（fill/stroke）、文本抽取（状态/动作/notes/说明）；
  3. 图标：78 个 SVG（36 主 + 42 光学）XML/禁用标签/currentColor/外部引用/`#E06C75` 检查；manifest 36 项主源 elements 与文件逐项比对、42 光学变体逐项比对；
  4. v2 主 CTA 的文本 fill 与所在 rect fill 配对核验（`选择 a` / `可用·批准`）；
  5. 预览尺寸/目视（`card-states-2x-v2.png`）；README §5/§7/§9/§10 逐项对照 system/handoff；
  6. 文件数、mtime 辅助确认 v0.2 资产未被重写。
- **未做**：真实 Electron 渲染、L6 用户点检、生成脚本重跑（重跑会写资产，不在只读评审范围）。

## 2. v0.2 保留核验（未被覆盖）

| 文件 | task-66 快照 sha256 | 当前 | 结论 |
|---|---|---|---|
| `manifest/icons.json` | `e2cf1703…16cb2a` | 相同 | 未改 |
| `decisions/card-states.svg` | `9e545a5b…9184b9` | 相同 | 未改（保留，不再作为 UI-6 依据） |
| `preview/card-states-2x.png` | `afe10c7d…602202` | 相同 | 未改（保留） |
| `preview/icons-sheet.png` | `47438aa6…f1ac3d` | 相同 | 未改 |
| `preview/illustrations.png` | `0626ba57…b2c4607` | 相同 | 未改 |
| `illustrations/empty-decisions.svg` | `b5a3bc19…3c94cd3` | 相同 | 未改 |
| `illustrations/empty-history.svg` | `91e21529…11cbc2d5` | 相同 | 未改 |
| `illustrations/error.svg` | `87087c69…86286364` | 相同 | 未改 |

- 图标 36 + 光学 42 的 mtime 均为 v0.3 生成之前（14:03），v2/README 为 14:12/14:13；`manifest`、`icons-sheet` 哈希不变，无重写迹象。
- `_tools/gen_boards.py` 有改动（新增 `--v2` 支持，sha256 `a278e2ba…664bff`），属生成工具、非前端资产；README §12 已说明。
- 结论：**v0.2 资产全保留，未被覆盖**；README 按计划升级 v0.3。

## 3. M1–M5 逐项复验

| ID | 复验内容 | 结果 |
|---|---|---|
| **M1** | v2 主 CTA 颜色 | ✅ `选择 a`：文本 `#10201D` 落在 rect `#E4572E` 上；`可用·批准`：文本 `#10201D` 落在 rect `#E4572E` 上；`批准`=米白描边次级、`拒绝`/`请求修改`=灰绿描边；琥珀只用于待处理/阻塞/需修改/busy/焦点，无琥珀主 CTA。v0.2 的琥珀主按钮未被 v2 继承 |
| **M2** | danger 语义与图例 | ✅ v2 板头新增两行说明（M1/M2），图例末尾明确「运行时 danger 色 = `--color-danger #E06C75`；主行动=朱砂实底+深松墨文字」；README §5 五条颜色语义齐全（品牌色近似/运行时 danger/朱砂限用/dev 不得硬编码/拒绝按钮灰绿占位）。**`#E06C75` 仅出现在文字字符串中；fill/stroke 元素计数为 0**，不违反 handoff「#E06C75 不进美术资产」 |
| **M3** | history → `resolution.note` | ✅ v2 备注标签为「备注 *（request_changes 必填；写入 `resolution.note`）」；README §3 映射为「备注记录在 `resolution.note`」；v2 全文无「写入 history」；v0.2 板保留旧文案但已明确不再作为 UI-6 依据 |
| **M4** | 面板折叠动效 | ✅ README §7「面板折叠/展开」行改为「160ms ease-out；只做 opacity/translate；不做 height/width 动画；侧栏宽度过渡 ≤160ms 不得引起抖动/重排」；与 system §3.3/handoff §3.4 一致 |
| **M5** | 校验证据 | ✅ README §9 改为「自查 + 证据」两列，§10.2 有文件数/XML/禁用内容/manifest/插画/v2/预览尺寸/v0.2 未覆盖的机器校验记录，§10.3 有 v0.2 快照哈希对照；**唯一笔误 C1**：§9/§10.2 写「72 图标 SVG（36+42）」，实际 78（不影响资产结论，需文字订正） |

## 4. 可选 O1/O2 与 O4 处置

- **O1（status-resolved vs status-approved 16px）**：维持现状可接受——resolved 比 approved 多右上小点，16px 预览可辨但接近；README §11 已写明「若复审要求可出 `-v2` 图标」。本次**不要求** v0.4 图标；若后续实机 16px 仍混，可另开 P1。
- **O2（action-request-changes 与 status-changes 同形）**：README §2.2 已说明同概念有意复用、动作/状态均伴随文字与上下文；**可接受**。
- **O4（external-link 未交付）**：Lead v0.2「通用 3」未含，README §11 已说明；**不阻塞**。

## 5. 机器校验（v0.3 重跑）

| 检查 | 结果 |
|---|---|
| 文件数 | **94**：36 主图标 + 42 光学版 + 3 插画 + 2 卡板（v0.2/v0.3）+ 4 预览 + manifest + README + 5 `_tools` |
| 图标 | 78 个 SVG（36+42）XML 解析通过；root `fill="none" stroke="currentColor"`；无 `<text>/<image>/<filter>/<style>/<linearGradient>/<radialGradient>/<foreignObject>/<pattern>`、无 `href`/`url(`/`data:`；无 `#E06C75`；24 网格/1.5，光学 16/20 独立 viewBox/描边 |
| manifest | `chorus-ui-icons/v1` 36 项；名称与 `icons/*.svg` 完全一致；主源 elements 与文件内元素逐项一致；42 光学文件与 `optical` 变体一一对应、逐项一致 |
| v2 卡板 | XML 通过；viewBox 1240×936；含 9 状态（pending、blocking、resolved×4、expired、cancelled、error）、4 用户动作（approve/reject/choose/request_changes）、无用户 cancel、无 history 文案、备注=`resolution.note`；M1/M2 说明与图例在板内 |
| 颜色 | 图标/插画颜色 ⊆ brief 品牌色；v2 卡板色值 ⊆ 品牌色（`#E06C75` 仅为文字标注，不是元素颜色）；插画无红叉/红色 |
| 预览 | `icons-sheet 1260×1488`、`card-states-2x 2480×1872`、`card-states-2x-v2 2480×1872`、`illustrations 660×300`；v2 目视通过（主 CTA 朱砂、拒绝灰绿描边、危险说明在板头） |
| v0.2 未覆盖 | 见 §2；关键哈希一致、mtime 无重写 |

## 6. 三类资产集成边界（给 dev / UI-6）

1. **图标（P0-A，可直接集成）**：沿用 v0.2 的 36 主图标 + 42 光学版；dev 从 `manifest/icons.json` 生成 `ui/icons.js`（内联 elements、不 fetch `artifacts/`）；`action-*` 只有 4 个（approve/reject/choose/request-changes），状态 10 个已含 `resolved/approved/rejected/chosen/changes/expired/cancelled`；**不得**新增/修改图标；缺图回退占位 + console.warn。可先用于 UI-1..UI-4。
2. **插画（P0-B，可直接集成）**：沿用 v0.2 的 3 张（empty-decisions / empty-history / error），viewBox 160、96/160 两档；dev 内联到空/错误态块（`aria-hidden` + 文案），不得把插画当唯一信息；颜色固定品牌色。可先用于 UI-2/UI-6 空态。
3. **决策卡参考板（P0-C，可作 UI-6 依据；仅参考，不嵌入）**：只以 **`decisions/card-states-v2.svg` + `preview/card-states-2x-v2.png`** 为依据；**不得嵌入运行时**，不得照抄板色/文案为 token；UI-6 实现以 `frontend-system.md` §3/§7 与 task-59 `/api/decisions` 为准：
   - 主行动 = 朱砂实底 + 深松墨文字；琥珀只作信息/焦点/状态强调；
   - rejected/error 运行时用 `--color-danger #E06C75`；朱砂仅主行动/不可逆/阻塞；
   - 状态用 `status` + `resolution.action`，备注写 `resolution.note`，无 history、无用户 cancel；
   - 不可逆=`risk.reversible===false`；expired/cancelled 只读。
   v0.2 的 `card-states.svg` / `card-states-2x.png` 保留但**不再作为 UI-6 依据**。
4. **P0-D 布局 chrome/动效**：沿用 v0.2/README §6/§7 的值；面板折叠按 M4 的 opacity/translate，不做 height/width 动画；resizer/手柄/键盘行为以 `frontend-system.md` §6 为准。

## 7. 非阻塞文字订正（收口时处理，不构成 v0.4）

- **C1（必做文字订正）**：README §9 第 2 行与 §10.2「图标 XML」写「72 图标 SVG（36+42）」，应为 **78**（36+42=78）。请在 **task-61 收口时改 README**；不需改资产/manifest，不构成 v0.4。
- **C2（记录更新）**：README §10.1 的 v0.3 行当前为「待复审」；收口时填入本复审 verdict/日期（approve, 2026-11-19，指向 `docs/design/brand/frontend-visual-review-v03.md`）。
- **C3（可选精确性）**：README §10.3「v0.2→v0.3 仅新增…并更新 README」可补一句「`_tools/gen_boards.py` 新增 `--v2` 支持」；不影响资产结论。

## 8. 结论与后续

- **verdict = approve**：v0.3 可收口；v2 决策卡参考板可作 **UI-6 视觉依据**；图标/插画可立即集成（三类边界见 §6）。
- **task-61 收口条件**：visual-designer 在完成 task-61 前完成 C1（README 两处 72→78）+ C2（§10.1 填 verdict/日期）；无需 v0.4、无需改资产。若 Lead 认为文字订正可与完成同轮提交，则本复审已满足 approve。
- 本复审不替代 Lead 验收与用户 L6（真实窗口视觉点检）；UI-6 实机需按 system §7.8 再验。
- 后续若实机 16px 下 `status-resolved`/`approved` 仍难辨（O1），另开 P1 任务出 `-v2` 图标，不在本轮扩范围。

## 9. 证据（sha256）

| 文件 | v0.3 sha256 |
|---|---|
| `artifacts/brand/ui/README.md` | `aea2aaf3247be8a7f78f28ba426438a4ad5c46d047d74eb037a1df8bf115d0c7` |
| `artifacts/brand/ui/decisions/card-states-v2.svg` | `c4bce6f255b81875b83b3c5df57a757d761e8f89b299dd26a19b347ef32aa2cf` |
| `artifacts/brand/ui/preview/card-states-2x-v2.png` | `f64c38e113ba1140c807a7f850b7fcd54cc7bc566e89caaef19e28fbb7610cb3` |
| `artifacts/brand/ui/_tools/gen_boards.py` | `a278e2ba15f44856f3492942bddd13ab5fa6cf72764d50b291c67ae505664bff` |
| `artifacts/brand/ui/manifest/icons.json` | `e2cf1703c668a90f0e9bd7a8b250abb57f9cb2b409080131a567af7b5216cb2a`（v0.2 未变） |
| `artifacts/brand/ui/decisions/card-states.svg` | `9e545a5bb529e3000706ae0a88748efa0d68f9bf34df8f775e1185f8bb9184b9`（v0.2 未变） |
| `artifacts/brand/ui/preview/card-states-2x.png` | `afe10c7dff2b8f52f03f96f54431d0385b5457dd583a20094c810ddd8d602202`（v0.2 未变） |
| `artifacts/brand/ui/preview/icons-sheet.png` | `47438aa643282454a62a3add9f9543adaa74b4c24cacf35505dbb0c92df1ac3d`（v0.2 未变） |
| `artifacts/brand/ui/preview/illustrations.png` | `0626ba57b63fb1266c02eba94aeb22e09c2b10490a620f6fb1adc68e2b6c4607`（v0.2 未变） |

**限制**：未在真实 Electron 渲染/高对比/缩放下逐图标点检；未做 L6 用户视觉确认；未重跑生成脚本（会写资产，超出只读评审）。
