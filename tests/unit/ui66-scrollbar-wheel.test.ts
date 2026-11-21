import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attachHorizontalWheel, bindHorizontalWheelTargets } from '../../src/desktop/renderer/ui/scroll/horizontal-wheel.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file: string): string => readFileSync(path.join(repoRoot, 'src', 'desktop', 'renderer', file), 'utf8');

function fakeHorizontal({ scrollWidth = 500, clientWidth = 200, scrollLeft = 0 } = {}) {
  const listeners = new Map<string, (event: unknown) => void>();
  return {
    scrollWidth,
    clientWidth,
    scrollLeft,
    listeners,
    addEventListener(type: string, listener: (event: unknown) => void) { listeners.set(type, listener); },
    removeEventListener(type: string, listener: (event: unknown) => void) { if (listeners.get(type) === listener) listeners.delete(type); },
    wheel(props: Record<string, unknown> = {}) {
      let prevented = false;
      const event = { deltaX: 0, deltaY: 100, deltaMode: 0, shiftKey: false, ctrlKey: false, metaKey: false, defaultPrevented: false, preventDefault() { prevented = true; this.defaultPrevented = true; }, ...props };
      listeners.get('wheel')?.(event);
      return { event, prevented };
    },
  };
}

describe('UI-66 全局滚动条 token / 横向-only wheel', () => {
  it('token 横纵 10px；全局规则仅 ui/base.css，styles/shell/workspace 无重复 override', () => {
    const tokens = read('ui/tokens.css');
    const base = read('ui/base.css');
    const styles = read('styles.css');
    const shell = read('shell/shell.css');
    expect(tokens).toContain('--scrollbar-size: 10px');
    expect(tokens).toContain('--scrollbar-track:');
    expect(tokens).toContain('--scrollbar-thumb:');
    expect(tokens).toContain('--scrollbar-thumb-hover:');
    expect(tokens).toContain('--scrollbar-thumb-active:');
    expect(tokens).toContain('--scrollbar-radius:');
    expect(tokens).toContain('--scrollbar-thumb-border:');
    expect(base).toMatch(/\*\s*\{[^}]*scrollbar-width:\s*thin/s);
    expect(base).toContain('width: var(--scrollbar-size)');
    expect(base).toContain('height: var(--scrollbar-size)');
    expect(base).toContain('::-webkit-scrollbar-thumb:active');
    expect(styles).not.toContain('::-webkit-scrollbar');
    expect(styles).not.toContain('scrollbar-color:');
    expect(shell).not.toContain('.main-tabs::-webkit-scrollbar');
    expect(shell).not.toContain('height: 8px');
    expect(shell).not.toContain('scrollbar-width: auto');
  });

  it('横向-only：普通 deltaY 映射 scrollLeft；到边界/无溢出/shift/deltaX 放行', () => {
    const element = fakeHorizontal();
    const cleanup = attachHorizontalWheel(element);
    expect(element.wheel({ deltaY: 100 })).toMatchObject({ prevented: true });
    expect(element.scrollLeft).toBe(100);

    const atEnd = fakeHorizontal({ scrollLeft: 300 });
    attachHorizontalWheel(atEnd);
    expect(atEnd.wheel({ deltaY: 100 }).prevented).toBe(false);
    expect(atEnd.scrollLeft).toBe(300);
    expect(atEnd.wheel({ deltaY: -100 }).prevented).toBe(true);
    expect(atEnd.scrollLeft).toBe(200);

    const noOverflow = fakeHorizontal({ scrollWidth: 200, clientWidth: 200 });
    attachHorizontalWheel(noOverflow);
    expect(noOverflow.wheel({ deltaY: 100 }).prevented).toBe(false);
    expect(noOverflow.scrollLeft).toBe(0);

    const shifted = fakeHorizontal();
    attachHorizontalWheel(shifted);
    expect(shifted.wheel({ deltaY: 100, shiftKey: true }).prevented).toBe(false);
    expect(shifted.wheel({ deltaY: 100, ctrlKey: true }).prevented).toBe(false);
    expect(shifted.wheel({ deltaY: 2, deltaX: 40 }).prevented).toBe(false);
    expect(shifted.scrollLeft).toBe(0);

    const lineMode = fakeHorizontal({ scrollWidth: 2000, clientWidth: 200 });
    attachHorizontalWheel(lineMode);
    expect(lineMode.wheel({ deltaY: 1, deltaMode: 1 }).prevented).toBe(true);
    expect(lineMode.scrollLeft).toBe(16);

    cleanup();
    expect(element.listeners.size).toBe(0);
  });

  it('双向 code/table 不绑定横向 wheel；横向容器 selector 清单明确', () => {
    const filesViewer = read('ui/files-viewer.js');
    const wheel = read('ui/scroll/horizontal-wheel.js');
    const tabsView = read('shell/tabs-view.js');
    const filesWorkbench = read('files-workbench.js');
    const sidebar = read('shell/decisions/decisions-sidebar.js');
    const index = read('index.html');
    expect(filesViewer).not.toContain('attachHorizontalWheel');
    expect(wheel).not.toContain('.file-text');
    expect(tabsView).toContain('attachHorizontalWheel(tabList)');
    expect(filesWorkbench).toContain('attachHorizontalWheel(tabsRoot)');
    expect(filesWorkbench).toContain('attachHorizontalWheel(breadcrumb)');
    expect(sidebar).toContain('attachHorizontalWheel(panel.querySelector');
    expect(index).toContain('class="main-tabs" data-wheel-x');
    expect(wheel).toContain("'[data-wheel-x]'");
  });

  it('纵向滚动容器 overscroll contain；不 touch-action:none；不藏横向内容', () => {
    const base = read('ui/base.css');
    const shell = read('shell/shell.css');
    const styles = read('styles.css');
    for (const selector of ['.screen-host', '.workspace-sidebar', '.sidebar-decision-list', '.decision-page', '.file-tree', '.c-files-editor-body', '.c-sessions-list__body', '.contract-surface', 'textarea']) {
      expect(base).toContain(selector);
    }
    expect(base).toContain('overscroll-behavior: contain');
    expect(base).not.toContain('touch-action: none');
    expect(shell).not.toMatch(/\.main-tabs\s*\{[^}]*overflow-x:\s*hidden/s);
    expect(styles).not.toMatch(/\.screen-host\s*\{[^}]*overflow:\s*hidden/s);
  });

  it('bindHorizontalWheelTargets 提供幂等 cleanup', () => {
    const a = fakeHorizontal();
    const b = fakeHorizontal();
    const root = { querySelectorAll: () => [a, b] };
    const cleanup = bindHorizontalWheelTargets(root);
    expect(a.listeners.size).toBe(1);
    expect(b.listeners.size).toBe(1);
    cleanup();
    expect(a.listeners.size).toBe(0);
    expect(b.listeners.size).toBe(0);
  });
});
