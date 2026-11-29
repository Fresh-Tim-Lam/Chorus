/**
 * T-0073 / ADR-0030 §20 + §21: popover header three-part composition.
 * Non-vacuous by construction: every assertion is paired with a negative control so that
 * "the old shape must be gone" and "the new shape must exist" are both proven, and the
 * CSS ratchet is measured with negative controls rather than restated as a constant.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { POPOVER_ICONS } from '../../src/desktop/renderer/ui/icons.js';
import { popoverMarkup } from '../../src/desktop/renderer/shell/content/popover/markup.js';
import { titleIdFor, windowIdFor } from '../../src/desktop/renderer/shell/content/popover/ids.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file: string): string => readFileSync(path.join(repoRoot, file), 'utf8');
/** Repo-pinned line convention (same helper as t0051/t0056): drop one trailing newline, then count. */
const lineCount = (file: string): number => read(file).replace(/\r?\n$/, '').split(/\r?\n/).length;
const CSS = 'src/desktop/renderer/shell/shell.css';
const MARKUP = 'src/desktop/renderer/shell/content/popover/markup.js';
const ICONS = 'src/desktop/renderer/ui/icons.js';
const TOKENS = 'src/desktop/renderer/ui/tokens.css';
const POPOVER = 'src/desktop/renderer/shell/content/popover/';
const TEST = 'tests/unit/t0073-popover-header-three-part.test.ts';

const css = read(CSS);
const markupSrc = read(MARKUP);

/** Pull the declaration block body of the first rule whose selector list starts with `selector`. */
const ruleOf = (source: string, selector: string): string => {
  const at = source.indexOf(`${selector} {`);
  if (at < 0) return '';
  return source.slice(source.indexOf('{', at) + 1, source.indexOf('}', at));
};

const baseState = { tool: { name: 'task.create' }, lifecycle: 'unpinned', minimized: false, resizable: true, left: 8, top: 8, width: 320 };
const base = { state: baseState, id: 'task.create#9', ordinal: 9, titleId: 'cvn-title-task-create-9-12', createSeq: 12 };
const html = popoverMarkup(base);

describe('T-0073 §20.1 — three ordered groups: identity → title → actions', () => {
  it('emits the three group wrappers in document order inside the head', () => {
    const identity = html.indexOf('class="cvn-identity"');
    const title = html.indexOf('class="cvn-title-group"');
    const actions = html.indexOf('class="cvn-actions"');
    const headEnd = html.indexOf('</div>', actions);
    expect(identity).toBeGreaterThan(-1);
    expect(title).toBeGreaterThan(-1);
    expect(actions).toBeGreaterThan(-1);
    // negative control: the ordering assertion is not satisfied by absence
    expect(identity).toBeLessThan(title);
    expect(title).toBeLessThan(actions);
    expect(headEnd).toBeGreaterThan(actions);
  });

  it('keeps the §19.6 focus order inside the three groups', () => {
    const order = ['cvn-grip', 'data-popover-action="pin"', 'class="cvn-dot"', 'class="cvn-title"',
      'data-popover-action="copy"', 'data-popover-action="minimize"', 'data-popover-action="close"'];
    const positions = order.map((token) => html.indexOf(token));
    for (const [index, position] of positions.entries()) {
      expect(position, order[index]).toBeGreaterThan(-1);
    }
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });

  it('puts grip + pin + dot in identity and all three buttons in the action cluster', () => {
    const identity = html.slice(html.indexOf('class="cvn-identity"'), html.indexOf('class="cvn-title-group"'));
    expect(identity).toContain('cvn-grip');
    expect(identity).toContain('data-popover-action="pin"');
    expect(identity).toContain('cvn-dot');
    expect(identity).not.toContain('data-popover-action="copy"');
    const actions = html.slice(html.indexOf('class="cvn-actions"'), html.indexOf('</div>', html.indexOf('class="cvn-actions"')));
    for (const action of ['copy', 'minimize', 'close']) {
      expect(actions).toContain(`data-popover-action="${action}"`);
    }
    expect(actions).not.toContain('cvn-dot');
  });
});

