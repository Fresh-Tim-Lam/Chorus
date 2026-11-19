# 视觉交付清单：Decisions 决策卡与前端控件视觉（task-61）

> **用途**：给 visual-designer 的**可执行美术交付清单**——前端设计体系（控件/布局/Decisions）需要哪些视觉资产、命名/目录/格式/尺寸、状态覆盖与验收方式；同时划清「美术交付」与「前端实现」的边界，保证不冲突、不返工。
> **目标读者**：visual-designer（执行）、design-lead（评审）、dev-implementer（集成）、Lead（排期）。
> **关联文档**：[`frontend-system.md`](frontend-system.md)（体系/交互规范）、[`frontend-inventory.md`](frontend-inventory.md)（控件/布局清单）、[`brief.md`](brief.md)（品牌叙事/色板/禁止项）、[`final/01-refrain-c/README.md`](final/01-refrain-c/README.md)（图标 v1.4）、[`../../../src/desktop/renderer/README.md`](../../../src/desktop/renderer/README.md)（现状）。
> **状态**：P0 交付清单 v0.2（2026-11-19，**task-63 修正：对齐 task-59 已落地决策 API/状态**）；**task-68 追加 P0-E Files Explorer/Viewer 图标需求（v0.4 增量，见 §3.6）**；依赖 task-60 规范评审；**只交付到 `artifacts/brand/ui/**`，不改 `src/`、不写 CSS/HTML/JS、不引入依赖、不 commit。**

## 0. 一句话

用**现有品牌语言**（深松墨 `#10201D` / 暖米白 `#F6EDE1` / 朱砂 `#E4572E` / 琥珀 `#F2A93B`，加 brief 的湖水青/灰绿）为 **P0 控件体系 + Decisions 屏**补一套**线性图标、空态插画、决策卡状态视觉与布局 chrome**；全部交付矢量源 + 清单 + 说明，前端由 dev 集成，**不直接改 renderer**。

**task-63 修正（与 task-59 已落地实现对齐）**：Decisions 数据/API 已由 task-59 落地（`.chorus/decisions.jsonl`、`/api/decisions` create/list/get/resolve/cancel/wait；resolve 仅 user）。视觉交付按以下事实做：用户动作只有 **approve / reject / choose / request_changes**（`optionId`/`note` 随动作；`request_changes` 必须 note；无用户 cancel）；`status` 只有 **pending / resolved / expired / cancelled**，**approved/rejected/chosen/changes 是 `resolution.action` 的展示细分**；`expired/cancelled` 是**读取时/终态只读**，不画可用操作按钮；不可逆看 `risk.reversible === false`。**不设计第二套 decisions 存储/API，不画 UI 之外的决策流。**

## 1. 美术约束（先读，避免返工）

- **品牌**：沿用 01-refrain-c 的 C/断口/双点语言；图标系统与现有 `chorus-app.ico`、`chorus-mark-dark-256.png` 同一气质；**不新增风格/不换色/不做渐变/3D/发光**（brief §8 禁止项）。
- **色板**：只允许 `#10201D`、`#0A1714`、`#1B2E2A`、`#F6EDE1`、`#E4572E`、`#F2A93B`、`#46C2B0`、`#8FA39D`、`#F7F4EE`（brief §4.1）；状态扩展红 `#E06C75` 仅用于前端 token，**不进美术资产**。
- **暗色优先**：资产默认在深松墨底上评审；不在 SVG 内嵌背景/阴影/滤镜；需要「底」时用透明背景 + 前端容器。
- **线性图标规范**：24×24 网格、1.5px 描边、圆角端点/连接、`currentColor`、无文字、留白 ≥2px；16/20px 使用单独光学微调（不要直接缩放 24px 图）。
- **插画**：空/错误态用**扁平 2 色线面**（米白主体 + 至多一个强调色），96/160 两档；可用 C/声部/断口母题，不出现人物/机器人/AI 具象。
- **动效**：P0 只给「可用 CSS 实现」的建议（时长/缓动/允许的动画），不交付 JS/视频；遵循 reduced-motion。
- **不覆盖**：现有图标资产（`docs/design/brand/final/01-refrain-c/**`）、品牌板、评审记录不动；新资产放 `artifacts/brand/ui/`。

