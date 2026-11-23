import { describe, expect, it } from 'vitest';
import { auditDrift, parseJsonl, type AuditInput } from '../../src/audit/drift.js';

const baseline = (): AuditInput => ({
  dispatchRows: [
    { actor: 'lead', phase: 'spawn', mode: 'mechanical', task: 'task-1', target: 'dev-implementer' },
    { actor: 'dev-implementer', phase: 'done', evidence: 'src/a.ts', verdict: 'approve' },
  ],
  taskBoardRows: [{ task: { id: 'T-1', ownerId: 'dev-implementer' } }],
  commits: [{ hash: 'abc123', subject: 'feat(src): ok', body: 'Decision: allowed', files: ['src/a.ts'] }],
  versionSource: "export const VERSION = '1.0.0';",
  packageJson: '{"version":"1.0.0"}',
});

const statusOf = (input: AuditInput, rule: string) => auditDrift(input).findings.find((item) => item.rule === rule)?.status;

describe('P0-9 drift audit', () => {
  it('clean input passes implemented rules and keeps A4/A5 skipped', () => {
    const report = auditDrift(baseline());
    expect(report.schema).toBe('chorus/drift-audit/v1');
    expect(report.summary).toMatchObject({ pass: 6, skipped: 2, fail: 0, error: 0 });
    for (const rule of ['A1', 'A2', 'A3', 'A6', 'A7', 'A8']) expect(statusOf(baseline(), rule)).toBe('pass');
    expect(statusOf(baseline(), 'A4')).toBe('skipped');
    expect(statusOf(baseline(), 'A5')).toBe('skipped');
  });

  it('A1 detects spawn without mode', () => {
    const input = baseline();
    input.dispatchRows = [{ actor: 'lead', phase: 'spawn', task: 'task-1' }];
    const finding = auditDrift(input).findings.find((item) => item.rule === 'A1');
    expect(finding?.status).toBe('fail');
    expect(finding?.details.join(' ')).toContain('missing mode');
  });

  it('A2 detects spawn without task', () => {
    const input = baseline();
    input.dispatchRows = [{ actor: 'lead', phase: 'spawn', mode: 'mechanical' }];
    expect(statusOf(input, 'A2')).toBe('fail');
  });

  it('A3 detects done missing evidence and verdict', () => {
    const input = baseline();
    input.dispatchRows = [{ actor: 'dev-implementer', phase: 'done' }];
    const finding = auditDrift(input).findings.find((item) => item.rule === 'A3');
    expect(finding?.status).toBe('fail');
    expect(finding?.details.join(' ')).toContain('evidence');
    expect(finding?.details.join(' ')).toContain('verdict');
  });

  it('A6 detects src/contract commit without Decision', () => {
    const input = baseline();
    input.commits = [{ hash: 'deadbeef', subject: 'fix(src): no marker', body: '', files: ['src/a.ts'] }];
    expect(statusOf(input, 'A6')).toBe('fail');
  });

  it('A6 ignores commits that do not touch src/contracts', () => {
    const input = baseline();
    input.commits = [{ hash: 'doconly', subject: 'docs: no marker needed', body: '', files: ['docs/a.md'] }];
    expect(statusOf(input, 'A6')).toBe('pass');
  });

  it('A7 detects ghost owner', () => {
    const input = baseline();
    input.taskBoardRows = [{ task: { id: 'T-2', ownerId: 'ghost' } }];
    expect(statusOf(input, 'A7')).toBe('fail');
  });

  it('A8 detects version mismatch and malformed inputs', () => {
    const mismatch = baseline();
    mismatch.packageJson = '{"version":"9.9.9"}';
    expect(statusOf(mismatch, 'A8')).toBe('fail');
    const malformed = baseline();
    malformed.packageJson = '{bad';
    expect(statusOf(malformed, 'A8')).toBe('error');
    const absent = baseline();
    absent.versionSource = undefined;
    expect(statusOf(absent, 'A8')).toBe('skipped');
  });

  it('missing optional inputs are skipped, not passed', () => {
    const input = baseline();
    input.commits = undefined;
    input.taskBoardRows = undefined;
    expect(statusOf(input, 'A6')).toBe('skipped');
    expect(statusOf(input, 'A7')).toBe('skipped');
  });

  it('bad JSONL fails closed with line number', () => {
    expect(() => parseJsonl('{"ok":true}\n{bad}\n', 'fixture')).toThrow(/invalid JSON at line 2/);
    expect(parseJsonl('{"ok":true}\n', 'fixture')).toHaveLength(1);
  });
});