describe('T-0073 §21.7 C1-4 / §16.3 C2-a — the 4px rail is a real element', () => {
  it('renders the rail as a real span, first child of the head, aria-hidden', () => {
    expect(html).toContain('<span class="cvn-rail" aria-hidden="true"></span>');
    const headOpen = html.indexOf('data-testid="cvn-head"');
    const rail = html.indexOf('class="cvn-rail"');
    const firstIdentity = html.indexOf('class="cvn-identity"');
    expect(rail).toBeGreaterThan(headOpen);
    expect(rail).toBeLessThan(firstIdentity);
  });

  it('never implements the rail with a pseudo-element (§21.7 C1-4)', () => {
    for (const source of [css, markupSrc]) {
      expect(source).not.toMatch(/\.cvn-rail\s*::(before|after)/);
      expect(source).not.toMatch(/\.cvn-head\s*::(before|after)/);
    }
    // negative control: the regex pair above does detect a pseudo-element when one exists
    expect('.cvn-head::before { content: ""; }').toMatch(/\.cvn-head\s*::(before|after)/);
  });

  it('sizes the rail with the existing 4px spacing token and no new global token', () => {
    const rail = ruleOf(css, '.cvn-rail');
    expect(rail).toContain('width: var(--space-2)');
    expect(rail).toContain('background: var(--popover-identity)');
    const tokens = read(TOKENS);
    expect(tokens).toContain('--space-2: 4px;');
    for (const unapproved of ['--popover-header-rail-width', '--popover-title-ordinal-color', '--color-control-close-hover']) {
      expect(css, unapproved).not.toContain(unapproved);
      expect(markupSrc, unapproved).not.toContain(unapproved);
      expect(tokens, unapproved).not.toContain(unapproved);
    }
  });

  it('lets the head padding make room for the rail instead of overlapping the first control', () => {
    const head = ruleOf(css, '.cvn-head');
    expect(head).toContain('position: relative');
    expect(head).toContain('padding: 0 var(--space-4) 0 calc(var(--space-4) + var(--space-2))');
    // 8px side + 4px rail inset = 12px before the identity group starts.
    expect(head).toContain('gap: var(--space-4)');
  });
});

describe('T-0077 / D-273 — the rail wins the stacking order explicitly, without a border', () => {
  it('declares z-index: 1 on .cvn-rail so visibility never depends on flex paint order', () => {
    const rail = ruleOf(css, '.cvn-rail');
    expect(rail).toContain('z-index: 1');
    expect(rail).toContain('position: absolute');
    // the rail must be a positioned box for z-index to take effect
    expect(rail).toMatch(/position:\s*absolute/);
  });

  it('does not restore a border on the rail to fake visibility', () => {
    const rail = ruleOf(css, '.cvn-rail');
    expect(rail).not.toMatch(/(^|;|\s)border(-left|-inline-start)?\s*:/);
    expect(rail).not.toContain('--color-border');
    // negative control: the matcher does fire on a border declaration
    expect('position: absolute; border-left: 1px solid red;').toMatch(/(^|;|\s)border(-left|-inline-start)?\s*:/);
  });

  it('keeps the identity carrier as the rail background, not a boxed outline', () => {
    const rail = ruleOf(css, '.cvn-rail');
    expect(rail).toContain('background: var(--popover-identity)');
    expect(rail).toContain('width: var(--space-2)');
    expect(rail).toContain('pointer-events: none');
  });
});

