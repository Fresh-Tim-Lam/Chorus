import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getIcon, getPopoverIcon, iconNames, POPOVER_ICONS } from '../../src/desktop/renderer/ui/icons.js';
import { popoverMarkup } from '../../src/desktop/renderer/shell/content/popover/markup.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file: string): string => readFileSync(path.join(repoRoot, file), 'utf8');
const lineCount = (file: string): number => read(file).replace(/\r?\n$/, '').split(/\r?\n/).length;
const CSS = 'src/desktop/renderer/shell/shell.css';
const ICONS = 'src/desktop/renderer/ui/icons.js';
const MARKUP = 'src/desktop/renderer/shell/content/popover/markup.js';
const POPOVER = 'src/desktop/renderer/shell/content/popover/';
const TEST = 'tests/unit/t0056-popover-vector-icons.test.ts';
const css = read(CSS);
const cvnCss = css.split('\n').filter((line) => line.includes('.cvn-')).join('\n');

/** Source SHA-256 values measured in evidence/AGENT-UI-ANNOTATIONS-001/button-art-conditions-d254.md. */
const SHAS: Record<string, string> = {
  'popover-grip': '973b0fad7b908e41dbea356361ce5a991ac51c2d0990d2cdadaf5d6e72ff4307',
  'popover-pin': '70b770390178f1b2961f1ef1f36bafe03a8a0e641d52cb44c423f585b9f95b77',
  'popover-pin-on': '61412f5373a4d866c8bc65d54bc33c19ae1750cc4b4e573758909e03bd25aec1',
  'popover-minimize': '3408e2aa306eef1846fbd488abe9785adc57ddc2c01f7153cc702a65a1ecfc4a',
  'popover-restore': '9085bfa5bb17ee86edc6139af362b2e1c42af187d9f921eeb83777d2e14ab09f',
  'popover-close': '68e5780a5cbdcd79e8beba00a14520276decd23fbf452393253e96eb9683b701',
  'popover-resize': '4bcfdbda628c52ceaa4e4913898a19c2272731680b6289e8695dd92b050f4eb2',
  'popover-copy': 'c812d71c54be0fed88dcbb0e540190a357036fc8e4dff6e9e5782adae8648ec9',
};
const ANCHORS: Record<string, string> = {
  'popover-grip': '§18.3.1', 'popover-pin': '§18.3.2', 'popover-pin-on': '§18.3.2',
  'popover-minimize': '§18.3.3', 'popover-restore': '§18.3.3', 'popover-close': '§18.3.4',
  'popover-resize': '§18.3.5', 'popover-copy': '§18.3.6',
};
/** Exact inner element strings of the 8 source SVGs (design reference; tracked verbatim in icons.js). */
const MASTERS: Record<string, string[]> = {
  'popover-grip': [
    '<circle cx="3" cy="3" r="1"/>', '<circle cx="3" cy="8" r="1"/>', '<circle cx="3" cy="13" r="1"/>',
  ],
  'popover-pin': [
    '<circle cx="15.6" cy="8.4" r="2.6"/>', '<path d="M13.7 10.3 8.4 15.6"/>', '<path d="m11.6 10.4 2 2"/>',
  ],
  'popover-pin-on': [
    '<circle cx="15.6" cy="8.4" r="2.6" fill="currentColor" stroke="none"/>',
    '<path d="M13.7 10.3 8.4 15.6"/>',
    '<path d="m11.6 10.4 2 2" stroke-width="1.9"/>',
    '<circle cx="8.4" cy="15.6" r="1" fill="currentColor" stroke="none"/>',
  ],
  'popover-minimize': [
    '<path d="M6.5 11.5h11" stroke-width="1.75"/>', '<path d="M9.5 15.5h5" stroke-width="1.25" opacity=".55"/>',
  ],
  'popover-restore': [
    '<path d="M9.5 4.5h8a2 2 0 0 1 2 2v8"/>', '<rect x="4.5" y="9" width="11" height="11" rx="2"/>',
  ],
  'popover-close': ['<path d="M7 7 17 17"/>', '<path d="M17 7 7 17"/>'],
  'popover-resize': ['<path d="M13.5 19.5 19.5 13.5"/>', '<path d="m17.5 19.5 2-2"/>'],
  'popover-copy': [
    '<rect x="4.4" y="7.6" width="10.4" height="10.4" rx="2.2"/>',
    '<rect x="9.2" y="4.4" width="10.4" height="10.4" rx="2.2"/>',
  ],
};
const baseRecord = {
  state: { tool: { name: 'read' }, lifecycle: 'unpinned', minimized: false, resizable: true, left: 8, top: 8, width: 320 },
  id: 'read#1', ordinal: 1,
};
const svgCount = (html: string): number => (html.match(/<svg /g) ?? []).length;

