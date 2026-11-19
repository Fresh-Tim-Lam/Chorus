# src/desktop/app/

> **状态**：B1 脚手架（task-96）；当前只有 README。B5 迁入 app-bootstrap/app-data/single-instance/startup-check。

## 职责

Electron 应用生命周期：单实例、应用级 userData 迁移、启动自检/截图。

## 边界

不实现窗口/渲染/daemon 客户端；不移动 main/preload 入口；不依赖 renderer。

## 依赖

Electron、daemon/desktop 客户端（启动 ensure）与 Node 内建；不依赖 workspace 业务。

## 设计取舍

应用生命周期从 main 拆出，main 仅组合入口；B5 保持 dist 入口不变。

## 约束

不写 secret/绝对路径日志；迁移可回退；B5 纯移动 + import 更新。
