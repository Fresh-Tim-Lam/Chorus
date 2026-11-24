#!/usr/bin/env node
/** D-174：角色规范与 AGENTS 元规范边界守卫。 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const ROLES = ['lead', 'dev-implementer', 'dev-reviewer', 'docs-curator', 'todo-curator', 'slow-leader', 'design-lead', 'visual-designer', 'markdown-porter', 'team-architect', 'product-architect', 'open-source-researcher'];
const REQUIRED = ['## 职责', '## 边界', '## 必读', '## 写域', '## 验收', '## 交接'];
const read = (relative) => readFileSync(path.join(ROOT, relative), 'utf8');
const findings = [];

function checkRoleContract(role, content) {
  return REQUIRED.filter((heading) => !content.includes(heading)).map((heading) => `team/roles/${role}.md 缺 ${heading}`);
}

function checkContextMarkers(content) {
  return ['先验证再采信', 'memoryCardPath', 'taskId', 'sha256']
    .filter((marker) => !content.includes(marker))
    .map((marker) => `context packet 缺 ${marker}`);
}

if (process.argv.includes('--selftest')) {
  const caught = [
    ...checkRoleContract('fake', '## 职责\n## 边界\n## 必读\n## 写域\n## 验收\n'),
    ...checkContextMarkers('缺字段'),
  ];
  if (!caught.some((finding) => finding.includes('## 交接')) || !caught.some((finding) => finding.includes('context packet'))) {
    console.error('role contracts selftest FAILED: missing heading/context marker not detected');
    process.exit(1);
  }
  console.log('role contracts selftest OK: missing heading and context marker detected');
  process.exit(0);
}

const rolesReadme = read('team/roles/README.md');
for (const role of ROLES) {
  const file = `team/roles/${role}.md`;
  if (!existsSync(path.join(ROOT, file))) { findings.push(`${file} 不存在`); continue; }
  findings.push(...checkRoleContract(role, read(file)));
  if (!rolesReadme.includes(`${role}.md`)) findings.push(`team/roles/README.md 未索引 ${role}`);
}
const manifest = JSON.parse(read('team/roles/manifest.json'));
if (manifest?.schema !== 'chorus/role-manifest/v1') findings.push('team/roles/manifest.json schema 无效');
for (const role of ROLES) {
  if (!manifest?.roles?.[role]) { findings.push(`manifest 缺角色 ${role}`); continue; }
  if (manifest.roles[role].spec !== `team/roles/${role}.md`) findings.push(`manifest ${role}.spec 不一致`);
}
if (!existsSync(path.join(ROOT, 'scripts/role-onboarding.mjs'))) findings.push('scripts/role-onboarding.mjs 不存在');
else if (!read('scripts/role-onboarding.mjs').includes('buildDispatchEntry')) findings.push('role-onboarding.mjs 缺 buildDispatchEntry');
const mission = read('team/mission-contract.md');
for (const marker of ['开发团队', '运行时任务团队', '已授权与未授权']) {
  if (!mission.includes(marker)) findings.push(`team/mission-contract.md 缺 ${marker}`);
}
findings.push(...checkContextMarkers(read('src/runtime/session/context-packet.ts')));
if (!read('src/runtime/session/context-packet.ts').includes('buildTeamContextPacket')) findings.push('context packet 缺 buildTeamContextPacket');
if (!read('src/daemon/commands/task-context.ts').includes('buildTeamContextPacket')) findings.push('task-context 未使用团队记忆包');
for (const file of ['src/daemon/commands/task-orchestrator.ts', 'src/daemon/commands/task-context.ts', 'src/cli/task/run.ts', 'src/daemon/http/tasks/execution-routes.ts']) {
  if (!read(file).includes('contextPacket')) findings.push(`${file} 未接入 contextPacket`);
}
const agents = read('AGENTS.md');
const section = agents.slice(agents.indexOf('## 4.'), agents.indexOf('## 6.'));
for (const marker of ['当前状态', '已跑通', '已通过', '已实现']) {
  if (section.includes(marker)) findings.push(`AGENTS §4/§5 不应写过程状态：${marker}`);
}

if (findings.length) {
  console.error('role contracts check failed:');
  for (const finding of findings) console.error(`  - ${finding}`);
  process.exit(1);
}
console.log(`role contracts OK: ${ROLES.length} roles + mission contract + context packet; AGENTS remains meta-only`);
