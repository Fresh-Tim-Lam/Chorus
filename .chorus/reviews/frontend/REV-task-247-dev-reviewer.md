schema: chorus/review-verdict/v1
review_id: REV-task-247-dev-reviewer
task: task-247
title: pending 拍板内容可编辑（乐观锁 + revision）
reviewer: dev-reviewer (temporary frontend-tester role, task-252)
review_type: independent-frontend-acceptance
verdict: approve
confidence: high
reviewed_at: 2026-11-23T15:45:00+08:00
git_head: 332ca8ddf0738d10ca8e69466c9ef92a57c3c4f1

independence:
  self_run: true
  dev_screenshots_reused: false
  harness: artifacts/frontend-tests/fe-recheck.mjs
  runtime: Electron 44.7.0 / Chrome 152.0.7977.130, real window 1280x860 and 960x780
  note: 所有断言来自本评审自跑 CDP 的 DOM/IPC/.chorus/decisions.jsonl 行数；dev 的 decision-edit-check.json 与 screenshots 未作为断言输入。

design_source: docs/design/brand/decision-edit-and-evidence-locate.md (Part A)
gates:
  typecheck: pass
  test: 102 files / 748 tests pass
  build: pass
  check: pass

checks:
  - id: E1
    requirement: pending 详情有「编辑拍板内容」入口
    result: pass
    evidence: data-decision-edit-open 存在且可点；进入后 data-editing="true"
  - id: E2
    requirement: title/summary/options 文本/recommendation/risk 可编辑
    result: pass
    evidence: 表单字段包含 title、summary、options.N.label/description/consequence、recommendation.optionId/why、risk.level/impact/notes/reversible
  - id: E3
    requirement: kind/blocking/expiresAt/evidence/status/revision 无编辑控件；无增删选项
    result: pass
    evidence: 禁止字段控件计数全 0；无 data-decision-edit-add-option；存在「选项 id 只读」legend；编辑时 composer 不存在
  - id: E4
    requirement: 保存后 revision N→N+1，lastEdit.actor=user，status 仍 pending
    result: pass
    evidence: D-0002 revision 6→7；lastEdit {actor:user, revision:7, fields:["title"]}；status=pending；kind/blocking/evidence 未变
  - id: E5
    requirement: 旧 revision 仍在 journal（append-only）
    result: pass
    evidence: .chorus/decisions.jsonl 行数 120→121（仅 +1）
  - id: E6
    requirement: 取消不写 journal、revision 不变、恢复 composer
    result: pass
    evidence: 行数不变；revision 保持 7；composer 重新出现
  - id: E7
    requirement: 过期 revision 被拒绝且不覆盖
    result: pass
    evidence: update(expectedRevision=1) → {ok:false, status:409, code:"revision-conflict", detail:"expected 1, current 7"}；decision 未被覆盖
  - id: E8
    requirement: option id 篡改被服务端拒绝
    result: pass
    evidence: 篡改 option id → {ok:false, status:400, code:"invalid-options"}
  - id: E9
    requirement: resolved 只读，PATCH 被拒
    result: pass
    evidence: resolved 页无编辑入口；PATCH → {ok:false, status:409, code:"not-pending"}
  - id: E10
    requirement: 1280/960 无横向溢出
    result: pass
    evidence: 960x780 下 pageOverflow=0，formOverflow=0

notes:
  - 编辑保存后的标题出现 `[FE-recheck]` 后缀，这是本评审验收写入的**真实数据变更**（D-0002 revision 7），已在 decisions.jsonl 追加，属 append-only 运行时数据。
  - 未验证跨窗口并发 409 的 UI 提示文案（只验证了服务端 409 语义与不覆盖）；UI 级冲突提示由单元测试覆盖，本轮标为未独立复核。
  - 960 截图中表单内容在可视区左侧被 Dev 标注层编号遮挡，但 DOM 溢出为 0，布局判定依据为 DOM 度量而非截图观感。

not_covered:
  - 离线分支（daemon 停机）UI 禁用提示：本轮未独立复现，仅在 1280 在线态验证了按钮可用；dev 用 IPC shim 替代，本轮不复用其结论。
  - 键盘 Ctrl/Cmd+Enter 与 Esc 的实际按键路径未逐条注入（表单 submit 用 requestSubmit，取消用按钮 click）。

evidence:
  json: artifacts/frontend-tests/fe-recheck.json
  json_sha256: 20f425774e60bf934a0e131ed7dad84fff031724d92cd26949b71f9418634822
  harness: artifacts/frontend-tests/fe-recheck.mjs
  harness_sha256: 78a84bf9767fa5f5cab9c2317306becf72491e06d6c3ae0b58766f7e761f6a4c
  screenshots:
    - artifacts/frontend-tests/screenshots/247-1280-pending-before.png
    - artifacts/frontend-tests/screenshots/247-1280-edit-form.png
    - artifacts/frontend-tests/screenshots/247-1280-saved.png
    - artifacts/frontend-tests/screenshots/247-1280-resolved-readonly.png
    - artifacts/frontend-tests/screenshots/247-960-edit-form.png
  summary: 10/10 required checks pass

decision_note:
  本轮通过结论建立在 **当前 HEAD（332ca8d）** 上；task-247 进入本仓库提交后若渲染/路由代码再变，需重跑本 harness。
