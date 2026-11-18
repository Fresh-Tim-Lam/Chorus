#!/usr/bin/env node
/**
 * DSH 过渡团队冻结/导出脚本（S3-1）。
 *
 * 读取 team/memory/*.md、team/dispatch-log.jsonl、.chorus/tasks/board.jsonl、.chorus/workspace.json
 * 与 git HEAD，生成可复核冻结包 docs/migration/dsh-transition-2026-11-18/ 的机器可读部分
 * （manifest/roster/memory-summary/task-board/dispatch-summary）；手写文档 README/parity/rebuild-plan
 * 只计算哈希并登记进 manifest，不覆盖。
 *
 * 用法：node scripts/export-dsh-transition.mjs [--force|--check] [--out <dir>]
 * 约束：不启动/重建 DSH session；不写密钥。
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const MIGRATION_DATE = '2026-11-18';
export const BUNDLE_DIR = 'docs/migration/dsh-transition-2026-11-18';
export const MANIFEST_SCHEMA = 'chorus/migration-manifest/v1';
export const GENERATED_FILES = ['manifest.json', 'roster.json', 'memory-summary.json', 'task-board.json', 'dispatch-summary.json'];
export const DOCUMENT_FILES = ['README.md', 'parity-report.md', 'session-rebuild-plan.md'];

/** 成员的规划写域（AGENTS.md §2/§7.3）；冻结包只记录，不改变成员器。 */
const WRITE_SCOPES = {
  lead: ['team/', 'todo/', 'docs/（docs/working/ 除外）', '.chorus/metrics/'],
  'dev-implementer': ['src/', 'tests/', 'scripts/', 'artifacts/'],
  'dev-reviewer': ['.chorus/reviews/'],
  'docs-curator': ['docs/working/', 'docs/'],
  'design-lead': ['docs/design/brand/'],
  'visual-designer': ['artifacts/brand/', 'docs/design/brand/'],
};

export const NOT_MIGRATED = [
  'DSH Agent Teams 的 task board 全量历史：插件宿主内部状态，没有文件化导出；仓库只有 B0-1 本地任务板快照。',
  'active sessions 与对话/轨迹原文：由 DSH 运行时持有，仓库内只有 team/trajectory/*.jsonl 事件元数据，未复制进冻结包。',
  '工具权限 / 审批流 / sandbox 策略：DSH 宿主配置，不在仓库文件内，无法随团队冻结迁移。',
  '记忆注入语义：只冻结记忆卡文本与哈希；下次会话如何注入、注入预算与去重仍由 DSH 决定。',
  '任务/轨迹全量归档：team/trajectory（约 36 个 jsonl）保留原位置，未复制进冻结包，仅 roster/memory 引用。',
  'Lead 没有独立记忆卡：Lead 上下文本地由 task board / dispatch log / todo 承担（事实，不是缺陷）。',
];

export function sha256(content) {
  return createHash('sha256').update(content).digest('hex');
}
const json = (value) => `${JSON.stringify(value, null, 2)}\n`;
const readText = (repoRoot, relativePath) => readFileSync(path.join(repoRoot, relativePath), 'utf8');
const countLines = (text) => text.split(/\r?\n/).filter((line) => line.trim() !== '').length;

