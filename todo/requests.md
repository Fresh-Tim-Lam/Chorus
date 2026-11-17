# 用户原话（append-only）

> 逐字保留用户需求与决策原话，禁止改写、概括或删除。结构化解读请写进 `plan.md` / `decisions.md` / ADR。

## 2026-11-16 初始化请求

> C:\Users\Lam Tim\.agents\skills\chorus-meta-spec\SKILL.md  初始化

## 2026-11-16 事实清单回答

**项目定位（原话）**：

> 多agent协作的harness（因为dsh agent team插件不完善，可以说完全不能用，在这个基础上改造又很slop，直接重构，并且用上更先进的思想，群体智能使得应付大型项目更好，应对研发更好）

**技术栈**：TypeScript/Node + pnpm

**团队**：先建契约与骨架，团队稍后建

**初始化范围**：P0 骨架 + L1 模板（M2=measure，其余 off，基线留空）

## 2026-11-16 产出形态问答

**用户问题（原话）**：

> 先确定我们的产出是dsh全新插件，还是dsh魔改之后的全新ide？

**用户选择（原话）**：

> 先D，我可以告诉你A可能行不通，你可以先去官方拉取dsh源码到本目录某个位置方便查阅

**目标**：先自用，后续再看。

## 2026-11-16 架构阻塞点回答

**用户原话**：

> agent没有团队划分，层次少，灵活性差，agent有上限，调度不灵活，自发性差等

**对 spike 范围的补充（原话）**：

> C1-C6  我感觉dsh 把单agent harness得很好，但是对于群体智能agent集群，我不清楚我们应不应该一步一步搓（架构上：个体agent harness的重构以及团队能力的适配，只挖来dsh已有的沙箱等零件）

## 2026-11-16 凭据存放要求

**用户原话**：

> sk-16bff135b6fa4f1e8fbcea82e03e3498存入根目录，git ignore

**处理**：写入根目录 `.env`（gitignored），提交前确认 `git check-ignore` 命中；仓库内只保留 `.env.example` 占位。

## 2026-11-17 研究线与 WEI FENG FENG

**用户原话**：

> 继续，然后准备组织团队专职负责多智能体论文科研，可以搜索WEI FENG FENG入手

**处理**：

- 继续 N1：integration_smoke 真实 DSH 3 sessions 跑通（3/3），报告已生成；
- 研究线：建立 `research/`（团队编制、议程、来源地图、Feng-Feng Wei 笔记）；
- 确认检索对象为 **Feng-Feng Wei**（华南理工，EC × MAS），并与同名/相邻的 **Wei Feng**（LLM agent 批量 makespan，arXiv 2611.16661）区分。
