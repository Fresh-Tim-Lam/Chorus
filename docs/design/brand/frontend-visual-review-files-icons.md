# P0-E Files 图标评审（task-73）：8 个 Explorer/Viewer 图标

> **用途**：对 visual-designer 的 task-72 增量（P0-E Files 8 图标：`folder` / `folder-open` / `file` / `file-markdown` / `file-code` / `file-binary` / `chevron-right` / `chevron-down`；44 主源 + 58 光学版；manifest/README/preview 更新）做独立评审，决定 dev 能否用 manifest 替换 Files 占位图标。
> **目标读者**：Lead、visual-designer、dev-implementer、design-lead。
> **关联文档**：[`frontend-files.md`](frontend-files.md)（Files 设计 §3/§6）、[`frontend-visual-handoff.md`](frontend-visual-handoff.md)（§3.6 P0-E）、[`frontend-visual-review-v03.md`](frontend-visual-review-v03.md)（v0.3 基线）、[`frontend-inventory.md`](frontend-inventory.md)（DTF-08 图标映射）、[`../../../AGENTS.md`](../../../AGENTS.md)（评审/L6）。
> **状态**：**v0.4 P0-E 复审，verdict = approve（附两项非阻塞文档订正 C1/C2，不改资产）**，2026-11-19；评审人 design-lead；**本评审未改资产/src、未 commit**。

```yaml
reviewer: "design-lead"
task: "task-73"
verdict: approve
checklist:
  acceptance: pass   # 8 图标风格/语义/16px 可辨；manifest 44 项一致；旧 36 内容/顺序未变
  evidence: pass     # 44+58 SVG、manifest 逐项、旧 36 与 v0.3 icons.js 快照、两张 preview 均可复核
  scope: pass        # 仅 artifacts/brand/ui/** 增量；旧 36 未改内容；未改 src/依赖；未 commit
  gate: pass         # XML/禁用标签/currentColor/圆头/外链/manifest/光学变体重跑通过
  regression: pass   # 旧 36 主源+42 光学版与 v0.3 快照逐项一致；新 8 仅追加在 manifest 末尾
reasons:
  - "8 图标均 24 网格/1.5 stroke/圆头/currentColor/无文字·滤镜·位图·外部引用；16 光学版 1.3、20 版 1.4，与旧图标同族"
  - "manifest 44 项：旧 36 名称/顺序/元素与 v0.3 ui/icons.js 快照逐项一致；8 个 files 项追加末尾；44 主源 + 58 光学与磁盘完全一致"
  - "旧 36 未变：主源/光学版逐元素等于 v0.3 snapshot；虽然 mtime 被生成器刷新，内容无变化"
  - "preview：files-explorer-icons 940×700 的 16px 实机放大清晰；icons-sheet 1260×1798 含 P0-E 组；folder/folder-open/file* 与 chevron 可辨"
  - "README §2.2/§8 的 P0-E 清单与集成步骤正确；chevron 明确为展开/折叠视觉指示、不单独 tab stop（与 frontend-files §3.3 一致）"
  - "C1 非阻塞：README §0/§1/§10.2 仍有「36/42」旧计数，应为 44/58；C2：§10.1 v0.4 行仍「待评审」，收口时填 approve/日期/评审文件。均为 README 文字，不改资产、不构成 v0.4"
evidence_refs:
  - "artifacts/brand/ui/preview/files-explorer-icons.png"
  - "artifacts/brand/ui/preview/icons-sheet.png"
  - "artifacts/brand/ui/manifest/icons.json"
  - "artifacts/brand/ui/README.md"
  - "src/desktop/renderer/ui/icons.js"
```

## 0. 结论（TL;DR）

**approve**：8 个 P0-E 图标质量、风格、16px 可辨性通过；manifest 44 项与磁盘一致；旧 36 主源/光学版内容与顺序未变。**dev 可以直接从 manifest 重新生成 `ui/icons.js`，补上 8 个 Files 图标并替换占位；旧 36 项保持原样，不改任何旧图标文件。**

