---
reviewer: "dev-reviewer"
task: "exp2-dsh-audit-v3"
review_task: "最终复检共享盘 exp2-dsh-audit/v3 三份产物：只核对 v2 评审 N1–N7 是否关闭，以及本轮修改是否引入新问题；给出最终 verdict。只读审计；只写本评审文件，不覆盖前两份评审。"
verdict: approve-with-issues
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: unclear
  regression: pass
blockers: []
reasons:
  - "N1–N7 全部关闭：N1 对比表列头与 lead 已改为『DSH 外层边界内、单 agent 核心外』；N2 已补 ②→⑥ 模型适配 seam、⑤→⑥ 能力 seam、⑥→核心依赖边及说明文字；N3 已补分支 trae/agent-148b5606424185cd、引入 commit ef72465、在 5ef202a 中存在；N4 已去掉 AgentLoop 专名并修正『内层虚线框 = 单 agent 核心分析范围』；N5 inbox 引用改为 §3.2/§4、模型解析归 Team child Session 列；N6 改为『工具在宿主内执行，外部副作用经可替换能力 seam』；N7 外层边界/外部关系改为『远程外部服务 / 远程 provider 在框外，本地 capability provider 可在宿主内』。"
  - "本轮修改未发现实质性新问题：v3 的 SVG、独立 HTML 内联 SVG 与 harness #fig-dsh 内容一致（仅 XML 声明/缩进差异）；新箭头端点落在目标层/核心框边缘，未与既有旁路、橙框、图例或文字块重叠；证据标注、边界模型、对比表分层未被破坏。"
  - "仅余 1 项低风险版本标签遗留（R1）：v3 的 harness 中图 2 图注仍写『v2，按独立评审修订』，分层说明标题仍写『v2 修订』，证据边界段仍写『证据边界（v2 修订）』；内容已是 v3 的 N1–N7 修正，建议统一改为 v3 或『按二轮评审 N1–N7 修订』。非阻断。"
  - "可选观察（O1，非问题）：⑥→核心依赖边标签为 ⑥→②③⑤，未单列 ⑥→①；文字已说明 ① 定义层由宿主装载（dsh-notes ①），若追求完整可把标签写成 ⑥→①–⑤ 或加一句『① 由宿主装载』。不影响边界/契约结论。"
evidence_refs:
  - "/trae/shared/agv2_620fda9f69b65b9c32a074022ab4792c5107edc0/exp2-dsh-audit/v3/harness状态机MVP.html (129,420 字节，sha256 59caf55e…e4d601；#fig-dsh、#cmp-table、#dsh-notes、#exp2-increment、#evidence-index)"
  - "/trae/shared/agv2_620fda9f69b65b9c32a074022ab4792c5107edc0/exp2-dsh-audit/v3/dsh-single-agent-layers.html (28,682 字节，sha256 7ad5f5ce…685ab)"
  - "/trae/shared/agv2_620fda9f69b65b9c32a074022ab4792c5107edc0/exp2-dsh-audit/v3/dsh-single-agent-layers.svg (21,648 字节，sha256 cb4dda35…7581c3)"
  - ".chorus/reviews/REV-exp2-dsh-audit-dev-reviewer.md、.chorus/reviews/REV-exp2-dsh-audit-v2-dev-reviewer.md（前两份评审，未改动）"
  - "docs/research/agent-framework/dsh-harness-concepts.md (§0–§4、§6)、docs/refs/dsh-capability-notes.md (C10)"
  - "仓库分支 trae/agent-148b5606424185cd：commit 5ef202a、ef72465；Experiments/exp2/script/agent-spec.ts、communication.ts、multi-agent-demo.ts"
---

# REV-exp2-dsh-audit-v3 — dev-reviewer 最终复检 verdict

> 复检对象：共享盘 `exp2-dsh-audit/v3/` 三份产物。只核对 N1–N7 关闭情况与本轮是否引入新问题；不重开已关闭的 H/M/L 项，不覆盖前两份评审。
> 结论：**approve-with-issues**。N1–N7 全部关闭；仅余 1 项低风险版本标签遗留（R1），无实质性新问题。

## 1. v3 产物与一致性

