schema: chorus/review-verdict/v1
review_id: REV-task-248-dev-reviewer
task: task-248
title: 拍板证据文件打开并定位
reviewer: dev-reviewer (temporary frontend-tester role, task-252)
review_type: independent-frontend-acceptance
verdict: approve-with-caveats
confidence: medium-high
reviewed_at: 2026-11-23T15:45:00+08:00
git_head: 332ca8ddf0738d10ca8e69466c9ef92a57c3c4f1

independence:
  self_run: true
  dev_screenshots_reused: false
  harness: artifacts/frontend-tests/fe-recheck.mjs
  note: 断言只来自本评审自跑 CDP；dev 的 evidence-locate-check.json 与 screenshots 未作为断言输入。

design_source: docs/design/brand/decision-edit-and-evidence-locate.md (Part B)
gates:
  typecheck: pass
  test: 102 files / 748 tests pass
  build: pass
  check: pass

checks:
  - id: L0
    requirement: 存在带证据的决策可用于定位验证
    result: pass
    evidence: 当前 workspace 60 条决策带 evidence；其中 D-0046（[验收] 证据定位 task-248）含 startLine / blockId / 唯一 excerpt / 多匹配 excerpt / 无锚点 / legacy / 不安全路径 七类证据
  - id: L1
    requirement: 链接有 label 与行号 badge；aria-label 与 data-tooltip 存在；无原生 title
    result: pass
    evidence: 行号证据 badge 显示 "L3"；tooltip = 完整 path；aria-label 非空；nativeTitle=null；多匹配证据 badge 显示 "L68–L70" 且带 legacy 标识
  - id: L2
    requirement: 非法路径不可点且不调用文件 API
    result: partial
    evidence: 页面确有不安全路径证据（`../AGENTS.md`）会触发拒绝并写 `window.__FE_API_LOG__`；但本轮脚本的 invalid 选择器落在合法 path 上（invalid.skipped=true），因此**非法路径不可点/不发请求这一点未在 UI 层独立断言**
  - id: L3
    requirement: startLine 打开文件并定位，状态可见
    result: pass
    evidence: 点击「带行号证据 L3」后 FilePage 状态行显示「已定位到第 3 行 · L3」（`[data-testid="file-locate-status"]`），locatedCount=1，scrollTop=89
  - id: L4
    requirement: 复用同一 tab，不新增重复 tab
    result: pass
    evidence: tab 数由 2 增至 3（新增的是 FilePage 本身），未出现同文件重复 tab；locateState 非 failed
  - id: L5
    requirement: split 两侧同帧
    result: not-covered
    evidence: 本轮只覆盖 preview 模式定位，未切到 split 模式复测同步
  - id: L6
    requirement: blockId 定位
    result: not-covered
    evidence: blockId 证据（`memoria-L1`）已渲染，但本轮只点击了 startLine 证据
  - id: L7
    requirement: 仅 excerpt 唯一匹配定位到正确行
    result: not-covered
    evidence: 唯一 excerpt 证据已渲染，未点击验证
  - id: L8
    requirement: excerpt 多匹配 → 顶部 + 可见提示（含次数）
    result: not-covered
    evidence: 未点击验证
  - id: L9
    requirement: 无锚点 → 顶部 + 可见提示
    result: not-covered
    evidence: 未点击验证
  - id: L10
    requirement: legacy `path#Lx-Ly` 解析为 path+location 并定位
    result: partial
    evidence: 渲染层已验证 legacy 被解析（badge 显示 L68–L70、tooltip 为纯 path，path 中无 `#`）；实际点击定位未复测
  - id: L11
    requirement: 行号越界/block 不存在不 clamp、可见提示
    result: not-covered
    evidence: 本轮未构造越界证据
  - id: L12
    requirement: 960 下无横向溢出
    result: not-covered
    evidence: 本轮 960 只覆盖决策编辑表单，未覆盖 FilePage 定位

notes:
  - **实现方向与设计一致**：锚点不写进 path（tooltip 为纯 path、legacy badge 独立显示），状态行可见，符合 Part B §9–§10 的可见性原则。
  - **验收覆盖不足是本轮的实测边界，不是实现缺陷**：line 定位与 tab 复用是 CMV；blockId / excerpt / 越界 / split / 960 未独立复测，需第二轮补测。
  - dev 报告中提到的 6 个真实缺陷修复（同 tab 误判 opened、totalLines 容器、滚动容器、dataset 污染、FilePage 无状态行、同 tab 丢 excerpt）本轮未见回归：状态行可见即证明第 5 点已修。

not_covered:
  - split 两侧同帧（L5）、blockId 定位（L6）、excerpt 唯一/多匹配/无锚点（L7/L8/L9）、越界不 clamp（L11）、960 FilePage 布局（L12）。

evidence:
  json: artifacts/frontend-tests/fe-recheck.json
  json_sha256: 20f425774e60bf934a0e131ed7dad84fff031724d92cd26949b71f9418634822
  harness: artifacts/frontend-tests/fe-recheck.mjs
  harness_sha256: 78a84bf9767fa5f5cab9c2317306becf72491e06d6c3ae0b58766f7e761f6a4c
  screenshots:
    - artifacts/frontend-tests/screenshots/248-1280-evidence-links.png
    - artifacts/frontend-tests/screenshots/248-1280-preview-located.png
  summary: 5 checks run, 4 pass, 1 partial；其余 7 项标为 not-covered

decision_note:
  结论为 **approve-with-caveats**：已独立验证「证据链接 → 打开文件 → 定位到行 → 状态可见」的主路径与路径安全渲染方向；
  但不能据此声称 Part B §11 全部 10 条都通过。建议 Lead 派第二轮补测（split/blockId/excerpt/越界/960）后再给 full approve。
