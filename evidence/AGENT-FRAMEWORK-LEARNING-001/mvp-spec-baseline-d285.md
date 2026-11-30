# D-285：MVP 规格 v0.4 成为设计基线

## 用户确认

```text
R1：D-215 工作流页 UI 继续只读。
    FSM 在后端执行，工作流页不动。

R2：接受 v0.4 §5.11 最小 Workflow FSM 与验收权限。
    状态：待命→读上下文→执行→等结果→验收→完成，
    加 blocked/failed/cancelled。
    验收由系统 criteria + reviewer 判定，agent 不能自批。

R3：接受运行中 run 规则。
    旧 run 钉旧定义版本；
    新 run 用新 generation；
    active run 未结束时 apply 排队。
```

## 结论

```text
规格 v0.4 可作为设计/实现拆分输入。
control 通信语义仍 BLOCKED，未被本文件解锁。
```

## 实现前仍需 Lead/架构决定

```text
1. 定义存储位置与权威迁移（L13，未迁移字段禁止 apply）
2. 0029 tool registry 增加 editagent / architecture 组的 schema 变更，需 R1
3. schema/view owner
4. approvalRef 载体：复用 decision 还是新增最小 approval 记录
5. apply worker / FSM worker 部署与故障恢复
```

## 边界

```text
本文件不授权直接实现；
后续每个实现任务仍需独立任务、写域、门禁和评审。
```