| 项 | 大小 | sha256 | 复检 |
|---|---|---|---|
| `v3/harness状态机MVP.html` | 129,420 字节 | `59caf55e…e4d601` | 已读 `#fig-dsh`、`#cmp-table`、`#dsh-notes`、`#exp2-increment`、`#evidence-index`；diff v2→v3 仅 DSH 图/表/注/版本说明相关改动 |
| `v3/dsh-single-agent-layers.html` | 28,682 字节 | `7ad5f5ce…685ab` | 已读说明卡片；内联 SVG 与独立 SVG 逐行一致（除 XML 声明/缩进） |
| `v3/dsh-single-agent-layers.svg` | 21,648 字节 | `cb4dda35…7581c3` | 与独立 HTML 内联 SVG、`#fig-dsh` 新箭头/文字一致（新路径各出现 1 次，三处一致） |

## 2. N1–N7 逐条关闭核对

| 编号 | v2 问题 | v3 状态 | 证据位置与内容 |
|---|---|---|---|
| N1 | 对比表列头“DSH 边界外：多 agent / 编排”与双边界模型矛盾 | **关闭** | `#cmp-table` 表头列 5 已改为“DSH 外层边界内、单 agent 核心外：多 agent / 编排”；lead 改为“「外层 DSH 边界内、单 agent 核心外」的 Team/Subagent/Workflow”；通信边界行“层级/范围”改为“核心外 Team/Subagent”；全文检索无“DSH 边界外”残留 |
| N2 | 宿主平台仅 ⑥→H 一条箭头，缺核心依赖/模型与能力 seam 边 | **关闭** | `#fig-dsh`、独立 HTML/SVG 新增三条路径：②→⑥（`M 998 390 …` 至层 ⑥ 右缘）、⑤→⑥（`M 998 740 …` 至层 ⑥ 右缘）、⑥→核心（层 ⑥ 左缘→内层虚线框左下角）；新增“跨层契约旁路（补充）”文字块列 ②→⑥ 模型适配 seam、⑤→⑥ 能力 seam、⑥→②③⑤ 宿主底座依赖；`#dsh-notes`/独立 HTML“跨层契约旁路”同步补列；原 ⑥→H 箭头保留。箭头端点落在目标层/核心框边缘（4–5px 标记间隙，与既有箭头一致），未与橙框、旁路、图例、文字块重叠 |
| N3 | M10 分支/commit 表述不精确 | **关闭** | `#exp2-increment` lead、`#evidence-index` 行“exp2 AgentSpec / 通信增量”、证据边界段均写明：分支 `trae/agent-148b5606424185cd`，引入 commit `ef72465`，在 `5ef202a` 中存在；`#exp2-increment` 复现命令补 `git branch --show-current`。与仓库核查结果一致（当前评审工作区分支无 5ef202a 对象，文件在产出分支存在且被跟踪） |
| N4 | 图例“刻意不画类名”仍留 AgentLoop；“虚线框 = 共享边界”措辞不准 | **关闭** | 层 ⑥ 示例改为“运行循环 / 工具注册 / 会话日志 / 团队插件等本身都是插件”（无 `AgentLoop` 专名；v3 全文检索无 `AgentLoop`）；图例“符号”改为“内层虚线框 = 单 agent 核心分析范围”；`#dsh-notes`/独立 HTML“符号”同步；底部“agent loop、Team 等”为通用/产品名，不属类名 |
| N5 | inbox 引用 §2.2 不准确；模型解析语境混入 core 列 | **关闭** | `#cmp-table` 通信边界行 DSH 核心列改为“（§3.2 / §4）”；模型路由行 DSH 核心列改为“agent 通过模型适配器请求模型 provider（§2.3 model route）；model 在 Session 创建时固定”，解析与“改 model 只对下一次新 child Session 生效”留在“单 agent 核心外”Team 列；结论列同步 |
| N6 | “工具副作用经宿主能力 seam 执行”不准确 | **关闭** | 层 ⑤ 契约改为“工具在宿主内执行，外部副作用经可替换能力 seam”；`#dsh-notes` 层 ⑤ 表行改为“工具在宿主内执行；外部副作用经可替换能力 seam（provider 可本地或远程；模型请求不在本层，运行循环经宿主模型适配 seam 请求外部 provider）”；独立 HTML/SVG 同步 |
| N7 | 外层边界“外部服务在框外”与本地 capability provider 表述不统一 | **关闭** | 外层实线框标签改为“内置/可选插件与共享底座在框内；Chorus 适配层、远程外部服务 / 远程 provider 在框外”；底部“外部关系”改为“Chorus DshRuntime、远程外部服务 / 远程 provider 在外层边界之外；fs/subprocess/sandbox 等 capability provider 可本地（宿主内）或远程（框外）”；`#dsh-notes`/独立 HTML“边界与范围说明”“外部服务”同步 |

