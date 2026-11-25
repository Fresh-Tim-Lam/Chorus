import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  commandDetailMarkup,
  detailHeaderMarkup,
  historyBarMarkup,
  isSessionDetail,
} from '../../src/desktop/renderer/shell/content/agent-detail-content.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const readSource = (file: string): string => readFileSync(path.join(repoRoot, 'src', 'desktop', 'renderer', file), 'utf8');
const JS = 'shell/content/agent-detail-content.js';
const CSS = 'shell/shell.css';
const barFrom = (header: string): string => header.slice(header.indexOf('<div class="agent-detail-history-bar"'));

const current = { id: 'C-3', ts: 3, text: 'newest', result: { status: 'running' } };
const older = [
  { id: 'C-2', ts: 2, text: 'middle', result: { status: 'completed' } },
  { id: 'C-1', ts: 1, text: 'oldest', result: { status: 'completed' } },
];

describe('T-0008 / D-204 history bar scoped to the Session tab', () => {
  it('shows the bar only on session and marks it hidden on overview and files', () => {
    expect(isSessionDetail('session')).toBe(true);
    expect(isSessionDetail('overview')).toBe(false);
    expect(isSessionDetail('files')).toBe(false);
    expect(isSessionDetail('unknown')).toBe(false);

    const sessionHeader = detailHeaderMarkup('session', older);
    const sessionBar = barFrom(sessionHeader);
    expect(sessionBar.startsWith('<div class="agent-detail-history-bar" data-testid="agent-detail-history-bar" data-agent-detail-history-bar><div class="agent-command-topbar"')).toBe(true);
    expect(sessionBar).not.toMatch(/^<div class="agent-detail-history-bar"[^>]*\bhidden\b/);

    for (const kind of ['overview', 'files'] as const) {
      const header = detailHeaderMarkup(kind, older);
      const bar = barFrom(header);
      expect(bar.startsWith('<div class="agent-detail-history-bar" data-testid="agent-detail-history-bar" data-agent-detail-history-bar hidden>')).toBe(true);
      expect(header).toContain('data-testid="agent-command-history-toggle"');
      expect(header).not.toContain('data-agent-detail-panel=');
    }

    // The polling re-render writes only the bar's innerHTML; it must not bake visibility into the wrapper.
    expect(historyBarMarkup(older).startsWith('<div class="agent-detail-history-bar" data-testid="agent-detail-history-bar" data-agent-detail-history-bar>')).toBe(true);
    expect(readSource(JS)).toContain('historyBar.innerHTML = historyBarMarkup(older, historyOpen);');
  });

  it('guards both history click paths so a hidden Session panel is never updated', () => {
    const js = readSource(JS);
    expect(js).toContain('function mountLeadSession(element, { isDisposed, activeDetail = () => \'session\' })');
    expect(js).toContain('const historyAllowed = () => isSessionDetail(activeDetail());');
    expect(js).toContain('activeDetail: () => currentDetail');
    expect(js.match(/if \(!historyAllowed\(\)\) return;/g)).toHaveLength(2);

    // D-205 moved the handlers into named functions shared by the element and the portal.
    const handlers = js.slice(js.indexOf('const onHistoryClick = (event) => {'), js.indexOf('const onViewport ='));
    expect(handlers.match(/if \(!historyAllowed\(\)\) return;/g)).toHaveLength(2);
    expect(handlers.indexOf('if (!historyAllowed()) return;')).toBeLessThan(handlers.indexOf("closest('[data-archive-command]')"));
    expect(handlers.lastIndexOf('if (!historyAllowed()) return;')).toBeLessThan(handlers.lastIndexOf("closest('[data-archive-command]')"));
    expect(js).toContain("portal.addEventListener('click', onHistoryClick);");
    expect(js).toContain("portal.addEventListener('keydown', onHistoryKeydown);");

    // Row-to-detail switching itself stays wired for the visible Session tab.
    expect(js).toContain("selectedCommandId = row.getAttribute('data-archive-command')");
    expect(js).toContain('if (row) { event.preventDefault(); selectArchive(row); }');
  });

  it('keeps bar visibility in lockstep with the active tab panel', () => {
    const js = readSource(JS);
    expect(js).toContain("element.querySelectorAll('[data-agent-detail-panel]').forEach((panel) => { panel.hidden = panel.dataset.agentDetailPanel !== kind; });");
    expect(js).toContain('if (historyBar) historyBar.hidden = !isSessionDetail(kind);');
    expect(js.indexOf('panel.hidden = panel.dataset.agentDetailPanel !== kind;')).toBeLessThan(js.indexOf('historyBar.hidden = !isSessionDetail(kind);'));
    expect(js).toContain('setDetail(currentDetail, false);');
    expect(js).toContain('element.innerHTML = `${isLead ? detailHeaderMarkup(detailKind) : tabsMarkup(detailKind)}');

    const css = readSource(CSS);
    expect(css).toContain('.agent-detail-history-bar[hidden] { display: none; }');
  });

  it('preserves D-203 placement, the rounded click dropdown, and one-screen-one-command', () => {
    const header = detailHeaderMarkup('session', older);
    expect(header.startsWith('<div class="agent-detail-tabs"')).toBe(true);
    expect(header).toMatch(/<\/div><div class="agent-detail-history-bar" data-testid="agent-detail-history-bar"/);
    expect(header.indexOf('data-testid="agent-detail-tabs"')).toBeLessThan(header.indexOf('data-testid="agent-detail-history-bar"'));
    expect(header).not.toContain('data-testid="agent-session"');
    expect(header).not.toContain('data-command-id=');

    const bar = historyBarMarkup(older);
    expect(bar).toContain('data-testid="agent-command-topbar"');
    expect(bar.match(/<button\b/g)).toHaveLength(1);
    expect(bar).toMatch(/<button class="[^"]*agent-command-history-button--rounded[^"]*"/);
    // D-207/T-0010 supersedes the boxed --outlined look: the trigger is tab-styled.
    expect(bar).not.toContain('agent-command-history-button--outlined');
    expect(bar).toMatch(/data-testid="agent-command-history-toggle"[^>]*aria-expanded="false"/);
    expect(bar).toMatch(/data-testid="agent-command-history-menu"[^>]*\bhidden\b/);
    expect(historyBarMarkup(older, true)).toMatch(/data-testid="agent-command-history-toggle"[^>]*aria-expanded="true"/);
    expect(bar).toContain('role="button" tabindex="0" data-archive-command="C-2"');
    expect(bar).not.toContain('data-archive-command="C-3"');
    expect(bar).not.toContain('data-command-id=');

    const detail = commandDetailMarkup(current);
    expect(detail.startsWith('<header class="agent-command-head"')).toBe(true);
    expect(detail).toContain('data-command-id="C-3"');
    expect(detail).not.toContain('<article');
    expect(detail).not.toContain('data-archive-command=');
    expect(detail).not.toContain('data-testid="agent-detail-history-bar"');

    const css = readSource(CSS);
    expect(css).toMatch(/\.agent-detail-history-bar\s*\{[^}]*flex:\s*0 0 auto[^}]*\}/);
    expect(css).not.toMatch(/\.agent-detail-history-bar\s*\{[^}]*overflow-y:\s*auto[^}]*\}/);
    expect(css).toContain('.agent-command-history-button--rounded { border-radius: var(--radius-md); }');
    expect(css).not.toContain('.agent-command-history-button--rounded { border-radius: var(--radius-pill); }');
    // L12 ratchet fold: history-menu and result-band [hidden] rules share one selector line.
    expect(css).toContain('.agent-command-history-menu[hidden], .agent-command-result[hidden] { display: none; }');
  });
});