describe('T-0056 / D-254 C1 — tracked implementation authority', () => {
  it('embeds all 8 exact SVG element strings with §18.3 anchors and source SHA-256', () => {
    expect(Object.keys(POPOVER_ICONS).sort()).toEqual(Object.keys(SHAS).sort());
    for (const [name, entry] of Object.entries(POPOVER_ICONS)) {
      expect(entry.anchor, name).toBe(ANCHORS[name]);
      expect(entry.sha256, name).toBe(SHAS[name]);
      const master = name === 'popover-grip' ? entry.sizes[16] : entry.sizes[24];
      expect(master?.elements, name).toEqual(MASTERS[name]);
      for (const variant of Object.values(entry.sizes)) {
        expect(variant.elements.length).toBeGreaterThan(0);
        for (const element of variant.elements) {
          expect(element).toMatch(/^<(circle|path|rect)\b/);
          expect(element).not.toMatch(/<text|<image|<filter|<style|gradient|href=|url\(|data:|#[0-9a-fA-F]{3,8}\b|emoji/);
        }
      }
    }
  });

  it('does not disturb the 44 tracked base icons or iconNames()', () => {
    expect(iconNames()).toHaveLength(44);
    expect(iconNames()).not.toContain('popover-pin');
    expect(getIcon('copy', 16)?.viewBox).toBe(16);
    expect(getPopoverIcon('popover-grip', 16)?.viewBox).toBe('0 0 6 16');
    expect(getPopoverIcon('missing-icon')).toBeNull();
  });

  it('never reads gitignored artifacts paths at runtime', () => {
    for (const source of [read(ICONS), read(MARKUP)]) {
      expect(source).not.toMatch(/fetch\s*\(|readFileSync\s*\(|require\s*\(|import\s*\(/);
      expect(source).not.toMatch(/artifacts\s*\+\s*['"]brand|['"]artifacts\/brand\/ui\/popover-controls\/svg/);
    }
    // Rendering is self-contained: all six controls resolve from tracked strings alone.
    const html = popoverMarkup(baseRecord);
    expect(svgCount(html)).toBe(6);
    for (const name of ['popover-grip', 'popover-pin', 'popover-copy', 'popover-minimize', 'popover-close']) {
      const variant = getPopoverIcon(name, 16)!;
      for (const element of variant.elements) expect(html).toContain(element);
    }
    for (const element of getPopoverIcon('popover-resize', 8)!.elements) expect(html).toContain(element);
  });
});

describe('T-0056 / D-254 C2 — stable accessible names', () => {
  const html = popoverMarkup(baseRecord);

  it('preserves all six shipped aria-label strings verbatim', () => {
    expect(html).toContain('aria-label="窗口抓手：按住拖动，Alt 加方向键移动"');
    expect(html).toContain('aria-label="钉住"');
    expect(html).toContain('aria-label="复制详情"');
    expect(html).toContain('aria-label="最小化"');
    expect(html).toContain('aria-label="关闭"');
    expect(html).toContain('aria-label="缩放手柄：按住拖动，Alt 加方向键调整尺寸"');
    expect(html).not.toContain('钉住窗口');
    expect(html).not.toContain('关闭窗口');
    expect(html).not.toContain('最小化窗口');
    expect(html).not.toContain('还原窗口');
  });

  it('preserves role/tabindex/ARIA state hooks and data-* contracts', () => {
    expect(html).toContain('class="cvn-head" data-testid="cvn-head" tabindex="0" role="toolbar"');
    expect(html).toContain('data-popover-action="pin" aria-pressed="false"');
    expect(html).toContain('data-popover-action="copy"');
    expect(html).toContain('data-popover-action="minimize" aria-expanded="true"');
    expect(html).toContain('data-popover-action="close"');
    expect(html).toContain('data-testid="cvn-resize" tabindex="0" role="button"');
    expect(html).toContain('data-testid="agent-tool-detail"');
    const pinned = popoverMarkup({ ...baseRecord, state: { ...baseRecord.state, lifecycle: 'pinned' } });
    expect(pinned).toContain('data-popover-action="pin" aria-pressed="true"');
    expect(pinned).toContain('cvn-pin is-on');
    const minimized = popoverMarkup({ ...baseRecord, state: { ...baseRecord.state, minimized: true } });
    expect(minimized).toContain('aria-label="还原"');
    expect(minimized).toContain('aria-expanded="false"');
    expect(minimized).toMatch(/data-testid="cvn-resize"[^>]*hidden/);
  });

  it('replaces every character glyph with a vector icon, no fallback', () => {
    for (const html of [popoverMarkup(baseRecord),
      popoverMarkup({ ...baseRecord, state: { ...baseRecord.state, lifecycle: 'pinned', minimized: true } })]) {
      expect(html).not.toMatch(/[⋮📌▢×]/);
      expect(html).not.toMatch(/>\s*复制\s*</);
      expect(html).not.toMatch(/>\s*[—]\s*</);
      expect(html).toContain('aria-hidden="true" focusable="false"');
      expect(html).not.toContain('::before');
      expect(html).not.toContain('@font-face');
    }
  });
});

describe('T-0056 / D-254 C3 — close hover at 10%', () => {
  it('uses 10% danger tint and never 18%', () => {
    expect(css).toContain('color-mix(in srgb, var(--color-danger) 10%, transparent)');
    expect(css).not.toContain('var(--color-danger) 18%');
    expect(css).not.toContain('18%');
    expect(css).not.toContain('--color-control-close-hover');
    const closeHover = css.split('\n').find((line) => line.includes('.cvn-close:hover'));
    expect(closeHover).toBeDefined();
    expect(closeHover).toContain('10%');
    expect(closeHover).toContain('color: var(--color-danger)');
  });
});

describe('T-0056 / D-254 C4 — 16px optical variants', () => {
  it('provides independent 16px drawings for the 7 non-grip controls', () => {
    for (const name of ['popover-pin', 'popover-pin-on', 'popover-minimize', 'popover-restore', 'popover-close', 'popover-resize', 'popover-copy']) {
      const variant = getPopoverIcon(name, 16)!;
      expect(variant, name).toBeDefined();
      expect(variant.display, name).toEqual([16, 16]);
      expect(variant.viewBox, name).toBe('0 0 16 16');
      expect(variant.elements, name).not.toEqual(MASTERS[name]);
    }
  });

  it('uses the Q14 optical stroke budget', () => {
    expect(getPopoverIcon('popover-pin', 16)!.strokeWidth).toBe(1.3);
    expect(getPopoverIcon('popover-close', 16)!.strokeWidth).toBe(1.5);
    expect(getPopoverIcon('popover-pin-on', 16)!.elements.join('')).toContain('stroke-width="1.65"');
    const minimize = getPopoverIcon('popover-minimize', 16)!.elements.join('');
    expect(minimize).toContain('stroke-width="1.5"');
    expect(minimize).toContain('stroke-width="1.1"');
  });

  it('reuses tracked copy@16, keeps grip native 6x16 and purpose-draws resize', () => {
    expect(POPOVER_ICONS['popover-copy'].sizes[16].elements).toBe(getIcon('copy', 16)!.elements);
    const grip = POPOVER_ICONS['popover-grip'];
    expect(Object.keys(grip.sizes)).toEqual(['16']);
    expect(grip.sizes[16].viewBox).toBe('0 0 6 16');
    expect(grip.sizes[16].display).toEqual([6, 16]);
    const resize = POPOVER_ICONS['popover-resize'];
    expect(resize.sizes[8].viewBox).toBe('0 0 8 8');
    expect(resize.sizes[8].display).toEqual([8, 8]);
    expect(resize.sizes[8].elements).not.toEqual(MASTERS['popover-resize']);
    expect(resize.sizes[8].strokeWidth).toBe(1.3);
  });
});

describe('T-0056 / D-254 C5 — CSS cleanup, hit targets and state resilience', () => {
  it('sizes every button hit area ≥32x32 and the resize hit area 24px', () => {
    const btnRule = css.split('\n').find((line) => line.startsWith('.cvn-btn, .cvn-pin {'));
    expect(btnRule).toBeDefined();
    expect(btnRule).toContain('min-width: var(--btn-height-md)');
    expect(btnRule).toContain('min-height: var(--btn-height-md)');
    const closeRule = css.split('\n').find((line) => line.startsWith('.cvn-close {'));
    expect(closeRule).toContain('min-width: var(--btn-height-md)');
    expect(closeRule).toContain('min-height: var(--btn-height-md)');
    const resizeRule = css.split('\n').find((line) => line.startsWith('.cvn-resize {'));
    expect(resizeRule).toContain('width: var(--btn-height-sm)');
    expect(resizeRule).toContain('height: var(--btn-height-sm)');
  });

  it('removes every forbidden CSS residue from the popover rules', () => {
    expect(cvnCss).not.toMatch(/\.cvn-grip\s*\{[^}]*font-size/);
    expect(css).not.toContain('.cvn-pin.is-on::after');
    expect(cvnCss).not.toContain('rotate(-30deg)');
    expect(cvnCss).not.toMatch(/opacity\s*:\s*\.6\b/);
    expect(cvnCss).not.toContain('.cvn-btn.is-on');
  });

  it('extends forced-colors Highlight and reduced-motion 0ms to buttons/icons', () => {
    const forced = css.split('\n').find((line) => line.startsWith('@media (forced-colors: active)'));
    expect(forced).toContain('.cvn-btn:focus-visible');
    expect(forced).toContain('.cvn-pin:focus-visible');
    expect(forced).toContain('outline-color: Highlight');
    const reduced = css.split('\n').find((line) => line.startsWith('@media (prefers-reduced-motion: reduce)'));
    expect(reduced).toContain('.cvn-btn');
    expect(reduced).toContain('.cvn-icon');
    expect(reduced).toContain('transition: 0ms');
  });

  it('keeps source budgets without re-baselining', () => {
    expect(lineCount(CSS)).toBeLessThanOrEqual(1989);
    expect(lineCount(ICONS)).toBeLessThanOrEqual(59);
    expect(lineCount(MARKUP)).toBeLessThanOrEqual(300);
    expect(lineCount(TEST)).toBeLessThanOrEqual(400);
    expect(readdirSync(path.join(repoRoot, 'src/desktop/renderer/shell/content')).filter((f) => f.endsWith('.js'))).toHaveLength(10);
    expect(readdirSync(path.join(repoRoot, POPOVER)).filter((f) => f.endsWith('.js'))).toHaveLength(10);
  });
});
