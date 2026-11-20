import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file: string): string => readFileSync(path.join(repoRoot, 'src', 'desktop', 'renderer', file), 'utf8');

describe('UI-125 tab bar wheel and thin scrollbar', () => {
  it('maps wheel deltaY to horizontal tab-bar scroll without dispatching state', () => {
    const tabsView = read('shell/tabs-view.js');
    expect(tabsView).toContain("tabList.addEventListener('wheel'");
    expect(tabsView).toContain('event.deltaY');
    expect(tabsView).toContain('tabList.scrollLeft += delta');
    expect(tabsView).toContain('event.deltaX');
    expect(tabsView).toContain('event.preventDefault()');
  });

  it('uses a 1-2px tab-bar-only scrollbar and keeps the active tab visible', () => {
    const css = read('shell/shell.css');
    const tabsView = read('shell/tabs-view.js');
    expect(css).toMatch(/\.main-tabs\s*\{[^}]*overflow-x:\s*auto/s);
    expect(css).toContain('.main-tabs::-webkit-scrollbar');
    expect(css).toMatch(/\.main-tabs::-webkit-scrollbar\s*\{[^}]*height:\s*2px/s);
    expect(css).toMatch(/\.main-tabs\s*\{[^}]*scrollbar-color:\s*auto/s);
    expect(css).not.toMatch(/\.main-tabs\s*\{[^}]*overflow-x:\s*hidden/s);
    expect(css).not.toContain('scrollbar-width: none');
    expect(tabsView).toContain('scrollIntoView');
    expect(tabsView).toContain('scrollActiveIntoView');
  });
});
