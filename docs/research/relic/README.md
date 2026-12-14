# Relic 研究资料卡

## 职责

登记论文 **Relic: From Multi-Agent Collaboration to Persistent Organizational Capability** 的公开来源、已核实摘要与 Chorus 关注点。

原始图片：[`source.jpg`](../../evidence/RESEARCH-RELIC/source.jpg)  
图片 sha256：`f74ee14011872b1a88c75464840f48eef668f13b25997b4cbbdef474009b8516`

## 边界

本资料卡记录公开页面、论文摘要、仓库 README 与仓库元数据中的事实。  
2026-12-14 二次抓取已通过 GitHub API 获取两个仓库的 README 与元数据；完整源码未逐文件阅读。  
项目页面与 GitHub 元数据的许可声明存在冲突，资料卡如实登记，不替上游裁决。

Chorus 关联部分明确标为“借鉴假设”，不是论文结论。

## 来源

```text
论文标题：
Relic: From Multi-Agent Collaboration to Persistent Organizational Capability
Relic：从多智能体协作到持久组织能力

arXiv：
https://arxiv.org/abs/2609.32965

项目主页：
https://hongyidu.ai/relic
实际访问跳转到：
https://www.hongyidu.ai/relic/en

代码仓库：
https://github.com/Hongyi-Du/Relic
https://github.com/Hongyi-Du/Relic-Agent
- 2026-12-14 二次抓取通过 GitHub API 成功读取 README 与仓库元数据；完整源码未逐文件阅读。

agent-readable 资料入口：
https://www.hongyidu.ai/relic/llms.txt
https://www.hongyidu.ai/relic/llms-full.txt
https://www.hongyidu.ai/relic/research-brief.html
https://www.hongyidu.ai/relic/research-data/manifest.json

作者（arXiv 页面）：
Hongyi Du, Tianyi Zhang, Weijia Zhang, Yi Yang, Haofei Yu,
Kunlun Zhu, Tianxiang Dai, Shang Jiang, Zhelun Gao,
Jiaxin Pei, Shang Zhu, Jiaxuan You

arXiv 提交与修订：
Submitted 2026-09-26；last revised 2026-09-29（v2）

备注：
83 pages, 8 figures. Preprint.
```

## 已核实摘要事实

以下内容来自 arXiv 摘要页和项目主页，作为外部资料事实记录：

```text
问题：
  多 agent 协作中的反复冲突，例如一个 agent 改接口，另一个仍按旧接口开发，
  导致测试过时。对话可以解决单次事件，但成员更替后，经验如何继续约束团队？

核心机制：
  Relic 把反复出现的协作失败转化为组织拥有的、可执行的协议。
  成员基于可见工作反思，提出规则，治理规则的采纳。
  被采纳的协议把 triggers / responsibilities / required evidence / execution consequences
  绑定到运行时，同时保持可修订、可退役。

 traced case：
  反复出现的集成摩擦产生一条 interface-review rule，
  后续 pull request 受该规则约束，并随工作继续被修订。

主实验：
  360 controlled runs；
  10 software workloads；
  3 models。
  complete-contract delivery 从 14.06% 提升到 19.76%（+5.71 pp）。

成员迁移实验：
  fresh-member transfer 下：
    无继承协议：25.4%
    同规则以可读文本提供：34.6%
    可执行绑定：41.2%
  可执行绑定比纯文本高 6.5 pp。

CooperBench：
  排除 183 个 broken benchmark pairs 后，
  Relic 371/469（79.1%）。
  47-pair same-model subset：
    Relic 28/47
    Solo 26/47
    Peer 13/47

项目主页表述：
  turning recurring collaboration friction into organization-owned, governed,
  executable protocols that persist across members.
```

## 二次抓取补充事实

### GitHub 仓库元数据

```text
Hongyi-Du/Relic
  created: 2026-09-16T07:04:24Z
  pushed:  2026-10-19T23:24:54Z
  default_branch: main
  language: Python
  size: 9191 KB
  license field: MIT
  visibility: public

Hongyi-Du/Relic-Agent
  created: 2026-09-16T07:05:07Z
  pushed:  2026-10-19T23:24:58Z
  default_branch: main
  language: Python
  size: 1425 KB
  license field: MIT
  visibility: public
```

### 仓库 README 事实

```text
Relic README：
  定位：paper experiments & reproduction。
  包含：实验代码、配置、冻结 benchmark、evaluator、复现命令。
  Python 3.12+；使用 uv sync --extra dev --frozen。
  README 自述研究源码为 MIT。

Relic-Agent README：
  定位：organization runtime & Inspector。
  运行 configurable agent organizations。
  成员在共享任务上工作，反思 recurring friction，提出改进，
  并 adopt / enforce / revise / retire organization protocols。
  快速启动生成 two agents + one shared task + deterministic provider，无需 API key。
  输出 config.yaml / run.json / status.json / trace.json。
  README 自述源码为 MIT。
```

### 项目资源页事实

```text
Relic：论文实验与复现。
Relic-Agent：organization runtime & Inspector。
Relic-Plugins：Native App & Relic Bridge，v0.9.1-beta.1，2026-12-14，MIT。

官方 llm 资料列出：
  llms.txt
  llms-full.txt
  research-brief.html
  research-data/manifest.json
  overview-and-mechanisms.md
  empirical-results-and-tables.md
  case-p01-and-replay.md
  app-and-repositories.md
  paper-full.md
```

### 许可冲突

```text
GitHub API 与两个 README：MIT。
项目资源页 / app-and-repositories.md：
  Relic 与 Relic-Agent research repositories = PolyForm Noncommercial 1.0.0；
  Relic-Plugins = MIT。

结论：上游公开信息不一致。Chorus 只登记冲突，不采信其中一个作为最终结论。
```

## Chorus 关注点

这些是 Chorus 侧的借鉴假设，不是 Relic 论文结论：

```text
1. 组织能力持久化
   Relic 的 organization-owned executable protocols 与 Chorus 正在讨论的
   “组织 agent / 团队框架 / 持久组织能力”高度相关。

2. 协议作为运行时对象
   Relic 把 triggers / responsibilities / evidence / consequences 绑定到运行时。
   Chorus 的 ProtocolDefinition / Channel / CommunicationEvent 体系可对照。

3. 经验到规则的闭环
   Relic 的 collaboration failure → proposed rule → governed adoption → runtime binding，
   可对照 Chorus 的 comment → event → owner → task/decision → evidence 闭环。

4. 可读文本 vs 可执行绑定
   Relic 报告 41.2% vs 34.6% 的差异。
   对 Chorus 的启示是：自然语言规范与底层/框架规范要区分，不能混成一个词。

5. 成员更替
   Relic 关注 participants change 后规则是否继续生效。
   Chorus 的 agentId 稳定、displayName 热改、memory/generation 连续性可对照。
```

## 后续

```text
1. 若需要进一步研究，读取 Relic PDF、llms-full.txt 与仓库源码；README 已读，源码未逐文件读。
2. 将 Relic 与 Chorus 的 CDV、Protocol/Channel、todo agent ownership、
   通知/拍板 comment 做结构化对照。
3. 任何 Chorus 设计采纳都必须走 Chorus 决策流程，不直接引用为既有事实。
```
