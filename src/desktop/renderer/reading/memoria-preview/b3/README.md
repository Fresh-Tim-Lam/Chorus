# b3 —— FilePage 阅读视图控制器

## 职责

- 在 FilePage 内组合 Preview|Source|Split 三视图，接入窗口化、Split block 同步、选区引用。
- 不替换 S1a；只在 `memoria-vendor` flag 下启用富能力。

## 边界

- 不实现 Page 级 Dual、窗口外的虚拟 DOM 迁移、inline/token 精确选区（B4）。
- 不修改 `compileDocument` 契约；block bridge 来自 vendor 输出属性。

## 依赖

- `../windowing.js`、`../split-sync.js`、`../citation.js`、B2 增强回调。

## 设计取舍

- 以“包裹现有 article + source pane”的方式增量接入，避免重写 FilePage。
- 窗口化/同步/引用控制器都返回 destroy，重渲染时显式回收。

## 约束

- 选区精修为 block 级，`falseExact=0`；CSP 不新增 inline/eval。
