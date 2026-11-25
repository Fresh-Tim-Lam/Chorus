import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { historyDetailFields, historyDetailMarkup, detailHeaderMarkup, commandTopBarMarkup } from '../../src/desktop/renderer/shell/content/agent-detail-content.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file: string): string => readFileSync(path.join(repoRoot, file), 'utf8');
const JS = 'src/desktop/renderer/shell/content/agent-detail-content.js';
const HOVER = 'src/desktop/renderer/shell/content/history-hover-detail.js';
const CSS = 'src/desktop/renderer/shell/shell.css';
const EVIDENCE = 'evidence/AGENT-UI-ANNOTATIONS-001/t0023-history-hover-detail.md';
const rule = (css: string, selector: string): string => {
  const start = css.indexOf(selector);
  expect(start).toBeGreaterThanOrEqual(0);
  return css.slice(start, css.indexOf('}', start) + 1);
};
const labels = (command: unknown): string[] => historyDetailFields(command).map((field) => field.label);
const values = (command: unknown): string[] => historyDetailFields(command).map((field) => field.value);
const valueOf = (command: unknown, label: string): string => historyDetailFields(command).find((field) => field.label === label)!.value;

const complete = {
  id: 'C-D220', text: '汇总本周进度', actor: 'user', status: 'pending', ts: 1764000000000,
  channel: 'runtime',
  result: { status: 'completed', durationMs: 4321, result: '已完成：3 项交付', error: { category: 'none', name: '', message: '' } },
};

describe('T-0023 / D-220 evidence-only field mapping', () => {
  it('emits exactly the eight D-220-approved fields, in the documented order', () => {
    expect(labels(complete)).toEqual(['id', 'status', '时间', 'actor', '命令摘要', '结果摘要', '错误类别', '耗时']);
    expect(valueOf(complete, 'id')).toBe('C-D220');
    expect(valueOf(complete, 'status')).toBe('completed'); // result.status wins over record.status
    expect(valueOf(complete, 'actor')).toBe('user');
    expect(valueOf(complete, '命令摘要')).toBe('汇总本周进度');
    expect(valueOf(complete, '结果摘要')).toBe('已完成：3 项交付');
    expect(valueOf(complete, '错误类别')).toBe('none');
    expect(valueOf(complete, '耗时')).toBe('4321 ms');
    expect(valueOf(complete, '时间')).not.toBe('未记录');
  });

  it('maps failed-command error category and duration from the same result record', () => {
    const failed = { id: 'C-FAIL', text: 'run', actor: 'user', status: 'pending', ts: 1, result: { status: 'failed', durationMs: 0, error: { category: 'runtime_error', name: 'Error', message: 'boom' } } };
    expect(valueOf(failed, 'status')).toBe('failed');
    expect(valueOf(failed, '错误类别')).toBe('runtime_error');
    expect(valueOf(failed, '耗时')).toBe('0 ms'); // 0 is a real recorded value, not absence
    expect(valueOf(failed, '结果摘要')).toBe('boom'); // error.message is the only real summary here
  });

  it('uses result.result.message when result is an object with a message, without JSON.stringify', () => {
    const objectResult = { id: 'C-OBJ', text: 'x', actor: 'user', ts: 2, result: { status: 'completed', result: { message: 'real message', secret: 'do-not-show' } } };
    expect(valueOf(objectResult, '结果摘要')).toBe('real message');
    expect(values(objectResult).join(' ')).not.toContain('do-not-show');
  });

  it('never invents fields: absent data is 未记录 and no thinking/tool keys are emitted', () => {
    const fields = historyDetailFields({});
    expect(fields.map((field) => field.label)).toEqual(['id', 'status', '时间', 'actor', '命令摘要', '结果摘要', '错误类别', '耗时']);
    for (const field of fields) expect(field.value).toBe('未记录');
    const serialized = JSON.stringify(fields);
    for (const fabricated of ['thinking', 'thought', 'tool', 'toolCall', '计划', '推测', 'unknown', '—']) expect(serialized).not.toContain(fabricated);
    // no result → no fabricated status; the literal 'pending' default of statusOf() is NOT reused here
    expect(valueOf({ id: 'C-EMPTY', text: '', actor: '', ts: 0 }, 'status')).toBe('未记录');
  });

  it('truncates text/result summaries with an explicit ellipsis and adds no content', () => {
    const long = 'A'.repeat(200);
    const longCommand = { id: 'C', text: long, actor: 'user', ts: 3, result: { result: long } };
    expect(valueOf(longCommand, '命令摘要')).toBe(`${'A'.repeat(120)}…`);
    expect(valueOf(longCommand, '结果摘要')).toBe(`${'A'.repeat(120)}…`);
    expect(valueOf({ id: 'C', text: 'short' }, '命令摘要')).toBe('short');
  });

  it('documented mapping in evidence matches the implemented field list', () => {
    const evidence = read(EVIDENCE);
    for (const label of labels(complete)) expect(evidence).toContain(`\`${label}\``);
    expect(evidence).toContain('未记录');
    expect(evidence).toContain('不生成');
  });
});

