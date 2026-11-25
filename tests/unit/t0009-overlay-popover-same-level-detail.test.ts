import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  commandDetailMarkup,
  detailHeaderMarkup,
  historyBarMarkup,
  isSessionDetail,
  sessionMarkup,
} from '../../src/desktop/renderer/shell/content/agent-detail-content.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const readSource = (file: string): string => readFileSync(path.join(repoRoot, 'src', 'desktop', 'renderer', file), 'utf8');
const JS = 'shell/content/agent-detail-content.js';
const CSS = 'shell/shell.css';

const current = { id: 'C-3', ts: 3, text: 'newest', result: { status: 'running' } };
const older = [
  { id: 'C-2', ts: 2, text: 'middle', result: { status: 'completed' } },
  { id: 'C-1', ts: 1, text: 'oldest', result: { status: 'completed' } },
];

describe('T-0009 / D-205 overlay history popover', () => {
  it('renders a hidden aria-controlled menu behind a single rounded-rectangle trigger, never an inline disclosure', () => {
    const bar = historyBarMarkup(older);
    expect(bar.match(/<button\b/g)).toHaveLength(1);
    expect(bar).toMatch(/<button class="[^"]*agent-command-history-button--rounded[^"]*"/);
    expect(bar).toMatch(/data-testid="agent-command-history-toggle"[^>]*aria-expanded="false"[^>]*aria-controls="agent-command-history-menu"/);
    expect(bar).toMatch(/data-testid="agent-command-history-menu"[^>]*\bhidden\b/);
    expect(bar).not.toContain('<details');
    expect(bar).not.toContain('<summary');
    expect(bar).not.toContain('style="height');
    const open = historyBarMarkup(older, true);
    expect(open).toMatch(/data-testid="agent-command-history-toggle"[^>]*aria-expanded="true"/);
    expect(open).not.toMatch(/data-testid="agent-command-history-menu"[^>]*\bhidden\b/);
    expect(open).toContain('role="menu"');
  });

  it('portals the menu out of the bar and fixes it to the toggle rect: no bar growth, no overflow clipping', () => {
    const js = readSource(JS);
    expect(js).toContain('document.body.appendChild(portal);');
    expect(js).toContain('portal.replaceChildren(menu);');
    expect(js).not.toContain('portal.appendChild(menu);');
    expect(js).toContain('const rect = toggle.getBoundingClientRect();');
    expect(js).toContain('menu.style.top = `${rect.bottom + 4}px`;');
    expect(js).toContain('menu.style.left =');
    expect(js).toContain("window.addEventListener('resize', onViewport);");
    expect(js).toContain("window.addEventListener('scroll', onViewport, true);");
    expect(js).not.toContain('historyBar.style.height');
    expect(js).not.toContain('historyBar.classList.add');

    const css = readSource(CSS);
    expect(css).toContain('.agent-command-history-portal { display: contents; }');
    expect(css).toMatch(/\.agent-command-history-menu\s*\{[^}]*position:\s*fixed[^}]*\}/);
    expect(css).toMatch(/\.agent-command-history-menu\s*\{[^}]*z-index:\s*\d+[^}]*\}/);
    expect(css).toMatch(/\.agent-command-history-menu\s*\{[^}]*overflow-y:\s*auto[^}]*\}/);
    expect(css).not.toMatch(/\.agent-command-history-menu\s*\{[^}]*margin-top:/);
    expect(css).toMatch(/\.agent-detail-history-bar\s*\{[^}]*flex:\s*0 0 auto[^}]*\}/);
    expect(css).not.toMatch(/\.agent-detail-history-bar\s*\{[^}]*overflow-y:\s*auto[^}]*\}/);
    expect(css).toContain('.agent-command-history-button--rounded { border-radius: var(--radius-md); }');
  });

  it('closes on click-outside and Escape, restoring collapsed aria state and toggle focus', () => {
    const js = readSource(JS);
    expect(js).toContain("document.addEventListener('click', onDocumentClick);");
    expect(js).toContain("document.addEventListener('keydown', onDocumentKeydown);");
    expect(js).toContain("event.key !== 'Escape' || !historyOpen");
    expect(js).toContain('[data-testid="agent-command-history-toggle"], [data-testid="agent-command-history-menu"]');
    expect(js).toContain("toggle?.setAttribute('aria-expanded', 'false');");
    expect(js).toContain('toggle?.focus();');
    expect(js).toContain("portal.addEventListener('click', onHistoryClick);");
    expect(js).toContain("portal.addEventListener('keydown', onHistoryKeydown);");
    const cleanup = js.slice(js.indexOf('stop: () => {'), js.indexOf('export function mountAgentDetailContent'));
    expect(cleanup).toContain('portal.remove();');
    expect(cleanup).toContain("document.removeEventListener('click', onDocumentClick);");
    expect(cleanup).toContain("document.removeEventListener('keydown', onDocumentKeydown);");
  });
});

