# D-276：自迭代 MVP 前置澄清

## 用户原话要点

```text
我想先确认 agent 框架比如 dsh harness 相关的知识再确认命名，
我不想因为我个人的知识缺失导致错误引导，
请你们招聘专门的知识 agent 跟我快速讨论学习。

mvp 就得可编辑。

我得先了解一下 agent 团队框架 + agent 个人框架，
我该怎样表示比较科学。
```

## Lead 解释

```text
1. 命名暂缓：不把“Agent 工作流 / Agent 框架 / Agent 组装”提前定案。
2. MVP 必须可编辑：这与 D-215 当前“只读投影、不写回”冲突，需显式澄清后决定 supersede 或分层。
3. 先科学建模：区分 team framework（多 agent 团队拓扑）与 agent personal framework（单个 agent 的工作流/构成）。
```

## 现行事实基线

```text
D-215：
  页签叫「工作流」
  只读查看 / 筛选 / 缩放 / 点击浮窗
  不写回、不派发、不冒充正式 FSM

D-221：
  tools 是独立能力砖块
  role / agent 只引用工具 ID 或能力集合
  primitive tool 与 chorus-wrapped tool 分层

架构页：
  src/desktop/renderer/shell/architecture/architecture-page.js
  当前是 declared catalog + placeholder
```

## 新成员边界

```text
name: agent-framework-mentor
domain: research
只做：
  - 读 DSH harness / agent / session / tool / skill / plugin / team 知识
  - 与用户快速讨论，产出问题与概念对照
  - 写 docs/research/agent-framework/ 与 evidence/AGENT-FRAMEWORK-LEARNING-001/

不做：
  - 不改 src/tests/todo/decisions/任务状态
  - 不替用户拍术语
  - 不实现 UI
  - 不把“可编辑 MVP”直接塞进 D-215
```
