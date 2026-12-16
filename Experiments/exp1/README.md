# exp1 — 计算链 + 提示词压缩实验

用 OpenAI Chat Completions（tools 声明）让模型把 `(12 + 30) × 4` 拆成 `add` / `multiply` 两次工具调用，
并通过跟踪**思考链里的问句**反向修改提示词，把整条链压进「一条回复两个调用 + 一次收口」的两轮结构。

## 目录

```
exp1/
├── script/trial.ts   实验脚本：请求、执行工具、落盘、问句采集、台账
├── .raw/             每次运行最新一轮的原始报文（NN-request.json / NN-response.json，运行前清空）
├── questions.jsonl   问句样本池，一行一个从 reasoning_content 抽出的问句
├── runs.jsonl        运行台账，一行一次运行（轮数 / token / 问句数）
├── README.md         本文件：怎么跑、产物是什么
└── report.md         实验报告：方法论、数据、结论、局限
```

## 运行

```powershell
node Experiments/exp1/script/trial.ts
```

Node ≥ 22 可直接执行 `.ts`，无需编译。可用环境变量覆盖端点与模型：
`OPENAI_BASE_URL`、`OPENAI_MODEL`（默认 `https://tokenhub.tencentmaas.com/v1/chat/completions` + `hy4-flash`）。
密钥读取自 `Experiments/hy4flash.txt`，不落日志、不进报文。

批量采样（观察稳定性）：

```powershell
1..5 | ForEach-Object { node Experiments/exp1/script/trial.ts }
```

## 验收标准（两轮制）

1. 第一次响应在**同一条 assistant 消息**里返回两个 `tool_calls`，第二个的 `a` 引用第一个的 `tool_call_id`；
2. 第二次请求带完整历史（assistant + 两条 tool 消息），响应为 `finish_reason=stop` 并给出 168；
3. 第二次响应即结束，不产生第三次请求。

## 关键常量（`script/trial.ts` 顶部）

| 常量 | 作用 |
|---|---|
| `SYSTEM_PROMPT` | 唯一的行为指令，只写 schema 表达不了的执行器语义 |
| `USER_PROMPT` | 仅一个计算式 `计算 (12 + 30) × 4` |
| `MAX_ROUNDS` | 循环上限（5），防死循环 |
| `TOOLS` | `add` / `multiply`，操作数为 `number \| string`，另带必填 `tool_call_id` |
| `EXP1_WRONG` | 故障注入：设为工具名（如 `add`）时该工具返回值故意 +1，用于观察模型是否复算 |

## 产物字段

`questions.jsonl`：`{ts, run, round, question}` — 抽句规则见 `extractQuestions()`（问号结尾或含“是否/能不能/怎么/如何/为什么”等）。

`runs.jsonl`：`{ts, run, finish, rounds, questions, prompt, completion, total}` — token 为本次运行**各轮累加**（prompt 每轮重传，故真实计费量）。

`.raw/`：`01-request.json` 是实际发送的请求体（含 tools 与全部历史），`01-response.json` 是服务端原样返回（已美化缩进），用于逐字段核对协议。

## 边界

- 只在 `Experiments/exp1/` 内写文件；密钥文件是只读输入。
- 每次运行会清空 `.raw/`，但 `questions.jsonl` / `runs.jsonl` 只追加，用于跨版本比较。
