# src/desktop/shell/

> **状态**：B1 脚手架（task-96）；当前只有 README。B5 迁入 devtools；preload 入口保持根。

## 职责

壳内开发工具（DevTools）与壳级表现辅助（目标语义）。

## 边界

不做 daemon 控制、不移动 main/preload 入口、不承载 renderer 业务。

## 依赖

Electron BrowserWindow；不依赖 daemon/runtime 业务。

## 设计取舍

壳工具与 app 生命周期分离；B5 更新 main 动态 import。

## 约束

F12/DevTools 行为保持；B5 纯移动。
