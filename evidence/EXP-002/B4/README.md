# evidence/EXP-002/B4/ — B4 正式证据（B 臂测量对照 + 用户 L6）

> **用途**：保存 EXP-002 **B4** 的正式、可复核证据：C0（S1a）/C1（B vendor）真机 CDP 测量、双投影签名/自证/sabotage、fixture manifest、env、L6 记录、reviewer verdict、B4 报告。
> **目标读者**：Lead、用户、实验负责人、dev-reviewer、审计/复核者。
> **关联**：[`../../README.md`](../../README.md)（evidence 根语义）、[`../README.md`](../README.md)（EXP 索引）、[`../../../docs/experiments/exp-002-memoria-preview-protocol.md`](../../../docs/experiments/exp-002-memoria-preview-protocol.md) §4.5/§8/§9（B4 契约/命令/证据）、[`../../../docs/experiments/experiment-log.md`](../../../docs/experiments/experiment-log.md) EXP-002、[`../../../docs/architecture/skills/cdp-real-machine-evaluation.md`](../../../docs/architecture/skills/cdp-real-machine-evaluation.md)（CDP6 证据根）。

## 职责

- 承载 B4 的**正式证据**（append-only、可 commit），供 dev-reviewer 独立复核与 Lead L5/结论使用。
- 固定文件结构/schema（见下），保证 result JSON 的 `evidenceRoot` 指向本目录、每条结论可回链到 artifact。
- 记录 B4 与 EXP-002 协议/停止条件的对应关系；不替代协议/EXP 结论。

## 边界

- **不是** runner 工作区：`artifacts/experiments/EXP-002/work/` 放临时/可重建文件；正式证据只在本目录。
- **不是** EXP 协议/结论：协议在 `docs/experiments/`；本目录只存证据与 B4 报告。
- B4 只做 **B 臂测量对照 + 用户 L6**；citation 精确选区归 **B3**（证据在 `evidence/EXP-002/B3/`，B4 只消费指针）；AOCI/KP 归 **BKL-01**；不做 daemon 拆分。
- 不复制 Memoria 证据/截图；不伪造 L6/用户结论；不放 secret/隐私。

## 依赖

- 协议：`docs/experiments/exp-002-memoria-preview-protocol.md` v0.3（B4 R1–R5/停止条件/证据路径）。
- CDP 方法：`docs/architecture/skills/cdp-real-machine-evaluation.md`（CDP6 默认 `evidence/<exp>/<phase>/`）。
- 命令入口（B4 交付）：`artifacts/experiments/EXP-002/b4.mjs`、`signature.mjs`、`sabotage.mjs`；正式输出 `--evidence-root evidence/EXP-002/B4`。
- reviewer：`docs/conventions/review-protocol.md`；Lead 亲跑 L5。

## 设计取舍

- **固定结构**：result/screenshot/signature/sabotage/ready-self-test/reviewer/b4-report 分开，便于机器/人工复核；不把所有内容塞一个大 JSON。
- **result JSON 必带 `evidenceRoot`**：防止证据被搬走/写回 artifacts；schema_error 即无效。
- **manifest 前后 sha**：fixture 冻结，前后比对；任何漂移 FAIL。
- **reviewer-verdict 独立**：非作者 reviewer；不采信实现者自报。
- **amendments**：证据写入后不改；修正只追加 `amendments/` 并标注 `supersedes`/`reason`。

## 约束

- 路径固定：`evidence/EXP-002/B4/`；不得写回 `artifacts/` 作为正式证据。
- 写入后不可修改；修正走 `amendments/`；不删除历史证据（合规删除须记录）。
- 必须包含：`README.md`、`manifest-before.json`、`manifest-after.json`、`env.json`、`result-*.json`、`screenshots/`、`signature/`、`sabotage/`、`ready-self-test/`、`security/`、`reviewer-verdict.json`、`b4-report.md`、`limitations.md`。
- result JSON 必含：`schema`、`evidenceRoot`（=`evidence/EXP-002/B4`）、`expId`、`phase`、`mode`、`credential`、`env`、`build/commit`、`target`、`fixture`、`assertions`、`limitations`、`createdAt`；缺字段=无效。
- 只做 B4 范围；citation/L6 之外的结论不在此宣告；B4 完成 ≠ EXP accept。

## 文件结构（planned，未产出数据）

```text
evidence/EXP-002/B4/
  README.md
  manifest-before.json        # fixture sha256/bytes/lines/env
  manifest-after.json         # 测量后 sha 复核
  env.json                    # OS/Node/Electron/commit/窗口/缩放/网络/硬件
  result-<arm>-<fixture>.json # arm=s1a|memoria-vendor；含 evidenceRoot
  screenshots/                # 真机截图（命名含 arm/fixture/step）
  signature/                  # signature.json / signature-self-test.json
  sabotage/                   # sabotage 用例结果（必须 FAIL）
  ready-self-test/            # S0–S3 就绪自证
  security/                   # xss.json / CSP 检查
  l6.json                     # 用户 L6 盲评记录（仅记录，不替代技术门禁）
  reviewer-verdict.json       # dev-reviewer 独立 verdict
  b4-report.md                # B4 报告（含限制/结论候选）
  limitations.md              # 量具盲区/未覆盖/环境限制
  amendments/                 # 仅修正时追加（不覆盖原证据）
```

## 当前状态

- 2026-11-22：目录/规范建立（task-217）；**尚无正式证据**，B4 仍未开跑；等待 B1/B2/B3 与 B4 工具就绪后按协议落证。
- dev-reviewer 暂停，待本目录/协议 v0.3 产出后恢复。

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-22 | 首版：建立 B4 正式证据目录/结构/result schema/append-only 规则，迁移自 artifacts（task-217，slow-leader）。 |
