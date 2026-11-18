# Covenant Kit 0.4.0

> 面向人机协作的软件工程契约图示工具（可移植包，无需 pnpm install）。

## 环境

- Node.js **≥ 20**（不需要 pnpm / 不需要网络）
- Windows 用 `bin\covenant.cmd`，macOS/Linux 用 `node bin/covenant.mjs`

## 5 分钟上手

```bash
# 1. 校验模板契约
node bin/covenant.mjs check templates/team-starter

# 2. 直接打开预构建查看器（可点选/缩放/拖拽/批注）
#    viewer/covenant.html —— 双击即可

# 3. 构建你自己的图（把 .cvn.yaml 放在一个目录里）
node bin/covenant.mjs check <你的目录>
node bin/covenant.mjs build <你的目录> -o out/covenant.html

# 4. 本地编辑服务（图上改批注 → 一键写回 .cvn.yaml，带 .audit 备份）
node bin/covenant.mjs serve out --edit --open

# 5. 文件夹版（一整套图：index.html + manifest + views/*.svg）
node bin/covenant.mjs bundle <你的目录> -o out/site
```

## 目录

| 路径 | 内容 |
|---|---|
| `bin/covenant.mjs` | 单文件 CLI（check / render / build:html / bundle / edit / serve / patch-check / index / adr / ai / doctor） |
| `viewer/covenant.html` | 由 team-starter 模板预构建的自包含查看器（双击可开） |
| `templates/team-starter/` | 复制这个目录开始：covenant.yaml + arch/system.cvn.yaml |
| `examples/` | quickstart / payments / topology-junction 示例 |
| `docs/` | 格式规范、编辑与部署、模块 owner 规范 |
| `inbox-template/` | 需求反馈模板（交给 Covenant 侧收件箱） |

## 反馈

按 `inbox-template/_TEMPLATE.md` 写需求文件，交给 Covenant 团队；或直接提到 Covenant 仓库 `todo/inbox/ALLELab/`。

## 已知边界

- 查看器为单文件离线 HTML；编辑写回需要本机 loopback 服务（`serve --edit`）；
- 批注删除/编辑走"导出补丁 / 写回"，不直接改文件；
- 仅支持 Node 20 的 ESM CLI；Windows/macOS/Linux 均可。
