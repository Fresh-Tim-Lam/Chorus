import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { detailHeaderMarkup, historyBarMarkup, isSessionDetail } from '../../src/desktop/renderer/shell/content/agent-detail-content.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const readSource = (file: string): string => readFileSync(path.join(repoRoot, 'src', 'desktop', 'renderer', file), 'utf8');
const JS = 'shell/content/agent-detail-content.js';
const CSS = 'shell/shell.css';
const TOKENS = 'ui/tokens.css';

const older = [
  { id: 'C-2', ts: 2, text: 'middle', result: { status: 'completed' } },
  { id: 'C-1', ts: 1, text: 'oldest', result: { status: 'completed' } },
];
/** Exact single selector rule body, so tokens from neighbouring selectors cannot leak into a pin. */
const rule = (css: string, selector: string): string => {
  const start = css.indexOf(selector);
  expect(start).toBeGreaterThanOrEqual(0);
  return css.slice(start, css.indexOf('}', start) + 1);
};

describe('T-0010 / D-207 history bar and button match the agent-detail tabs', () => {
  it('gives the history bar the same strip layout and hairline border as .agent-detail-tabs, without a boxed panel', () => {
    const css = readSource(CSS);
    const tabs = rule(css, '.agent-detail-tabs {');
    const bar = rule(css, '.agent-detail-history-bar {');
    for (const token of ['display: flex', 'gap: 4px', 'padding: 8px 0 0', 'border-bottom: 1px solid var(--color-border)']) {
      expect(tabs).toContain(token);
      expect(bar).toContain(token);
    }
    expect(bar).toContain('background: transparent');
    expect(bar).not.toContain('background: var(--color-bg-panel)');
    expect(bar).toMatch(/flex:\s*0 0 auto/); // D-205: no bar growth
    expect(bar).not.toMatch(/overflow-y:\s*auto/);
  });

  it('styles the trigger like .agent-detail-tab while keeping the --radius-md rounded rectangle', () => {
    const css = readSource(CSS);
    const tab = rule(css, '.agent-detail-tab {');
    const activeTab = rule(css, '.agent-detail-tab.is-active {');
    const button = rule(css, '.agent-command-history-button {');
    const activeButton = rule(css, '.agent-command-history-button:hover, .agent-command-history-button[aria-expanded="true"] {');
    for (const token of ['padding: 5px 10px', 'border: 1px solid transparent', 'color: var(--color-text-tertiary)', 'background: transparent', 'font-size: 12px']) {
      expect(tab).toContain(token);
      expect(button).toContain(token);
    }
    for (const token of ['color: var(--color-highlight)', 'background: var(--color-bg-panel)', 'border-color: var(--color-border)', 'font-weight: 600']) {
      expect(activeTab).toContain(token);
      expect(activeButton).toContain(token);
    }
    expect(css).toContain('.agent-command-history-button--rounded { border-radius: var(--radius-md); }');
    expect(css).not.toMatch(/\.agent-command-history-button[^{}]*--outlined/);
    expect(readSource(JS)).not.toContain('--radius-pill');

    const markup = historyBarMarkup(older);
    expect(markup).toMatch(/<button class="[^"]*agent-command-history-button agent-command-history-button--rounded[^"]*"/);
    expect(markup).not.toContain('agent-command-history-button--outlined');
  });
});

describe('T-0010 / D-208 opaque dropdown popover', () => {
  it('pins the menu background property to an opaque token, never the translucent panel token', () => {
    const menu = rule(readSource(CSS), '.agent-command-history-menu {');
    expect(menu).toMatch(/background:\s*var\(--color-bg-raised\)\s*;/);
    expect(menu).not.toMatch(/background:\s*(transparent|rgba|hsla|color-mix)/);
    expect(menu).not.toContain('--color-bg-panel');

    const tokens = readSource(TOKENS);
    expect(tokens).toMatch(/--color-bg-raised:\s*#[0-9a-fA-F]{6}\s*;/); // fully opaque hex
    expect(tokens).toMatch(/--color-bg-panel:\s*rgba\(/); // documented reason for the rejection
  });

  it('keeps the row hover visible on the now-opaque surface', () => {
    const hover = rule(readSource(CSS), '.agent-command-history-row:hover, .agent-command-history-row:focus-visible {');
    expect(hover).toContain('background: var(--state-hover-bg)');
    expect(hover).not.toContain('background: var(--color-bg-raised)');
  });
});

describe('T-0010 preserved constraints (D-203 / D-204 / D-205 / D-206)', () => {
  it('keeps the bar below tabs, session-only, portaled, and the detail same-level with row switching', () => {
    const header = detailHeaderMarkup('session', older);
    expect(header.indexOf('data-testid="agent-detail-tabs"')).toBeLessThan(header.indexOf('data-testid="agent-detail-history-bar"'));
    expect(detailHeaderMarkup('overview', older)).toMatch(/data-agent-detail-history-bar hidden>/);
    expect(isSessionDetail('session')).toBe(true);
    expect(isSessionDetail('files')).toBe(false);

    const bar = historyBarMarkup(older);
    expect(bar).toMatch(/data-testid="agent-command-history-menu"[^>]*\bhidden\b/);
    expect(bar).toContain('role="button" tabindex="0" data-archive-command="C-2"');
    expect(bar).not.toContain('data-archive-command="C-3"');

    const js = readSource(JS);
    expect(js).toContain('document.body.appendChild(portal);');
    expect(js).toContain('portal.replaceChildren(menu);');
    expect(js).toContain('const rect = toggle.getBoundingClientRect();');
    expect(js).toContain('replaceDetailNodes(commandDetailMarkup(current));');
    expect(js).toContain("selectedCommandId = row.getAttribute('data-archive-command')");
    expect(js).toContain('const current = rows.find((command) => command.id === selectedCommandId) ?? rows.at(-1);');
  });
});
