# 初始来源地图（2026-11-17）

> 状态：初始 10 条；目标 R0-1 扩到 30 条。阅读程度：`metadata` / `abstract` / `full` / `reproduced`。
> 关联：[`README.md`](README.md)、[`../notes/2026-11-17-wei-feng-feng.md`](../notes/2026-11-17-wei-feng-feng.md)。

## 起点：Feng-Feng Wei（EC + MAS）

| # | 来源 | 类型 | 为什么相关 | 程度 |
|---|---|---|---|---|
| 1 | [Feng-Feng Wei — SCUT 教师页](https://www2.scut.edu.cn/cs_en/2025/1119/c45168a610458/page.htm) | 作者页 | 研究方向：swarm intelligence、distributed optimization、multi-agent system；50+ 论文、15 篇 IEEE Trans；从她的分类框架切入 | metadata |
| 2 | Jun Zhang, Tai-You Chen, Wei-Neng Chen, **Feng-Feng Wei**, Xiao-Qi Guo, Wen-Xiang Song, Rui Zhu, Qiuzhen Lin, “The Confluence of Evolutionary Computation and Multi-Agent Systems: A Survey”, *IEEE/CAA Journal of Automatica Sinica*, 12(11):1–19, 2025. DOI [10.1109/JAS.2025.125246](https://doi.org/10.1109/JAS.2025.125246) | 综述 | 本研究的起点框架：agent-based EC / EC-assisted MAS / 合作机制；给出未来方向 | abstract |
| 3 | Feng-Feng Wei, Wei-Neng Chen, Tian-Fang Zhao, Kay Chen Tan, Jun Zhang, “A Survey on Distributed Evolutionary Computation”, *IEEE Computational Intelligence Magazine*, accepted 2025（见 SCUT 页） | 综述 | 分布式 EC 的分解/通信/异步机制，可映射到多 agent 调度 | metadata |
| 4 | Feng-Feng Wei, Wei-Neng Chen, Xiao-Qi Guo, Bowen Zhao, Sang-Woon Jeon, Jun Zhang, “CrowdEC: Crowdsourcing-based Evolutionary Computation for Distributed Optimization”, *IEEE Transactions on Services Computing*, 17(6):3286–3299, 2024 | 论文 | 众包式分布式优化：异构 worker、成本/质量权衡 | metadata |
| 5 | Feng-Feng Wei, Wei-Neng Chen, Qing Li, Sang-Woon Jeon, Jun Zhang, “Distributed and Expensive Evolutionary Constrained Optimization with On-Demand Evaluation”, *IEEE Transactions on Evolutionary Computation*, 27(3):671–685, 2023 | 论文 | 按需评估/昂贵评估：LLM 调用成本下的近似问题 | metadata |

## 相邻系统：LLM agent 工作负载（注意不是同一人）

| # | 来源 | 类型 | 为什么相关 | 程度 |
|---|---|---|---|---|
| 6 | Wei Feng, Meiling Chen, Boxiao Chen, Lu Liu, Bin Zi, Libin Ye, Xingyu Lu, Lei Xu, Jun Zhou, “Reducing Batch Makespan for LLM Agent Workloads through Inference-Environment Coordination”, arXiv:[2611.16661](https://arxiv.org/abs/2611.16661), 2026 | 技术报告 | 批量 agent 任务的 makespan 优化（KV cache/环境容量/CAAS/controlled replay）；对 Chorus 调度与实验成本直接相关 | abstract |

## LLM 多智能体：综述、基准、涌现

| # | 来源 | 类型 | 为什么相关 | 程度 |
|---|---|---|---|---|
| 7 | “Agentic Large Language Models, a survey”, arXiv:[2503.23037](https://arxiv.org/abs/2503.23037) | 综述 | agentic LLM 的能力/架构/评估全景，用于对齐 LLM 侧术语 | abstract |
| 8 | “MultiAgentBench: Evaluating the Collaboration and Competition of LLM agents”, ACL 2025 long paper, [ACL Anthology](https://aclanthology.org/2025.acl-long.421/) | 基准 | 协作/竞争评测；看其任务、指标与成本口径 | metadata |
| 9 | “SILO-BENCH: A Scalable Environment for Evaluating Distributed Coordination in Multi-Agent LLM Systems”, ACL 2026 long paper, [ACL Anthology](https://aclanthology.org/2026.acl-long.1354/) | 基准 | 分布式协调评测；与 Chorus 的分工/调度最接近 | metadata |
| 10 | “Theory-Grounded LLM Societies for Emergent Coordination”, IEEE [11575974](https://ieeexplore.ieee.org/document/11575974) | 论文 | 用理论约束设计 LLM 社会；直接对应「涌现」测量与设计 | metadata |
| 11 | “Benchmarking Open-Ended Multi-Agent Coordination in Language Agents”, NeurIPS 2026 poster, [链接](https://neurips.cc/virtual/2026/loc/sydney/poster/139589) | 基准 | 开放式协调评测；关注其开放性与可复现性 | metadata |

## 初步缺口（待 R0-1 验证）

1. **过程指标缺位**：多数 LLM MAS 基准只看任务分数，没有重复劳动、协调成本、收敛/稳定性；
2. **成本不归一**：agent 数量、token、墙钟不统一，无法比较「多 agent 是否值得」；
3. **EC/MAS 机制未迁移**：自组织、适应度、痕迹、拓扑在 LLM 场景缺少可证伪实验；
4. **污染与随机性**：公开基准易被训练数据覆盖；需要自建隐蔽测试与多 seed；
5. **调度/成本**：LLM agent 批量执行的 makespan 与 Chorus 调度器可直接对话（arXiv 2611.16661）。

## 下一步检索

- DBLP / ORCID 追 Feng-Feng Wei 全部论文与引用；
- AAMAS 2025/2026、NeurIPS/ICLR/ICML 2026 的 LLM-MAS 论文；
- OpenReview 搜 “multi-agent coordination”“emergent”“LLM society”；
- 追 Survey 的参考文献中 2020–2025 的 MAS 协调机制；
- 找 2 篇可复现的 LLM MAS 基准（有代码/数据/评测脚本）。
