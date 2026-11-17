# Feng-Feng Wei：EC × MAS 深读笔记（2026-11-17）

> 来源：[SCUT 教师页](https://www2.scut.edu.cn/cs_en/2025/1119/c45168a610458/page.htm)；[EC+MAS 综述 DOI](https://doi.org/10.1109/JAS.2025.125246)；[Hanyang 摘要页](https://erica.scholarworks.kr/item/0fbe5e6c-68fa-4731-bb81-7c8960668036)。
> 状态：metadata/abstract 级；尚未读全文。未核实处已标注。

## 1. 她是谁

- 华南理工大学计算机科学与工程学院 **助理教授**、硕士生导师；计算智能研究组；
- 研究方向：**Swarm Intelligence、Intelligent Optimization、Distributed Optimization、Data-Driven Optimization、Multi-Agent System**；
- 50+ 篇论文，其中 15 篇 IEEE Trans 长文；主持国家自然科学基金青年、中国博士后科学基金面上、广东省自然科学基金面上等项目；
- 获奖：广东省人工智能产业协会自然科学一等奖、第 4 届国际分布式人工智能会议 Best Paper、中国仿真学会智能仿真优化与调度专委会优秀博士论文、ACM 广州分会优秀博士论文；
- 教学：本科/研究生《机器学习与模式识别》，研究生《Collective Intelligence》；
- 中国计算机学会协同计算专委会委员。
- 来源：SCUT 教师页（2026-03-24 更新）。

## 2. 为什么从她入手

她的核心工作正好在 **EC（进化计算）× MAS（多智能体系统）** 的交叉点：

- EC 提供群体搜索、适应度、变异/选择、分布式评估；
- MAS 提供自治 agent、交互协议、协作/竞争、涌现；
- 她的综述把两者关系拆成 **agent-based EC**（用 MAS 特性改进 EC）与 **EC-assisted MAS**（用 EC 解 MAS 的优化问题），并单列 **合作机制** 的结合。

这为 Chorus 的 M1–M6 提供了成熟的概念来源，同时暴露一个关键缺口：**EC/MAS 的机制假设（固定 agent、明确目标函数、可重复评估）在 LLM agent 场景并不自动成立**。研究线的机会就是把这个缺口变成可测量的问题。

## 3. 关键论文（待读全文）

**The Confluence of Evolutionary Computation and Multi-Agent Systems: A Survey**
Jun Zhang, Tai-You Chen, Wei-Neng Chen, Feng-Feng Wei, Xiao-Qi Guo, Wen-Xiang Song, Rui Zhu, Qiuzhen Lin.
*IEEE/CAA Journal of Automatica Sinica*, 12(11):1–19, 2025. DOI: 10.1109/JAS.2025.125246.

摘要要点（来自 Hanyang 摘要页）：

- EC 与 MAS 都研究「一群个体通过交互与合作产生智能」；
- EC 侧重复杂优化，MAS 提供分布式 AI 的灵活模型；
- 两者可互相借用群体交互机制；
- 综述从 **agent-based EC** 与 **EC-assisted MAS** 两方面展开，并回顾结合双方合作机制的研究；
- 提出一个描述框架，讨论未来方向与真实应用。

## 4. 映射到 Chorus M1–M6（初稿，待综述全文校正）

| Chorus 机制 | EC/MAS 中的对应概念 | 迁移到 LLM agent 的问题 |
|---|---|---|
| M1 自组织认领 | 分布式任务分配、agent-based EC 的并行子群 | LLM agent 的「能力」不固定，认领匹配难；需要能力估计与租约 |
| M2 群体适应度 | 适应度函数、分布式评估、昂贵评估 | LLM 任务没有标量适应度；需要多指标 + 成本归一 |
| M3 痕迹 stigmergy | 信息素/共享记忆、分布式 EC 的迁移 | 文本痕迹可被错误传播；需要证据/过期/校验 |
| M4 共识与互评 | MAS 共识、合作博弈、评审 | LLM 评审易共谋/自评；需要盲评 + 去身份 |
| M5 策略更新 | 元启发式参数控制、自适应算子 | 非平稳环境；一次一变量、预注册 |
| M6 通信拓扑 | 交互网络、分布式 EC 的通信图 | hub/mesh 的成本与收益随任务异质性变化 |

## 5. 可复现性 / 研究机会

- **可复现实验**：她的分布式 EC 工作强调按需评估、异步、昂贵评估——与 LLM 调用成本结构相似，可做「预算约束下的协调」实验；
- **CrowdEC**（TSC 2024）：众包式分布式优化，可类比异构 LLM worker 的调度与质量控制；
- **Distributed EC survey**：可提供分解/通信/异步的分类，用于设计 Chorus 调度器；
- **缺口**：这些工作大多假设可定义的目标函数与可重复评估；LLM agent 的输出是开放文本、评估有噪声、工具环境非平稳。研究线应测「机制在噪声/开放环境下的鲁棒性」，而不是直接套用收敛性证明。

## 6. 不要混淆：Wei Feng ≠ Feng-Feng Wei

检索中另有一篇 2026 年技术报告：

> Wei Feng, Meiling Chen, Boxiao Chen, Lu Liu, Bin Zi, Libin Ye, Xingyu Lu, Lei Xu, Jun Zhou, “Reducing Batch Makespan for LLM Agent Workloads through Inference-Environment Coordination”, arXiv:2611.16661, 2026.

作者是 **Wei Feng**（不是 Feng-Feng Wei），内容偏 LLM agent 批量执行的系统优化（KV cache、环境容量、CAAS、controlled replay、BFCL/SWE-bench/WideSearch/MCP-Atlas），与 Chorus 的调度/成本直接相关，但属于**相邻系统工作**，不要当作同一人的成果。

## 7. 下一步

1. 读综述全文，提取完整分类框架与比较维度；
2. 用她的框架重写 Chorus 概念矩阵，标出 LLM 场景不成立的前提；
3. 追 DBLP/ORCID 查找 2023–2026 的后续工作（尤其与 LLM agent 结合的）；
4. 选 1 篇可复现的分布式 EC 论文，做「成本约束下的调度」小实验；
5. 判断是否值得联系作者（先读全文，不空泛提问）。
