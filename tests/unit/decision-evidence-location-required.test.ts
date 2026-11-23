import { EventEmitter } from 'node:events';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { IncomingMessage } from 'node:http';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { validateDecisionInput } from '../../src/contracts/decision/validation.js';
import { handleDecisionRoutes } from '../../src/daemon/http/decision-routes.js';
import { runDecisionCommand } from '../../src/cli/decision/command.js';
import { renderDecisionDetail } from '../../src/desktop/renderer/decisions-view.js';
import { createEvidenceRef } from '../../src/desktop/renderer/shell/decisions/evidence-binding.js';

const roots: string[] = [];
const tempRoot = () => { const root = mkdtempSync(path.join(tmpdir(), 'evidence-location-')); roots.push(root); return root; };
afterEach(() => { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true }); });

const base = (extra: Record<string, unknown> = {}) => ({
  idempotencyKey: `k-${Math.random()}`,
  title: '产品决策',
  summary: 'fixture',
  kind: 'confirm',
  blocking: false,
  ...extra,
});
const fileEvidence = (extra: Record<string, unknown> = {}) => ({ label: '证据', path: 'docs/a.md', ...extra });

describe('D-114/D-140 新产品证据强制 location', () => {
  it('product 无 location 拒绝；带合法 location 通过', () => {
    const rejected = validateDecisionInput(base({ evidence: [fileEvidence()] }), 1_000);
    expect(rejected.ok).toBe(false);
    if (!rejected.ok) expect(rejected.detail).toContain('evidence[0].location is required when path is set');

    const accepted = validateDecisionInput(base({ evidence: [fileEvidence({ location: { startLine: 3 } })] }), 1_000);
    expect(accepted.ok).toBe(true);
  });

  it('product 不能用 legacy 标记绕过；path anchor/绝对路径同样拒绝', () => {
    const legacyProduct = validateDecisionInput(base({ evidence: [fileEvidence({ legacyLocateByExcerpt: true })] }), 1_000);
    expect(legacyProduct.ok).toBe(false);
    if (!legacyProduct.ok) expect(legacyProduct.detail).toContain('legacyLocateByExcerpt is only allowed for category=test');

    const anchor = validateDecisionInput(base({ evidence: [fileEvidence({ path: 'docs/a.md#L3' })] }), 1_000);
    expect(anchor.ok).toBe(false);
    if (!anchor.ok) expect(anchor.detail).toContain('path must not contain an anchor; use location');

    const absolute = validateDecisionInput(base({ evidence: [fileEvidence({ path: '/tmp/a.md' })] }), 1_000);
    expect(absolute.ok).toBe(false);
    if (!absolute.ok) expect(absolute.detail).toContain('path must be workspace-relative');
  });

  it('test 显式 legacy 标记允许无 location，但无标记不静默通过', () => {
    const marked = validateDecisionInput(base({ category: 'test', evidence: [fileEvidence({ legacyLocateByExcerpt: true })] }), 1_000);
    expect(marked.ok).toBe(true);
    if (marked.ok) expect(marked.value.evidence?.[0]?.legacyLocateByExcerpt).toBe(true);

    const unmarked = validateDecisionInput(base({ category: 'test', evidence: [fileEvidence()] }), 1_000);
    expect(unmarked.ok).toBe(false);
    if (!unmarked.ok) expect(unmarked.detail).toContain('legacyLocateByExcerpt is required for test evidence without location');

    const withLocation = validateDecisionInput(base({ category: 'test', evidence: [fileEvidence({ location: { blockId: 'memoria-L1' } })] }), 1_000);
    expect(withLocation.ok).toBe(true);
  });

  it('HTTP POST 无 location 返回 400 且不落盘', async () => {
    const root = tempRoot();
    mkdirSync(path.join(root, '.chorus'), { recursive: true });
    const journal = path.join(root, '.chorus', 'decisions.jsonl');
    writeFileSync(journal, '', 'utf8');
    const body = base({ evidence: [fileEvidence()] });
    const request = new EventEmitter() as IncomingMessage;
    setImmediate(() => { request.emit('data', Buffer.from(JSON.stringify(body))); request.emit('end'); });
    const result = await handleDecisionRoutes({
      pathname: '/api/decisions', method: 'POST', url: new URL('http://localhost/api/decisions'), request,
      repoRoot: root, now: () => 1_000, draining: false,
    });
    expect(result?.status).toBe(400);
    expect(JSON.stringify(result?.body)).toContain('location is required');
    expect(readFileSync(journal, 'utf8')).toBe('');
  });

  it('CLI create 对无 location 明确报错，不重复实现校验口径', async () => {
    const root = tempRoot();
    const file = path.join(root, 'decision.json');
    writeFileSync(file, JSON.stringify(base({ evidence: [fileEvidence()] })), 'utf8');
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const previous = process.exitCode;
    try {
      await runDecisionCommand(['create', '--file', file]);
      expect(process.exitCode).toBe(2);
      expect(spy.mock.calls.map((args) => String(args[0])).join('\n')).toContain('evidence[0].location is required when path is set');
    } finally {
      spy.mockRestore();
      process.exitCode = previous;
    }
  });

  it('UI 对历史形状测试证据显示专用标记', () => {
    const html = renderDecisionDetail({
      schema: 'chorus/decision/v1', id: 'D-1', idempotencyKey: 'k', title: '测试', summary: 's', kind: 'confirm',
      blocking: false, revision: 1, status: 'pending', createdAt: 1, updatedAt: 1, category: 'test',
      evidence: [{ label: '旧证据', path: 'docs/a.md', legacyLocateByExcerpt: true }],
    }, { actions: false, showOptions: false, workspaceId: 'chorus' });
    expect(html).toContain('历史形状测试证据');
    expect(html).toContain('data-evidence-legacy-shape');
  });

  it('D-137 绑定接口仍要求真实 location，legacy 标记不会伪造锚点', () => {
    expect(createEvidenceRef({ path: 'docs/a.md', excerpt: 'x', content: 'body' })).toBeNull();
    expect(createEvidenceRef({ path: 'docs/a.md', location: { startLine: 1 }, content: 'body' })).toMatchObject({ path: 'docs/a.md', location: { startLine: 1 } });
  });
});