仅有 **README 文档计数/评审记录** 两项非阻塞订正（C1/C2）：README §0/§1/§10.2 仍写「36 图标 / 36 清单 / 36 项 manifest / 42 光学版」，与 v0.4 实际的 **44 主源 + 58 光学版** 不一致；请 visual-designer 在收口 task-72 时改为 44/58，并填 §10.1 的 v0.4 verdict。**不需 v0.4 增量、不需重画图标。**

## 1. 评审对象与方法

- **对象**：`artifacts/brand/ui/**` 的 task-72 增量：8 个主图标、16 个新光学版（8×16/20），manifest 从 36→44、光学版 42→58；README v0.4；`preview/files-explorer-icons.png`、`preview/icons-sheet.png`。
- **方法**（不采信 README 自述）：
  1. 44 主源 + 58 光学版 XML 解析、root/viewBox/stroke-width/linecap/linejoin、`currentColor`、禁用标签/外部引用扫描；
  2. manifest 44 项与磁盘逐项比对：旧 36 项名称/顺序、主源 elements；新增 8 项名称/顺序/sizes/optical；58 光学文件一一对应；
  3. **旧 36 内容核验**：以 dev 已生成、仍为 36 键的 `src/desktop/renderer/ui/icons.js` 作为 v0.3 快照，逐项比对旧 36 主源/光学版的 `elements` 与当前文件/manifest；同时核对旧 36 在 manifest 中顺序未变；
  4. 两张 preview 目视与尺寸核验；16px 放大行逐枚检查；
  5. README v0.4 §0/§2.2/§8 与 `frontend-files.md` §3.3/§6、handoff §3.6 对照。
- **未做**：真实 Electron 渲染、L6 用户点检、`ui/icons.js` 实际重生成（属于 dev 集成动作，不在只读评审范围）。

## 2. 通过项

### 2.1 8 个图标与风格

| 图标 | 主源 | 光学 | 16px 目视 | 语义/理由 |
|---|---|---|---|---|
| `folder` | 345 B / 24 网格 | 16 (1.3) / 20 (1.4) | 清晰 | 关闭目录；圆角折线同族 |
| `folder-open` | 435 B | 16/20 | 清晰 | 打开目录；与 folder 轮廓/圆角一致 |
| `file` | 415 B | 16/20 | 清晰 | 通用文件/未知类型 |
| `file-markdown` | 670 B | 16/20 | 可辨 | 页面 + M/箭头母题；与文件族同底形 |
| `file-code` | 654 B | 16/20 | 清晰 | 页面 + `</>`；代码/配置 |
| `file-binary` | 701 B | 16/20 | 可辨 | 页面 + 二进制标记；与 file 同底形 |
| `chevron-right` | 308 B | 16/20 | 清晰 | 折叠箭头；与 `layout-collapse` 同风格但单 chevron |
| `chevron-down` | 308 B | 16/20 | 清晰 | 展开箭头；与 right 成对 |

- 共同规范：24×24 viewBox、1.5 stroke、`fill="none"`、`stroke="currentColor"`、圆头端点/连接、无 `<text>/<image>/<filter>/<style>/<gradient>`、无 `href`/`url(`/`data:`；16/20 为独立光学文件（非缩放）。
- 旧 36 图标同族（线宽/圆角/留白/母题）；新增组没有引入新色/新风格/位图。
- **16px 实机放大**（`files-explorer-icons.png` 底部行）逐枚可辨：folder/folder-open 轮廓不同；file/file-markdown/file-code/file-binary 靠内部母题区分，且树行始终有文字标签，不依赖图标单独承载语义；chevron 方向清楚。
- `chevron` 语义符合 `frontend-files.md` §3.3：**不是独立 tab stop**，只做展开/折叠视觉指示；README §0 的 v0.4 说明与 §3.6 handoff 一致。

### 2.2 manifest 44 项与磁盘

