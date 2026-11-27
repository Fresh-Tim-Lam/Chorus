import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file: string): string => readFileSync(path.join(repoRoot, file), 'utf8');
const lineCount = (file: string): number => read(file).replace(/\r?\n$/, '').split(/\r?\n/).length;
const JS = 'src/desktop/renderer/shell/content/agent-detail-content.js';
const CSS = 'src/desktop/renderer/shell/shell.css';
const EVIDENCE = 'evidence/AGENT-UI-ANNOTATIONS-001/t0024-agent-tools-display.md';
const LEGACY = 'src/desktop/renderer/shell/content/agent-tools.js';
const walk = (dir: string): string[] => readdirSync(path.join(repoRoot, dir), { withFileTypes: true }).flatMap((entry) => {
  const relative = path.posix.join(dir, entry.name);
  return entry.isDirectory() ? walk(relative) : (/\.(ts|js)$/.test(entry.name) ? [relative] : []);
});

describe('T-0024 / D-217 lineage: still-valid behavior preserved after T-0031', () => {
  const js = read(JS);
  const css = read(CSS);

  it('keeps hidden edges, session-only history/result and natural reply flow', () => {
    expect(js).not.toContain('class="detail-edges"');
    expect(js).toContain('detailHeaderMarkup(detailKind)');
    expect(js).toContain('historyBar.hidden = !isSessionDetail(kind)');
    expect(js).toContain('resultBand.hidden = !isSessionDetail(kind)');
    expect(js).toContain('closeSessionHistory?.()');
    expect(js).toContain("postRuntimeMessage({ text, actor: 'user' })");
    expect(css).toMatch(/\.agent-command-result\s*\{[^}]*overflow-wrap: anywhere/);
    expect(css).not.toMatch(/\.agent-command-result\s*\{[^}]*max-height\s*:/);
    expect(css).not.toMatch(/\.agent-command-result\s*\{[^}]*overflow\s*:/);
  });

  it('introduces no tools backend, protocol architecture or fourth tab', () => {
    expect(js).toContain("const DETAIL_TABS = [['overview', '概览'], ['session', '会话'], ['files', '文件引用']];");
    expect(js).not.toMatch(/['"`]\/api\/tools/);
    expect(js).not.toContain('CustomEvent');
  });
});

describe('T-0032 / D-237 + L13: revolutionary removal of the role-owned module', () => {
  it('the superseded module is gone and no source or test imports it', () => {
    expect(existsSync(path.join(repoRoot, LEGACY))).toBe(false);
    for (const file of [...walk('src'), ...walk('tests')].filter((file) => file !== 'tests/unit/t0024-agent-tools-display.test.ts')) {
      expect(read(file)).not.toContain("content/agent-tools.js");
      expect(read(file)).not.toContain("from './agent-tools.js'");
      expect(read(file)).not.toContain("from '../../src/desktop/renderer/shell/content/agent-tools.js'");
    }
  });

  it('the four states and no-fabrication lineage is carried by the authoritative resolver + UI', () => {
    const evidence = read(EVIDENCE);
    for (const token of ['D-217', 'D-218', 'unknown', '未记录', '不生成', '未标记 complete']) {
      expect(evidence).toContain(token);
    }
    const updated = read('evidence/AGENT-UI-ANNOTATIONS-001/t0031-tools-ui-m2.md');
    expect(updated).toContain('D-237');
    expect(updated).toContain('革命式');
  });

  it('line budgets stay within the ratchet', () => {
    expect(lineCount('src/desktop/renderer/shell/content/agent-tools-ui.js')).toBeLessThanOrEqual(182);
    expect(lineCount(JS)).toBeLessThanOrEqual(267);
    expect(lineCount(CSS)).toBeLessThanOrEqual(1989);
    expect(lineCount('tests/unit/t0024-agent-tools-display.test.ts')).toBeLessThanOrEqual(400);
  });
});