function gitMeta(repoRoot) {
  try {
    const run = (args) => execFileSync('git', ['-C', repoRoot, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    return { headCommit: run(['rev-parse', 'HEAD']).trim(), headCommittedAt: run(['log', '-1', '--format=%cI']).trim() };
  } catch {
    return { headCommit: null, headCommittedAt: null };
  }
}

function summarizeJsonl(text) {
  const entries = [];
  let malformed = 0;
  for (const line of text.split(/\r?\n/)) {
    if (line.trim() === '') continue;
    try {
      const value = JSON.parse(line);
      if (value !== null && typeof value === 'object' && !Array.isArray(value)) entries.push(value);
      else malformed += 1;
    } catch {
      malformed += 1;
    }
  }
  return { entries, malformed };
}

/** 收集冻结所需源数据（不写盘）；测试可直接调用。 */
export function collectTransitionSources(repoRoot) {
  const workspace = JSON.parse(readText(repoRoot, '.chorus/workspace.json'));
  const developmentTeam = Array.isArray(workspace.developmentTeam) ? workspace.developmentTeam : [];
  const memoryDir = path.join(repoRoot, 'team', 'memory');
  const memoryCards = readdirSync(memoryDir)
    .filter((file) => file.endsWith('.md') && file !== 'README.md')
    .sort()
    .map((file) => {
      const content = readFileSync(path.join(memoryDir, file), 'utf8');
      return {
        member: file.replace(/\.archive\.md$/, '').replace(/\.md$/, ''),
        archive: file.endsWith('.archive.md'),
        path: `team/memory/${file}`,
        sha256: sha256(content),
        lines: countLines(content),
      };
    });
  const boardText = readText(repoRoot, '.chorus/tasks/board.jsonl');
  const tasksById = new Map();
  for (const record of summarizeJsonl(boardText).entries) {
    if (record.type === 'completion_rejected') continue;
    const task = record.task;
    if (!task || typeof task.id !== 'string') continue;
    tasksById.set(task.id, { id: task.id, title: task.title ?? '', status: task.status ?? 'unknown', revision: task.revision ?? 0 });
  }
  const dispatchText = readText(repoRoot, 'team/dispatch-log.jsonl');
  const dispatch = summarizeJsonl(dispatchText);
  const byPhase = {};
  const byActor = {};
  for (const entry of dispatch.entries) {
    if (typeof entry.phase === 'string') byPhase[entry.phase] = (byPhase[entry.phase] ?? 0) + 1;
    if (typeof entry.actor === 'string') byActor[entry.actor] = (byActor[entry.actor] ?? 0) + 1;
  }
  const sorted = (counter) => Object.fromEntries(Object.entries(counter).sort(([left], [right]) => left.localeCompare(right)));
  return {
    workspace,
    developmentTeam,
    memoryCards,
    taskBoard: {
      path: '.chorus/tasks/board.jsonl',
      sha256: sha256(boardText),
      lines: countLines(boardText),
      tasks: [...tasksById.values()].sort((left, right) => left.id.localeCompare(right.id)),
    },
    dispatchLog: {
      path: 'team/dispatch-log.jsonl',
      sha256: sha256(dispatchText),
      lines: countLines(dispatchText),
      malformedLines: dispatch.malformed,
      byPhase: sorted(byPhase),
      byActor: sorted(byActor),
      firstTs: typeof dispatch.entries[0]?.ts === 'string' ? dispatch.entries[0].ts : null,
      lastTs: typeof dispatch.entries[dispatch.entries.length - 1]?.ts === 'string' ? dispatch.entries[dispatch.entries.length - 1].ts : null,
    },
  };
}

/** 生成冻结包的机器可读内容（返回 path → 内容）+ 手写文档哈希。 */
export function buildTransitionBundle(repoRoot) {
  const source = collectTransitionSources(repoRoot);
  const git = gitMeta(repoRoot);
  const exportedAt = git.headCommittedAt ?? `${MIGRATION_DATE}T00:00:00+08:00`;
  const activeCards = source.memoryCards.filter((card) => !card.archive);
  const roster = {
    schema: 'chorus/migration-roster/v1',
    migrationDate: MIGRATION_DATE,
    status: 'migrating',
    source: BUNDLE_DIR,
    members: source.developmentTeam.map((member) => {
      const card = activeCards.find((entry) => entry.member === member.id);
      return {
        id: member.id,
        name: member.name,
        role: member.role,
        domain: member.domain,
        status: 'migrating',
        writeScopes: WRITE_SCOPES[member.id] ?? ['（未登记）'],
        source: `${BUNDLE_DIR}（冻结自 .chorus/workspace.json#developmentTeam）`,
        memoryCard: card ? { path: card.path, sha256: card.sha256, lines: card.lines } : null,
      };
    }),
  };
  const memorySummary = {
    schema: 'chorus/migration-memory-summary/v1',
    migrationDate: MIGRATION_DATE,
    note: '只冻结记忆卡文本、行数与 sha256；注入语义与预算仍由 DSH 运行时决定。',
    cards: source.memoryCards,
  };
  const taskBoard = {
    schema: 'chorus/migration-task-board/v1',
    migrationDate: MIGRATION_DATE,
    source: source.taskBoard,
    note: '这是仓库内 B0-1 本地任务板；DSH Agent Teams 的任务板全量历史未迁移。',
  };
  const dispatchSummary = {
    schema: 'chorus/migration-dispatch-summary/v1',
    migrationDate: MIGRATION_DATE,
    source: source.dispatchLog,
    note: '这是 DSH 宿主写入的派发日志计数摘要；完整协作语义仍以原日志与任务板为准。',
  };
  const docs = new Map([
    ['roster.json', json(roster)],
    ['memory-summary.json', json(memorySummary)],
    ['task-board.json', json(taskBoard)],
    ['dispatch-summary.json', json(dispatchSummary)],
  ]);
  const outputs = [...docs].map(([file, content]) => ({ path: file, sha256: sha256(content), bytes: Buffer.byteLength(content) }));
  const documents = DOCUMENT_FILES.filter((file) => existsSync(path.join(repoRoot, BUNDLE_DIR, file))).map((file) => {
    const content = readFileSync(path.join(repoRoot, BUNDLE_DIR, file), 'utf8');
    return { path: file, sha256: sha256(content), bytes: Buffer.byteLength(content) };
  });
  const manifest = {
    schema: MANIFEST_SCHEMA,
    migrationDate: MIGRATION_DATE,
    exportedAt,
    source: {
      repo: 'Chorus',
      headCommit: git.headCommit,
      headCommittedAt: git.headCommittedAt,
      exportScript: 'scripts/export-dsh-transition.mjs',
      workingTree: 'unknown（脚本不判定 dirty；以 headCommit + 源文件哈希为准）',
    },
    sourceTeam: {
      count: source.developmentTeam.length,
      ids: source.developmentTeam.map((member) => member.id),
      from: '.chorus/workspace.json#developmentTeam',
    },
    roster: { path: 'roster.json', sha256: sha256(docs.get('roster.json')) },
    memoryCards: source.memoryCards,
    taskBoard: source.taskBoard,
    dispatchLog: source.dispatchLog,
    outputs,
    documents,
    limits: {
      generatedFiles: outputs.length + 1,
      frozenScope: '文件化团队资产（roster/memory 摘要/task board 快照/dispatch 计数）',
      refreshPolicy: '源文件更新后用 --check 审计漂移；需要新冻结点用 --force 重新生成',
    },
    knownGaps: NOT_MIGRATED,
  };
  return { files: new Map([['manifest.json', json(manifest)], ...docs]), manifest };
}

/** 生成并写入冻结包；目标存在时默认报错，force 时整体覆盖（手写文档不覆盖）。 */
export function writeTransitionBundle({ repoRoot, outDir, force = false }) {
  const target = outDir ?? path.join(repoRoot, BUNDLE_DIR);
  if (existsSync(target) && readdirSync(target).length > 0 && !force) {
    throw new Error(`migration bundle already exists: ${target}（加 --force 重新冻结）`);
  }
  const built = buildTransitionBundle(repoRoot);
  mkdirSync(target, { recursive: true });
  for (const [relativePath, content] of built.files) writeFileSync(path.join(target, relativePath), content);
  return { manifest: built.manifest, outDir: target, files: [...built.files.keys()].sort() };
}

/** 漂移审计：对比冻结包与当前源文件的 sha256/行数；退出码 0=无漂移。 */
export function checkTransitionBundle({ repoRoot, outDir }) {
  const target = outDir ?? path.join(repoRoot, BUNDLE_DIR);
  const manifestPath = path.join(target, 'manifest.json');
  if (!existsSync(manifestPath)) throw new Error(`manifest not found: ${manifestPath}（先运行导出）`);
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const current = collectTransitionSources(repoRoot);
  const checks = [];
  const same = (label, expected, actual) => checks.push({ label, expected, actual, ok: expected === actual });
  same('roster.sha256', manifest.roster?.sha256, sha256(readFileSync(path.join(target, 'roster.json'), 'utf8')));
  same('memoryCards', JSON.stringify(manifest.memoryCards), JSON.stringify(current.memoryCards));
  same('taskBoard.sha256', manifest.taskBoard?.sha256, current.taskBoard.sha256);
  same('taskBoard.lines', manifest.taskBoard?.lines, current.taskBoard.lines);
  same('dispatchLog.sha256', manifest.dispatchLog?.sha256, current.dispatchLog.sha256);
  same('dispatchLog.lines', manifest.dispatchLog?.lines, current.dispatchLog.lines);
  same('sourceTeam.ids', JSON.stringify(manifest.sourceTeam?.ids), JSON.stringify(current.developmentTeam.map((member) => member.id)));
  for (const document of manifest.documents ?? []) {
    const file = path.join(target, document.path);
    same(`document:${document.path}`, document.sha256, existsSync(file) ? sha256(readFileSync(file, 'utf8')) : null);
  }
  const drift = checks.filter((check) => !check.ok);
  return { ok: drift.length === 0, checks, drift, manifest };
}

async function main(argv) {
  const repoRoot = path.resolve(process.cwd());
  const outIndex = argv.indexOf('--out');
  const outDir = outIndex >= 0 ? path.resolve(argv[outIndex + 1] ?? '') : undefined;
  if (argv.includes('--check')) {
    const result = checkTransitionBundle({ repoRoot, outDir });
    console.log(JSON.stringify({ ok: result.ok, checks: result.checks }, null, 2));
    process.exitCode = result.ok ? 0 : 1;
    return;
  }
  const result = writeTransitionBundle({ repoRoot, outDir, force: argv.includes('--force') });
  console.log(`frozen ${path.relative(repoRoot, result.outDir)} head=${result.manifest.source.headCommit ?? 'unknown'} members=${result.manifest.sourceTeam.count} files=${result.files.length}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) await main(process.argv.slice(2));
