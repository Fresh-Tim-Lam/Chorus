# 设计源阅读与交接协议 v1.0（task-163）

> **用途**：修复“Lead 转述需求 → design-lead 按二手解释设计 → 用户反复批注不对”的传递损失。任何设计任务派发前必须给原始源路径 / URL；design-lead 第一步必须直接读源并产出 read evidence；歧义必须原文转发用户，不得由 Lead 或设计成员替用户回答。本文是设计治理协议，不改 `src/`，不 commit。
> **目标读者**：用户（最终拍板）、Lead（派发 / 门禁 / 验收，不解释语义）、design-lead（UI / 状态契约 owner）、task-specific owner、slow-leader（低频评审）、dev-implementer（按设计交付实现）、dev-reviewer（独立验收）。
> **关联文档**：[`README.md`](README.md)（本域索引）、[`intent-alignment.md`](intent-alignment.md) §2 / §2.1 / §4.1（owner 模型、原话矩阵、契约事实源）、[`team-collaboration-owner-analysis.md`](team-collaboration-owner-analysis.md)（协作 owner 辩证分析）、[`frontend-system.md`](frontend-system.md) §1（设计 / 实现职责治理）、[`frontend-annotation-triage.md`](frontend-annotation-triage.md)（批注 triage 归属）、[`../../../AGENTS.md`](../../../AGENTS.md)（L7 / L10 / L12 / L6）。
> **状态**：协议草案 v1.0（2026-11-23，task-163；design-lead 直管失败后由 subagent_fork 回退产出）。只写 `docs/design/brand/`，不改 `src/` / AGENTS，不 commit；**是否把协议指针写入 AGENTS 常驻规则待用户拍板**。

## 0. 一页结论

```text
Lead 派设计任务必须给原始源路径 / URL，不得只给转述。
design-lead 必须先读源，并在交付里写 read evidence。
歧义必须原文转发用户；Lead 不得替用户回答。
交付必须区分：源文件事实 / 我的推断 / 待用户拍板。
缺源路径或缺 read evidence 的设计任务可被退回。
```

这套协议不是增加文书工作，而是把已经反复发生的事故变成可机器检查的门禁：过去“按钮放上面/下面”“TOC 占横向”“分栏内容不对应”等多次返工，根因都是**二手转述被当成设计事实**。

## 1. 为什么需要它（失败模式）

| # | 失败模式 | 典型表现 | 本协议干预 |
|---|---|---|---|
| F1 | Lead 转述替代源 | “用户说按钮放下面一点”被 Lead 解释成“放 resolution 下面”，但用户原意是“保持保存前布局” | 派任务必须给原始 selector / 批注原文 / 源文件路径 |
| F2 | design-lead 不读源 | 设计文档引用一个自己没看过的原型，凭 Lead 描述改样式 | read evidence 强制列“读了哪些文件 + 看到什么” |
| F3 | 歧义被代理回答 | Lead 替用户答“应该禁用”，结果用户要的是“可见提示” | 歧义原文转发，不预填答案 |
| F4 | 推断冒充事实 | “Memoria 是这样”没有源路径，实际只是 Lead 记忆 | 交付区分源文件事实 / 推断 / 待拍板 |
| F5 | 原型行为与真实 app 不一致 | 手写 HTML 里按钮可用，真实 app 不可用 | 与 [`intent-alignment.md`](intent-alignment.md) §6.7 联动：原型只做视觉 / 布局，行为在真实 app 回放 |
| F6 | 批注无人认领 / 多人抢 | 同一条批注被 Lead 和 dev 同时解释 | 与 [`frontend-annotation-triage.md`](frontend-annotation-triage.md) 联动：Lead 只路由，不判 UI |

## 2. 派发规则（Lead 必做）

### 2.1 必须给的东西

Lead 派设计任务时，任务描述必须包含：

```text
原始源路径 / URL：
  - 用户原话 / 批注原文（逐字，含 id / 时间 / selector）
  - 现有设计文档路径（不是摘要）
  - 参考实现 / 原型 / 竞品源文件路径或 URL
目标 / 边界 / 验收：
  - 只说要产出什么、写域、验收点
  - 不替 design-lead 定义交互结论
歧义：
  - 如有，列“用户原话 + 不确定点”，不写 Lead 的猜测答案
```

### 2.2 禁止的东西

```text
禁止：只写“用户觉得按钮位置不对，按你说的改”
禁止：把 Lead 自己的解释写成“用户说”
禁止：把聊天摘要当源
禁止：用“参考之前的讨论”代替路径
禁止：把未拍板推荐写成既定事实
```

### 2.3 可做的东西

Lead 可以：

- 指定 `contract_owner` / `owner_domain` / `backup_owner`；
- 控制并行上限（1–2 active 契约）；
- 指定写域与验收门禁；
- 把用户答复**原文**转发给 design-lead；
- 拒绝缺少源路径的设计任务派发。

Lead 不可以：

- 写状态机；
- 决定控件位置；
- 替用户回答歧义；
- 代 design-lead 签契约。

## 3. 设计源阅读规则（design-lead 必做）

### 3.1 第一步必须读源

design-lead 领任务后第一步直接读任务给出的原始源，不先写方案。读完后在任务回复 / 设计文档写 read evidence：

```text
读源清单：
| 源 | 路径 / URL | 读到的关键事实 | 与 Lead 转述的差异 |
|---|---|---|---|
```

### 3.2 read evidence 最小内容

```text
1. 实际读了哪些文件 / URL（精确路径）
2. 每个源读到的一条或多条事实（可引用短句）
3. 与 Lead 转述是否一致
4. 源之间是否矛盾
5. 需要用户拍板的歧义（原文）
```

