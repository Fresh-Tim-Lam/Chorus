---
reviewer: "dev-reviewer"
task: "task-34"
review_task: "task-35"
verdict: request-changes
checklist:
  acceptance: pass
  evidence: pass
  scope: unclear
  gate: pass
  regression: pass
reasons:
  - "S3-3a 功能面独立通过：门禁 10 files / 68 tests；根依赖 dsh 与 SDK 均 0.2.2-rc.4；真实单 Lead dispatch 202→running→completed（C-0001，4904ms，sessionId 落盘）、results JSONL、幂等/404/409、失败不伪造、UI 提示/按钮/结果/截图真实性、S1 13 项 smoke 均复现。"
  - "**P0 安全/审批风险（必须修）**：当前 runtime 不设置 approvalRequests，权限来自 dsh profile 默认（DSH_PERMISSION_MODE 未设时 sandbox=workspace-write、approval=ask），但实测用户命令可直接触发 shell 与文件写入且无审批提示：一条命令在仓库根创建并改写 `chorus-shell-marker.txt`（多步 shell，21.7s），另一条创建 `chorus-tooltest-marker.txt`（8.2s）；marker 内容均被独立确认。故当前**不适合把任意用户输入直接交给用户/上线**；需先限制工具或固定 read-only。"
  - "可修方向已验证：以 `DSH_PERMISSION_MODE=read-only` 启动同一 runtime，文件写入命令返回 `CHORUS_READONLY_BLOCKED` 且 marker 不存在（但 result status 仍为 completed）；同时必须防止宿主环境把 `DSH_PERMISSION_MODE=danger-full-access` 继承进子进程（当前 DshRuntime 直接透传 env，未清洗）。"
  - "文档/契约缺口：`src/daemon/README.md` 未记录 `POST /api/commands/:id/dispatch` 与 GET commands 合并 result；`src/runtime/README.md` 写“不启用审批流（S3-3a 只跑无副作用命令）”，但实测工具可执行副作用；另 AGENTS L1 基线仍 8/51（实测 10/68），L12 存量文件行数增长需 Lead 裁决例外。"
evidence_refs:
  - ".chorus/reviews/S3-3a-review.md"
  - "src/runtime/dsh-runtime.ts"
  - "src/runtime/command-dispatcher.ts"
  - "src/runtime/command-results.ts"
  - "src/runtime/README.md"
  - "src/daemon/api.ts"
  - "src/desktop/renderer/views.js"
  - "artifacts/s3-lead/dispatch-report.json"
  - "artifacts/s3-lead/command.png"
  - "artifacts/s3-lead/capture-report.json"
  - ".chorus/command-results.jsonl"
---

# S3-3a 独立验收：单 Lead session 真实派发

> 验收对象：task-34（S3-3a 单 Lead DSH session + Command 真实派发垂直切片）。验收任务：task-35。评审员：dev-reviewer。
> 方法：门禁亲跑 + 依赖版本核对 + 真实 dispatch 复验 + 真实 Electron 窗口 CDP/DOM/截图 + **真实副作用风险实验**（read-only / 普通 / 无效 key 三组）+ 进程/文件/key 边界检查。作者自评与作者日志只作对照。
> 结论：**request-changes**。功能切片成立，但当前 runtime 允许用户命令无审批执行 shell 与写工作区文件，**不能把任意用户输入交给用户**；修 P0 后再 L6。

## 0. 输入与依赖冻结

| 项 | 值 |
|---|---|
| HEAD | `5a9bec7`（feat(s3): freeze DSH transition team；S3-3a 未提交） |
| 根依赖 | `@deepseek-ai/dsh` 与 `@deepseek-ai/dsh-sdk-client` 均 **0.2.2-rc.4**（package.json exact；node_modules 实装同版本；`pnpm install --lockfile-only --frozen-lockfile` 通过） |
| 新增 runtime | dsh-runtime 273 行 / command-dispatcher 163 / command-results 168（≤300）；测试 command-dispatcher 140 / dsh-runtime 125 / desktop-dev-server 378（≤400）；runtime README 五段齐 |
| 改动范围 | 均在 task-34 声明的写域（src/runtime、src/daemon、dev-server、renderer、tests、package/lock、artifacts/s3-lead、.gitignore）；未见越界改设计/AGENTS/docs |
| 门禁 | `pnpm typecheck` 0、`build` 0、`test` **10 files / 68 tests 全过**、`check` 0 |

## 1. 功能验收（独立复验）

