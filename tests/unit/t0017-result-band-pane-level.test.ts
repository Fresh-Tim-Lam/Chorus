import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  commandDetailMarkup,
  commandResultMarkup,
  detailHeaderMarkup,
  historyBarMarkup,
  sessionMarkup,
} from '../../src/desktop/renderer/shell/content/agent-detail-content.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const readSource = (file: string): string => readFileSync(path.join(repoRoot, 'src', 'desktop', 'renderer', file), 'utf8');
const JS = 'shell/content/agent-detail-content.js';
const CSS = 'shell/shell.css';

const withResult = { id: 'C-3', ts: 3, text: 'newest', actor: 'user', result: { status: 'completed', result: '**done**' } };
const noResult = { id: 'C-4', ts: 4, text: 'still running', result: { status: 'running' } };

describe('T-0017 / D-210 + D-214 result band is a pane-level direct child', () => {
  it('emits one bare result node bound to the same command id, never a wrapper or a session detail node', () => {
    const band = commandResultMarkup(withResult);
    expect(band.startsWith('<div class="agent-command-result" data-testid="agent-command-result" data-agent-command-part data-command-id="C-3">')).toBe(true);
    expect(band.endsWith('</div>')).toBe(true);
    expect(band).toContain('**done**');
    expect(band).not.toContain('<article');
    expect(band).not.toContain('agent-command-shell');
    expect(band).not.toContain('data-testid="agent-command-detail"');
    // separation of anchors: the head owns identity in the session, the result mirrors it at pane level
    const detail = commandDetailMarkup(withResult);
    expect(detail).not.toContain('agent-command-result');
    expect(detail).toContain('data-testid="agent-command-detail" data-agent-command-part data-command-id="C-3"');
    expect(commandResultMarkup({ ...withResult, id: 'C-9' })).toContain('data-command-id="C-9"');
    expect(commandResultMarkup({ ...withResult, id: 'C-9' })).not.toContain('data-command-id="C-3"');
  });

  it('places the band after the history bar and before the panels via a stable pane anchor', () => {
    const js = readSource(JS);
    // the pane template keeps tabs -> history bar -> panels; the result is injected at runtime
    expect(js).toContain('element.innerHTML = `${isLead ? detailHeaderMarkup(detailKind) : tabsMarkup(detailKind)}');
    expect(js.indexOf('detailHeaderMarkup(detailKind)')).toBeLessThan(js.indexOf('<div data-agent-detail-panel="overview">'));
    const header = detailHeaderMarkup('session', [{ id: 'C-2', ts: 2, text: 'older', result: { status: 'completed' } }]);
    expect(header.indexOf('data-testid="agent-detail-tabs"')).toBeLessThan(header.indexOf('data-testid="agent-detail-history-bar"'));
    // pane anchor: after the history bar; only the session-side sweep is scoped to section.agent-session
    expect(js).toContain('let anchor = historyBar;');
    expect(js).toContain('anchor.after(node); anchor = node;');
    expect(js).toContain("for (const node of session.querySelectorAll('[data-agent-command-part]')) node.remove();");
    expect(js).not.toContain("for (const node of element.querySelectorAll('[data-agent-command-part]')) node.remove();");
    // no new wrapper/slot is created to host the band
    expect(js).not.toContain('agent-result-band');
    expect(js).not.toContain('result-band-wrap');
  });

  it('renders detail, band, then Markdown in the same refresh cycle (one-screen-one-command)', () => {
    const js = readSource(JS);
    expect(js).toContain('replaceDetailNodes(commandDetailMarkup(current));');
    expect(js).toContain('replaceResultNode(commandResultMarkup(current));');
    expect(js).toContain("for (const node of element.querySelectorAll('[data-testid=\"agent-command-result\"]')) void renderMarkdownInto(node, node.textContent);");
    const detail = js.indexOf('replaceDetailNodes(commandDetailMarkup(current));');
    const band = js.indexOf('replaceResultNode(commandResultMarkup(current));');
    const markdown = js.indexOf('void renderMarkdownInto(node, node.textContent);');
    expect(detail).toBeLessThan(band);
    expect(band).toBeLessThan(markdown);
    // history row switch and polling both funnel through renderCommands
    expect(js).toContain('closeHistory(); renderCommands(currentCommands);');
    expect(js).toContain('renderCommands(Array.isArray(commands) ? commands : []);');
  });
});

