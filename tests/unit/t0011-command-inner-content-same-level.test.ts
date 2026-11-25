import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { commandDetailMarkup, commandResultMarkup, sessionMarkup } from '../../src/desktop/renderer/shell/content/agent-detail-content.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const readSource = (file: string): string => readFileSync(path.join(repoRoot, 'src', 'desktop', 'renderer', file), 'utf8');
const JS = 'shell/content/agent-detail-content.js';
const CSS = 'shell/shell.css';

const current = { id: 'C-3', ts: 3, text: 'newest', actor: 'user', result: { status: 'completed', result: '**done**' } };

/** Top-level agent-command nodes in emission order; nested spans/time never carry an .agent-command-* class. */
const topLevelDetailClasses = (markup: string): string[] =>
  (markup.match(/<(?:header|div)\b[^>]*class="agent-command-[^"]+"/g) ?? [])
    .map((tag) => /class="(agent-command-[^"]+)"/.exec(tag)?.[1] ?? '');

describe('T-0011 / D-209 command detail inner content is same-level with the composer (D-210 lifts the result)', () => {
  it('emits the visible detail nodes flat, with no article or extra wrapper', () => {
    const detail = commandDetailMarkup(current);
    expect(detail.startsWith('<header class="agent-command-head"')).toBe(true);
    // D-210/D-214: the result is no longer a session detail node — it lives at pane level.
    expect(topLevelDetailClasses(detail)).toEqual([
      'agent-command-head',
      'agent-command-text',
      'agent-command-process',
      'agent-command-meta',
    ]);
    expect(detail).not.toContain('agent-command-result');
    // sibling adjacency: one node closes exactly where the next opens — no wrapper between them
    expect(detail).toContain('</header><div class="agent-command-text"');
    expect(detail).toContain('</div><div class="agent-command-process"');
    expect(detail).toContain('</div><div class="agent-command-meta"');
    expect(detail).not.toContain('<article');
    expect(detail).not.toContain('agent-command-shell');
    expect(detail).not.toContain('agent-command-list');
  });

  it('mounts the detail nodes as direct children of section.agent-session, siblings of form.lead-composer', () => {
    const lead = sessionMarkup(true);
    expect(lead.startsWith('<section class="agent-session"')).toBe(true);
    expect(lead).not.toContain('<article');
    expect(lead.match(/<textarea\b/g)).toHaveLength(1);
    // initial detail node is immediately followed by the composer — no wrapper in between
    expect(lead).toMatch(/data-agent-command-part>[^<]*<\/div><form class="lead-composer" data-testid="lead-composer">/);
    // the section closes straight after the composer; nothing re-wraps either node
    expect(lead).toMatch(/<\/form>\s*<\/section>$/);

    const js = readSource(JS);
    expect(js).toContain('replaceDetailNodes(commandDetailMarkup(current));');
    expect(js).toContain('template.content.children');
    expect(js).toContain('form.before(node);');
    expect(js).not.toContain('detail.outerHTML');
  });

  it('keeps one-screen-one-command identity, Markdown, process timeline and empty state', () => {
    const detail = commandDetailMarkup(current);
    expect(detail).toContain('data-testid="agent-command-detail" data-agent-command-part data-command-id="C-3"');
    expect(commandResultMarkup(current)).toContain('data-testid="agent-command-result" data-agent-command-part data-command-id="C-3"');
    expect(detail).toContain('data-testid="agent-command-process"');
    expect(detail).toContain('data-agent-command-part>actor user');
    expect(commandDetailMarkup({ id: 'C-1', ts: 1, text: 'old' })).not.toContain('data-command-id="C-3"');
    expect(commandDetailMarkup(null)).toMatch(/^<div class="agent-session-empty" data-testid="agent-command-detail" data-agent-command-part>/);
    const js = readSource(JS);
    expect(js).toContain('renderMarkdownInto(node, node.textContent)');
    expect(js).toContain('renderCommandProcess(process, api, current.id)');
  });

  it('drops the wrapper box CSS and the result internal scroll (D-219), keeps D-204..D-208 constraints', () => {
    const css = readSource(CSS);
    expect(css).not.toMatch(/\.agent-command\s*\{/);
    expect(css).toMatch(/\.agent-command-head\s*\{[^}]*margin-top:\s*10px[^}]*\}/);
    // D-219 overrides the old bounded-scroll pin: the reply keeps its natural height in the pane.
    expect(css).not.toMatch(/\.agent-command-result\s*\{[^}]*max-height\s*:/);
    expect(css).not.toMatch(/\.agent-command-result\s*\{[^}]*overflow\s*:/);
    expect(css).toMatch(/\.agent-command-result\s*\{[^}]*flex:\s*0 0 auto[^}]*\}/);
    expect(css).toContain('.agent-command-history-button--rounded { border-radius: var(--radius-md); }');
    expect(css).toMatch(/\.agent-command-history-menu\s*\{[^}]*background:\s*var\(--color-bg-raised\)[^}]*\}/);
    expect(css).toContain('.agent-detail-history-bar[hidden] { display: none; }');
  });
});
