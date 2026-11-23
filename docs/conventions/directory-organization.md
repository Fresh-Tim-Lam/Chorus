# 目录组织契约（directory-organization）

> **用途**：规定 Chorus 仓库的目录职责、根目录白名单、临时产物归属与文件夹 README 语料要求；任何新增 / 移动 / 删除文件前先读本文件。
> **目标读者**：所有 Agent 与维护者。
> **关联文档**：[`docs-management.md`](docs-management.md)（文档索引规则）、[`../../scripts/check-layout.mjs`](../../scripts/check-layout.mjs)（自动检查）、[`../../AGENTS.md`](../../AGENTS.md) §0.5 L12（文件粒度）。

## 1. 顶层目录职责

| 目录 | 职责 | 备注 |
|---|---|---|
| `src/` | 正式源码；子目录 = 语义模块 | 每个模块目录必须有 README 五段语料 |
| `tests/` | 单元 / 集成 / 端到端测试 | 与 `src/` 模块对应，不混入源码 |
| `docs/` | 文档中心 | 子目录职责见 `docs-management.md` |
| `team/` | 团队运行痕迹：派发日志、记忆卡 | append-only 文件不改写 |
| `todo/` | 活跃计划、决策索引、用户原话 | 需求解读角色维护 |
| `.chorus/` | 指标与开关、事件日志、痕迹、评审 | 指标/开关唯一事实源 |
| `arch/` | 图示契约（Covenant 看板与校验） | 待接入，当前只有 README |
| `scripts/` | 可复用开发脚本 | 不放临时脚本 |
| `resources/` | 随项目分发的静态资源 | 不放大体积临时文件 |
| `config/` | 本机配置样例 | 真实配置 gitignore |
| `packaging/` | 打包发布脚本与配置 | 唯一入口待建 |
| `benchmarks/` | 基线与基准数据 | 指标基线原件与计算结果 |
| `artifacts/` | 全仓唯一临时区（生成/可重建工作文件） | 必须 gitignore |
| `evidence/` | 正式证据根：实验/验收/决策绑定、持久、可复核、append-only | 可 commit；修正走 `amendments/` |
| `logs/` | 调试日志 | 必须 gitignore |

> 语义裁决（D-110）：即使某些 agent 会占用或使用 `evidence/` / `logs/`，也不把二者并入 `.chorus/`。`.chorus/` 是工作区运行数据，不是正式证据或调试日志的家；读写权限由任务 write_scopes 决定，不按“谁使用就归谁”移动目录。

## 2. 根目录白名单

根目录只允许：`README.md`、`README.en.md`、`AGENT.md`、`AGENTS.md`、`package.json`、`tsconfig.json`、`vitest.config.ts`、`pnpm-workspace.yaml`、`.gitignore`、`.gitattributes`、`.editorconfig`、`.env` / `.env.example`（本地密钥，`.env` gitignore）、LICENSE（待定）、CI 配置目录、以及 §1 的顶层目录（含 `research/`、`evidence/`）。其他文件一律归位到对应子目录。

## 3. 临时文件铁律

- 名字带 `tmp` / `debug` / `diag` / `repro` / `test`（非正式测试） / `_` 前缀且非正式产物的一次性脚本、截图、诊断输出 → 一律 `artifacts/`；
- **禁止**出现在：仓库根、`src/`、`scripts/`、`packaging/`、`docs/` 正文目录、`arch/`；
- 调试日志 → `logs/`；正式测试 → `tests/`（不得放 `artifacts/`）；
- `.gitignore` 已含 `artifacts/*`、`logs/*` 与根级兜底模式（`/diag-*.json`、`/test-*.html`、`/shot-*.png` 等）。

## 4. 文件夹 = 语义单元（粒度原则）

1. 单文件承载的内容粒度尽量小；
2. **用文件夹承载语义身份**，文件只是实现细节；索引锚点在文件夹（模块），不要求文件内索引；
3. 每个模块文件夹必须配 README，包含五段语料：
   - **职责**：这个文件夹是什么、负责什么；
   - **边界**：不负责什么、与谁相邻；
   - **依赖**：上游依赖、下游被谁依赖；
   - **设计取舍**：为什么这样拆、替代方案为何不选；
   - **约束**：硬限制（性能、协议、写域、禁止事项）。
4. 新源码文件 ≤300 行、测试文件 ≤400 行；存量文件只许减不许增（棘轮，见不变量 L12）；
5. 引用写「文件夹/文件」，禁止「文件:行号」作为长期指针。

## 5. 检查与修复

- 自动检查：`node scripts/check-layout.mjs`（根白名单、每目录 README、docs 索引登记）；
- 任务收尾必须跑一次；CI 接入后作为门禁（P0-5 任务）；
- 发现越权文件：移动到正确目录并同步索引，不得只删不迁移（除非确认是废弃生成物）。