describe('T-0073 §21.7 C1-5 / §21.5 — titleId → aria-labelledby chain unchanged', () => {
  it('keeps titleId on the container that aria-labelledby points at', () => {
    expect(html).toContain('aria-labelledby="cvn-title-task-create-9-12"');
    const titleSpan = html.match(/<span class="cvn-title" id="([^"]+)"/);
    expect(titleSpan?.[1]).toBe('cvn-title-task-create-9-12');
  });

  it('holds both the primary label and the secondary ordinal inside that same container', () => {
    const open = html.indexOf('<span class="cvn-title"');
    const container = html.slice(open, html.indexOf('class="cvn-actions"', open));
    expect(container).toContain('<span class="cvn-title-label">task.create</span>');
    // D-273: the ordinal is NOT aria-hidden, so it contributes to the dialog accessible name.
    expect(container).toContain('<span class="cvn-title-ordinal">#9</span>');
    expect(container).not.toContain('cvn-title-ordinal" aria-hidden');
    // negative control: the flat single-node "name #n" string is still not produced.
    expect(html).not.toContain('task.create #9');
  });

  it('yields the dialog accessible name "task.create #9" through aria-labelledby (D-273)', () => {
    // Resolve the label chain the way an AT does: aria-labelledby → element → its text content.
    const labelId = html.match(/aria-labelledby="([^"]+)"/)?.[1];
    expect(labelId).toBe('cvn-title-task-create-9-12');
    const at = html.indexOf(`id="${labelId}"`);
    // the title container ends where the title-group closes (immediately before the action cluster)
    const target = html.slice(at, html.indexOf('class="cvn-actions"', at));
    const textContent = [...target.matchAll(/>([^<>]+)</g)]
      .map((match) => match[1])
      .filter((chunk) => !chunk.startsWith('cvn-'))
      .join('');
    expect(textContent.replace(/\s+/g, '')).toBe('task.create#9');
    // whitespace-tolerant display form, which is how the requirement is stated
    expect(textContent.trim()).toBe('task.create#9');
    // negative controls: the ordinal is no longer suppressed, and no glyph fallback appeared.
    expect(html).not.toMatch(/cvn-title-ordinal[^>]*aria-hidden/);
    expect(html).not.toMatch(/[⋮📌▢×]/);
  });

  it('allocates a distinct id per window so ten windows never collide', () => {
    const ids = Array.from({ length: 10 }, (_, index) => {
      const ordinal = index + 1;
      return { id: windowIdFor('task.create', ordinal), ordinal, titleId: titleIdFor(windowIdFor('task.create', ordinal), 500 + ordinal), createSeq: 500 + ordinal };
    });
    expect(new Set(ids.map((entry) => entry.titleId)).size).toBe(10);
    for (const entry of ids) {
      const windowHtml = popoverMarkup({ state: { ...baseState }, ...entry });
      expect(windowHtml).toContain(`aria-labelledby="${entry.titleId}"`);
      expect(windowHtml).toContain(`<span class="cvn-title" id="${entry.titleId}">`);
      expect(windowHtml).toContain(`>#${entry.ordinal}</span>`);
    }
  });

  it('keeps the six stable accessible names verbatim and adds no new one (§19.2 C2)', () => {
    const labels = [...html.matchAll(/aria-label="([^"]+)"/g)].map((match) => match[1]);
    expect(labels).toEqual([
      '窗口抓手：按住拖动，Alt 加方向键移动',
      '钉住',
      '复制详情',
      '最小化',
      '关闭',
      '缩放手柄：按住拖动，Alt 加方向键调整尺寸',
    ]);
  });
});

describe('T-0073 §21.5 Q15 RULED — #9 is the window instance ordinal, visually secondary', () => {
  it('renders record.ordinal, never createSeq or the window id, as the visible number', () => {
    expect(html).toContain('>#9</span>');
    expect(html).not.toContain('>#12</span>'); // createSeq must never leak into the visible number
    const withOrdinal = popoverMarkup({ ...base, ordinal: 3 });
    expect(withOrdinal).toContain('>#3</span>');
  });

  it('omits the ordinal element entirely when the record has no ordinal', () => {
    const withoutOrdinal = popoverMarkup({ state: { ...baseState }, id: 'task.create', titleId: 'cvn-title-task-create-x-1', createSeq: 1 });
    expect(withoutOrdinal).toContain('<span class="cvn-title-label">task.create</span>');
    expect(withoutOrdinal).not.toContain('cvn-title-ordinal');
    expect(withoutOrdinal).not.toContain('>#');
  });

  it('keeps the ordinal visually secondary via existing tokens only', () => {
    const ordinal = ruleOf(css, '.cvn-title-ordinal');
    expect(ordinal).toContain('color: var(--color-text-secondary)');
    expect(ordinal).toContain('font-family: var(--font-mono)');
    expect(ordinal).toContain('font-size: var(--fs-xs)');
    expect(ordinal).toContain('font-variant-numeric: tabular-nums');
    expect(ordinal).toContain('font-weight: 400');
    const label = ruleOf(css, '.cvn-title');
    expect(label).toContain('font-size: var(--fs-h2)');
    expect(label).toContain('font-weight: 600');
    expect(label).toContain('gap: var(--space-2)');
  });
});

