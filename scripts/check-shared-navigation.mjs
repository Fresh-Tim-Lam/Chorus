#!/usr/bin/env node
/** D-154：文件打开与定位必须走共享封装；禁止业务代码散落实现。 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const RENDERER = path.join(ROOT, 'src', 'desktop', 'renderer');
const FILE_REFERENCE = 'src/desktop/renderer/shell/content/file-reference.js';
const FILE_LOCATE = 'src/desktop/renderer/shell/content/file-locate.js';
const RUNTIME_MESSAGE = 'src/desktop/renderer/shell/runtime/post-runtime-message.js';
const DECISION_EVENTS = 'src/desktop/renderer/shell/decisions/events/decision-events.js';
const AGENT_CATALOG = 'src/desktop/renderer/shell/agent-catalog.js';
const MARKDOWN_RESULT = 'src/desktop/renderer/shell/content/markdown-result.js';
const FILE_CONTENT = 'src/desktop/renderer/shell/content/file-content.js';
const AGENT_STATUS = 'src/desktop/renderer/shell/agent-runtime-status.js';
const AGENT_DETAIL = 'src/desktop/renderer/shell/content/agent-detail-content.js';
const COMMAND_PROCESS = 'src/desktop/renderer/shell/content/command-process.js';
const API = 'src/desktop/renderer/api.js';
const GATE_RUNTIME = 'src/daemon/pre-read/gate-runtime.ts';
const TASK_STORE_FACTORY = 'src/daemon/commands/task-store-factory.ts';
const ROLES = 'src/runtime/pool/roles.ts';
const LEGACY_RUNTIME_UI = 'src/desktop/renderer/runtime-ui.js';
const LEGACY_SESSIONS_UI = 'src/desktop/renderer/sessions-ui.js';
const TASK_DESIGN_APPROVAL = 'docs/design/0022-tasks-panel-design-review.md';
const RULES = [
  { id: 'NAV1', re: /onOpenFile\(\s*\{\s*kind:\s*['"]file['"]/, allow: [FILE_REFERENCE], detail: 'direct file open; use openFileReference()' },
  { id: 'NAV2', re: /\.locateEvidence\s*\(/, allow: [FILE_LOCATE], detail: 'direct locate call; use locateByReference()' },
  { id: 'NAV3', re: /api\.postRuntimeMessage\s*\(/, allow: [API, RUNTIME_MESSAGE, LEGACY_RUNTIME_UI, LEGACY_SESSIONS_UI], detail: 'direct runtime message; use postRuntimeMessage()' },
  { id: 'NAV4', re: /new CustomEvent\(['"]chorus:decision-/, allow: [DECISION_EVENTS], detail: 'hand-built decision event; use emitDecision*()' },
  { id: 'NAV5', re: /fetch\(['"`]\/api\/workspace\/file/, allow: [], detail: 'direct workspace file fetch; use api.getWorkspaceFile()' },
  { id: 'NAV6', re: /taskGateHook\s*\(/, allow: [GATE_RUNTIME, TASK_STORE_FACTORY], detail: 'direct gate hook wiring; use createExecutionTaskStore()' },
  { id: 'NAV7', re: /loadRoles\([^)]*\)\.map\s*\(/, allow: [ROLES], detail: 'direct role view mapping; use publicRoleViews()/isFrozenRoleId()' },
  { id: 'NAV9', re: /api\.getTeam\s*\(/, allow: [API, AGENT_CATALOG], detail: 'direct team fetch; use loadRuntimeAgentCatalog()' },
  { id: 'NAV10', re: /import\(['"]\/document\/index\.js['"]\)/, allow: [FILE_CONTENT, MARKDOWN_RESULT], detail: 'direct document module import; use renderMarkdownInto()' },
  { id: 'NAV11', re: /api\.getRuntime(Status|Events)\s*\(/, allow: [API, AGENT_STATUS, AGENT_DETAIL, COMMAND_PROCESS], detail: 'direct runtime status/events fetch; use shared status/event loaders' },
];

function designGateFindings(exposed = readFileSync(path.join(ROOT, 'src/desktop/renderer/index.html'), 'utf8').includes('data-sidebar-tab="tasks"')) {
  if (!exposed) return [];
  const approved = existsSync(path.join(ROOT, TASK_DESIGN_APPROVAL))
    && readFileSync(path.join(ROOT, TASK_DESIGN_APPROVAL), 'utf8').includes('approval: approved');
  return approved ? [] : ['src/desktop/renderer/index.html: NAV8 Tasks tab exposed without design approval'];
}

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (entry.isFile() && entry.name.endsWith('.js')) out.push(full);
  }
  return out;
}
function checkFile(relative, content) {
  const findings = [];
  for (const rule of RULES) {
    if (rule.allow.includes(relative)) continue;
    const lines = content.split(/\r?\n/);
    lines.forEach((line, index) => {
      if (rule.re.test(line)) findings.push(`${relative}:${index + 1}: ${rule.id} ${rule.detail}`);
    });
  }
  return findings;
}
function selftest() {
  const caught = [
    ...checkFile('src/desktop/renderer/demo.js', [
    "onOpenFile({ kind: 'file' });",
    'view.locateEvidence({});',
    'api.postRuntimeMessage("x", "user");',
    "new CustomEvent('chorus:decision-resolved');",
    "fetch('/api/workspace/file?path=x');",
    "taskGateHook(rootDir, 'worker');",
    'loadRoles(rootDir).map((role) => role.id);',
    'api.getTeam();',
    "await import('/document/index.js');",
    'api.getRuntimeStatus();',
  ].join('\n')),
    ...designGateFindings(true),
  ];
  const expected = ['NAV1', 'NAV2', 'NAV3', 'NAV4', 'NAV5', 'NAV6', 'NAV7', 'NAV8', 'NAV9', 'NAV10', 'NAV11'];
  const missing = expected.filter((id) => !caught.some((finding) => finding.includes(id)));
  if (missing.length) {
    console.error(`shared navigation selftest FAILED: ${missing.join(', ')}`);
    process.exit(1);
  }
  console.log('shared navigation selftest OK: NAV1-NAV11 detected');
  process.exit(0);
}

if (process.argv.includes('--selftest')) selftest();
const findings = [
  ...walk(RENDERER).flatMap((file) => checkFile(path.relative(ROOT, file).split(path.sep).join('/'), readFileSync(file, 'utf8'))),
  ...designGateFindings(),
];
if (findings.length) {
  console.error('shared navigation check failed:');
  for (const finding of findings) console.error(`  - ${finding}`);
  process.exit(1);
}
console.log('shared navigation OK: NAV1-NAV11 clean');
