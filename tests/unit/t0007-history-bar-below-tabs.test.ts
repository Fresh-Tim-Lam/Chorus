import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { commandDetailMarkup, detailHeaderMarkup, historyBarMarkup } from '../../src/desktop/renderer/shell/content/agent-detail-content.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const readSource = (file: string): string => readFileSync(path.join(repoRoot, 'src', 'desktop', 'renderer', file), 'utf8');

const current = { id: 'C-3', ts: 3, text: 'newest', result: { status: 'running' } };
const older = [
  { id: 'C-2', ts: 2, text: 'middle', result: { status: 'completed' } },
  { id: 'C-1', ts: 1, text: 'oldest', result: { status: 'completed' } },
];

describe('T-0007 / D-203 history bar directly below the agent detail tabs', () => {
  it('places the standalone bar as the immediate sibling after tabs, before any content panel', () => {
    const header = detailHeaderMarkup('overview', older);
    expect(header.startsWith('<div class="agent-detail-tabs"')).toBe(true);
    expect(header).toMatch(/<\/div><div class="agent-detail-history-bar" data-testid="agent-detail-history-bar"/);
    expect(header.indexOf('data-testid="agent-detail-tabs"')).toBeLessThan(header.indexOf('data-testid="agent-detail-history-bar"'));
    expect(header).toContain('data-testid="agent-command-history-toggle"');
    expect(header).not.toContain('data-agent-detail-panel=');
    expect(header).not.toContain('data-testid="agent-session"');
    expect(header).not.toContain('data-command-id=');

    const js = readSource('shell/content/agent-detail-content.js');
    expect(js).toContain('element.innerHTML = `${isLead ? detailHeaderMarkup(detailKind) : tabsMarkup(detailKind)}');
  });

  it('keeps the bar outside the Session scroll area; details render alone inside it', () => {
    const bar = historyBarMarkup(older);
    expect(bar.startsWith('<div class="agent-detail-history-bar"')).toBe(true);
    expect(bar).not.toContain('data-testid="agent-session"');
    expect(bar).not.toContain('data-testid="agent-session-commands"');
    expect(bar).not.toContain('data-testid="agent-command-shell"');
    expect(bar).not.toContain('data-command-id=');
    expect(bar).toContain('data-testid="agent-command-topbar"');

    const detail = commandDetailMarkup(current);
    // D-209: the detail is flat same-level sibling nodes, with no article/shell/list wrapper.
    expect(detail.startsWith('<header class="agent-command-head"')).toBe(true);
    expect(detail).not.toContain('<article');
    expect(detail).not.toContain('agent-command-shell');
    expect(detail).not.toContain('agent-command-list');
    expect(detail).not.toContain('data-testid="agent-detail-history-bar"');
    expect(detail).not.toContain('data-archive-command=');

    const js = readSource('shell/content/agent-detail-content.js');
    // D-202's in-Session top bar is superseded: the shell now opens directly on the scroll list.
    expect(js).not.toContain('data-testid="agent-command-shell"><div class="agent-command-topbar"');
    expect(js).toContain("element.querySelector('[data-testid=\"agent-detail-history-bar\"]')");
    expect(js).toContain('historyBar.innerHTML = historyBarMarkup(older, historyOpen);');
    expect(js).toContain('replaceDetailNodes(commandDetailMarkup(current));');

    const css = readSource('shell/shell.css');
    expect(css).toMatch(/\.agent-detail-history-bar\s*\{[^}]*flex:\s*0 0 auto[^}]*\}/);
    expect(css).toContain('.agent-detail-history-bar .agent-command-topbar {');
    expect(css).not.toMatch(/\.agent-detail-history-bar\s*\{[^}]*overflow-y:\s*auto[^}]*\}/);
    expect(css).not.toMatch(/\.agent-command-list\s*\{/);
    expect(css).not.toMatch(/\.agent-command\s*\{/);
    // D-219: no internal result scroll — the whole pane owns vertical scrolling.
    expect(css).not.toMatch(/\.agent-command-result\s*\{[^}]*max-height\s*:/);
    expect(css).not.toMatch(/\.agent-command-result\s*\{[^}]*overflow\s*:/);
  });

  it('opens the rounded-rectangle dropdown on click and tracks expanded state', () => {
    const closed = historyBarMarkup(older);
    const open = historyBarMarkup(older, true);
    expect(closed.match(/<button\b/g)).toHaveLength(1);
    expect(closed).toMatch(/<button class="[^"]*agent-command-history-button--rounded[^"]*"/);
    // D-207/T-0010 supersedes the boxed --outlined look: the trigger is tab-styled.
    expect(closed).not.toContain('agent-command-history-button--outlined');
    expect(closed).toMatch(/data-testid="agent-command-history-toggle"[^>]*aria-expanded="false"/);
    expect(closed).toMatch(/data-testid="agent-command-history-menu"[^>]*\bhidden\b/);
    expect(closed).toContain(`历史记录（${older.length}）`);
    expect(open).toMatch(/data-testid="agent-command-history-toggle"[^>]*aria-expanded="true"/);
    expect(open).not.toMatch(/data-testid="agent-command-history-menu"[^>]*\bhidden\b/);

    const css = readSource('shell/shell.css');
    expect(css).toContain('.agent-command-history-button--rounded { border-radius: var(--radius-md); }');
    expect(css).not.toContain('.agent-command-history-button--rounded { border-radius: var(--radius-pill); }');

    const js = readSource('shell/content/agent-detail-content.js');
    expect(js).toContain("element.addEventListener('click', onHistoryClick);");
    expect(js).toContain("portal.addEventListener('click', onHistoryClick);");
    expect(js).toContain('historyOpen = !historyOpen');
    expect(js).toContain("toggle.setAttribute('aria-expanded', String(historyOpen))");
    expect(js).toContain('menu = historyBar.querySelector(');
    expect(js).toContain('if (menu) menu.hidden = !historyOpen;');
  });

  it('switches the single current command detail when a history row is chosen', () => {
    const bar = historyBarMarkup(older);
    expect(bar).toContain('role="button" tabindex="0" data-archive-command="C-2"');
    expect(bar).toContain('role="button" tabindex="0" data-archive-command="C-1"');
    expect(bar).not.toContain('data-archive-command="C-3"');

    // one-screen-one-command: selecting a row makes exactly that command the sole detail.
    for (const command of older) {
      const detail = commandDetailMarkup(command);
      expect(detail).toContain(`data-command-id="${command.id}"`);
      expect(detail).not.toContain('<article');
    }
    expect(commandDetailMarkup(current)).toContain('data-command-id="C-3"');
    expect(commandDetailMarkup(older[0])).not.toContain('data-command-id="C-3"');

    const js = readSource('shell/content/agent-detail-content.js');
    expect(js).toContain("selectedCommandId = row.getAttribute('data-archive-command')");
    expect(js).toContain('const current = rows.find((command) => command.id === selectedCommandId) ?? rows.at(-1);');
    expect(js).toContain("event.key !== 'Enter' && event.key !== ' '");
    expect(js).toContain('if (row) { event.preventDefault(); selectArchive(row); }');
    expect(js).toContain('renderCommands(currentCommands);');
  });
});