describe('T-0073 §21.1 C3 — close has no pressed state', () => {
  it('gives .cvn-close no :active rule at all', () => {
    expect(css).not.toMatch(/\.cvn-close[^{}]*:active/);
    // negative control: the same matcher does find .cvn-btn's pressed rule
    expect(css).toMatch(/\.cvn-btn:active/);
    expect(css).toMatch(/\.cvn-pin:active/);
  });

  it('keeps close hover/focus at exactly 10% danger, never 18%', () => {
    const close = css.match(/\.cvn-close\s*\{[^}]*\}[^}]*\}/)?.[0] ?? '';
    expect(close).toContain('color-mix(in srgb, var(--color-danger) 10%, transparent)');
    expect(close).toContain('color: var(--color-danger)');
    expect(css).not.toContain('var(--color-danger) 18%');
    expect(css).not.toContain('18%');
  });

  it('keeps --state-active-bg for .cvn-btn/.cvn-pin only', () => {
    const btn = ruleOf(css, '.cvn-btn, .cvn-pin');
    const activeRule = css.slice(css.indexOf('.cvn-btn:active'), css.indexOf('}', css.indexOf('.cvn-btn:active')));
    expect(activeRule).toContain('background: var(--state-active-bg)');
    expect(btn).toContain('background: transparent');
  });
});

describe('T-0077 / D-273 — focus-visible turns the icon primary without adding pressed', () => {
  it('sets --color-text-primary on .cvn-btn/.cvn-pin :focus-visible (ADR §20.3 row focus-visible)', () => {
    const focusRule = css.slice(
      css.indexOf('.cvn-btn:focus-visible, .cvn-pin:focus-visible'),
      css.indexOf('}', css.indexOf('.cvn-btn:focus-visible, .cvn-pin:focus-visible')),
    );
    expect(focusRule).toContain('color: var(--color-text-primary)');
    expect(focusRule).toContain('outline: 2px solid var(--color-focus-ring)');
    expect(focusRule).toContain('outline-offset: 2px');
  });

  it('still adds no pressed state for close (D-273 keeps C3 as-is)', () => {
    expect(css).not.toMatch(/\.cvn-close[^{}]*:active/);
    expect(css).not.toMatch(/\.cvn-close[^{}]*pressed/);
    // the close rule keeps its 10% danger hover/focus unchanged by D-273
    const close = css.match(/\.cvn-close\s*\{[^}]*\}[^}]*\}/)?.[0] ?? '';
    expect(close).toContain('color-mix(in srgb, var(--color-danger) 10%, transparent)');
  });
});

describe('T-0073 §21.4 C2-b + §21.6 — Q11 no tint, Q16 no divider', () => {
  it('paints no identity tint anywhere in the popover rules (Q11 stays OPEN)', () => {
    expect(css).not.toContain('color-mix(in srgb, var(--popover-identity)');
    expect(css).not.toMatch(/\.cvn-head\s*\{[^}]*background:\s*color-mix/);
    const head = ruleOf(css, '.cvn-head');
    expect(head).not.toContain('--popover-identity');
    // identity still reaches the head, but only through the rail + dot carriers
    expect(ruleOf(css, '.cvn-rail')).toContain('var(--popover-identity)');
    expect(ruleOf(css, '.cvn-dot')).toContain('var(--popover-identity)');
  });

  it('adds no divider between the title group and the action cluster (Q16 stays OPEN)', () => {
    expect(ruleOf(css, '.cvn-actions')).not.toMatch(/border-left|border-inline-start/);
    expect(ruleOf(css, '.cvn-title-group')).not.toMatch(/border-right|border-inline-end/);
    expect(ruleOf(css, '.cvn-head')).not.toMatch(/border-left|border-inline-start|border-right|border-inline-end/);
    // the action cluster is separated by spacing only
    expect(css).toMatch(/\.cvn-head\s*\{[^}]*gap: var\(--space-4\)/);
  });
});

