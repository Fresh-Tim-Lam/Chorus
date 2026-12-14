# Relic 研究资料卡

## 职责

登记论文 **Relic: From Multi-Agent Collaboration to Persistent Organizational Capability** 的公开来源、已核实摘要与 Chorus 关注点。

原始图片：[`source.jpg`](../../evidence/RESEARCH-RELIC/source.jpg)  
图片 sha256：`f74ee14011872b1a88c75464840f48eef668f13b25997b4cbbdef474009b8516`

## 边界

本资料卡记录公开页面与论文摘要中的事实。  
GitHub 仓库链接来自用户图片和项目主页，但本轮抓取超时；本资料卡不声称已阅读仓库代码。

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

代码仓库（来自用户图片与项目主页，本轮未读取代码）：
https://github.com/Hongyi-Du/Relic
https://github.com/Hongyi-Du/Relic-Agent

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
1. 若需要进一步研究，读取 Relic PDF 与仓库 README，不把摘要之外的结论当事实。
2. 将 Relic 与 Chorus 的 CDV、Protocol/Channel、todo agent ownership、
   通知/拍板 comment 做结构化对照。
3. 任何 Chorus 设计采纳都必须走 Chorus 决策流程，不直接引用为既有事实。
```
