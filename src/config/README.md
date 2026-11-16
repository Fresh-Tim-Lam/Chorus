# src/config/ — 运行时配置（骨架）

> **用途**：加载与校验 `.chorus/runtime.json`（资源预算 / 实验档位），供 orchestrator、worker 与基准 runner 读取。
> **目标读者**：orchestrator 实现者、实验执行者。
> **状态**：骨架；`runtime.ts` 已实现加载与校验，尚无消费者。

## 职责

- 读取 `.chorus/runtime.json` 并做 fail-loud 校验（reasoning effort、token/轮次/墙钟上限、档位字段）；
- 提供 `resolveProfile()`：档位字段覆盖 defaults；
- 不写配置、不静默回退非法值。

## 边界

- 不定义指标口径（`.chorus/metrics.yaml`）；
- 不实现 worker（`src/runtime/`）；
- 不读取密钥（`.env` 由运行环境提供）。

## 依赖

- 上游：Node 内置 `fs`；
- 下游：`src/runtime/`、`src/cli/`、`benchmarks/n1/`。

## 设计取舍

- 用 JSON 而不是 YAML：当前无需额外依赖，且字段少、校验明确；指标文件继续用 YAML（模板既有）。
- 校验失败直接抛错，不做默认值兜底——实验口径错误必须可见。

## 约束

- 改字段必须同步 `docs/experiments/n1-experiment-protocol.md` 与 experiment-log 预注册；
- 不把密钥写进本目录或配置。
