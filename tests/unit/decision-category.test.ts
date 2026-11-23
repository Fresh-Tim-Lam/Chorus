import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { deriveDecisionCategory, isTestDecision, withDerivedCategory } from '../../src/contracts/decision/category-runtime.js';
import { validateDecisionInput } from '../../src/contracts/decision/validation.js';
import { DecisionStore } from '../../src/daemon/decisions/decision-store.js';
import { DecisionsAggregator, type WorkspaceDaemonProbe } from '../../src/desktop/control-plane/decisions-aggregate.js';
import type { WorkspaceRegistrySnapshot } from '../../src/desktop/control-plane/workspace-registry.js';
import { countItems, matchesStatus, totalCount } from '../../src/desktop/renderer/shell/decisions/workspace-strip.js';

const roots: string[] = [];
const tempRoot = () => { const root = mkdtempSync(path.join(tmpdir(), 'decision-category-')); roots.push(root); return root; };
afterEach(() => { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true }); });

const input = (extra: Record<string, unknown> = {}) => ({
  idempotencyKey: `k-${Math.random()}`,
  title: '产品决策',
  summary: 'fixture',
  kind: 'choose',
  blocking: true,
  options: [{ id: 'A', label: 'A' }],
  ...extra,
});

describe('D-136 决策 category 契约', () => {
  it('validateDecisionInput 缺省 product，显式 test 接受，非法值拒绝', () => {
    const base = validateDecisionInput(input(), 1_000);
    expect(base.ok).toBe(true);
    if (base.ok) expect(base.value.category).toBe('product');

    const test = validateDecisionInput(input({ category: 'test' }), 1_000);
    expect(test.ok).toBe(true);
    if (test.ok) expect(test.value.category).toBe('test');

    const invalid = validateDecisionInput(input({ category: 'qa' }), 1_000);
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) expect(invalid.detail).toContain('category');
  });

  it('旧数据按标题/idempotencyKey 标记派生 test，集中 helper 不硬编码散落', () => {
    expect(deriveDecisionCategory({ title: '[验收] task-248 证据定位', idempotencyKey: 'x' })).toBe('test');
    expect(deriveDecisionCategory({ title: 'probe', idempotencyKey: 'x' })).toBe('test');
    expect(deriveDecisionCategory({ title: 'FE-recheck', idempotencyKey: 'x' })).toBe('test');
    expect(deriveDecisionCategory({ title: 'task259 fixture', idempotencyKey: 'x' })).toBe('test');
    expect(deriveDecisionCategory({ title: '真实产品决策', idempotencyKey: 'pre-read:D1:v1' })).toBe('product');
    expect(isTestDecision({ title: '[验收] x', idempotencyKey: 'x' })).toBe(true);
    expect(withDerivedCategory({ title: '[验收] x', idempotencyKey: 'x' }).category).toBe('test');
  });

  it('DecisionStore 读取派生 category，不回填 journal', () => {
    const root = tempRoot();
    mkdirSync(path.join(root, '.chorus'), { recursive: true });
    const file = path.join(root, '.chorus', 'decisions.jsonl');
    const legacy = {
      schema: 'chorus/decision/v1',
      id: 'D-0001',
      idempotencyKey: 'probe-legacy',
      title: '[验收] probe 旧数据',
      summary: 'fixture',
      kind: 'confirm',
      blocking: false,
      revision: 1,
      status: 'pending',
      createdAt: 1,
      updatedAt: 1,
    };
    const explicitTest = {
      ...legacy,
      id: 'D-0002',
      idempotencyKey: 'explicit-test',
      title: '显式测试',
      category: 'test',
    };
    writeFileSync(file, `${JSON.stringify(legacy)}\n${JSON.stringify(explicitTest)}\n`, 'utf8');
    const before = readFileSync(file, 'utf8');
    const store = new DecisionStore({ rootDir: root, now: () => 2_000 });
    const decisions = store.read().decisions;
    expect(decisions.find((item) => item.id === 'D-0001')?.category).toBe('test');
    expect(decisions.find((item) => item.id === 'D-0002')?.category).toBe('test');
    expect(readFileSync(file, 'utf8')).toBe(before);
  });

  it('工作区计数与筛选排除 test，测试筛选只显示 test', () => {
    const product = { workspaceKey: 'chorus', decision: { status: 'pending', blocking: true, title: '产品决策', idempotencyKey: 'product' } };
    const explicitTest = { workspaceKey: 'chorus', decision: { status: 'pending', blocking: true, title: '测试决策', idempotencyKey: 't', category: 'test' } };
    const legacyTest = { workspaceKey: 'chorus', decision: { status: 'pending', blocking: false, title: '[验收] task-248', idempotencyKey: 'legacy' } };
    const items = [product, explicitTest, legacyTest];
    expect(matchesStatus(product.decision, 'all')).toBe(true);
    expect(matchesStatus(explicitTest.decision, 'all')).toBe(false);
    expect(matchesStatus(legacyTest.decision, 'blocking')).toBe(false);
    expect(matchesStatus(explicitTest.decision, 'test')).toBe(true);
    expect(countItems(items, 'chorus', 'all')).toBe(1);
    expect(countItems(items, 'chorus', 'blocking')).toBe(1);
    expect(totalCount(items, 'test')).toBe(2);
  });

  it('控制面工作区待决/阻塞计数排除 test', async () => {
    const root = tempRoot();
    mkdirSync(path.join(root, '.chorus'), { recursive: true });
    writeFileSync(path.join(root, '.chorus', 'workspace.json'), JSON.stringify({ schema: 'chorus/workspace/v1', id: 'chorus', name: 'Chorus', root: '.' }));
    writeFileSync(path.join(root, '.chorus', 'decisions.jsonl'), '');
    const record = (id: string, title: string, category?: 'test') => ({
      schema: 'chorus/decision/v1', id, idempotencyKey: id, title, summary: 'fixture', kind: 'confirm',
      blocking: true, revision: 1, status: 'pending', createdAt: 1, updatedAt: 1,
      ...(category ? { category } : {}),
    });
    const decisions = [record('D-0001', '产品决策'), record('D-0002', '测试决策', 'test')];
    const registry: WorkspaceRegistrySnapshot = { schema: 'chorus/workspaces/v1', activeId: 'chorus', workspaces: [{ id: 'chorus', name: 'Chorus', root }], warnings: [] };
    const aggregator = new DecisionsAggregator(registry, {
      detectDaemon: (async () => null) as () => Promise<WorkspaceDaemonProbe | null>,
      store: () => ({ read: () => ({ decisions, skippedLines: 0, missing: false }) }) as unknown as Pick<DecisionStore, 'read'>,
    });
    const result = await aggregator.listAll();
    expect(result.workspaces[0]?.pending).toBe(1);
    expect(result.workspaces[0]?.blocking).toBe(1);
    expect(result.items.map((item) => item.decision.id)).toContain('D-0002');
  });
});