## 2. 交付目录与命名

```text
artifacts/brand/ui/
├─ README.md                     ← 交付说明：清单/尺寸/颜色/用法/验收记录
├─ manifest/
│  └─ icons.json                 ← 图标清单：name/category/viewBox/sizes/path 数据（供前端内联）
├─ icons/
│  ├─ nav-workspace.svg          ← 24 网格、currentColor、1.5 stroke
│  ├─ nav-decisions.svg
│  ├─ nav-tasks.svg
│  ├─ nav-team.svg
│  ├─ nav-command.svg
│  ├─ nav-timeline.svg
│  ├─ action-approve.svg
│  ├─ action-reject.svg
│  ├─ action-choose.svg
│  ├─ action-request-changes.svg
│  ├─ status-pending.svg
│  ├─ status-blocked.svg          ← pending + blocking
│  ├─ status-resolved.svg         ← 已决通用
│  ├─ status-approved.svg         ← resolved + action=approve
│  ├─ status-rejected.svg         ← resolved + action=reject
│  ├─ status-chosen.svg           ← resolved + action=choose
│  ├─ status-changes.svg          ← resolved + action=request_changes
│  ├─ status-expired.svg          ← 读取时状态
│  ├─ status-cancelled.svg        ← agent cancel
│  ├─ status-error.svg
│  ├─ risk-low.svg / risk-medium.svg / risk-high.svg / risk-critical.svg
│  ├─ one-way.svg                ← 不可逆（对应 risk.reversible === false）
│  ├─ evidence-file.svg
│  ├─ evidence-task.svg
│  ├─ evidence-review.svg
│  ├─ evidence-metric.svg
│  ├─ evidence-decision.svg
│  ├─ layout-panel-left.svg
│  ├─ layout-collapse.svg
│  ├─ layout-resizer.svg         ← 可用 3 点/竖线，供 CSS 复用
│  ├─ refresh.svg
│  ├─ more.svg
│  ├─ copy.svg
│  └─ external-link.svg          ← 仅视觉，P0 不打开外部
├─ icons/optical/                ← 16/20px 光学微调（仅必须的图标；命名 <name>-16.svg / -20.svg）
├─ illustrations/
│  ├─ empty-decisions.svg        ← 无待处理决策
│  ├─ empty-history.svg          ← 无历史
│  ├─ error.svg                  ← 加载失败/离线
│  └─ empty-tasks.svg / empty-events.svg   ← P0 可选（沿用现有空态也可）
└─ decisions/
   └─ card-states.svg            ← 决策卡状态视觉参考（见 §3.3）
```

- 命名：`<category>-<name>[-<size>].svg`，全小写 kebab；新增/替换版本在 README 记录日期，不覆盖旧文件（可加 `-v2`）。
- **前端引用边界**：`artifacts/brand/ui/**` 只作为**源**；dev 审核后**复制**到 `src/desktop/assets/ui/**` 并把 path 数据内联进 `ui/icons.js`（前端运行时不 fetch artifacts 路径，离线可用）；素材名称/manifest 保持一致；`src/desktop/assets/ui/` 由 dev 维护，visual-designer 不直接写。

## 3. 交付内容（P0）

### 3.1 图标（P0-A，优先交付）

| 组 | 列表 | 用途/说明 |
|---|---|---|
| 导航 | `nav-workspace/decisions/tasks/team/command/timeline` | 侧栏 20px；强调「决定/多声部/记录」语义，不建议通用齿轮/房子；Decisions 可用「分叉/裁决」母题 |
| 决策动作 | `action-approve/reject/choose/request-changes` | 按钮 16px；**只有 4 个用户动作**（现有 API `resolve.action` 枚举；没有用户 cancel）；approve/choose 同构区分（对勾/分支），reject 不血腥不指人 |
| 状态 | `status-pending/blocked/resolved/approved/rejected/chosen/changes/expired/cancelled/error` | 决策卡与历史 16px；`resolved` 是状态、`approved/rejected/chosen/changes` 是 `resolution.action` 的视觉细分；状态必须与文字并存，图标不单独表意 |
| 风险 | `risk-low/medium/high/critical` | 16px；建议同一底形（如声部/条）按填充/刻度区分，避免通用警告三角堆叠 |
| 不可逆 | `one-way` | 16px；与 risk 区分（不同母题） |
| 证据 | `evidence-file/task/review/metric/decision` | 16px；与现有文档/任务概念一致 |
| 布局 | `layout-panel-left/collapse/resizer` | 16/20px；resizer 可给「3 点竖排」样式，前端用 CSS 画命中区 |
| 通用 | `refresh/more/copy/external-link` | 16px；P0 只用到 refresh/more/copy |