| 检查 | 结果 |
|---|---|
| 主源数量 | 44（旧 36 + 新 8） |
| 光学版数量 | 58（旧 42 + 新 16） |
| manifest schema | `chorus-ui-icons/v1`；grid 24、strokeWidth 1.5 |
| 旧 36 顺序 | manifest 前 36 名称与 `ui/icons.js` 36 键顺序完全一致 |
| 旧 36 内容 | 主源/光学版 elements 与 v0.3 `ui/icons.js` 快照**逐项一致**；当前旧图标文件与 manifest 逐项一致 |
| 新 8 顺序 | 追加在 manifest 末尾，顺序 `folder`→`folder-open`→`file`→`file-markdown`→`file-code`→`file-binary`→`chevron-right`→`chevron-down` |
| 新 8 sizes | 24/20/16；optical `16/20` 独立 elements，viewBox 16/20、stroke 1.3/1.4，均与磁盘一致 |
| 覆盖 | 44 文件名集合 / 58 光学文件名集合与 manifest 完全对应，无缺失/多余 |

- **旧 36 未覆盖的严格核验**：旧图标文件的 mtime 被生成器刷新（15:25），但逐元素比对显示主源/光学版内容与 v0.3 snapshot 完全一致；manifest 旧 36 项也未改序/未改元素。因此内容上没有覆盖；README 的“旧 36 未覆盖”成立（仅 mtime 变化，不是内容回归）。
- 新 8 项 manifest 的 `sizes` 包含 24/20/16；handoff §3.6 原要求 16/20（+24 可选），实际提供 24/20/16，属于超出要求但不是问题。

### 2.3 预览

| 文件 | 尺寸 | 结果 |
|---|---|---|
| `preview/files-explorer-icons.png` | 940×700 | 48/24/20/16 四档 + 16px 实机放大；8 枚全部可辨；folder/open、file 族、chevrons 差异清楚 |
| `preview/icons-sheet.png` | 1260×1798 | 含 P0-A 36 + P0-E 8 组；新增组与旧组同风格；无渲染事故 |

- `files-explorer-icons.png` 标题/说明与 16px 放大行清楚；`icons-sheet.png` 的 P0-E 区块位置、标签、尺寸档位正确。

### 2.4 README v0.4（重点章节）

- **§2.2 清单**：44 = P0-A 36 + P0-E 8，文件树组（8）语义/尺寸正确；无 `file-image`/`search`（P1，已在 §2.2/§11 说明）。
- **§8 集成步骤**：step 5 明确 manifest 新增 8 项、dev 按 name 替换 Files 占位、旧 36 不变；与 §2.3 manifest 说明一致。
- **§0/§1**：存在 stale 计数（见 C1），但不影响 §2.2/§8 的集成指令。
- **§10.1**：v0.4 行仍「待评审」（见 C2，收口时回填）；§10.2 v0.3 机器记录里的 manifest 行仍写 36/42（C1）。

## 3. 非阻塞订正（收口前做，不改资产）

- **C1（README 文字，建议收口前改）**：v0.4 实际 **44 主源 + 58 光学版**，但 README 仍有旧计数：
  - §0 一句话「36 个 24 网格线性图标（含 16/20 光学版）」→ 改为 44；
  - §1 目录注释「36 图标清单」「36 个 24×24 主源」→ 44；
  - §10.2「manifest 一致性 … 36 项 … 42 个光学文件」→ 44/58（该节标题可改为 v0.3/v0.4，或新增 v0.4 机器记录行）。
  这是文字一致性问题，不改变 manifest/图标，**不需要 `-v2` 资产**。
- **C2（README §10.1 回填）**：v0.4 行「待评审」→ 填 **approve / 2026-11-19**，指向 `docs/design/brand/frontend-visual-review-files-icons.md`；可顺带把 §10.3 加一行 v0.4 的 manifest/preview 哈希（可选）。
- **O1（可选 P1，不阻塞）**：`file-markdown` 16px 的「M↓」母题与“下载”有轻微歧义；树行有文字标签与 `.md` 上下文，当前可接受。若后续实机觉得混淆，可另开 P1 调整（`-v2` 图标），不在本批要求。

## 4. dev 集成边界（approve 后）