## 3. 本轮修改引入的新问题

### R1（Low，非阻断）v3 中仍有 3 处“v2”版本标签未更新
- 位置：`#fig-dsh` 图注（fig-cap）“图 2 · DSH 单 agent 分析分层与边界（**v2**，按独立评审修订）”；`#dsh-notes` 标题“DSH 单 agent 分层说明（对应图 2，**v2** 修订）”；`#dsh-notes` 证据边界段“证据边界（**v2** 修订）”。
- 证据：v3 内容已包含 N1–N7 修正（新箭头、新列头、新措辞），但上述三处仍标 v2；独立 HTML/SVG 无此版本标签，因此只在 harness 中形成轻微不一致。
- 修正建议：统一改为“v3（按二轮评审 N1–N7 修订）”或“v3 修订”，与共享盘 v3 目录一致。
- 影响：仅版本标识，不影响图示、边界、证据标注或对比表结论。

### O1（可选观察，不计为问题）⑥→核心依赖边未单列 ①
- 位置：`#fig-dsh` 新增箭头标签“⑥→②③⑤ 宿主底座依赖”；层 ⑥ 契约“为框内各层与扩展插件提供插件生命周期…”。
- 说明：`#dsh-notes` ① 已写明定义层“由宿主装载”；D 是创建时声明输入，不在核心运行范围内，因此 ⑥→②③⑤ + ⑥→H + 文字“由宿主装载”已能表达完整关系。若希望箭头与“框内各层”字面完全对齐，可把标签写为“⑥→①–⑤”或加“① 由宿主装载”半句；不影响结论。

### 其他回归检查
- **SVG/HTML 一致性**：v3 独立 HTML 内联 SVG 与独立 SVG 逐行一致；`#fig-dsh` 三处新路径/文字与独立文件一致。
- **几何检查**：②→⑥ 竖线位于内层虚线框右缘（1065）与橙框左缘（1080）之间；⑤→⑥ 竖线在虚线框右缘内侧 5px 后下行，位于 H 层右缘（1050）外 10px；⑥→核心竖线在层 ⑥/核心框左侧（x=310），均未穿过文字块、橙框、图例或既有旁路标签；新文字块位于橙框下方（y≥878）、外框右缘内，未溢出。
- **未改动范围**：v3 diff 仅涉及 DSH 图/表/注/版本说明；未改 exp2 图 1、Chorus 适配内容、`src/`、`tests/`、实验数据；前两份评审文件未改动。

## 4. 未验证与不声称

- 未验证外部 DSH checkout（`9fb030ad35`、`39163dd`）源码/运行行为；本工作区无 `.refs/dsh`，DSH 内容仍为仓库文档转述。
- 本轮未重跑 exp2 demo/脚本场景（v3 修改不涉及 exp2 代码与数据）；上一轮已复跑离线 demo 与脚本化场景 2/3/4/6，结论仍适用。
- 未做真实 DSH 会话/L5/L6 用户点检；本评审为静态文档/图示/一致性审计。
- 不声称 `approve-with-issues` 等于 DSH 运行验证；R1 仅为版本标签遗留。

## 5. 最终 verdict

**approve-with-issues**

- N1–N7 全部关闭；v3 的边界划分、证据标注、对比表与 Chorus 适配说明未发现实质性新问题。
- 仅余 R1（Low）：harness 中 3 处版本标签仍写“v2”，建议改为 v3；非阻断。
- 可选 O1：⑥→① 未单列箭头，文字已覆盖，不影响结论。