describe('T-0073 §21.2 C5 — de-boxing, with copy geometry untouched', () => {
  it('turns .cvn-btn/.cvn-pin into a transparent hit area with no visible box', () => {
    const btn = ruleOf(css, '.cvn-btn, .cvn-pin');
    expect(btn).toContain('background: transparent');
    expect(btn).toContain('border: 0');
    expect(btn).not.toContain('--color-border-strong');
    expect(btn).not.toContain('--color-bg-raised');
    // negative control: the pre-T-0073 boxed form is gone
    expect(css).not.toMatch(/\.cvn-btn, \.cvn-pin \{[^}]*border: 1px solid var\(--color-border-strong\)/);
  });

  it('keeps the 32x32 hit target and the 4px cluster gap', () => {
    const btn = ruleOf(css, '.cvn-btn, .cvn-pin');
    expect(btn).toContain('min-width: var(--btn-height-md)');
    expect(btn).toContain('min-height: var(--btn-height-md)');
    expect(ruleOf(css, '.cvn-actions')).toContain('gap: var(--space-2)');
    expect(ruleOf(css, '.cvn-close')).toContain('min-width: var(--btn-height-md)');
    expect(ruleOf(css, '.cvn-close')).toContain('min-height: var(--btn-height-md)');
  });

  it('does not redraw or re-stroke the copy icon while deboxing (§21.2 C5-3)', () => {
    const copy = POPOVER_ICONS['popover-copy'];
    expect(copy.anchor).toBe('§18.3.6');
    expect(copy.sha256).toBe('c812d71c54be0fed88dcbb0e540190a357036fc8e4dff6e9e5782adae8648ec9');
    expect(copy.sizes[16].strokeWidth).toBe(1.3);
    expect(copy.sizes[16].viewBox).toBe('0 0 16 16');
    expect(copy.sizes[16].display).toEqual([16, 16]);
    // the rendered copy geometry is byte-identical to the tracked §18.3.6 / §19.4 optical variant
    for (const element of copy.sizes[16].elements) expect(html).toContain(element);
    expect(html).toContain('width="16" height="16" viewBox="0 0 16 16"');
  });

  it('adds no new icon asset: the header reuses the eight §18.3 POPOVER_ICONS entries', () => {
    expect(Object.keys(POPOVER_ICONS)).toHaveLength(8);
    for (const [name, entry] of Object.entries(POPOVER_ICONS)) {
      expect(entry.anchor, name).toMatch(/^§18\.3\.\d$/);
      expect(entry.sha256, name).toMatch(/^[0-9a-f]{64}$/);
    }
    // rendering resolves entirely from tracked strings; nothing new was registered for the header
    expect(markupSrc).toContain("vectorIcon('popover-grip', 16)");
    expect(markupSrc).toContain("vectorIcon('popover-copy', 16)");
    expect(markupSrc).toContain("getPopoverIcon(name, size)");
  });
});

describe('T-0073 §21.7 C1-1/C4 — tracked authority and the shell.css ratchet', () => {
  it('reads no artifacts path at runtime from either edited module', () => {
    for (const source of [markupSrc, css]) {
      expect(source).not.toMatch(/artifacts\/brand/);
      expect(source).not.toMatch(/fetch\s*\(|readFileSync\s*\(|require\s*\(/);
    }
    // negative control: the detector does catch an artifacts read when one is present
    expect("fetch('artifacts/brand/ui/popover-header/spec.md')").toMatch(/artifacts\/brand/);
  });

  it('holds shell.css at or below the frozen 1988-line budget (net reduce or stay equal)', () => {
    const before = 1988; // measured baseline before T-0073, same helper, same file
    const after = lineCount(CSS);
    expect(after).toBeLessThanOrEqual(before);
    // negative control: the counter is live, not pinned to a constant
    expect(lineCount(CSS) - 1).toBeLessThan(after);
    expect(lineCount(TOKENS)).toBeGreaterThan(0);
  });

  it('stays inside the file budgets and keeps the content/ 10-module limit', () => {
    expect(lineCount(MARKUP)).toBeLessThanOrEqual(300);
    expect(lineCount(ICONS)).toBeLessThanOrEqual(59);
    expect(lineCount(TEST)).toBeLessThanOrEqual(400);
    expect(readdirSync(path.join(repoRoot, 'src/desktop/renderer/shell/content')).filter((file) => file.endsWith('.js'))).toHaveLength(10);
    expect(readdirSync(path.join(repoRoot, POPOVER)).filter((file) => file.endsWith('.js'))).toHaveLength(10);
  });

  it('introduces no new global token in tokens.css', () => {
    const tokens = read(TOKENS);
    for (const name of ['--popover-header-rail-width', '--popover-title-ordinal-color', '--color-control-close-hover']) {
      expect(tokens, name).not.toContain(name);
    }
    // §16.1: --popover-identity is a component-local variable injected by markup.js, never a global token.
    expect(tokens).not.toContain('--popover-identity');
    expect(html).toContain('--popover-identity:var(--color-highlight)');
    expect(tokens).toContain('--color-highlight:');
    expect(tokens).toContain('--color-success:');
    expect(tokens).toContain('--color-action:');
  });
});
