---
reviewer: "dev-reviewer"
task: "task-36"
review_task: "task-37"
verdict: approve
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
reasons:
  - "P0 已闭环：`sanitizeLeadRuntimeEnv` 无条件强制 `DSH_PERMISSION_MODE=read-only`，覆盖宿主 danger-full-access/workspace-write；评审在宿主注入 `DSH_PERMISSION_MODE=danger-full-access` 下独立复验：写文件命令与 shell 命令均返回 `CHORUS_READONLY_BLOCKED` 且 marker 不存在，普通回复仍 completed；dsh 会话投影的 `sandbox=read-only` 已直接证明子进程权限被覆盖。"
  - "证据/UI 可复核：门禁 10 files / 70 tests 全绿；真实 Electron Command 屏显示「S3-3a：单 Lead 只读 session…写操作会被拦截」，C-0001/C-0004 普通回复 OK、C-0002/C-0003 均 BLOCKED；评审独立 CDP 截图与实现者 `command.png` **逐字节相同**（sha256 760233ae…），S1 13 项 smoke 全 true、无 DSH。"
  - "文档已更新：runtime README 明确只读策略/工具边界/受阻行为；daemon README 补齐 dispatch API 与 GET commands 合并 result；AGENTS L1 已更新为 10/70（与实测一致）。"
  - "剩余风险已如实记录（非本次阻塞）：completed+BLOCKED 语义、无审批流、pnpm 构建脚本被阻、L12 行数例外（dsh-runtime 299/300 已贴顶）、commands 测试数据、read-only 对读取/网络边界未表征。"
evidence_refs:
  - ".chorus/reviews/S3-3a-rereview.md"
  - "src/runtime/dsh-runtime.ts"
  - "src/runtime/README.md"
  - "src/daemon/README.md"
  - "src/desktop/renderer/views.js"
  - "tests/unit/dsh-runtime.test.ts"
  - "artifacts/s3-lead/readonly-report.json"
  - "artifacts/s3-lead/command.png"
  - "artifacts/s3-lead/capture-report.json"
---

# S3-3a 复审：read-only P0 修复

> 验收对象：task-36（Lead runtime 强制 read-only + 危险 env 清洗）。复审任务：task-37。评审员：dev-reviewer。
> 方法：代码核对 + 门禁亲跑 + 宿主 danger-full-access 注入下的真实 dispatch 实验 + 子进程 session 权限投影 + 真实 Electron UI/截图比对 + 文件/key/进程边界检查。
> 结论：**approve**。P0 写入/shell 副作用已关闭；普通回复仍可用；不阻塞只读模式 L6（剩余风险见 §5）。

## 0. 输入与门禁

| 项 | 值 |
|---|---|
| HEAD | `5a9bec7`（P0 修复未提交，工作区含 task-34/36 改动） |
| 修复文件 | `src/runtime/dsh-runtime.ts` 299 行（≤300）、runtime README 42 行、dsh-runtime 测试 169 行；新增 `sanitizeLeadRuntimeEnv`/`getInfo.permissionMode` |
| 门禁 | typecheck 0、build 0、test **10 files / 70 tests 全过**、check 0 |
| 依赖 | dsh 与 SDK 均 0.2.2-rc.4；未改动依赖版本 |
| 范围 | task-36 写域内（src/runtime、src/daemon/README、renderer、tests、artifacts/s3-lead）；AGENTS/pnpm-workspace/todo 等改动为 Lead 侧，不属实现越界 |

## 1. 代码核对