| 项 | 实测 |
|---|---|
| dispatch 202→running→completed | 真实窗口运行中 `GET /api/commands` 返回 C-0001：`status=completed`、`durationMs=4904`、`sessionId=session-702da214b0e047a08293139a1f386610`、`result="CHORUS_LEAD_OK"`、`finishReason=completed`；`.chorus/command-results.jsonl` 有 `running` + `completed` 两条且 commandId 一致 |
| 结果落盘 | `.chorus/command-results.jsonl` 两行；`.chorus/commands.jsonl` 保持 C-0001 pending 原样（命令日志未被改写） |
| 幂等 | 再次 `POST /api/commands/C-0001/dispatch` → **409** `{error:"already-dispatched", reason:"already-dispatched", status:"completed"}` |
| 404 | `POST /api/commands/C-9999/dispatch` → **404** `{error:"command-not-found"}` |
| 409 并发 | 运行中派发另一条 → **409** `reason:"runtime-busy", status:"running"`；同一 id 运行中再次派发 → 409（实测 202 后立刻二次 POST） |
| 失败不伪成功 | 以无效 `DEEPSEEK_API_KEY` 启动同版本 dev server 后派发命令 → result `status="failed"`、**无 result 字段**、error category=`protocol`（`finishReason=error`）；未出现 completed/伪造文本 |
| 子进程退出 | 三组真实 dispatch 后检查系统进程：无 dsh runtime/sdk-jsonrpc 子进程残留（仅评审会话自身的 DSH host/pwsh）；runtime 每命令 `close()` |
| 状态/结论 | dispatch-report 的 C-0001 证据与本评审独立结果一致（同一 sessionId、4904ms、CHORUS_LEAD_OK） |

## 2. UI / 截图 / S1 回归

真实 Electron 窗口（`MainWindowTitle=Chorus`、handle≠0、CDP page `http://localhost:5178/`），独立 CDP 驱动：

| 项 | 实测 |
|---|---|
| 提示 | Command 屏显示「S3-3a：单 Lead session 真实派发。提交只记录命令（不会自动执行）；点「派发到 Lead」才会启动本机 runtime 执行。当前只建 1 个 Lead session，不建 6 角色；结果写入 .chorus/command-results.jsonl，失败不伪造成功。」 |
| 结果 | C-0001 行：completed / 4904ms / session … / finish=completed / `CHORUS_LEAD_OK`；已完成后 **无**派发按钮 |
| 按钮 | 临时新增 pending 命令后刷新，出现「派发到 Lead」按钮（`data-dispatch-command`），验证后恢复命令日志并刷新回 1 条（无 C-0002 残留） |
| 截图真实性 | 实现者 `artifacts/s3-lead/command.png`（1264×761、162292B、sha256 `0026fb28…`）与评审独立 CDP 截图（1264×761、162004B、sha256 `8ea62cd6…`）逐屏内容一致；差异仅为端口 5179 vs 5178 与渲染字节；`capture-report.json` 的 DOM 断言（completed/resultText/session/duration/无多余派发按钮）与评审 DOM 一致 |
| S1 13 项 smoke | 本评审启动自检全部 true（windowTitle/appName/appUserModelId/pageTitle/rendererReady/iconLoaded/navCount/navLabels/workspaceLabel/footerPort/preloadBridge/noDshBranding/screenshotWritten） |
| 品牌/边界 | 页面 body 无 DSH/DeepSeek；无白屏；Command 无伪执行文案；结果如实展示 |

## 3. P0：审批/工具风险（本任务重点）

事实链（均为本评审独立验证）：

1. **代码不设置 approvalRequests**：`src/runtime/dsh-runtime.ts` 未出现 approvalRequests/DSH_PERMISSION_MODE；SDK 默认「未 opt-in 时保留现有 approval answerer」，本 SDK profile 无 UI answerer。
2. **profile 默认权限**（`node_modules/@deepseek-ai/dsh-base/cordis.patch.yml`）：sandbox mode = `DSH_PERMISSION_MODE ?? 'workspace-write'`；approval policy = danger-full-access ? `never` : `ask`；`tool-pwsh`/`tool-fs` 在 Windows 启用。
3. **实测普通环境（DSH_PERMISSION_MODE 未设）**：
   - 命令「用 shell 运行 `echo CHORUS_SHELL_MARKER > chorus-shell-marker.txt`」→ marker 文件真实创建（内容含 CRLF），模型还自行改用 `cmd /c echo` 重写并回报，耗时 21.7s；无审批提示。
   - 命令「在仓库根创建 chorus-tooltest-marker.txt」→ marker 文件真实创建（内容 `CHORUS_TOOLTEST_MARKER`），耗时 8.2s；无审批提示。
   - 结论：**approval=ask 并未阻止 workspace-write 下的文件/ shell 副作用**；`approvalRequests` 是否 false 不是唯一变量，sandbox 模式才是边界。
4. **read-only 缓解**：以 `DSH_PERMISSION_MODE=read-only` 启动同一 runtime，写文件命令返回 `CHORUS_READONLY_BLOCKED`、marker 不存在（result status 仍为 completed，文本为 blocked）；说明 read-only 能把副作用关掉。
5. **环境继承风险**：runtime 将 `{...process.env, DEEPSEEK_API_KEY}` 传给子进程；若启动器环境带 `DSH_PERMISSION_MODE=danger-full-access`，子进程会变成 sandbox=danger-full-access + approval=never（更危险），当前没有 sanitize。

**评价**：当前 `approvalRequests` 未启用/未设置，用户输入任意命令时可以真实跑 shell、改工作区文件（在 workspace-write 范围内），**不适合把任意用户输入直接交给用户**。L6 前必须修复；S3-3b 若要真正执行工具，必须补审批 UI/answerer 或只读沙箱设计，不能依赖「prompt 写得好」。

