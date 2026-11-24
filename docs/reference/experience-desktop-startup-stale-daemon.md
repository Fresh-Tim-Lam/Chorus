# 经验：Chorus 启动时 `rendererReady, emptyState` 自检失败

> **用途**：记录 2026-11-24 “Chorus 无法启动：self-checks failed: rendererReady, emptyState” 的根因、定位过程、修复与预防规则。
> **目标读者**：用户、Lead、桌面壳 / daemon 维护者、后续遇到同类启动失败的 agent。
> **关联文档**：[`README.md`](README.md)、[`../../AGENTS.md`](../../AGENTS.md) §4 验收 L5/L6、[`../../src/desktop/app/startup-check.ts`](../../src/desktop/app/startup-check.ts)、[`../../src/daemon/http/server.ts`](../../src/daemon/http/server.ts)。
> **状态**：经验已收录（2026-11-24）；修复提交 `8907f98`；当前构建已通过 Electron smoke。

## 0. 一页结论

表象是桌面壳启动失败，实质是：

```text
旧 daemon 仍健康，但代码版本陈旧
→ 不认识新增的 /contracts/*.ts 路由
→ renderer 请求 /contracts/decision/category-runtime.ts 得到 404
→ 模块图加载中断
→ window.__CHORUS_RENDERER_READY__ 没有被置 true
→ 空态 DOM 也没有渲染
→ 启动自检报 rendererReady, emptyState
```

**不是** typecheck / build / 单测失败，也**不是**设计层缺失。

修复原则：renderer 运行时不得依赖“新 daemon 才有的路由”。编译产物必须由任意健康 daemon 都能静态服务。

## 1. 现象与影响

用户截图中的错误：

```text
Chorus 无法启动
Error: self-checks failed: rendererReady, emptyState
```

复现命令（开发机）：

```bash
pnpm build
node node_modules/electron/cli.js . --smoke
```

复现输出关键字段：

```json
{
  "checks": {
    "rendererReady": false,
    "emptyState": false
  }
}
```

CDP / 浏览器日志抓到：

```text
404 http://127.0.0.1:5178/contracts/decision/category-runtime.ts
```

影响：

- 桌面壳无法进入可用状态；
- 用户看到错误弹窗；
- 但 daemon 本身 “healthy”，不会被自动重启，因此旧进程会一直复用。

## 2. 定位过程

1. 先看启动自检输出，确认失败项只有 `rendererReady` 与 `emptyState`；
2. 用 `CHORUS_STARTUP_DIAGNOSTIC=1` 暂时让窗口不退出，保留 CDP target；
3. 用 CDP 监听 `Log.entryAdded` / `Network.responseReceived`，发现 `/contracts/decision/category-runtime.ts` 404；
4. 对照 daemon 启动时间：旧 daemon `pid=51572` 在前一工作日启动，早于 `/contracts/*.ts` 路由加入；
5. 停止旧 daemon 后 smoke 通过，确认是“健康但陈旧”的 daemon，而非 renderer 源码错误。

这个过程说明：**服务健康检查通过 ≠ 服务代码版本匹配**。

## 3. 根因分类

| 层面 | 结论 |
|---|---|
| 直接原因 | renderer 请求 `/contracts/*.ts`，旧 daemon 返回 404 |
| 架构原因 | renderer 模块图依赖新增 daemon 路由，形成启动版本耦合 |
| 检测缺口 | daemon 健康探测只看存活 / HTTP 可达，不看代码能力版本 |
| 可观测性缺口 | 启动失败只报检查名，不报浏览器 404 / 模块错误 |

## 4. 已实施修复

提交 `8907f98`：

1. 新增 `scripts/copy-renderer-contracts.mjs`：
   - build 后把 `dist/contracts/**/*.js` 复制到 `src/desktop/renderer/contracts/`；
   - 该目录是生成物，已加入 `.gitignore`。
2. renderer 中所有共享契约 import 改为：
   ```js
   ../../contracts/decision/... .js
   ```
   即走普通静态文件服务，不再请求 `.ts` 路由。
3. 保留 daemon 的 `/contracts/*.ts` 路由作兼容，但 renderer 不再依赖它。
4. 启动诊断增强：
   - index.html 捕获 `error` / `unhandledrejection` 到 `window.__CHORUS_BOOT_ERRORS__`；
   - Electron 主进程输出 renderer console；
   - startup-check 把 boot errors 放进 probe 文本；
   - `CHORUS_STARTUP_DIAGNOSTIC=1` 可让自检失败时不退出，便于 CDP 诊断。
5. 布局守卫豁免生成的 renderer contracts 目录，避免把构建产物当源码债务。

## 5. 验证

修复后：

```text
pnpm test    122 files / 874 tests
typecheck    OK
build        OK
check        OK

Electron smoke:
rendererReady = true
emptyState = "从左侧选择 Agent 或文件"
BOOT_ERRORS = []
```

用户操作：

```bash
pnpm daemon:stop
```

或完全退出 Chorus 后重开；新 daemon 会由壳自动拉起。

## 6. 预防规则

以后凡新增 renderer 运行时依赖：

1. 默认走**静态文件**，不要要求新 daemon 路由；
2. 跨 contracts / renderer 共享纯逻辑，必须经过 build 产物复制，且旧 daemon 可直接服务；
3. daemon 健康不等于版本匹配；出现启动自检失败时先抓浏览器 404 / console；
4. 启动失败信息必须包含可诊断线索，不能只给检查名；
5. 生成目录必须从 L12 行数检查与品牌扫描中明确豁免，但保留在 `.gitignore`。

## 7. 边界

本经验不主张：

```text
每次启动都强制杀掉旧 daemon
所有 stale daemon 都不健康
rendererReady=false 一定是 contracts 404
```

它只记录本次已证实的原因与处理方式；下次仍需按证据定位。