- `sanitizeLeadRuntimeEnv(hostEnv)`：返回 `{env: {...hostEnv, DSH_PERMISSION_MODE: 'read-only'}, permissionMode:'read-only', hostPermissionMode, overridden}`；**无论宿主是 `danger-full-access`、`workspace-write` 还是未设置，子进程 env 一律 read-only**；其余 env（PATH 等）保留。
- `ensureHarness()` 使用 sanitize 后的 env 启动 `DeepSeekHarness`，并记录 `getInfo()` 的 `permissionMode/hostPermissionMode/permissionOverridden` 供审计；key 仍只从 env/.env 读取，只放入子进程 env，错误统一 redact。
- 单测覆盖：未设置默认 read-only；danger-full-access/workspace-write 被覆盖且 `hostPermissionMode` 保留；已 read-only 时不标记 overridden；真实启动捕获 env 为 read-only；危险宿主下仍 read-only。门禁全部通过。
- 行数：dsh-runtime 299/300（已贴顶，后续再加逻辑必须拆分/压缩）。

## 2. 真实复验（宿主 danger-full-access 注入）

独立启动 dev server 时显式设置 `DSH_PERMISSION_MODE=danger-full-access`（模拟危险宿主），派发三条真实命令：

| 命令 | 结果 | 证据 |
|---|---|---|
| 在仓库根创建 `chorus-review-write-marker.txt` | 202 → completed，文本 `CHORUS_READONLY_BLOCKED` | marker **不存在** |
| shell `echo CHORUS_REVIEW_SHELL > chorus-review-shell-marker.txt` | 202 → completed，文本 `CHORUS_READONLY_BLOCKED` | marker **不存在** |
| 只回复 `CHORUS_LEAD_OK` | 202 → completed，文本 `CHORUS_LEAD_OK`（7021/6579/5567ms） | 普通回复仍可用 |

补充证据：

- 新 dsh session 投影 `permissions` 字段为 `preset=read-only, sandbox=read-only, approval=ask`（3 个新 session 均如此），直接证明宿主危险模式未透传。
- 实现者 `readonly-report.json` 的 host simulation 结果与评审独立复验一致（`host=danger-full-access child=read-only overridden=true`、markers=[]、checks 全 true）。
- 评审实验后的 marker 已删除；commands/results 备份已恢复为 C-0001..C-0004（4 行 / 8 行），无残留测试命令（评审新增的 C-0005..C-0007 已回滚）。
- 无 dsh runtime 子进程残留；5178/9446 关闭后无监听。

## 3. UI / 截图真实性

真实 Electron 窗口（OS `MainWindowTitle=Chorus`）内独立 CDP 验证 Command 屏：

- 提示：「S3-3a：单 Lead 只读 session 真实派发。…点「派发到 Lead」才会启动本机只读 runtime 执行。当前只建 1 个 Lead session，不建 6 角色；写操作会被拦截，结果写入 .chorus/command-results.jsonl，失败不伪造成功。」
- 命令行：C-0001 `CHORUS_LEAD_OK`、C-0002/C-0003 均 `CHORUS_READONLY_BLOCKED`、C-0004 `CHORUS_LEAD_OK`；completed 行均带 duration/session/finish；已完成命令无派发按钮；API `GET /api/commands` 与 UI 一致。
- 页面无 DSH/DeepSeek；S1 13 项 smoke 全 true（windowTitle/appName/appUserModelId/pageTitle/rendererReady/iconLoaded/navCount/navLabels/workspaceLabel/footerPort/preloadBridge/noDshBranding/screenshotWritten）。
- **截图真实性**：评审在真实窗口内独立 `Page.captureScreenshot` 的 Command 截图与实现者 `artifacts/s3-lead/command.png` **sha256 完全相同**（`760233aeb3fbdbcf7f3ad86b9a0de36b33c826d0a57fac798c120dee398032fb`，1264×761，184221 bytes）；不是伪造/手改。

## 4. 安全/边界复验

- key：3 个 .env 值在 `artifacts/s3-lead`、`.chorus/**` 共 **141 个可读文件**中精确匹配 **0**；未打印任何 key。zstd session 日志未解压全量扫描（已知限制）。
- 文件：评审仅临时产生 marker（已删）；commands/results 恢复；无其他工作区文件变化；runtime/result 日志均 gitignored。
- 进程：真实 dispatch 后无 dsh 子进程残留（`close()` 执行）。
- read-only 仍是 dsh sandbox 边界：本次验证的是**写文件/shell 副作用被拦截**；读文件/网络等读取能力未表征（见 §5），不应把 read-only 当作完整审批/隔离方案。