describe('T-0009 / D-206 same-level command detail (D-209 removes the article wrapper)', () => {
  it('places the flat command-detail nodes directly beside the lead composer textarea under section.agent-session', () => {
    const lead = sessionMarkup(true);
    expect(lead.startsWith('<section class="agent-session"')).toBe(true);
    expect(lead).not.toMatch(/<article\b/);
    expect(lead.match(/<textarea\b/g)).toHaveLength(1);
    expect(lead).toMatch(/data-agent-command-part>[^<]*<\/div><form class="lead-composer" data-testid="lead-composer"><textarea data-testid="lead-composer-input"/);
    expect(lead).not.toContain('agent-command-shell');
    expect(lead).not.toContain('agent-command-list');
    expect(sessionMarkup(false)).not.toContain('<article');
    expect(sessionMarkup(false)).not.toContain('lead-composer');

    const detail = commandDetailMarkup(current);
    expect(detail.startsWith('<header class="agent-command-head" data-testid="agent-command-detail"')).toBe(true);
    expect(detail.endsWith('</div>')).toBe(true);
    expect(detail).not.toMatch(/<article\b/);
    expect(commandDetailMarkup(null)).toMatch(/^<div class="agent-session-empty" data-testid="agent-command-detail"/);

    const js = readSource(JS);
    expect(js).toContain('replaceDetailNodes(commandDetailMarkup(current));');
    const css = readSource(CSS);
    expect(css).not.toMatch(/\.agent-command-shell\s*\{/);
    expect(css).not.toMatch(/\.agent-command-list\s*\{/);
    expect(css).not.toMatch(/\.agent-command\s*\{/);
  });
});

describe('T-0009 preserved D-204 scope and row-to-detail switching', () => {
  it('keeps the bar session-tab-only and closes the overlay when leaving the Session tab', () => {
    expect(isSessionDetail('session')).toBe(true);
    expect(isSessionDetail('overview')).toBe(false);
    expect(isSessionDetail('files')).toBe(false);
    expect(isSessionDetail('unknown')).toBe(false);
    expect(detailHeaderMarkup('session', older)).toMatch(/data-agent-detail-history-bar><div class="agent-command-topbar"/);
    expect(detailHeaderMarkup('overview', older)).toMatch(/data-agent-detail-history-bar hidden>/);
    expect(detailHeaderMarkup('files', older)).toMatch(/data-agent-detail-history-bar hidden>/);

    const js = readSource(JS);
    expect(js).toContain('const historyAllowed = () => isSessionDetail(activeDetail());');
    expect(js).toContain('activeDetail: () => currentDetail');
    expect(js).toContain('if (historyBar) historyBar.hidden = !isSessionDetail(kind);');
    expect(js).toContain('if (!isSessionDetail(kind)) closeSessionHistory?.();');
    expect(js.match(/if \(!historyAllowed\(\)\) return;/g)).toHaveLength(2);
    expect(readSource(CSS)).toContain('.agent-detail-history-bar[hidden] { display: none; }');
  });

  it('switches one-screen-one-command detail from a history row, including keyboard', () => {
    const bar = historyBarMarkup(older);
    expect(bar).toContain('role="button" tabindex="0" data-archive-command="C-2"');
    expect(bar).toContain('data-archive-command="C-1"');
    expect(bar).not.toContain('data-archive-command="C-3"');
    for (const command of [...older, current]) {
      const detail = commandDetailMarkup(command);
      expect(detail).not.toMatch(/<article\b/);
      expect(detail).toContain(`data-command-id="${command.id}"`);
      expect(detail).not.toContain('data-archive-command');
    }
    expect(commandDetailMarkup(current)).toContain('data-command-id="C-3"');
    expect(commandDetailMarkup(older[0])).not.toContain('data-command-id="C-3"');

    const js = readSource(JS);
    expect(js).toContain("selectedCommandId = row.getAttribute('data-archive-command')");
    expect(js).toContain('closeHistory(); renderCommands(currentCommands);');
    expect(js).toContain('const current = rows.find((command) => command.id === selectedCommandId) ?? rows.at(-1);');
    expect(js).toContain("event.key !== 'Enter' && event.key !== ' '");
    expect(js).toContain('if (row) { event.preventDefault(); selectArchive(row); }');
  });
});
