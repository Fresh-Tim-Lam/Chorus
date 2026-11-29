# T-0068 / D-271：Chorus 契约升级至 v10 与模型覆盖修复

## 用户给出的 v10 状态

```text
安装版 asar / exe 已替换为 v10
team_contract:
  contractVersion = 10
  pluginVersion = 10
v10 changelog = 7 项新 change
```

## 本机复验

调用 `team_contract` 前：

```text
declaration.contractVersion = 9
notice.status = outdated
notice.pluginVersion = 10
missingChanges =
  task-limit-removed
  spawn-child-start-failure
  model-routing-preflight
  child-model-audit
  model-selection-at-creation
  wake-start-failure
  wake-path-audit
```

## 写入

### team/plugin-contract.json

```text
schema = team-plugin-contract/v1
contractVersion = 10
reviewedChanges = 33 项
```

26 项旧变更保留；新增 7 项：

```text
task-limit-removed
spawn-child-start-failure
model-routing-preflight
child-model-audit
model-selection-at-creation
wake-start-failure
wake-path-audit
```

### team/model-overrides.json

所有活跃成员从：

```text
hy4-flash
```

改为：

```text
deepseek-flash
```

保留 `frontend-tester` 的 `deepseek-flash`（已退役成员）。

## 复验

调用 `team_contract` 后：

```text
declaration.contractVersion = 10
declaration.reviewedChanges = 33 项
notice = 未返回
missingChanges = 未返回
```

按实际返回记录：v10 声明已被插件接受，不再有 outdated/missing 声明债务。没有把“未返回 notice”虚报成字面量 `notice.status=ok`。

## v10 语义影响

```text
send_message 唤醒 inactive 成员会等待首轮，失败返回 TEAM_CHILD_START_FAILED
team_set_model 只对下一次新建 child Session 生效
inactive 旧成员保留 creation-time model
```

因此：

```text
旧 design-lead / team-architect 等 inactive 成员必须 retire 后同名 re-spawn，
才能让 deepseek-flash 覆盖在创建时生效。
```

## 边界

```text
不创建 team/protocols.json
不删除 D:\DeepSeek Harness.bak-20261129-223917
不改插件源码
不改产品代码/CSS/tests
```
