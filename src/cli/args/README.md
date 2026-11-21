# src/cli/args/ — CLI 参数解析

## 职责

- [`benchmark-args.ts`](benchmark-args.ts)：`chorus bench` / `chorus report` 的 `--profile/--runs/--out/--tasks/--config/--run` 解析。
- 从 `main.ts` 拆出以保持 CLI 根目录源码数量与行数棘轮。

## 边界

- 只做字符串到 `BenchmarkArgs` 的解析；不校验业务语义、不读文件、不输出。
- 不处理 `task` / `pre-read` 子命令参数（各自模块负责）。

## 依赖

- 无项目依赖；纯 TypeScript。

## 设计取舍

- 把“缺值/未知 flag”保留给下游既有行为；此函数只收集已知 flag，保持 main.ts 原语义。
- 参数解析独立后方便单测/复用，避免 CLI 入口膨胀。

## 约束

- 单文件 ≤300 行；不写文件/环境/网络。