交付要求：每个 SVG 提供 24 grid 源 + 必要的 16/20 光学版；`currentColor`；无 `<style>`/滤镜/图片/文字；路径精简（2 位小数）；`manifest/icons.json` 列出 `name, category, viewBox, sizes, strokeWidth, path(s)`，便于 dev 生成 `ui/icons.js`。

### 3.2 空/错误态插画（P0-B）

| 资产 | 场景 | 尺寸 | 要求 |
|---|---|---|---|
| `empty-decisions` | Decisions 无待处理 | 96（行内）/160（面板） | 安静、不焦虑；可用 C 环/断口 + 一个「待声部」点；不出现文字/按钮 |
| `empty-history` | 无已处理记录 | 96/160 | 与 empty-decisions 同族，弱化 |
| `error` | 加载失败/离线 | 96/160 | 可复用「断开的 C/信号中断」母题；不出现恐怖/红色大叉 |
| `empty-tasks`、`empty-events` | 可选 | 96 | 若时间紧，P0 可沿用统一 `empty` 族 |

插画色：主体 `#F6EDE1`（+ `#8FA39D` 次层），至多一个 `#F2A93B` 或 `#E4572E` 强调；透明背景；线宽与图标一致（1.5/2px 视觉等效）。

### 3.3 决策卡状态视觉（P0-C）

`decisions/card-states.svg`（或 PNG 参考图 2×）覆盖以下状态并标注：**`pending`（普通 / `blocking` 阻塞）、`resolved`（按 `resolution.action` 细分 approved / rejected / chosen / request_changes）、`expired`（读取时状态）、`cancelled`（agent 取消，只读）、`error`**；每个状态标出：卡片边框/左侧强调、状态徽章、风险徽章、不可逆标记（`risk.reversible === false`）、推荐选项标记（`recommendation.optionId`）、选项选中态、备注区（`request_changes` 必填）、操作区（可用/禁用/提交中）；折叠态与展开态各一。**这是视觉参考（给 dev/design 看），不是运行时代码**；前端实现以 `frontend-system.md` §7 为准。**不要画「批准/拒绝/请求修改/取消请求」之外的第五个用户动作，也不要用 approved/rejected 作为 `status` 文案——它们是 `resolution.action` 的展示细化。**

### 3.4 布局 chrome 与质感建议（P0-D，轻量）

- 侧栏/分栏 resizer：默认 1px 线（米白 10%）、hover 琥珀 55%、拖拽朱砂 72%、focus 2px 琥珀环；命中区 8px（前端 CSS 实现，视觉给规范）。
- 侧栏折叠按钮/面板折叠 chevron：16px，方向语义清晰。
- 拖拽手柄视觉：不常驻粗条；建议 hover 才出现 3 点或 1px 高亮。
- 动效建议（写成表，不交付代码）：hover 120ms、焦点 120ms、对话框 160ms ease-out、badge 数字变化 180ms（仅 P1）、面板折叠 opacity/translate 160ms；`prefers-reduced-motion` 全部 0ms；**禁止**循环/视差/大面积动画。

### 3.5 交付说明（`artifacts/brand/ui/README.md`）

至少包含：资产清单与状态、尺寸/颜色/描边、图标 manifest 链接、前端集成步骤（复制路径 + 内联说明）、P0/P1 标记、验收记录（design-lead 签字/日期）、未做项。

### 3.6 P0-E Files Explorer/Viewer 图标（task-68 追加，v0.4 增量）

Files 模式（详见 [`frontend-files.md`](frontend-files.md) §3/§6）需要以下**新图标**；风格与现有 36 图标同族（24 网格、1.5 描边、圆头端点/连接、`currentColor`、透明背景、无文字/渐变/滤镜），交付到 `artifacts/brand/ui/icons/` 并更新 `manifest/icons.json`（含 16/20 光学版，规则同 §2）；**不覆盖已有图标**，新增文件按命名规则。

