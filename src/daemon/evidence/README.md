# evidence（daemon 证据绑定监听）

## 职责

监听 workspace 下 `docs/` 与 `evidence/` 的文本文件变化，debounce 后调用 `rebindEvidenceRefsForFile`，把文件修改自动传播到所有引用它的决策证据。

## 边界

不写 `decisions.jsonl`；不自动 ack 重审；不自动通知团队“已执行”；不监听 `.chorus/`、`artifacts/`、`dist/`、`node_modules/`；监听自身产生的 overlay 不触发二次重绑。

## 依赖

依赖 `src/daemon/decisions/evidence-rebind.ts` 的绑定传播与 append-only overlay；使用 Node 内置 `fs.watch` / `readFileSync`，不新增依赖。

## 设计取舍

Windows 递归 `fs.watch` 不稳定，改为枚举已有子目录逐个 watch，并在 rename 事件后重扫补监听。300–600ms debounce 合并同文件连续事件；默认 450ms。env `CHORUS_EVIDENCE_REBIND_WATCH=off` 为 kill switch，默认开启。

## 约束

只处理工作区内可 UTF-8 读取且无 NUL 的文本文件；规范化为 workspace-relative POSIX path；错误不抛出中断 daemon，交给 onError 记录；写域仅为 `.chorus/evidence-bindings.jsonl`。