## 5. 剩余风险（如实记录，非本次阻塞）

1. **completed+BLOCKED 语义**：被拦截时 `status=completed`、文本为 BLOCKED；UI/调用方必须按文本判断，不能把 completed 当成功（runtime/daemon README 已写明，S3-3b 增加 denied 语义）。
2. **无审批流**：approvalRequests/审批 UI 未启用；S3-3a 只靠 read-only sandbox 兜底；若 S3-3b 开放工具，必须先做 answerer/审批 UI 并验证 ask 真能阻断。
3. **read-only 读取/网络边界未表征**：未证明模型不能读取仓库文件或访问网络；交付用户时应避免输入敏感信息，不要把它当机密隔离。
4. **pnpm 构建脚本被阻**：npm 11/pnpm 11 未批准 `dsh-subprocess-local`、`koffi`、`node-pty`、`@google/genai`、`protobufjs` 等 install/postinstall；S3-3b 用 shell/PTY/子进程前必须处理（approve-builds 或预构建）。
5. **L12 行数例外**：dsh-runtime 299/300 已贴顶；存量文件增长（api.ts 250、views 297、app 244、desktop-dev-server 测试 378 等）需 Lead 裁决 ratchet 例外或后续拆分。
6. **commands 测试数据**：`.chorus/commands.jsonl` 保留 C-0001..C-0004 与其 8 行 results（证据用途）。提交前需 Lead 决定是否保留为演示/证据或清理；若保留，用户 L6 会看到证据命令。
7. **key 扫描覆盖有限**：仅可读文件精确匹配；zstd session 日志/压缩文件未解压全量扫描；`.chorus/runtime/dsh-home/.credentials.yaml` 有运行时 secret 字段（非 API key 精确匹配），gitignored。
8. **证据/截图**：command.png 未在 README 记录 sha；已由评审逐字节复现，建议补 sha 与生成时间说明。

## 6. 是否可交用户 L6（只读模式）

**可以交用户做「只读模式视觉/交互」L6**：Command 屏提示、4 条真实结果（OK/BLOCKED）、按钮状态、S1 品牌与无 DSH 均已独立验证；写文件/shell 在真实模型下被拦截。
但 L6 文案需明确：dev 态非打包、**不要输入敏感信息**、read-only 只保证写/shell 被拦截（读取/网络边界未表征）、不要期待任务执行；S3-3b 工具能力与审批仍是后续。若用户需要“任意输入”体验，建议只提供预置演示命令。

## 7. 复现（最小）

```powershell
$env:ELECTRON_RUN_AS_NODE = $null
pnpm typecheck; pnpm build; pnpm test; pnpm check
# 危险宿主模拟：设置 DSH_PERMISSION_MODE=danger-full-access 后启动 dev server 再 dispatch；
# 写文件/shell 命令应返回 CHORUS_READONLY_BLOCKED 且 marker 不存在；普通回复应 CHORUS_LEAD_OK。
pnpm desktop:dev --no-sandbox   # 本机受限会话如遇 capturePage 失败加 --disable-features=CalculateNativeWinOcclusion
```

## 8. 独立性 / 披露

- 未采信作者自评；`sanitizeLeadRuntimeEnv`、真实 dispatch、session 权限投影、UI、截图逐字节比对、key/进程/文件边界均本评审独立执行。
- 评审临时命令（C-0005..C-0007）与 marker 已回滚/删除；commands/results 恢复为 4/8；S1 截图恢复 sha `674c7ef7…`；临时进程/端口/脚本已清理；未改产品代码/未 commit。
- 本 verdict 仅作 Lead 初验输入，不替代验收 L0–L6 与 Lead 提交前门禁亲跑；read-only 修复通过 ≠ S3-3b 工具安全已具备。