describe('T-0023 / D-220 read-only popover markup', () => {
  const markup = historyDetailMarkup(complete);
  it('is a single tooltip node with one field row per approved field', () => {
    expect(markup).toMatch(/^<div class="agent-command-history-detail" data-testid="agent-command-history-detail" role="tooltip" data-command-id="C-D220">/);
    expect((markup.match(/class="agent-command-history-detail-field"/g) ?? []).length).toBe(8);
    expect(markup).toContain('<span>错误类别</span><strong>none</strong>');
  });
  it('has no interactive controls and no command-selection hook', () => {
    for (const dangerous of ['<button', '<input', '<textarea', 'contenteditable', 'data-archive-command', 'onclick']) expect(markup).not.toContain(dangerous);
  });
  it('escapes record text so a crafted command cannot inject markup', () => {
    const escaped = historyDetailMarkup({ id: '<img>', text: '<script>x</script>', actor: 'u', ts: 4 });
    expect(escaped).not.toContain('<script>');
    expect(escaped).not.toContain('<img>');
    expect(escaped).toContain('&lt;script&gt;');
  });
});

describe('T-0023 / D-220 hover show/hide lifecycle', () => {
  const js = read(JS);
  const hoverJs = read(HOVER);
  const hover = hoverJs.slice(hoverJs.indexOf('  const onHistoryHover ='), hoverJs.indexOf('  const attach ='));
  it('shows on row mouseover/focusin using the record looked up by data-archive-command', () => {
    expect(hoverJs).toContain("portal.addEventListener('mouseover', onHistoryHover)");
    expect(hoverJs).toContain("portal.addEventListener('focusin', onHistoryHover)");
    expect(hover).toContain("closest('[data-archive-command]')");
    expect(hover).toContain('placeDetail(row)');
    expect(hoverJs).toContain('detailPortal.innerHTML = historyDetailMarkup(command);');
    expect(hoverJs).toContain("commands().find((item) => item?.id === id)");
    expect(hoverJs).toContain('popover.style.top');
    expect(hoverJs).toContain('popover.style.left');
  });
  it('hides on row leave, menu close, selection, re-render, viewport change and destroy', () => {
    expect(hoverJs).toContain("portal.addEventListener('mouseout', onHistoryHoverOut)");
    expect(hover).toContain('onHistoryHoverOut');
    expect(hover).toContain('hideDetail()');
    expect(hover).toContain('row.contains(event.relatedTarget)');
    expect(js).toContain('historyOpen = false; detailOverlay.hideDetail();'); // closeHistory (outside click / Escape / tab switch / archive select)
    expect(js).toContain('menu = historyBar.querySelector(\'[data-testid="agent-command-history-menu"]\'); detailOverlay.hideDetail();'); // re-render
    expect(js).toContain('if (historyOpen) placeMenu(); detailOverlay.hideDetail();'); // resize/scroll
    expect(hoverJs).toContain('detailPortal.remove();');
    expect(hoverJs).toContain("portal.removeEventListener('mouseout', onHistoryHoverOut)");
  });
  it('hover is read-only: it never selects an archive command or mutates the composer', () => {
    expect(hover).not.toContain('selectArchive(');
    expect(hover).not.toContain('startPolling(');
    expect(hover).not.toContain('input.value');
    expect(js).toContain("if (row) { selectArchive(row); return; }");
  });
  it('uses a separate detail portal so the menu replaceChildren sweep cannot duplicate it', () => {
    expect(hoverJs).toContain("detailPortal.dataset.testid = 'agent-command-history-detail-portal'");
    expect(hoverJs).toContain('document.body.appendChild(detailPortal);');
    expect(hoverJs).toContain('detailPortal.replaceChildren();');
    expect(js).toContain('if (menu) { portal.replaceChildren(menu); placeMenu(); }');
  });
  it('wires the overlay from the content pane via one factory and one attach/detach pair', () => {
    expect(js).toContain("import { createHistoryDetailOverlay, formatTime } from './history-hover-detail.js';");
    expect(js).toContain('createHistoryDetailOverlay({ commands: () => currentCommands, visible: () => historyOpen && historyAllowed() })');
    expect(js).toContain('detailOverlay.attach(portal);');
    expect(js).toContain('detailOverlay.detach(portal);');
    expect(js).toContain("export { historyDetailFields, historyDetailMarkup } from './history-hover-detail.js';");
  });
});