describe('T-0017 / D-214 session-only result band', () => {
  it('hides the band off the Session tab on both mount and insertion', () => {
    const js = readSource(JS);
    expect(js).toContain('const resultBand = element.querySelector(\'[data-testid="agent-command-result"]\');');
    expect(js).toContain('if (resultBand) resultBand.hidden = !isSessionDetail(kind);');
    const panelToggle = js.indexOf('panel.hidden = panel.dataset.agentDetailPanel !== kind;');
    const bandToggle = js.indexOf('if (resultBand) resultBand.hidden = !isSessionDetail(kind);');
    expect(panelToggle).toBeLessThan(bandToggle);
    // inserted band starts with the same session-only hidden state
    expect(js).toContain('node.hidden = !historyAllowed();');
    expect(js).toContain('const historyAllowed = () => isSessionDetail(activeDetail());');
    const css = readSource(CSS);
    // L12 ratchet fold: the band's [hidden] rule shares a selector line with the history-menu [hidden] rule.
    expect(css).toContain('.agent-command-history-menu[hidden], .agent-command-result[hidden] { display: none; }');
  });
});

describe('T-0017 / D-214 no result means no band (no empty state)', () => {
  it('emits nothing for a command without a result, null, and a read failure', () => {
    expect(commandResultMarkup(noResult)).toBe('');
    expect(commandResultMarkup(null)).toBe('');
    expect(commandResultMarkup(undefined)).toBe('');
    const js = readSource(JS);
    // replaceResultNode() removes any stale band before deciding whether to insert
    expect(js).toContain("for (const node of element.querySelectorAll('[data-testid=\"agent-command-result\"]')) node.remove();");
    expect(js).toContain('if (!html) return;');
    // a failed /api/commands read clears the band rather than leaving a stale answer
    expect(js).toContain("replaceResultNode(''); replaceDetailNodes('<div class=\"agent-session-error\"");
  });
});

describe('T-0017 preserved invariants (D-194 / D-204 / D-205 / D-208 / D-209)', () => {
  it('keeps head/text/process/meta and the composer inside section.agent-session', () => {
    const lead = sessionMarkup(true);
    expect(lead.startsWith('<section class="agent-session" data-testid="agent-session" data-agent-detail-panel="session">')).toBe(true);
    for (const hook of ['lead-composer', 'lead-composer-input', 'lead-composer-send']) {
      expect(lead).toContain(`data-testid="${hook}"`);
    }
    expect(lead).not.toContain('agent-command-result');
    const detail = commandDetailMarkup(withResult);
    expect(detail).toContain('agent-command-process');
    expect(detail).toContain('agent-command-meta');
    expect(sessionMarkup(false)).not.toContain('lead-composer');
  });

  it('replaces bounded result scroll with whole-pane flow (D-219), keeps Markdown style, session bar, overlay menu and opaque dropdown', () => {
    const css = readSource(CSS);
    // D-219 explicitly overrides D-210/D-214's internal bounded scroll; the pane scrolls instead.
    expect(css).not.toMatch(/\.agent-command-result\s*\{[^}]*max-height\s*:/);
    expect(css).not.toMatch(/\.agent-command-result\s*\{[^}]*overflow\s*:/);
    expect(css).toMatch(/\.agent-detail-content\s*\{[^}]*overflow:\s*auto[^}]*\}/);
    expect(css).toContain('.agent-command-result.is-markdown {');
    expect(css).toContain('.agent-detail-history-bar[hidden] { display: none; }');
    expect(css).toContain('.agent-command-history-portal { display: contents; }');
    expect(css).toMatch(/\.agent-command-history-menu\s*\{[^}]*position:\s*fixed[^}]*\}/);
    expect(css).toMatch(/\.agent-command-history-menu\s*\{[^}]*background:\s*var\(--color-bg-raised\)[^}]*\}/);
    expect(css).not.toMatch(/\.agent-result-band\s*\{/);
    const bar = historyBarMarkup([]);
    expect(bar).toMatch(/data-testid="agent-command-history-menu"[^>]*\bhidden\b/);
    expect(bar).toContain('data-testid="agent-command-history-toggle"');
  });
});