| 名称 | 用途 | 必需尺寸 |
|---|---|---|
| `folder` | 目录折叠 | 16、20、24 |
| `folder-open` | 目录展开 | 16、20、24 |
| `file` | 通用文件/未知类型 | 16、20、24 |
| `file-markdown` | `.md`/`.markdown` | 16、20、24 |
| `file-code` | 代码/配置（ts/js/json/yaml/css/html/py/sh 等） | 16、20、24 |
| `file-binary` | 二进制 | 16、20、24 |
| `chevron-right` | 目录折叠箭头 | 16、20 |
| `chevron-down` | 目录展开箭头 | 16、20 |

- 语义：folder/file 是**类型图标**，不是操作按钮；chevron 是展开/折叠视觉指示（不单独作为 tab stop，见 `frontend-files.md` §3.3）。
- P1 可选：`file-image`/`search`/`warning`（文件过大/受保护可先用 `status-error`/文字）；不要求 P0。
- 交付要求：`icons-sheet.png` 增补预览、README 计数/清单更新、manifest 名称与文件一致；design-lead 按 §4 验收（新增组不改变既有 36 图标哈希/风格）。
- 这一组是 **task-68 设计需求**，不是已交付资产；visual-designer 收到独立任务后再做，未交付前 dev 用 `file`/占位回退。

## 4. 验收标准（design-lead 评审）

1. **一致性**：与 01-refrain-c 图标同族（线宽/圆角/留白/语义），16/20/24 三档清晰；不新增风格。
2. **可用性**：`currentColor`；透明背景；无文字/渐变/滤镜/位图嵌入；SVG 路径精简、可内联。
3. **状态覆盖**：决策状态（`pending`/`blocking`/`resolved` 的 4 种结果细分/`expired`/`cancelled`/`error`）+ 风险 4 档 + 不可逆 + 证据 5 类 + 导航 6 + **用户动作 4 个**（approve/reject/choose/request-changes）齐全；缺项需在 README 说明。
4. **插画**：96/160 可用；暗底对比达标（线面与 #10201D 对比 ≥3:1 用于非文本图形）；不抢正文/按钮。
5. **命名/目录**：符合 §2；manifest 完整；不覆盖既有品牌资产。
6. **边界**：无 `src/` 改动、无代码依赖、无新依赖、无 DSH/第三方资产；`artifacts/brand/ui/` 内自洽。
7. **可集成**：dev 按 README 能在不改设计的情况下复制/内联；缺图有回退（前端占位）。

## 5. 交付流程与排期

1. visual-designer 先读 `frontend-system.md`（v0.3，含 task-59 对齐的 §7 与 task-68 Files）+ `frontend-inventory.md`（v0.3）+ 本清单（v0.2 + P0-E）——**以本修正版为准，之前基于旧 Decisions API 的清单作废**；按 P0-A（图标）→ P0-B（插画）→ P0-C（决策卡参考）→ P0-D（布局/动效建议）→ **P0-E（Files 图标，§3.6）** 顺序交付；
2. 每批交付到 `artifacts/brand/ui/` + README 更新；design-lead 评审（可用截图/预览页）；
3. 评审通过后 dev 复制到 `src/desktop/assets/ui/` 并接入 `ui/icons.js`；
4. P1 再补：命令面板图标、Toast 图标、更多空态、微动效参考；
5. **P0-E 与 task-68 解耦**：Files 图标是独立增量，不阻塞已 approve 的 v0.3 资产或 UI-10 骨架（先用 `file`/占位回退）；收到 visual 任务后再交付并更新 manifest/README。

## 6. 明确不做

- 不写 renderer CSS/HTML/JS、不改 `src/`、不 commit；
- 不重做品牌图标/logo/启动画面（现有 v1.4 已定）；
- 不做位图图标、不用 emoji/外部图标库、不加新依赖；
- 不做完整 UI 设计稿（像素级 mock 不需要；界面由前端工厂 + token 实现）；
- 不做动效视频/JS；P0 只给 CSS 可实现的规范。
