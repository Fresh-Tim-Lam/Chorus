# evidence-locate

## 职责
集中证据定位的纯契约与单一 resolver：`evidence-anchor`（锚点解析）、`evidence-primitives`（摘录 / 章节 / token / SHA 原语）、`evidence-resolve`（view 与 binding 两种策略的目标行决策）。

## 边界
不读 DOM、不读写文件、不发事件；只接收内容与上下文，返回 `{status, line, source, message, tone}` 或绑定解析结果。滚动、高亮、overlay 落盘仍在各自调用层。

## 依赖
无 workspace 内业务依赖；只使用标准 `TextEncoder` / `DataView`。上层 renderer 通过 `.ts` 路径导入，daemon 通过编译后的 `.js` 导入。`evidence-types.ts` 定义最小显式类型（type-only，无运行时 companion）。

## 设计取舍
多轮补丁曾把 fallback 散落在 `evidence-intent.js`、`locate.js`、`evidence-binding.js` 与 daemon rebind 中；本目录把决策收敛为一份，原模块保留导出名做兼容薄入口。显式章节失败后禁止 heading / token 救回，避免 §9.9 被假定位到 §3.6。

## 约束
新增文件源码 ≤300 行；不改变 UI 文案与既有状态机；所有行为继续由 task259 / binding / review-state / watch-rebind 隔离 harness 与真实数据负控锁定。
