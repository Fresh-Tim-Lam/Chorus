/** D-138：证据文件变化后的程序化重绑传播测试。 */
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { createEvidenceRef } from '../../src/desktop/renderer/shell/decisions/evidence-binding.js';
import { DecisionStore } from '../../src/daemon/decisions/decision-store.js';
import { evidenceBindingsFile, readEvidenceBindings } from '../../src/daemon/decisions/evidence-binding-overlay.js';
import { rebindEvidenceRefsForFile } from '../../src/daemon/decisions/evidence-rebind.js';

const roots: string[] = [];
const sha = (text: string) => createHash('sha256').update(text).digest('hex');
const makeRoot = () => {
  const root = mkdtempSync(path.join(tmpdir(), 'evidence-bind-'));
  roots.push(root);
  mkdirSync(path.join(root, '.chorus'), { recursive: true });
  writeFileSync(path.join(root, '.chorus/workspace.json'), JSON.stringify({ schema: 'chorus/workspace/v1', id: 'chorus', name: 'test' }));
  return root;
};
afterEach(() => { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true }); });

const V1 = ['# Doc', '', 'target line', '', 'tail'].join('\n');
const V2 = ['# Doc', '', 'inserted', '', 'target line', '', 'tail'].join('\n');

function decision(id: string, ref: unknown, extra: Record<string, unknown> = {}) {
  return {
    schema: 'chorus/decision/v1', id, idempotencyKey: `${id}-k`, title: id, summary: 's',
    kind: 'confirm', blocking: false, category: 'test', revision: 1, status: 'resolved',
    createdAt: 1, updatedAt: 2, evidence: [ref],
    resolution: { action: 'approve', actor: 'user', at: 2, revision: 1 },
    ...extra,
  };
}

function writeDecisions(root: string, rows: unknown[]): string {
  const text = `${rows.map((row) => JSON.stringify(row)).join('\n')}\n`;
  writeFileSync(path.join(root, '.chorus/decisions.jsonl'), text, 'utf8');
  return sha(text);
}

describe('D-138 证据重绑传播', () => {
  it('两个决策引用同一文件，插入行后都 rebound，且 decisions.jsonl 不变', () => {
    const root = makeRoot();
    const ref = createEvidenceRef({ path: 'docs/a.md', location: { startLine: 3, endLine: 3 }, excerpt: 'target line', content: V1 });
    const before = writeDecisions(root, [decision('D-A', ref), decision('D-B', { ...ref, label: 'second' })]);
    const summary = rebindEvidenceRefsForFile({ rootDir: root, workspaceId: 'chorus', path: 'docs/a.md', newContent: V2, source: 'test' });
    expect(summary.rebound).toEqual(expect.arrayContaining(['D-A', 'D-B']));
    expect(summary.decisionIds).toEqual(expect.arrayContaining(['D-A', 'D-B']));
    expect(sha(readFileSync(path.join(root, '.chorus/decisions.jsonl'), 'utf8'))).toBe(before);
    const overlay = readEvidenceBindings(root);
    expect(overlay.records).toHaveLength(2);
    expect(overlay.records.every((record) => record.status === 'rebound' && record.toLine === 5)).toBe(true);
    const decisions = new DecisionStore({ rootDir: root }).read().decisions;
    expect(decisions.every((item) => item.evidence?.[0]?.location?.startLine === 5)).toBe(true);
  });

  it('exact 跳过且不再追加 overlay', () => {
    const root = makeRoot();
    const ref = createEvidenceRef({ path: 'docs/a.md', location: { startLine: 3 }, excerpt: 'target line', content: V2 });
    writeDecisions(root, [decision('D-C', ref)]);
    const first = rebindEvidenceRefsForFile({ rootDir: root, workspaceId: 'chorus', path: 'docs/a.md', newContent: V2, source: 'test' });
    expect(first.skipped).toBe(1);
    expect(first.records).toBe(0);
    expect(readEvidenceBindings(root).records).toHaveLength(0);
  });

  it('blockId 唯一命中可重绑；多匹配 stale；无匹配 unbound', () => {
    const root = makeRoot();
    const withBlock = createEvidenceRef({ path: 'docs/a.md', location: { blockId: 'b1', startLine: 3 }, excerpt: 'target line', content: V1 });
    writeDecisions(root, [decision('D-A', withBlock)]);
    const blockContent = `${V2}\n<span data-chorus-block-id="b1" data-src-start-line="5"></span>`;
    const blockSummary = rebindEvidenceRefsForFile({
      rootDir: root, workspaceId: 'chorus', path: 'docs/a.md', newContent: blockContent, blockLines: { b1: 5 }, source: 'test',
    });
    expect(blockSummary.rebound).toContain('D-A');
    expect(existsSyncOverride(evidenceBindingsFile(root))).toBe(true);
    const multi = createEvidenceRef({ path: 'docs/multi.md', location: { startLine: 2 }, excerpt: 'dup', content: V1 });
    writeDecisions(root, [decision('D-M', multi)]);
    const multiSummary = rebindEvidenceRefsForFile({ rootDir: root, workspaceId: 'chorus', path: 'docs/multi.md', newContent: 'dup\ndup\n', source: 'test' });
    expect(multiSummary.stale).toContain('D-M');
    const none = createEvidenceRef({ path: 'docs/none.md', location: { startLine: 2 }, excerpt: 'gone', content: V1 });
    writeDecisions(root, [decision('D-N', none)]);
    const noneSummary = rebindEvidenceRefsForFile({ rootDir: root, workspaceId: 'chorus', path: 'docs/none.md', newContent: 'nothing here\n', source: 'test' });
    expect(noneSummary.unbound).toContain('D-N');
  });

  it('legacy 证据跳过；显式 section 消失时不被摘录救回', () => {
    const root = makeRoot();
    writeDecisions(root, [decision('D-L', { path: 'docs/l.md', excerpt: 'x' })]);
    const legacy = rebindEvidenceRefsForFile({ rootDir: root, workspaceId: 'chorus', path: 'docs/l.md', newContent: 'x\n', source: 'test' });
    expect(legacy.skipped).toBe(1);
    const ref = createEvidenceRef({ path: 'docs/s.md', location: { startLine: 2 }, excerpt: 'target line', content: V1 });
    const sectioned = { ...ref, section: '3.6' };
    writeDecisions(root, [decision('D-S', sectioned)]);
    const summary = rebindEvidenceRefsForFile({ rootDir: root, workspaceId: 'chorus', path: 'docs/s.md', newContent: V2, source: 'test' });
    expect(summary.stale).toContain('D-S');
    expect(summary.rebound).not.toContain('D-S');
  });
});

function existsSyncOverride(file: string): boolean {
  try { readFileSync(file); return true; } catch { return false; }
}
