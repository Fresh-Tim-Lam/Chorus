import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file: string): string => readFileSync(path.join(repoRoot, 'src', 'desktop', 'renderer', file), 'utf8');

describe('UI-66 tab bar wheel and global 10px scrollbar', () => {
  it('maps wheel deltaY to horizontal tab-bar scroll without dispatching state', () => {
    const tabsView = read('shell/tabs-view.js');
    expect(tabsView).toContain('attachHorizontalWheel(tabList)');
    expect(tabsView).not.toContain("tabList.addEventListener('wheel'");
    expect(read('ui/scroll/horizontal-wheel.js')).toContain('element.scrollLeft = next');
    expect(tabsView).toContain('scrollIntoView');
    expect(tabsView).toContain('scrollActiveIntoView');
  });

  it('removes the tab-bar-only 2px override and uses the global scrollbar token', () => {
    const css = read('shell/shell.css');
    const base = read('ui/base.css');
    const tokens = read('ui/tokens.css');
    expect(css).toMatch(/\.main-tabs\s*\{[^}]*overflow-x:\s*auto/s);
    expect(css).not.toContain('.main-tabs::-webkit-scrollbar');
    expect(css).not.toMatch(/\.main-tabs\s*\{[^}]*scrollbar-color:\s*auto/s);
    expect(css).not.toContain('scrollbar-width: none');
    expect(tokens).toContain('--scrollbar-size: 10px');
    expect(base).toMatch(/::-webkit-scrollbar\s*\{[^}]*width:\s*var\(--scrollbar-size\)/s);
    expect(base).toMatch(/::-webkit-scrollbar\s*\{[^}]*height:\s*var\(--scrollbar-size\)/s);
  });
});
