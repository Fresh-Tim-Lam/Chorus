import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ARCHITECTURE_EMPTY, ARCHITECTURE_SOURCE, ARCHITECTURE_SOURCE_NOTE, loadFamilyCatalog } from '../../src/desktop/renderer/shell/architecture/architecture-catalog.js';

const testDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDir, '..', '..');
const pageSource = readFileSync(path.join(repoRoot, 'src', 'desktop', 'renderer', 'shell', 'architecture', 'architecture-page.js'), 'utf8');
const tabsSource = readFileSync(path.join(repoRoot, 'src', 'desktop', 'renderer', 'shell', 'tabs-view.js'), 'utf8');

describe('UI-28 declared Agent family architecture', () => {
  it('ships 6–8 declared nodes and 8–10 typed edges', () => {
    const catalog = loadFamilyCatalog({ id: 'chorus', name: 'Chorus' });
    expect(catalog.nodes.length).toBeGreaterThanOrEqual(6);
    expect(catalog.nodes.length).toBeLessThanOrEqual(8);
    expect(catalog.edges.length).toBeGreaterThanOrEqual(8);
    expect(catalog.edges.length).toBeLessThanOrEqual(10);
    const types = new Set(catalog.edges.map((edge) => edge.type));
    for (const type of ['command', 'delegate', 'review', 'result', 'decision', 'scope', 'data']) expect(types.has(type), type).toBe(true);
    expect(ARCHITECTURE_SOURCE).toBe('declared');
    for (const node of catalog.nodes) {
      expect(node.status).toBe(node.placeholder ? 'unknown' : 'declared');
      if (node.layer === 'shared') expect(node.scope).toBe('shared');
      if (node.currentWorkspace) expect(node.workspaceId).toBe('chorus');
    }
  });

  it('has an explicit empty state without fake nodes', () => {
    expect(loadFamilyCatalog(null)).toEqual({ nodes: [], edges: [] });
    expect(ARCHITECTURE_EMPTY).toContain('Agent family 目录未接入');
    expect(pageSource).toContain('ARCHITECTURE_EMPTY');
    expect(pageSource).toContain('data-testid="architecture-empty"');
  });

  it('labels source as declared/non-live and exposes node popover entries without zoom controls', () => {
    expect(pageSource).toContain('source: ${ARCHITECTURE_SOURCE} · ${ARCHITECTURE_SOURCE_NOTE}');
    expect(ARCHITECTURE_SOURCE_NOTE).toContain('示意，未接真实注册表');
    expect(pageSource).toContain('ARCHITECTURE_SOURCE_NOTE');
    expect(pageSource).not.toContain('data-testid="architecture-fit"');
    expect(pageSource).not.toContain('data-testid="architecture-100"');
    expect(pageSource).toContain('data-testid="architecture-scaler"');
    expect(pageSource).toContain('ResizeObserver');
    expect(pageSource).toContain('arch-node-popover');
    expect(pageSource).toContain('data-testid="arch-node-detail"');
    expect(pageSource).toContain('data-testid="arch-node-conversation"');
    expect(pageSource).toContain('onOpenDetail');
    expect(pageSource).toContain('onOpenConversation');
    expect(pageSource).toContain('data-testid="architecture-legend"');
    expect(pageSource).not.toMatch(/online|running|heartbeat/i);
    expect(tabsSource).toContain("from './architecture/architecture-page.js'");
    expect(tabsSource).toContain('mountArchitecturePage');
  });
});
