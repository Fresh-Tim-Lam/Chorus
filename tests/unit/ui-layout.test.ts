import { describe, expect, it } from 'vitest';
import {
  DEFAULT_LAYOUT,
  LAYOUT_STORAGE_KEY,
  adjustFilesExplorerWidth,
  adjustSessionsContextWidth,
  adjustSessionsListWidth,
  adjustSidebarWidth,
  adjustSplitRatio,
  clampFilesExplorerWidth,
  clampSessionsContextWidth,
  clampSessionsListWidth,
  clampSidebarWidth,
  clampSplitRatio,
  layoutCssVars,
  normalizeLayout,
  parseLayout,
  readLayout,
  resetLayout,
  writeLayout,
} from '../../src/desktop/renderer/ui/layout';

describe('layout state (chorus.layout.v1)', () => {
  it('normalizes invalid/corrupt values to safe defaults', () => {
    expect(parseLayout('')).toEqual(DEFAULT_LAYOUT);
    expect(parseLayout('{bad json')).toEqual(DEFAULT_LAYOUT);
    expect(parseLayout(JSON.stringify({ sidebarWidth: 9999, splitRatio: 9, sidebarCollapsed: 'yes' }))).toEqual({ ...DEFAULT_LAYOUT, sidebarWidth: 420, splitRatio: 0.7 });
    expect(normalizeLayout({ sidebarWidth: 10, splitRatio: -1 })).toEqual({ ...DEFAULT_LAYOUT, sidebarWidth: 200, splitRatio: 0.3 });
  });

  it('reads/writes/resets localStorage with error tolerance', () => {
    const storage = new Map();
    const fake = { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) };
    expect(readLayout(fake)).toEqual(DEFAULT_LAYOUT);
    const written = writeLayout(fake, { sidebarWidth: 300, sidebarCollapsed: true, splitRatio: 0.62, filesExplorerWidth: 300, filesExplorerCollapsed: true });
    expect(written).toEqual({ ...DEFAULT_LAYOUT, sidebarWidth: 300, sidebarCollapsed: true, splitRatio: 0.62, filesExplorerWidth: 300, filesExplorerCollapsed: true });
    expect(readLayout(fake)).toEqual(written);
    expect(resetLayout(fake)).toEqual(DEFAULT_LAYOUT);
    expect(readLayout({ getItem: () => { throw new Error('blocked'); } })).toEqual(DEFAULT_LAYOUT);
    expect(writeLayout({ setItem: () => { throw new Error('quota'); } }, {})).toEqual(DEFAULT_LAYOUT);
    expect(fake.getItem(LAYOUT_STORAGE_KEY)).toBeTruthy();
  });

  it('normalizes additive Files tabs/mode fields and defaults P1 preview fields', () => {
    const normalized = normalizeLayout({ filesTabs: ['src/a.ts', 'src/a.ts', '../bad', '/abs', 'docs/readme.md'], filesActiveTab: 'docs/readme.md', filesEditorMode: 'source', filesPreviewWidth: 999, filesPreviewCollapsed: false });
    expect(normalized.filesTabs).toEqual(['src/a.ts', 'docs/readme.md']);
    expect(normalized.filesActiveTab).toBe('docs/readme.md');
    expect(normalized.filesEditorMode).toBe('source');
    expect(normalized.filesPreviewWidth).toBe(480);
    expect(normalized.filesPreviewCollapsed).toBe(false);
    expect(normalizeLayout({ filesTabs: ['a'], filesActiveTab: 'missing', filesEditorMode: 'split' })).toMatchObject({ filesTabs: ['a'], filesActiveTab: 'a', filesEditorMode: 'preview' });
  });

  it('converts layout to CSS vars and keyboard-adjusts within bounds', () => {
    expect(layoutCssVars({ sidebarWidth: 280, sidebarCollapsed: false, splitRatio: 0.6, filesExplorerWidth: 260, filesExplorerCollapsed: false, sessionsListWidth: 280, sessionsContextWidth: 300, sessionsContextCollapsed: false })).toEqual({ '--sidebar-width': '280px', '--split-a': '60%', '--files-explorer-width': '260px', '--sessions-list-width': '280px', '--sessions-context-width': '300px' });
    expect(layoutCssVars({ sidebarWidth: 280, sidebarCollapsed: true, splitRatio: 0.6, filesExplorerWidth: 260, filesExplorerCollapsed: true, sessionsContextCollapsed: true })).toEqual({ '--sidebar-width': '0px', '--split-a': '60%', '--files-explorer-width': '0px', '--sessions-list-width': '260px', '--sessions-context-width': '0px' });
    expect(adjustSidebarWidth(264, 8)).toBe(272);
    expect(adjustSidebarWidth(414, 24)).toBe(420);
    expect(adjustSidebarWidth(204, -24)).toBe(200);
    expect(adjustSplitRatio(0.5, 0.05)).toBe(0.55);
    expect(adjustSplitRatio(0.68, 0.05)).toBe(0.7);
    expect(adjustSplitRatio(0.32, -0.05)).toBe(0.3);
    expect(clampSidebarWidth(300, 960)).toBe(300);
    expect(clampSplitRatio(Number.NaN)).toBe(0.5);
    expect(clampFilesExplorerWidth(240)).toBe(240);
    expect(clampFilesExplorerWidth(999)).toBe(320);
    expect(clampFilesExplorerWidth(240, 600)).toBe(232);
    expect(adjustFilesExplorerWidth(240, 8)).toBe(248);
    expect(adjustFilesExplorerWidth(416, 24)).toBe(320);
  });

  it('normalizes additive Sessions width/collapse/selected fields', () => {
    const normalized = normalizeLayout({ sessionsListWidth: 999, sessionsContextWidth: 100, sessionsContextCollapsed: true, sessionsSelectedId: 'C-0042' });
    expect(normalized.sessionsListWidth).toBe(320);
    expect(normalized.sessionsContextWidth).toBe(240);
    expect(normalized.sessionsContextCollapsed).toBe(true);
    expect(normalized.sessionsSelectedId).toBe('C-0042');
    expect(normalizeLayout({ sessionsSelectedId: '../bad' }).sessionsSelectedId).toBeNull();
    expect(clampSessionsListWidth(260)).toBe(260);
    expect(clampSessionsContextWidth(999, 900)).toBe(320);
    expect(adjustSessionsListWidth(312, 24)).toBe(320);
    expect(adjustSessionsContextWidth(248, -24)).toBe(240);
    expect(DEFAULT_LAYOUT.sessionsListWidth).toBe(260);
    expect(DEFAULT_LAYOUT.sessionsContextWidth).toBe(260);
    expect(DEFAULT_LAYOUT.sessionsContextCollapsed).toBe(false);
  });
});
