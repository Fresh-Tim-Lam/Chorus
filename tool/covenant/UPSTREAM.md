# Covenant Kit — 上游来源记录

- **上游仓库**：`D:\AAA_Project\Covenant`
- **上游版本**：`0.4.0`（见 `VERSION`、上游 `package.json`）
- **构建方式**：上游 `node scripts/build-kit.mjs` 生成 `dist/covenant-kit-0.4.0/`
- **引入日期**：2026-11-18
- **许可证**：MIT（以上游 `LICENSE` 为准；上游 README/package 当前声明 MIT）
- **本工作区用途**：只读使用，为 `arch/*.cvn.yaml` 提供 `check` / `build` / `ai brief` 等能力
- **调用入口**：`node tool/covenant/bin/covenant.mjs`
- **升级规则**：重新构建上游 kit → 整体替换 `tool/covenant/` → 更新本文件与 `VERSION` → 重跑 `arch` 校验

本目录不修改上游源码；契约源与生成物分别放在 `arch/` 与 `artifacts/`。
