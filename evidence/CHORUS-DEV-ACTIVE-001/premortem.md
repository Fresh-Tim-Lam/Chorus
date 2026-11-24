# chorus-dev active 切换 Pre-mortem

> **状态**：preflight 附件；用户已授权 active。

假设切换彻底失败，倒推原因与应对：

1. **失败：12 人 roster 与运行时实际成员不一致，派发找不到角色。**
   - 应对：切换前以 `list_agents` 当前 12 人为源生成 `docs/migration/chorus-dev-2026-11-24/roster.json`；所有 12 人都有 role contract、manifest、onboarding 与记忆卡。
2. **失败：切 active 后误以为服务商能识别 chorus-dev 团队。**
   - 应对：在 `team/mission-contract.md` 和配置 note 中明确“API key 不是 chorus-dev 专用身份”；D-177/D-178 仍然有效；不添加伪造 metadata。
3. **失败：旧 DSH 团队事实源还在被使用，导致双事实源。**
   - 应对：只切换 `taskTeams[chorus-dev].status` 与 members；开发团队 `developmentTeam` 不删除；在配置 notes 标注 chorus-dev 为运行时任务团队真相源，旧 DSH roster 仅作历史。
4. **失败：记忆上下文退化，agent 不记得旧任务。**
   - 应对：EXP-006 12/12 矩阵通过；context packet 已注入 CLI/HTTP run+schedule；机器门禁检查 context packet 要素。
5. **失败：切换后无法正常回滚。**
   - 应对：保留 `workspace.before.json`；回滚只需把 status 改回 migrating 并恢复 members/source/note；不删任何 roster 或证据。

## 判定

五项均有可执行应对，preflight 允许进入配置切换。
