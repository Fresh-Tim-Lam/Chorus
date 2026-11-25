import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { commandDetailMarkup, commandListMarkup, commandTopBarMarkup } from '../../src/desktop/renderer/shell/content/agent-detail-content.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const readSource = (file: string): string => readFileSync(path.join(repoRoot, 'src', 'desktop', 'renderer', file), 'utf8');

const current = { id: 'C-3', ts: 3, text: 'newest', result: { status: 'running' } };
const older = [
  { id: 'C-2', ts: 2, text: 'middle', result: { status: 'completed' } },
  { id: 'C-1', ts: 1, text: 'oldest', result: { status: 'completed' } },
];

describe('T-0006 / D-202 history control top bar', () => {
  it('places the history control in a top bar that is a sibling of the command scroll container', () => {
    const topbar = commandTopBarMarkup(older);
    const detail = commandDetailMarkup(current);
    const markup = commandListMarkup(current, older);

    expect(topbar.startsWith('<div class="agent-command-topbar"')).toBe(true);
    expect(topbar).not.toContain('data-testid="agent-session-commands"');
    expect(topbar).not.toContain('data-command-id=');
    // D-209: the detail is flat sibling nodes, with no article/shell/list wrapper.
    expect(detail.startsWith('<header class="agent-command-head"')).toBe(true);
    expect(detail).not.toContain('<article');
    expect(detail).not.toContain('agent-command-shell');
    expect(detail).not.toContain('agent-command-list');
    expect(detail).not.toContain('data-testid="agent-command-archive"');
    expect(detail).not.toContain('data-testid="agent-command-history-toggle"');
    expect(markup).toBe(`${topbar}${detail}`);

    expect(markup.indexOf('data-testid="agent-command-archive"')).toBeLessThan(markup.indexOf('data-testid="agent-command-detail"'));
    expect(markup).not.toContain('<article');
    expect(markup).not.toContain('class="agent-command"');
  });

  it('uses a --radius-md rounded rectangle for the trigger, never --radius-pill', () => {
    const js = readSource('shell/content/agent-detail-content.js');
    const css = readSource('shell/shell.css');

    expect(commandTopBarMarkup(older)).toMatch(/<button class="[^"]*agent-command-history-button--rounded[^"]*"/);
    expect(css).toContain('.agent-command-history-button--rounded { border-radius: var(--radius-md); }');
    expect(css).not.toContain('.agent-command-history-button--rounded { border-radius: var(--radius-pill); }');
    expect(css).not.toMatch(/\.agent-command-history[a-z-]*[^\n]*--radius-pill/);
    expect(js).not.toContain('--radius-pill');
  });

  it('keeps the top bar non-scrolling while the flat detail nodes stay wrapper-free', () => {
    const css = readSource('shell/shell.css');
    // D-209/T-0011: no article/wrapper; D-219: the reply flows in the pane, no bounded result scroll.
    expect(css).not.toMatch(/\.agent-command-shell\s*\{/);
    expect(css).not.toMatch(/\.agent-command-list\s*\{/);
    expect(css).not.toMatch(/\.agent-command\s*\{/);
    expect(css).toMatch(/\.agent-command-topbar\s*\{[^}]*position:\s*sticky[^}]*\}/);
    expect(css).toMatch(/\.agent-command-topbar\s*\{[^}]*top:\s*0[^}]*\}/);
    expect(css).toMatch(/\.agent-command-topbar\s*\{[^}]*flex:\s*0 0 auto[^}]*\}/);
    // D-219 supersedes the old bounded-scroll pin: the result has no internal scroll container.
    expect(css).not.toMatch(/\.agent-command-result\s*\{[^}]*max-height\s*:/);
    expect(css).not.toMatch(/\.agent-command-result\s*\{[^}]*overflow\s*:/);

    const js = readSource('shell/content/agent-detail-content.js');
    expect(js).not.toContain('data-testid="agent-command-shell"');
    // D-203/T-0007 supersedes the in-Session top bar: history now renders into its own bar below the tabs.
    expect(js).toContain('historyBar.innerHTML = historyBarMarkup(older, historyOpen);');
    expect(js).toContain('replaceDetailNodes(commandDetailMarkup(current));');
  });

  it('opens the dropdown on click and switches the single detail from a history row', () => {
    const closed = commandTopBarMarkup(older);
    const open = commandTopBarMarkup(older, true);

    expect(closed).toMatch(/data-testid="agent-command-history-toggle"[^>]*aria-expanded="false"/);
    expect(closed).toMatch(/data-testid="agent-command-history-menu"[^>]*\bhidden\b/);
    expect(open).toMatch(/data-testid="agent-command-history-toggle"[^>]*aria-expanded="true"/);
    expect(open).not.toMatch(/data-testid="agent-command-history-menu"[^>]*\bhidden\b/);
    expect(closed).toContain('role="button" tabindex="0" data-archive-command="C-2"');
    expect(closed).toContain('data-archive-command="C-1"');

    const js = readSource('shell/content/agent-detail-content.js');
    expect(js).toContain('historyOpen = !historyOpen');
    expect(js).toContain("toggle.setAttribute('aria-expanded', String(historyOpen))");
    expect(js).toContain('menu.hidden = !historyOpen');
    expect(js).toContain("selectedCommandId = row.getAttribute('data-archive-command')");
    expect(js).toContain("event.key !== 'Enter' && event.key !== ' '");
    expect(js).toContain('if (row) { event.preventDefault(); selectArchive(row); }');
    expect(js).toContain('renderCommands(Array.isArray(commands) ? commands : []);');
  });
});
