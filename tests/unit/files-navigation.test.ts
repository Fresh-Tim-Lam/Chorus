import { describe, expect, it } from 'vitest';
import {
  MAX_FILE_TABS,
  breadcrumbSegments,
  canGoBack,
  canGoForward,
  closeTab,
  createHistory,
  isSafeFilePath,
  moveHistory,
  normalizeActiveTab,
  normalizeEditorMode,
  normalizeTabs,
  openTab,
  pushHistory,
} from '../../src/desktop/renderer/ui/files-navigation';

describe('files navigation pure model', () => {
  it('validates relative workspace paths and normalizes tabs', () => {
    expect(isSafeFilePath('src/app.js')).toBe(true);
    expect(isSafeFilePath('')).toBe(false);
    expect(isSafeFilePath('/abs')).toBe(false);
    expect(isSafeFilePath('../escape')).toBe(false);
    expect(isSafeFilePath('a/../b')).toBe(false);
    expect(isSafeFilePath('a\\b')).toBe(false);
    expect(normalizeTabs(['a', 'a', '../x', '/x', 'b'])).toEqual(['a', 'b']);
    expect(normalizeTabs(Array.from({ length: 12 }, (_, index) => `f${index}`))).toHaveLength(MAX_FILE_TABS);
    expect(normalizeActiveTab(['a', 'b'], 'missing')).toBe('a');
    expect(normalizeActiveTab([], 'a')).toBeNull();
  });

  it('opens, activates and closes tabs with the 10-tab limit', () => {
    expect(openTab(['a'], 'b')).toEqual({ tabs: ['a', 'b'], added: true, limitReached: false });
    expect(openTab(['a'], 'a')).toEqual({ tabs: ['a'], added: false, limitReached: false });
    expect(openTab(Array.from({ length: 10 }, (_, index) => `f${index}`), 'new')).toMatchObject({ limitReached: true });
    expect(closeTab(['a', 'b', 'c'], 'b', 'b')).toEqual({ tabs: ['a', 'c'], active: 'c' });
    expect(closeTab(['a', 'b'], 'a', 'a')).toEqual({ tabs: ['b'], active: 'b' });
    expect(closeTab(['a', 'b'], 'a', 'b')).toEqual({ tabs: ['a'], active: 'a' });
    expect(closeTab(['a'], 'a', 'a')).toEqual({ tabs: [], active: null });
  });

  it('handles session history push/truncate/back/forward/cap', () => {
    let history = createHistory('a');
    expect(canGoBack(history)).toBe(false);
    expect(canGoForward(history)).toBe(false);
    history = pushHistory(history, 'b');
    history = pushHistory(history, 'c');
    expect(history.entries).toEqual(['a', 'b', 'c']);
    const back = moveHistory(history, -1);
    expect(back.path).toBe('b');
    expect(canGoForward(back.history)).toBe(true);
    const forward = moveHistory(back.history, 1);
    expect(forward.path).toBe('c');
    expect(moveHistory(history, 1).moved).toBe(false);
    const branch = pushHistory(back.history, 'd');
    expect(branch.entries).toEqual(['a', 'b', 'd']);
    let capped = { entries: [], index: -1 };
    for (let index = 0; index < 55; index += 1) capped = pushHistory(capped, `f${index}`);
    expect(capped.entries).toHaveLength(50);
    expect(capped.index).toBe(49);
  });

  it('builds clickable breadcrumb segments and normalizes editor mode', () => {
    expect(breadcrumbSegments('src/ui/app.js')).toEqual([
      { label: 'workspace', path: '', kind: 'root' },
      { label: 'src', path: 'src', kind: 'dir' },
      { label: 'ui', path: 'src/ui', kind: 'dir' },
      { label: 'app.js', path: 'src/ui/app.js', kind: 'file' },
    ]);
    expect(breadcrumbSegments('')).toEqual([{ label: 'workspace', path: '', kind: 'root' }]);
    expect(normalizeEditorMode('source')).toBe('source');
    expect(normalizeEditorMode('split')).toBe('preview');
    expect(normalizeEditorMode(undefined)).toBe('preview');
  });
});
