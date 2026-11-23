#!/usr/bin/env node
/**
 * P0-9 漂移审计脚本（D-146）：从仓库读取事实，调用 src/audit 纯函数并输出 JSON。
 * 用法：node scripts/audit-drift.mjs [--selftest]
 * 退出码：0 正常输出 / 1 采集失败、坏 JSON 或 selftest 无判别力。
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { auditDrift, parseJsonl } from '../dist/audit/drift.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(path.join(root, rel), 'utf8');
const readOptional = (rel) => {
  try {
    return read(rel);
  } catch {
    return null;
  }
};
const git = (args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });

function parseCommitMeta(text) {
  return text
    .split('\x1e')
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => {
      const [hash = '', subject = '', ...body] = block.split('\x1f');
      return { hash: hash.trim(), subject: subject.trim(), body: body.join('\x1f').trim(), files: [] };
    });
}

function parseCommitFiles(text) {
  const result = new Map();
  for (const block of text.split('\x1e')) {
    const lines = block.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    if (lines.length === 0) continue;
    result.set(lines[0], lines.slice(1));
  }
  return result;
}

function collectInput() {
  const dispatchRows = parseJsonl(read('team/dispatch-log.jsonl'), 'team/dispatch-log.jsonl');
  const boardText = readOptional('.chorus/tasks/board.jsonl');
  const taskBoardRows = boardText ? parseJsonl(boardText, '.chorus/tasks/board.jsonl') : [];
  const meta = git(['log', '-n', '200', '--pretty=format:%H%x1f%s%x1f%b%x1e']);
  const names = git(['log', '-n', '200', '--name-only', '--pretty=format:%H%x1e']);
  const filesByHash = parseCommitFiles(names);
  const commits = parseCommitMeta(meta).map((commit) => ({ ...commit, files: filesByHash.get(commit.hash) ?? [] }));
  return { dispatchRows, taskBoardRows, commits, versionSource: read('src/version.ts'), packageJson: read('package.json') };
}

function selftest() {
  const ok = { dispatchRows: [{ actor: 'lead', phase: 'spawn', mode: 'mechanical', task: 'task-ok', target: 'dev-implementer' }, { actor: 'dev-implementer', phase: 'done', evidence: 'src/a.ts', verdict: 'approve' }], taskBoardRows: [{ task: { id: 'T-1', ownerId: 'dev-implementer' } }], commits: [{ hash: 'abc123', subject: 'feat(src): ok', body: 'Decision: allowed', files: ['src/a.ts'] }], versionSource: "export const VERSION = '1.0.0';", packageJson: '{"version":"1.0.0"}' };
  const bad = {
    dispatchRows: [
      { actor: 'lead', phase: 'spawn', target: 'dev-implementer' },
      { actor: 'dev-implementer', phase: 'done', evidence: '' },
    ],
    taskBoardRows: [{ task: { id: 'T-2', ownerId: 'ghost' } }],
    commits: [{ hash: 'deadbeef', subject: 'fix(src): missing decision', body: '', files: ['src/a.ts'] }],
    versionSource: "export const VERSION = '1.0.0';",
    packageJson: '{"version":"9.9.9"}',
  };
  const okReport = auditDrift(ok);
  const badReport = auditDrift(bad);
  const expectedFail = ['A1', 'A2', 'A3', 'A6', 'A7', 'A8'];
  const problems = [];
  for (const rule of expectedFail) {
    if (badReport.findings.find((item) => item.rule === rule)?.status !== 'fail') problems.push(`${rule}: injected violation not detected`);
  }
  for (const finding of okReport.findings) {
    if (finding.status === 'fail' || finding.status === 'error') problems.push(`baseline ${finding.id}: ${finding.status}`);
  }
  for (const rule of ['A4', 'A5']) {
    if (okReport.findings.find((item) => item.rule === rule)?.status !== 'skipped') problems.push(`${rule}: must stay skipped`);
  }
  let badJsonRejected = false;
  try {
    parseJsonl('{bad json}\n', 'selftest');
  } catch {
    badJsonRejected = true;
  }
  if (!badJsonRejected) problems.push('bad JSON was not rejected');
  process.stdout.write(`${JSON.stringify({ schema: 'chorus/drift-audit-selftest/v1', ok: problems.length === 0, problems, baseline: okReport.summary, injected: badReport.summary }, null, 2)}\n`);
  if (problems.length > 0) process.exitCode = 1;
}

try {
  if (process.argv.includes('--selftest')) selftest();
  else {
    const report = auditDrift(collectInput());
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
    if (report.summary.error > 0) process.exitCode = 1;
  }
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`audit-drift: ${message}\n`);
  process.exitCode = 1;
}