1. **替换范围**：从 `manifest/icons.json` 重新生成 `src/desktop/renderer/ui/icons.js`，新增 8 个 name；**只更新/补这 8 个占位**；旧 36 的 key/order/elements 不得改。当前 `ui/icons.js` 仍为 36 键（sha256 `7442bfeb…322d20`），重生成后应有 44 键，前 36 键与原顺序一致。
2. **使用位置**（见 `frontend-files.md` §3/§6、inventory DTF-08）：
   - 目录折叠/展开 → `folder` / `folder-open`；
   - 文件类型 → `file-markdown` / `file-code` / `file-binary` / `file`（未知/其他）；
   - 目录展开/折叠指示 → `chevron-right` / `chevron-down`；chevron **不单独 tab stop**，不改变树 `role=treeitem`/键盘行为。
3. **尺寸**：树行 16px 用 optical 16；目录/file 图标避免 24 直接缩放到 16；chevron 16/20；不新增 token/颜色；`currentColor` 由树行/焦点态继承。
4. **不改**：旧 36 资产、manifest 旧 36 项、README/预览旧内容；不 fetch `artifacts/`；不复制 v0.4 README 的 stale 计数到代码。
5. **回退**：若某 icon 名在 manifest 缺失，`getIcon` 返回 null → 现有占位/`console.warn`；不要手写 path。

## 5. 证据（sha256）

| 文件 | sha256 |
|---|---|
| `artifacts/brand/ui/README.md` | `bc095fafdcb9f2003d7554a931439e4394a3f2deae336ffdd42bac8e85765e7b` |
| `artifacts/brand/ui/manifest/icons.json` | `dfed62d8980cc81bf4ec83f9618126cfe7ab0e7c33dc31029deb49bea1e2af44` |
| `artifacts/brand/ui/preview/files-explorer-icons.png` | `0b5ccb2029e51e6b63107aa74823a56b925de8d5b46828b0cc2a509b1fa353c1` |
| `artifacts/brand/ui/preview/icons-sheet.png` | `ed343b97cd4398832d76b690deeb2ddce98f6564d415ff2be86331e4df7e72af` |
| `src/desktop/renderer/ui/icons.js`（v0.3 36-key 快照） | `7442bfebdbf580220e005bdb92dde6e7c6a22f46291b4bc852185e52ba322d20` |
| `artifacts/brand/ui/icons/folder.svg` | `7e662b5df496d17515873de64af2a6a099efbe472609e5b66a6d2bbc63321440` |
| `artifacts/brand/ui/icons/folder-open.svg` | `b9f5443ccda5c86219a79d46a97cc43920aff7dd5fcd2d477733401d73c5b23b` |
| `artifacts/brand/ui/icons/file.svg` | `8bd728b6e2d2c700721bf5e51531873428e0743eb788ef2df55a1af9e71f7dff` |
| `artifacts/brand/ui/icons/file-markdown.svg` | `a658f63777f43f34b473ae5d8a81ae867bb9d1df897963c968f6f9fc8eb9ab90` |
| `artifacts/brand/ui/icons/file-code.svg` | `154c5befa167df5bcdc351d6be4bd269b204844b816d8b682c2953a64d7c040b` |
| `artifacts/brand/ui/icons/file-binary.svg` | `9d53a073f4d48d72163af8f355e2a2890db445129c6768aa019271e78fdf6b72` |
| `artifacts/brand/ui/icons/chevron-right.svg` | `5e9f4c5a312be143f2a111f1db78f0b18ff090a000f28b4ddecc772d40c9b3de` |
| `artifacts/brand/ui/icons/chevron-down.svg` | `8a1d9472186497fabd4ede54fe82e2f51da87ba7c42a8d2d42de18044e112891` |

**机器校验摘要**：44 主源 + 58 光学版 XML 通过；全部 `currentColor`/无禁用标签/无外链；旧 36 主源+光学版与 v0.3 `ui/icons.js` 快照逐项一致；新 8 与 manifest 44 项/58 光学逐项一致；preview 尺寸 940×700 / 1260×1798。

## 6. 限制与后续

- 本评审未在真实 Electron 树行/16px 下逐项截图确认（visual 已有放大预览），未做 L6 用户点检；dev 集成后需在 Files 模式验收 16px 树行与 chevron 状态。
- C1/C2 完成后 task-72 可收口；无需 v0.4 资产增量。若后续实机发现 `file-markdown` 16px 歧义（O1），另开 P1 小任务。
