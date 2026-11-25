import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { commandDetailMarkup, commandResultMarkup } from '../../src/desktop/renderer/shell/content/agent-detail-content.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file: string): string => readFileSync(path.join(repoRoot, file), 'utf8');
const JS = 'src/desktop/renderer/shell/content/agent-detail-content.js';
const CSS = 'src/desktop/renderer/shell/shell.css';
const rule = (css: string, selector: RegExp): string => css.match(selector)?.[0] ?? '';
const resultRule = (css: string): string => rule(css, /\.agent-command-result\s*\{[^}]*\}/);

const done = { id: 'C-21', ts: 21, text: 'show me the whole reply', actor: 'user', result: { status: 'completed', result: 'a long answer' } };
const running = { id: 'C-22', ts: 22, text: 'still running', result: { status: 'running' } };

describe('T-0021 / D-219 no internal result scroll', () => {
  it('removes the bounded scroll from .agent-command-result (max-height + overflow)', () => {
    const cssBlock = resultRule(read(CSS));
    expect(cssBlock).not.toBe('');
    // D-219 explicitly overrides D-210/D-214's 160px bounded result box.
    expect(cssBlock).not.toMatch(/max-height\s*:/);
    expect(cssBlock).not.toMatch(/overflow\s*:/);
    expect(cssBlock).not.toMatch(/overflow-[xy]\s*:/);
    // no truncation/clamp hack replaces the removed scroll
    expect(cssBlock).not.toMatch(/text-overflow\s*:|-webkit-line-clamp/);
    // `overflow-wrap: anywhere` is a wrapping hint, not a scroll container
    expect(cssBlock).toContain('overflow-wrap: anywhere');
  });

  it('keeps the reply in natural flow (no fake layer, no scroll scripting)', () => {
    const cssBlock = resultRule(read(CSS));
    expect(cssBlock).toMatch(/flex:\s*0 0 auto/);
    expect(cssBlock).not.toMatch(/position\s*:\s*(absolute|fixed|sticky)/);
    expect(cssBlock).toContain('white-space: pre-wrap');
    expect(read(CSS)).toContain('.agent-command-result.is-markdown { white-space: normal; font-family: var(--font-sans); font-size: var(--fs-sm); }');
    const js = read(JS);
    expect(js).toContain('renderMarkdownInto(node, node.textContent)');
    expect(js).not.toContain('scrollTop');
    expect(js).not.toContain('agent-result-band');
    expect(js).not.toContain('result-band-wrap');
  });
});

describe('T-0021 / D-219 whole-pane vertical scrolling', () => {
  it('makes the Agent detail pane (not the result) the scroll container', () => {
    const css = read(CSS);
    const detail = rule(css, /\.agent-detail-content\s*\{[^}]*\}/);
    const pane = rule(css, /\.content-pane\s*\{[^}]*\}/);
    expect(detail).toMatch(/overflow:\s*auto/);
    expect(pane).toMatch(/overflow:\s*auto/);
    expect(pane).toMatch(/display:\s*flex/);
    expect(pane).toMatch(/flex-direction:\s*column/);
    expect(pane).toMatch(/height:\s*100%/);
    expect(pane).toMatch(/min-height:\s*0/);
  });

  it('keeps shell.css within the L12 ratchet (2061 lines or fewer)', () => {
    const text = read(CSS);
    const lines = text.replace(/\r?\n$/, '').split(/\r?\n/).length;
    expect(lines).toBeLessThanOrEqual(2061);
  });
});

describe('T-0021 preserved invariants (D-194 / D-204..D-209 / D-214)', () => {
  it('keeps the bare pane-level, session-only, one-command result band', () => {
    const band = commandResultMarkup(done);
    expect(band).toBe('<div class="agent-command-result" data-testid="agent-command-result" data-agent-command-part data-command-id="C-21">a long answer</div>');
    expect(band).not.toContain('<article');
    expect(commandResultMarkup(running)).toBe('');
    expect(commandDetailMarkup(done)).not.toContain('agent-command-result');
    const js = read(JS);
    expect(js).toContain('let anchor = historyBar;');
    expect(js).toContain('anchor.after(node); anchor = node;');
    expect(js).toContain('node.hidden = !historyAllowed();');
    expect(js).toContain('if (resultBand) resultBand.hidden = !isSessionDetail(kind);');
    expect(read(CSS)).toContain('.agent-command-history-menu[hidden], .agent-command-result[hidden] { display: none; }');
  });

  it('keeps detail, result and Markdown in the same refresh cycle', () => {
    const js = read(JS);
    const detail = js.indexOf('replaceDetailNodes(commandDetailMarkup(current));');
    const result = js.indexOf('replaceResultNode(commandResultMarkup(current));');
    const markdown = js.indexOf('void renderMarkdownInto(node, node.textContent);');
    expect(detail).toBeGreaterThanOrEqual(0);
    expect(detail).toBeLessThan(result);
    expect(result).toBeLessThan(markdown);
    expect(js).toContain('closeHistory(); renderCommands(currentCommands);');
    expect(js).toContain('renderCommands(Array.isArray(commands) ? commands : []);');
  });
});
