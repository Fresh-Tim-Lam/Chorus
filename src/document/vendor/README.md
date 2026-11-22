# vendor —— 第三方/上游来源留痕

## 职责

- 集中存放从上游项目 vendor 的代码与来源证据，供实验分支按需加载；当前只有 `memoria-preview/`。
- 每个子目录必须有 `UPSTREAM.md`/许可/NOTICE；默认不进入生产加载路径。

## 边界

- 不存 Chorus 业务逻辑；vendor 代码不得默认随 S1a 加载。
- 不把上游产品 UI/图谱/编辑器整体搬入；只按 L12 拆分所需能力。

## 依赖

- 子目录自身 README 与来源头；构建只编译 `.ts`，静态脚本放 `src/desktop/assets`。

## 设计取舍

- vendor 与 Chorus 适配层分离：上游来源可追溯，安全/桥接由 Chorus 层负责。
- 用户 D-107 已接受 Memoria AGPL 风险；许可留痕不是阻塞闸门。

## 约束

- 引用必须写「文件夹/文件」；上游原 SHA/commit/行范围必须可查。
