# src/desktop/shell/

> **状态**：B5 已迁入（task-100）；preload.ts 入口保持根目录。

## 职责

壳内工具：DevTools 快捷键/启动开关与壳级辅助（目标语义）。

## 边界

不做 daemon 控制、不移动 main/preload 入口、不承载 renderer 业务。

## 依赖

Electron BrowserWindow；不依赖 daemon/runtime 业务。

## 设计取舍

壳工具与 app 生命周期分离；main 动态 import 更新为 shell/devtools。

## 约束

F12/DevTools 行为保持；B5 纯移动。

## 文件

- `devtools.ts`：DevTools 启动/切换快捷键
- （入口 `../preload.ts` 仍在 desktop 根）
