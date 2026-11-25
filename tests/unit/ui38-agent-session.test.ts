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

  // T-0004 / D-199 / ann-mwvj9rxt-126a894a：历史列表置顶 + 单一按钮下拉 + 点击历史行切换详情。
  it('pins the top-collapsed history dropdown without breaking one-screen-one-command', () => {
    const current = { id: 'C-3', ts: 3, text: 'newest', result: { status: 'running' } };
    const older = [
      { id: 'C-2', ts: 2, text: 'middle', result: { status: 'completed' } },
      { id: 'C-1', ts: 1, text: 'oldest', result: { status: 'completed' } },
    ];
    const markup = commandListMarkup(current, older);

    // 1. history element is the FIRST child of agent-command-list
    expect(markup.startsWith('<details')).toBe(true);
    expect(markup.indexOf('data-testid="agent-command-archive"')).toBeLessThan(markup.indexOf('data-command-id='));

    // 2. collapsed by default — no `open` attribute on the details element
    expect(markup).not.toMatch(/<details[^>]*\sopen\b/);

    // 3. exactly ONE dropdown button (summary) drives the history list
    expect(markup.match(/<summary\b/g)).toHaveLength(1);
    expect(markup).toContain('data-testid="agent-command-history-toggle"');

    // history rows carry selection hooks; main area still holds a single current command
    expect(markup).toContain('data-archive-command="C-2"');
    expect(markup).toContain('data-archive-command="C-1"');
    expect(markup.match(/class="agent-command"/g)).toHaveLength(1);

    // 4. a history-row click updates selectedCommandId and re-renders that single detail
    const source = read('shell/content/agent-detail-content.js');
    expect(source).toContain("selectedCommandId = target.getAttribute('data-archive-command')");
    expect(source).toContain('renderCommands(currentCommands)');
    expect(source).toContain('commandListMarkup(current, older)');
  });
});
