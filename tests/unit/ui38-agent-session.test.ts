import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { commandListMarkup, recentCommands } from '../../src/desktop/renderer/shell/content/agent-detail-content.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file: string): string => readFileSync(path.join(repoRoot, 'src', 'desktop', 'renderer', file), 'utf8');

describe('UI-38 Agent session and Lead composer', () => {
  it('reads real commands/results and submits runtime messages without a global chat panel', () => {
    const source = read('shell/content/agent-detail-content.js');
    expect(source).toContain('api.getCommands()');
    expect(source).toContain('postRuntimeMessage({ text, actor: \'user\' })');
    expect(source).toContain('MAX_TEXT_LENGTH = 4000');
    expect(source).toContain('api.getCommands');
    expect(source).toContain("TERMINAL = new Set(['completed', 'failed'])");
    expect(source).toContain('window.setInterval');
    expect(source).toContain('ctrlKey');
    expect(source).toContain('metaKey');
    expect(source).not.toContain('sessions-ui');
  });

  it('renders a Lead composer and keeps non-Lead agents P1-only', () => {
    const source = read('shell/content/agent-detail-content.js');
    const css = read('shell/shell.css');
    expect(source).toContain('data-testid="lead-composer"');
    expect(source).toContain('data-testid="lead-composer-input"');
    expect(source).toContain('maxlength="4000"');
    expect(source).toContain('Lead runtime · 真实记录');
    expect(source).toContain('该 Agent 的实时 session P1 未接入');
    expect(source).toContain("isLead = agentId === 'lead'");
    expect(css).toContain('.lead-composer');
    expect(css).toContain('.agent-command-result');
  });

  it('renders the newest 12 commands in chronological order', () => {
    const commands = Array.from({ length: 20 }, (_, index) => ({ id: `C-${index}`, ts: index }));
    expect(recentCommands(commands, 12).map((command) => command.id)).toEqual([
      'C-8', 'C-9', 'C-10', 'C-11', 'C-12', 'C-13', 'C-14', 'C-15', 'C-16', 'C-17', 'C-18', 'C-19',
    ]);
  });

  // D-202/T-0006：T-0005 的胶囊 + 随滚条滚动形态被用户否决；历史控件改为滚动区外固定顶栏的圆角矩形按钮。
  it('pins one rounded-rectangle top-bar button that opens the dropdown and switches the current command', () => {
    const current = { id: 'C-3', ts: 3, text: 'newest', result: { status: 'running' } };
    const older = [
      { id: 'C-2', ts: 2, text: 'middle', result: { status: 'completed' } },
      { id: 'C-1', ts: 1, text: 'oldest', result: { status: 'completed' } },
    ];
    const markup = commandListMarkup(current, older);

    // 1. no <details>/<summary> remnant (T-0004); top bar is a SIBLING before the scroll container
    expect(markup).not.toContain('<details');
    expect(markup).not.toContain('<summary');
    expect(markup.startsWith('<div class="agent-command-topbar"')).toBe(true);
    // D-209: flat detail nodes follow the top bar directly — no article/shell/list wrapper.
    expect(markup).toMatch(/<\/div><\/div><header class="agent-command-head" data-testid="agent-command-detail"/);
    expect(markup).not.toContain('<article');
    expect(markup).not.toContain('agent-command-shell');
    expect(markup).not.toContain('agent-command-list');
    expect(markup.indexOf('data-testid="agent-command-archive"')).toBeLessThan(markup.indexOf('data-testid="agent-command-detail"'));
    expect(markup).toMatch(/<header class="agent-command-head" data-testid="agent-command-detail" data-agent-command-part data-command-id="C-3"/);

    // 2. exactly ONE <button>: the rounded-rectangle tab-styled dropdown trigger (D-207: no boxed --outlined)
    expect(markup.match(/<button\b/g)).toHaveLength(1);
    expect(markup).toMatch(/<button class="[^"]*agent-command-history-button--rounded[^"]*"/);
    expect(markup).not.toContain('agent-command-history-button--outlined');
    expect(markup).toContain('data-testid="agent-command-history-toggle"');

    // 3. dropdown hidden by default, trigger reports collapsed
    expect(markup).toMatch(/data-testid="agent-command-history-menu"[^>]*\bhidden\b/);
    expect(markup).toMatch(/data-testid="agent-command-history-toggle"[^>]*aria-expanded="false"/);

    // 4. click-to-open state: same template renders an expanded, visible dropdown
    const open = commandListMarkup(current, older, true);
    expect(open).toMatch(/data-testid="agent-command-history-toggle"[^>]*aria-expanded="true"/);
    expect(open).not.toMatch(/data-testid="agent-command-history-menu"[^>]*\bhidden\b/);

    // history rows carry selection hooks; main area still holds a single current command
    expect(markup).toContain('role="button" tabindex="0" data-archive-command="C-2"');
    expect(markup).toContain('data-archive-command="C-1"');
    expect(markup).not.toContain('class="agent-command"');

    // 5. wiring: toggle flips hidden/aria-expanded; a history row switches the single detail
    const source = read('shell/content/agent-detail-content.js');
    expect(source).toContain('data-testid="agent-command-detail"');
    expect(source).not.toContain('data-testid="agent-command-shell"');
    expect(source).not.toContain('data-testid="agent-session-commands"');
    // D-203/T-0007: history renders into the standalone bar below tabs; D-209: flat detail nodes replace in place.
    expect(source).toContain('historyBar.innerHTML = historyBarMarkup(older, historyOpen);');
    expect(source).toContain('replaceDetailNodes(commandDetailMarkup(current));');
    expect(source).toContain('historyOpen = !historyOpen');
    expect(source).toContain("toggle.setAttribute('aria-expanded', String(historyOpen))");
    expect(source).toContain('menu.hidden = !historyOpen');
    expect(source).toContain("selectedCommandId = row.getAttribute('data-archive-command')");

    // keyboard listener on the history rows: Enter/Space selects the focused row (no global chat).
    expect(source).toContain("event.key !== 'Enter' && event.key !== ' '");
    expect(source).toContain('if (row) { event.preventDefault(); selectArchive(row); }');
    // expanded-state survival: polling refresh() re-renders through renderCommands().
    expect(source).toContain('renderCommands(Array.isArray(commands) ? commands : []);');

    // 6. CSS: sticky top bar outside the scroll area; --radius-md rectangle, NEVER --radius-pill
    const css = read('shell/shell.css');
    expect(css).toContain('.agent-command-history-button--rounded { border-radius: var(--radius-md); }');
    expect(css).not.toContain('.agent-command-history-button--rounded { border-radius: var(--radius-pill); }');
    expect(css).toMatch(/\.agent-command-topbar\s*\{[^}]*position:\s*sticky[^}]*\}/);
    expect(css).not.toMatch(/\.agent-command-list\s*\{/);
    expect(css).not.toMatch(/\.agent-command\s*\{/);
    // D-219: no bounded result scroll; the whole Agent pane carries vertical scrolling.
    expect(css).not.toMatch(/\.agent-command-result\s*\{[^}]*max-height\s*:/);
    expect(css).not.toMatch(/\.agent-command-result\s*\{[^}]*overflow\s*:/);
    expect(css).toMatch(/\.agent-command-history-button\s*\{[^}]*background:\s*transparent[^}]*\}/);
    // L12 ratchet fold: history-menu and result-band [hidden] rules share one selector line.
    expect(css).toContain('.agent-command-history-menu[hidden], .agent-command-result[hidden] { display: none; }');
  });
});