没有 read evidence 的设计交付，Lead 应退回，不进入实现任务。

### 3.3 源文件事实 / 推断 / 待拍板三分

设计交付必须显式分三段或用同等级标记：

```text
源文件事实：源里明确写了什么
我的推断：design-lead 基于什么推断，置信度如何
待用户拍板：哪个歧义，选项是什么，推荐默认是什么（推荐不等于拍板）
```

禁止把推断写成事实，禁止把推荐写成用户决定。

### 3.4 原型与真实 app 的边界

按 [`intent-alignment.md`](intent-alignment.md) §6.7：

- 手写 HTML 原型只做视觉 / 布局 / 状态讨论；
- 行为验收必须在真实 app 或同一 state 模型回放；
- 原型 README 必须列“原型与 app 的差异”；
- 不把原型当成已实现能力。

### 3.5 歧义处理

```text
design-lead 发现歧义
→ 写成用户原话 + 不确定点 + 选项 + 推荐默认
→ Lead 原文转发用户
→ Lead 不先替用户回答
→ 用户答复原文回传 design-lead
→ design-lead 更新契约 version / hash
```

如果用户答复本身有歧义，继续原文往返，不由 Agent 收敛。

## 4. 违反处理

| 违反 | 后果 | 处理 |
|---|---|---|
| Lead 派任务无原始源路径 | 任务可被 design-lead 退回 | 标 `needs-source-evidence`，补齐后重派 |
| design-lead 无 read evidence | 交付不被验收 | Lead 退回，不派 dev |
| Lead 替用户回答歧义 | 设计结论无效 | 原文重新转发用户，重做受影响的契约段 |
| 推断写成事实 | 契约不可 confirmed | 拆分事实 / 推断 / 待拍板后重提 |
| 原型行为当真实行为 | 原型验收失败 | 原型 README 补差异；行为在真实 app 回放 |
| 用户批注被 Lead 直接改 UI | 违反 [`frontend-annotation-triage.md`](frontend-annotation-triage.md) | Lead 只 triage，design-lead 出 verdict，dev 实现 |

## 5. 与 owner 模型的关系

- UI / 状态 / 交互 / 空间契约 owner 仍是 **design-lead**；
- 本协议是 design-lead 的阅读 / 交接纪律，不 transfer owner 给 Lead；
- 架构 / 需求 task-specific owner 也遵守“源路径 + read evidence”，只是源换成架构 / 需求文档与用户原话；
- slow-leader 做低频评审时，检查 read evidence 是否完整，不替代 owner 签契约；
- team-architect（见 [`team-collaboration-owner-analysis.md`](team-collaboration-owner-analysis.md)）维护本协议的版本 / 索引，不解释具体 UI 语义。

## 6. 本文件写前读源（read evidence）

本文件自身按本协议执行：

| 源 | 路径 | 读到的关键事实 | 与派发描述差异 |
|---|---|---|---|
| 本域索引 | [`README.md`](README.md) | 设计源唯一目录；design-lead 不写 `src/`；Lead 不替代用户美术判断 | 无 |
| Intent Alignment v1.4 | [`intent-alignment.md`](intent-alignment.md) §2 / §2.1 / §4.1 | owner 模型已拍板；原话矩阵禁止二手总结；契约文件 + append-only 事件是事实源 | 无；本协议是其设计任务子协议 |
| 前端设计体系 | [`frontend-system.md`](frontend-system.md) §1 | design-lead 管规范，dev 实现，visual 交付资产；新控件先进 inventory 再评审 | 无 |
| 批注 triage | [`frontend-annotation-triage.md`](frontend-annotation-triage.md) | Lead 只路由，不手读 / 改 UI；design-lead 分类 / 严重度 / verdict | 无 |
| task-163 派发原文 | 本轮用户任务 | 要求写协议、给 AGENTS 建议但不改 AGENTS；design-lead 直管失败后 subagent_fork 回退 | 无 |

## 7. 是否写入 AGENTS 常驻规则（建议，不自行改）

**建议：写入一条指针，而不是复制全文。**

建议位置：AGENTS §0.5 派发不变量之后，作为 L13；或 §7 作为设计任务子协议指针。建议文案：

```text
L13. 设计任务必须附原始源路径 / URL；design-lead 必须先读源并产出 read evidence；
     歧义原文转发用户；缺源路径或缺 read evidence 的设计任务可被退回。
     细则见 docs/design/brand/design-source-read-protocol.md。
```

理由：

- 不写指针，本协议很容易被下一次派发忽略；
- 全文复制会污染 AGENTS 的短规则风格；
- AGENTS 属人权限，本文件只建议，**不自行修改 AGENTS**。

## 8. 待拍板点

| # | 问题 | 我的推荐 | 影响 |
|---|---|---|---|
| S-1 | 是否把本协议指针写入 AGENTS？ | **是**，按 §7 文案 | 决定协议是否常驻生效 |
| S-2 | 缺 read evidence 的设计任务是否强制退回？ | **是** | 决定门禁硬度 |
| S-3 | Lead 是否禁止替用户回答歧义？ | **是** | 决定原文转发的可靠性 |
| S-4 | 原型行为差异是否必须写 README？ | **是** | 与 intent-alignment §6.7 对齐 |
| S-5 | team-architect 是否维护本协议版本 / 索引？ | 条件同意，待 C-1 拍板 | 决定长期 owner |

**本文件不替用户拍板。** 用户确认后，Lead 才能按确认版本更新 AGENTS（且需用户授权）或把协议纳入派发模板。