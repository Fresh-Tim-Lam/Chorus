# 首轮前端验收清单（task-252）

> **角色**：dev-reviewer 临时承担独立前端测试（frontend-tester 三次 spawn 失败后的替代）。  
> **写域**：`.chorus/reviews/frontend/`、`artifacts/frontend-tests/`；只读 `src/`、`tests/`、`docs/`、`design`；**不写** src/tests/docs/AGENTS。  
> **独立性**：不复用 dev 自测截图作为证据；本轮所有 UI 断言由本评审自起 Electron/CDP 采集，dev 产物只作为**被复核对象**引用。  
> **状态**：清单先行；task-247 / task-248 复核结果见同目录各自 verdict 文件。

## 1. 覆盖对象

| 任务 | 范围 | 设计来源 | 决定状态 |
|---|---|---|---|
| task-247 | pending 拍板内容可编辑（乐观锁 + revision） | `docs/design/brand/decision-edit-and-evidence-locate.md` Part A | **待确认（pending）** |
| task-248 | 决策证据文件打开并定位（行/block/excerpt/legacy） | 同文件 Part B | 实现完成，待独立复核 |

## 2. 通用验收维度

1. **可达性**：入口存在、可点击/可键盘到达；不可用时必须有可见原因，不得静默。
2. **语义边界**：可编辑/可写字段与设计白名单一致；只读语义字段不得出现编辑控件或请求。
3. **状态机不变**：编辑不改变 decision status；不伪造 resolved；append-only 不被破坏。
4. **错误可见**：400/403/404/409/410/503 与校验失败必须可见且保留用户输入，不伪造成功。
5. **布局**：1280 与 960 无横向溢出；表单/证据行可用；960 仍可用 split（≥900）。
6. **回归**：resolve 语义、跨 workspace 路由、Tab 行为、TOC 定位不回退。
7. **独立性**：断言必须来自评审自跑脚本的 DOM/状态读取，不引用 dev 截图作为通过依据。

## 3. task-247 具体断言（Part A §6.1–6.10）

| # | 断言 | 判定方式 |
|---|---|---|
| E1 | pending 详情有「编辑拍板内容」入口；resolved/expired/cancelled 无入口 | DOM 查询 |
| E2 | 进入 inline 表单后 title/summary/options 文本/recommendation/risk 可改 | DOM 读值 |
| E3 | kind/blocking/expiresAt/evidence/status/revision 无编辑控件 | DOM 断言不存在 |
| E4 | 保存后 revision N→N+1，`lastEdit.actor=user`，status 仍 pending | 路由返回 + jsonl 行数 |
| E5 | 旧 revision 仍在 `.chorus/decisions.jsonl`（append-only，行数 +1） | 文件行数对比 |
| E6 | 取消不写 journal、revision 不变 | 行数 + page 状态 |
| E7 | 409 revision 冲突：保留用户输入、提示可见、不静默覆盖 | 双窗口/伪造 base revision |
| E8 | option id/数量变更被服务端拒绝 | 直接 PATCH 请求 |
| E9 | 离线时编辑按钮 disabled 且有可见原因 | 断网/daemon 停止 |
| E10 | 1280/960 无横向溢出，键盘 Tab/Esc/Ctrl+Enter 可用 | 视口 + 键盘事件 |

## 4. task-248 具体断言（Part B §11.1–11.10）

| # | 断言 | 判定方式 |
|---|---|---|
| L1 | 证据链接有 icon+label+行号 badge；`aria-label`/`data-tooltip` 存在且无原生 `title` | DOM |
| L2 | 非法 path 不可点、可见提示、不发文件 API 请求 | 网络/DOM |
| L3 | `startLine` 打开 FilePage 并滚动到目标行 + 1.6s 临时高亮 | 滚动位置 + class |
| L4 | source 模式定位，且复用同一 tab（不新增 tab） | tab 计数 |
| L5 | split 模式两侧同帧（|syncTopSource − syncTopPreview| ≤ 2 行） | 两侧 scrollTop |
| L6 | blockId 定位 | DOM data-block |
| L7 | 仅 excerpt 唯一匹配 → 定位到正确行 | DOM |
| L8 | excerpt 多匹配 → 顶部 + 可见提示（含次数） | DOM |
| L9 | 无锚点 → 顶部 + 可见提示 | DOM |
| L10 | legacy `path#Lx-Ly` → 解析为 path+location 并定位 | DOM |
| L11 | 行号越界/block 不存在 → 不 clamp、可见提示 | DOM |
| L12 | 960 split 无横向溢出 | 视口 |

## 5. 证据与产物

- 本目录：清单与本轮 verdict；
- `artifacts/frontend-tests/task247/`、`artifacts/frontend-tests/task248/`：评审自跑的 CDP 脚本、原始 JSON、截图（**不复用 dev 截图**）。

## 6. 已知限制

- 本清单不替代 **验收 L6 用户点检**；Agent 不能替代人验。
- 交叉窗口 409 冲突需要两个 renderer 会话，若环境限制无法并发，将如实标 `inconclusive` 而不是写成 pass。
- 离线分支若无法在不污染共享 daemon 的前提下复现，将用共享 daemon 只读通道失败语义 + 单元测试覆盖面替代，并在 verdict 中标注证据等级差异。
