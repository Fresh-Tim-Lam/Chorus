# src/desktop/app/

> **状态**：B5 已迁入（task-100）；启动入口 main.ts 保持根目录。

## 职责

Electron 应用生命周期：应用级 userData/迁移、单实例锁、启动自检、关壳 daemon 健康探测。

## 边界

不实现窗口/渲染/daemon 客户端会话；不移动 main/preload 入口；不依赖 renderer。

## 依赖

Electron、daemon/lifecycle、Node 内建；不依赖 workspace 业务。

## 设计取舍

应用生命周期从 main 拆出，main 只做组合入口；B5 纯移动。

## 约束

不写 secret/绝对路径日志；迁移可回退；B5 纯移动。

## 文件

- `app-bootstrap.ts`：启动前 userData 迁移 + 单实例锁
- `app-data.ts`：应用数据目录解析/迁移纯 helper
- `single-instance.ts`：单实例锁纯 helper
- `startup-check.ts`：启动自检/截图
- `startup-navigation.ts`：首窗 daemon URL 规范化、导航诊断与 ERR_ABORTED 有限重试
- `daemon-close.ts`：关壳 daemon 健康探测
