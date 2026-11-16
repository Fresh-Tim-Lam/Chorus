# src/policy/ — 策略表（骨架）

> **用途**：M5 策略更新的运行时：加载 / 校验 `.chorus/metrics.yaml` 的 `policy` 段，记录变更与实验关联，执行回滚（revert）。
> **目标读者**：Lead、policy owner。
> **状态**：骨架，未实现（M5=`off`，`apply_mode: suggest`）。

## 职责

- 读取策略槽：`dispatch.owner / dispatch.topology / review.level / memory.cards / prompt.template / route.escalation`；
- 校验变更合法性：一次一个变量、窗口内最多 1 次、必须有实验 id 与预注册；
- 生成变更建议（suggest 模式不自动应用）；
- 记录变更历史，支持 revert 回滚。

## 边界

- 不做自动调参（平台无重放/随机化，credit assignment 天然弱）；
- 不绕过实验预注册直接改策略；
- 不覆盖 `AGENTS.md` 的强制条款（策略只能改「怎么做」，不能改「必须做」）；
- 不把口头规则当策略。

## 依赖

- 上游：`.chorus/metrics.yaml`（策略表）、`docs/experiments/experiment-log.md`（实验结论）；
- 下游：`src/team/`（派发/路由）、`src/review/`（评审级别）、`src/metrics/`（漂移指标 G26/G27）。

## 设计取舍

- 策略表是配置，不是代码：改文件 + commit + 实验 id，回滚用 git revert；
- suggest 模式优先：先给建议，人类/Lead 决策后再改；
- 震荡检测交给 G27（只作信号，不作惩罚）。

## 约束

- 任何影响「谁做 / 怎么做 / 谁验收」的规则必须进策略表；
- 一次只改一个变量；窗口未预注册不得改；
- 样本不足保持现状，不得声称「策略有效」。
