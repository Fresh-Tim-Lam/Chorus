import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildAgentDetail } from '../../src/desktop/renderer/shell/content/agent-detail-content.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file: string): string => readFileSync(path.join(repoRoot, file), 'utf8');
const JS = 'src/desktop/renderer/shell/content/agent-detail-content.js';
const CSS = 'src/desktop/renderer/shell/shell.css';
const CATALOG = 'src/desktop/renderer/shell/architecture/architecture-catalog.js';
const EVIDENCE = 'evidence/AGENT-UI-ANNOTATIONS-001/t0018-hide-declared-edges.md';
const lineCount = (file: string): number => read(file).replace(/\r?\n$/, '').split(/\r?\n/).length;

describe('T-0018 / D-216: declared detail edges hidden until a real source exists', () => {
  it('removes the in/out edge block from the Agent detail overview', () => {
    const js = read(JS);
    // the rest of the overview is intact
    expect(js).toContain('data-agent-detail-panel="overview"');
    expect(js).toContain('data-testid="agent-detail-fields"');
    expect(js).toContain('<span>source</span>');
    // the declared illustration block is gone: no container, no hooks, no empty-state
    expect(js).not.toContain('class="detail-edges"');
    expect(js).not.toContain('data-testid="agent-incoming-edges"');
    expect(js).not.toContain('data-testid="agent-outgoing-edges"');
    expect(js).not.toContain('detail-edge--empty');
    expect(js).not.toMatch(/入边|出边/);
  });

  it('drops the dead detail-edge styles rather than labelling them in the panel', () => {
    const css = read(CSS);
    expect(css).not.toMatch(/\.detail-edges\b/);
    expect(css).not.toMatch(/\.detail-edge\b/);
    // session tab and the natural reply flow are untouched
    expect(css).toContain('.agent-session {');
    expect(css).toContain('.lead-composer {');
  });

  it('is honest about why: declared illustration with no real data source, not "no relations"', () => {
    // The declared edge rows still exist in the model; hiding is display-only.
    const detail = buildAgentDetail({ id: 'chorus', name: 'Chorus' }, 'lead');
    expect(detail?.incoming.length).toBeGreaterThan(0);
    expect(detail?.outgoing.length).toBeGreaterThan(0);
    expect(detail?.incoming.join('')).toContain('command');
    expect(detail?.outgoing.join('')).toContain('delegate');
    // No placeholder and no claim that the Agent has no relations replaces the block.
    const js = read(JS).toLowerCase();
    for (const claim of ['没有关系', '无关系', '无入边', '无出边', 'no relations']) expect(js).not.toContain(claim);
    // The shared catalog still self-identifies as declared illustration, not a live registry.
    const catalog = read(CATALOG);
    expect(catalog).toContain("ARCHITECTURE_SOURCE = 'declared'");
    expect(catalog).toContain("ARCHITECTURE_SOURCE_NOTE = '示意，未接真实注册表'");
  });

  it('stays inside the L12 ratchets and records the decision in evidence', () => {
    expect(lineCount(JS)).toBeLessThanOrEqual(268);
    expect(lineCount(CSS)).toBeLessThanOrEqual(2059);
    const evidence = read(EVIDENCE);
    expect(evidence).toContain('D-216');
    expect(evidence).toContain('示意');
    expect(evidence).toContain('未标记 complete');
  });
});
