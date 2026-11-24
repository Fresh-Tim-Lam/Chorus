# D28-L5 证据边界

本证据只证明：

```text
真实 DSH SDK 在 read-only 模式下
→ 首次 runLeadTurn 返回 completed / READY
→ 第二次调用恢复同一 sessionId
→ permissionMode=read-only
```

不证明：

- Electron GUI 中用户可操作；
- 六角色 worker pool 在真实 DSH 中并发调度；
- 团队自举 / chorus-dev status 切 active；
- 用户 L6 点检通过；
- 任何写操作、工具调用或 shell 权限可用。

凭据只记录来源 `.env` 与 `redacted:true`，不含 key/token。源脚本 sha 见 manifest.json。
