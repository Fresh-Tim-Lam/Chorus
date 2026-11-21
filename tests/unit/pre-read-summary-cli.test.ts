import { afterEach, describe, expect, it } from 'vitest';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { runPreReadCommand } from '../../src/cli/pre-read/command.js';
import { sha256Bytes } from '../../src/daemon/pre-read/summary-store.js';

const PROTOCOL = '# Pre-Read Protocol\n\ncritical clauses\n';
const SUMMARY = '关键条款：摘要缺失/未批/对不上时必须 fail closed。\n';
const roots: string[] = [];

function setup(): { root: string; protocol: string; summary: string } {
  const root = mkdtempSync(path.join(tmpdir(), 'chorus-pre-read-cli-'));
  roots.push(root);
  const protocol = path.join(root, 'pre-read-options.md');
  const summary = path.join(root, 'summary.md');
  writeFileSync(protocol, PROTOCOL);
  writeFileSync(summary, SUMMARY);
  return { root, protocol, summary };
}
function run(args: string[], root: string) {
  return runPreReadCommand(args, { rootDir: root, now: () => 1_700_000_000_000 });
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('Pre-Read summary CLI smoke', () => {
  it('submit derives protocol_id/hash from protocol file, writes draft and prints pending S1-S5 note', () => {
    const { root, protocol, summary } = setup();
    const result = run(['summary', 'submit', '--protocol', protocol, '--file', summary, '--clause-ref', '§1', '--by', 'owner'], root);
    expect(result.exitCode).toBe(0);
    const text = result.stdout.join('\n');
    expect(text).toContain('submitted pre-read-options v1 (draft)');
    expect(text).toContain('summary_hash=');
    expect(text).toContain('待拍板可回退');
    const artifact = JSON.parse(readFileSync(path.join(root, '.chorus/agents/pre-read/summaries/pre-read-options/1.json'), 'utf8'));
    expect(artifact.protocol_hash).toBe(sha256Bytes(PROTOCOL));
    expect(artifact.summary_hash).toBe(sha256Bytes(SUMMARY.trim()));
    expect(artifact.summary_status).toBe('draft');
  });

  it('consumer approve rejected; owner approve succeeds; list JSON; deprecate', () => {
    const { root, protocol, summary } = setup();
    expect(run(['summary', 'submit', '--protocol', protocol, '--file', summary, '--clause-ref', '§1'], root).exitCode).toBe(0);
    const consumer = run(['summary', 'approve', '--protocol', 'pre-read-options', '--version', '1', '--by', 'consumer-agent'], root);
    expect(consumer.exitCode).toBe(1);
    expect(consumer.stderr.join('\n')).toContain('owner-only');
    expect(run(['summary', 'approve', '--protocol', 'pre-read-options', '--version', '1', '--by', 'owner', '--note', 'checked'], root).exitCode).toBe(0);
    const listed = run(['summary', 'list', '--protocol', 'pre-read-options', '--json'], root);
    expect(listed.exitCode).toBe(0);
    const parsed = JSON.parse(listed.stdout[0] ?? '[]');
    expect(parsed).toHaveLength(1);
    expect(parsed[0]).toMatchObject({ summary_version: 1, summary_status: 'approved', approved_by: 'owner', approval_note: 'checked' });
    expect(run(['summary', 'deprecate', '--protocol', 'pre-read-options', '--version', '1', '--by', 'owner'], root).exitCode).toBe(0);
    expect(run(['summary', 'list', '--protocol', 'pre-read-options'], root).stdout.join('\n')).toContain('deprecated');
  });

  it('supports id + explicit protocol hash and all-protocols list', () => {
    const { root, summary } = setup();
    const first = run(['summary', 'submit', '--protocol', 'pre-read-options', '--protocol-hash', sha256Bytes(PROTOCOL), '--file', summary, '--clause-ref', '§1'], root);
    expect(first.exitCode).toBe(0);
    expect(run(['summary', 'submit', '--protocol', 'another', '--protocol-hash', sha256Bytes(PROTOCOL), '--file', summary, '--clause-ref', '§2'], root).exitCode).toBe(0);
    const all = run(['summary', 'list', '--json'], root);
    expect(all.exitCode).toBe(0);
    expect(JSON.parse(all.stdout[0] ?? '[]')).toHaveLength(2);
  });

  it('usage/IO errors and sensitive summary are non-zero and do not fake success', () => {
    const { root, protocol, summary } = setup();
    expect(run(['summary', 'submit', '--protocol', protocol, '--file', summary], root).exitCode).toBe(2);
    expect(run(['summary', 'approve', '--protocol', 'pre-read-options', '--version', '1'], root).exitCode).toBe(2);
    expect(run(['summary', 'list', '--protocol', 'missing'], root).stdout.join('\n')).toContain('no summaries');
    writeFileSync(summary, 'DEEPSEEK_API_KEY=sk-1234567890abcdef');
    const sensitive = run(['summary', 'submit', '--protocol', protocol, '--file', summary, '--clause-ref', '§1'], root);
    expect(sensitive.exitCode).toBe(1);
    expect(sensitive.stderr.join('\n')).toContain('rejected');
  });
});