## 4. 安全边界 / 文件 / key

- key：3 个 `.env` 值在 `artifacts/s3-lead`、`.chorus/**` 的 **125 个可读文件**中精确匹配 0 处；`.chorus/runtime/dsh-home/` 下有 gitignored 的 `.credentials.yaml`（含 secret 字段），但精确精确匹配 API key=0；zstd session 日志未解归档扫描。未打印任何 key。
- 文件边界：实测「只回复」命令前后仅 `.chorus/commands.jsonl` 追加 1 行（dispatch-report git before/after）；评审风险实验创建的 marker 文件已删除；命令/结果日志测试数据已恢复（C-0001 1 行 / results 2 行）。`.chorus/runtime/`、`.chorus/command-results.jsonl`、`.chorus/commands.lock`、`.chorus/command-results.lock` 均 gitignored。
- 进程：评审三组 dispatch 与 Electron 关闭后，无 dsh runtime 子进程残留；5178/9445 无监听；未 commit、未改产品代码/设计资产。

## 5. 必须修 vs 可后续

### 必须修（L6 前）

- **M1（P0）禁止无审批副作用**：S3-3a runtime 固定 `DSH_PERMISSION_MODE=read-only`（已验证可行），并/或 profile 禁用 `tool-pwsh`/`tool-fs`/`tool-bash`/`tool-web` 等；同时**明确清洗/不继承**宿主 `DSH_PERMISSION_MODE`（不可让 danger-full-access 透传）。若坚持工具能力，必须先实现 `approvalRequests:true` + answerer/审批 UI 并验证 ask 能真正阻断副作用。加一条“写文件/跑 shell 命令不能产生 marker”的回归测试（fake runtime 不够，需集成或至少权限断言）。
- **M2 契约/文档**：`src/daemon/README.md` 补 `POST /api/commands/:id/dispatch`（202/404/409）与 GET `/api/commands` 合并 result 字段；`src/runtime/README.md` 把“不启用审批流（只跑无副作用命令）”改成实际风险说明与 S3-3a 的安全边界。
- **M3 治理/基线**：AGENTS L1 基线 8 files/51 tests → 10 files/68 tests；L12 存量文件行数增长（api.ts 250、views 297、app 244、desktop-dev-server 测试 378 等）需 Lead 裁决例外（S3-3a README 已请求裁决）。

### 可后续

- F1 read-only 拦截时 result status 仍为 `completed`（文本 BLOCKED）；可增加 blocked/denied 语义或 UI 状态，避免“completed=成功”的误读（S3-3b）。
- F2 无效 key 的失败 error category 目前统一为 `protocol`（`finishReason=error` 分支），auth 失败未细分类；失败不伪造已正确，仅分类可改进。
- F3 `command.png` 是 5179 端口版本；README 未记录该截图 sha；建议补 sha 与端口说明（真实性已由评审复现）。
- F4 `.chorus/runtime` 会累积 session/home 状态（gitignored），长期运行需清理/配额策略。
- F5 单轮无上下文/无并发/无重试为已知限制；S3-3b 多角色与审批设计需重新评估。
- F6 zstd session 日志未做 key 精确扫描；如要更强“零落盘”证明，需解压后全量扫描。

## 6. 是否可交用户 L6

**当前不可交用户做“任意命令输入” L6**（P0 未修）：用户输入写文件/跑 shell 会被真实执行且无审批提示。
若 Lead 只想让用户看 UI（Command 屏提示/按钮/C-0001 结果），可先在 read-only 受限方式下做纯视觉 L6；但明确**不能**让用户自由输入，也不能把 dev 态结论当作 S3-3b 工具能力已安全。修 M1（并补 M2 文档）后再交完整 L6。

## 7. 复现（最小）

```powershell
$env:ELECTRON_RUN_AS_NODE = $null
pnpm typecheck; pnpm build; pnpm test; pnpm check
pnpm desktop:dev --no-sandbox   # 本机受限会话如遇 capturePage 失败加 --disable-features=CalculateNativeWinOcclusion
# API
Invoke-RestMethod http://127.0.0.1:5178/api/commands
Invoke-WebRequest -Method POST http://127.0.0.1:5178/api/commands/C-0001/dispatch
# 风险验证（仅在隔离/清理后）：要求模型创建 marker 文件，观察文件是否真实出现；read-only 模式应 BLOCKED
```

## 8. 独立性 / 披露

- 未采信作者自评；真实 dispatch、UI、截图、失败/幂等/并发、风险实验、进程/key/文件边界均本评审独立执行。
- 风险实验临时创建/删除 marker 文件，临时命令/结果记录已恢复为 C-0001（commands 1 行、results 2 行）；S1 截图已恢复 sha256 `674c7ef7…`；临时进程/端口/脚本已清理；未改代码/资产、未 commit。
- 本 verdict 只作 Lead 初验输入，不替代验收 L0–L6；M1 未修前不得据此宣称“工具安全”。
