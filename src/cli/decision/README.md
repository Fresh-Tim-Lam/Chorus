# decision CLI

## 职责

`chorus decision create --file <decision.json> [--base-url URL]` 创建决策；写入前调用 `src/contracts/decision/validation.ts` 的 `validateDecisionInput`，不实现第二套校验。

## 边界

agent 不 resolve；本命令只 create，通过 daemon HTTP 提交。产品证据有 `path` 必须带 `location`；`category=test` 的历史形状负例必须显式 `legacyLocateByExcerpt:true`，否则同样拒绝（D-114/D-140）。校验失败或离线只打印错误并设置非 0 退出码，不伪造成功。

## 依赖

依赖 `contracts/decision/validation.ts`（唯一校验口径）与 `runtime/decision/decision-client.ts`（HTTP 封装）。

## 设计取舍

CLI 只做文件读取、共享校验和 HTTP 提交；不复制 daemon 端校验规则，避免产品/test 证据边界出现第二套实现。

## 约束

不写真实 `.chorus/decisions.jsonl`；不自动 resolve / amend；不绕过 `category` 与 `legacyLocateByExcerpt` 白名单。