describe('T-0023 / D-220 CSS and preserved D-204..D-219 constraints', () => {
  const css = read(CSS);
  it('renders an opaque, non-interactive overlay above the opaque menu', () => {
    const popover = rule(css, '.agent-command-history-detail {');
    const menu = rule(css, '.agent-command-history-menu {');
    expect(popover).toMatch(/position:\s*fixed/);
    expect(popover).toMatch(/z-index:\s*41/);
    expect(menu).toMatch(/z-index:\s*40/);
    expect(popover).toContain('background: var(--color-bg-raised)');
    expect(popover).not.toMatch(/background:\s*(transparent|rgba|hsla|color-mix)/);
    expect(popover).toContain('pointer-events: none');
    expect(rule(css, '.agent-command-history-detail-portal {')).toContain('display: contents');
  });
  it('keeps shell.css within the L12 ratchet at 2060 lines or fewer', () => {
    const lines = css.replace(/\r?\n$/, '').split(/\r?\n/).length;
    expect(lines).toBeLessThanOrEqual(2060);
  });
  it('keeps both JS files within L12: content pane back at ≤269, hover module ≤300', () => {
    const count = (file: string): number => read(file).replace(/\r?\n$/, '').split(/\r?\n/).length;
    expect(count(JS)).toBeLessThanOrEqual(269);
    expect(count(HOVER)).toBeLessThanOrEqual(300);
    expect(count(HOVER)).toBeGreaterThan(0);
  });
  it('keeps the menu portaled/opaque, the bar session-only and the reply in natural flow', () => {
    expect(read(JS)).toContain('document.body.appendChild(portal);');
    expect(rule(css, '.agent-command-history-menu {')).toContain('background: var(--color-bg-raised)');
    expect(detailHeaderMarkup('overview', [complete])).toMatch(/data-agent-detail-history-bar hidden>/);
    expect(detailHeaderMarkup('session', [complete])).not.toMatch(/data-agent-detail-history-bar hidden>/);
    expect(commandTopBarMarkup([complete])).toContain('role="button" tabindex="0" data-archive-command="C-D220"');
    const result = rule(css, '.agent-command-result {');
    expect(result).not.toMatch(/max-height|overflow:/);
    expect(result).toContain('overflow-wrap: anywhere');
  });
});
