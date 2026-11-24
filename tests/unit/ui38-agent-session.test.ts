import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { recentCommands } from '../../src/desktop/renderer/shell/content/agent-detail-content.js';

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
});
