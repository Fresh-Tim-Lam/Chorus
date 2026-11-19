import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attrs, classNames, escapeHtml } from '../../src/desktop/renderer/ui/html';
import { badge, button, chip, icon, select, spinner, textArea, textInput } from '../../src/desktop/renderer/ui/primitives';
import { banner, emptyState, errorState, loadingState } from '../../src/desktop/renderer/ui/feedback';
import { card, kvList, listRow, panel, statTile, toolbar } from '../../src/desktop/renderer/ui/panels';
import { decisionStatusBadge, statusBadge, statusTone } from '../../src/desktop/renderer/ui/status';
import { createHash } from 'node:crypto';
import { getIcon, iconNames } from '../../src/desktop/renderer/ui/icons';

const testDir = path.dirname(fileURLToPath(import.meta.url));
const rendererDir = path.resolve(testDir, '..', '..', 'src', 'desktop', 'renderer');
const read = (file: string): string => readFileSync(path.join(rendererDir, file), 'utf8');

describe('ui html helpers', () => {
  it('escapes text/attributes and filters invalid attributes', () => {
    expect(escapeHtml('<x a="b&c">')).toBe('&lt;x a=&quot;b&amp;c&quot;&gt;');
    expect(attrs({ 'data-x': 'a"b', title: true, skipped: false, bad: undefined, 'Bad Key': 'x' })).toBe(' data-x="a&quot;b" title');
    expect(classNames('a', false, 'b', '', ['c'])).toBe('a b c');
  });
});

describe('ui primitives', () => {
  it('builds buttons with variants, sizes, legacy aliases, busy/disabled and stable hooks', () => {
    const html = button({ label: '重试', variant: 'primary', size: 'sm', action: 'retry', testid: 'retry', busy: true, disabled: true });
    expect(html).toContain('c-button');
    expect(html).toContain('c-button--primary');
    expect(html).toContain('c-button--sm');
    expect(html).toContain('btn btn-primary btn-small');
    expect(html).toContain('data-action="retry"');
    expect(html).toContain('data-testid="retry"');
    expect(html).toContain('disabled');
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('重试');
  });

  it('escapes labels/aria labels and prevents attribute injection', () => {
    const html = button({ label: '<x>', ariaLabel: '" onclick="bad', attrs: { 'data-goto': '#/tasks' } });
    expect(html).toContain('&lt;x&gt;');
    expect(html).toContain('aria-label="&quot; onclick=&quot;bad"');
    expect(html).not.toContain('onclick="bad"');
    expect(html).toContain('data-goto="#/tasks"');
    expect(html).toContain('type="button"');
  });

  it('builds badges/chips/spinners/fields with accessibility contracts', () => {
    expect(badge({ label: 'ok', tone: 'ok', size: 'xs', testid: 'b' })).toContain('c-badge--ok');
    expect(badge({ label: 'ok', tone: 'ok' })).not.toContain('data-testid=');
    const chipHtml = chip({ label: '全部', active: true, count: 3, action: 'filter-all', attrs: { 'data-task-filter': 'all' } });
    expect(chipHtml).toContain('aria-pressed="true"');
    expect(chipHtml).toContain('data-task-filter="all"');
    expect(chipHtml).toContain('c-chip__count');
    expect(spinner('md', '加载中')).toContain('role="progressbar"');
    expect(textInput({ name: 'text', label: '文本', value: '"x', invalid: true })).toContain('aria-invalid="true"');
    expect(textArea({ name: 'body', label: '正文', rows: 9 })).toContain('rows="6"');
    expect(select({ name: 'kind', label: '类型', options: [{ value: 'a', label: 'A' }], value: 'a' })).toContain('<option value="a" selected>A</option>');
  });

  it('keeps 44 P0-E icons with old 36 unchanged and 16px optical files icons', () => {
    expect(icon('nav-tasks', 20)).toContain('c-icon--20');
    expect(icon('nav-decisions', 20)).toContain('<svg');
    expect(icon('nav-decisions', 20)).toContain('currentColor');
    expect(iconNames()).toContain('nav-decisions');
    expect(iconNames()).toContain('action-approve');
    expect(iconNames()).toHaveLength(44);
    expect(iconNames().slice(0, 36)).toEqual([
      'nav-workspace', 'nav-decisions', 'nav-tasks', 'nav-team', 'nav-command', 'nav-timeline',
      'action-approve', 'action-reject', 'action-choose', 'action-request-changes',
      'status-pending', 'status-blocked', 'status-resolved', 'status-approved', 'status-rejected', 'status-chosen', 'status-changes', 'status-expired', 'status-cancelled', 'status-error',
      'risk-low', 'risk-medium', 'risk-high', 'risk-critical', 'one-way',
      'evidence-file', 'evidence-task', 'evidence-review', 'evidence-metric', 'evidence-decision',
      'layout-panel-left', 'layout-collapse', 'layout-resizer', 'refresh', 'more', 'copy',
    ]);
    expect(iconNames().slice(36)).toEqual(['folder', 'folder-open', 'file', 'file-markdown', 'file-code', 'file-binary', 'chevron-right', 'chevron-down']);
    expect(getIcon('folder', 16)?.viewBox).toBe(16);
    expect(getIcon('folder-open', 16)?.viewBox).toBe(16);
    expect(getIcon('file-markdown', 16)?.viewBox).toBe(16);
    expect(getIcon('file-code', 16)?.viewBox).toBe(16);
    expect(getIcon('file-binary', 16)?.viewBox).toBe(16);
    expect(getIcon('chevron-right', 16)?.viewBox).toBe(16);
    expect(getIcon('missing-icon')).toBeNull();
    const old36 = Object.fromEntries(iconNames().slice(0, 36).map((name) => [name, { 20: getIcon(name, 20), 24: getIcon(name, 24) }]));
    // 旧 36 的 20/24 变体快照 hash（与 task-70 HEAD icons.js 一致）；只追加新 8 项。
    expect(createHash('sha256').update(JSON.stringify(old36)).digest('hex')).toBe('8c021a6fc1f7d5c1b5bfd1390b842ea8f262448be854fcd8252fa853f5c3f2cb');
  });

  it('does not draw a dashed frame around real SVG icons', () => {
    const css = read('ui/controls.css');
    const baseRule = css.slice(css.indexOf('.c-icon {'), css.indexOf('}', css.indexOf('.c-icon {')));
    expect(baseRule).not.toContain('border');
    expect(css).toContain('.c-icon.is-missing');
    expect(icon('nav-tasks')).not.toContain('is-missing');
    expect(icon('missing-icon-for-test')).toContain('is-missing');
  });
});

describe('ui panels/feedback/status', () => {
  it('builds panels/cards/stat tiles/kv/list rows with escaped titles and trusted body', () => {
    expect(panel({ title: '<标题>', body: '<b>body</b>', testid: 'p' })).toContain('&lt;标题&gt;');
    expect(panel({ title: '<标题>', body: '<b>body</b>', testid: 'p' })).toContain('<b>body</b>');
    expect(panel({ title: 't', body: 'b', testid: 'p' })).toContain('data-testid="p"');
    expect(card({ body: 'x', extraClass: 'member-card' })).toContain('c-card member-card');
    expect(statTile({ label: '任务', value: 3, hint: 'h' })).toContain('count-card');
    expect(kvList([['id', 'T-1'], ['empty', '']])).toContain('<dt>id</dt>');
    expect(kvList([['empty', '']])).not.toContain('empty');
    const row = listRow({ extraClass: 'task-row', attrs: { 'data-task-id': 'T-1' }, content: '<span>x</span>' });
    expect(row).toContain('class="c-list-row task-row"');
    expect(row).toContain('data-task-id="T-1"');
    expect(row).toContain('type="button"');
    expect(toolbar({ content: 'x', meta: '共 1 个' })).toContain('c-toolbar__meta');
  });

  it('preserves loading/error/empty testids and retry hooks', () => {
    expect(loadingState('加载')).toContain('data-testid="loading-state"');
    expect(loadingState('加载')).toContain('role="status"');
    expect(errorState('坏了')).toContain('data-testid="error-state"');
    expect(errorState('坏了')).toContain('data-retry');
    expect(errorState('坏了')).toContain('role="alert"');
    expect(emptyState('空', '提示')).toContain('data-testid="empty-state"');
    expect(banner({ tone: 'warn', title: '告警', message: 'x', testid: 'workspace-warnings' })).toContain('banner-warn');
    expect(banner({ tone: 'warn', title: '告警', message: 'x', testid: 'workspace-warnings' })).toContain('data-testid="workspace-warnings"');
  });

  it('maps status tones per DTF-01 and always renders text', () => {
    expect(statusTone('pending')).toBe('info');
    expect(statusTone('in_progress')).toBe('warn');
    expect(statusTone('running')).toBe('warn');
    expect(statusTone('completed')).toBe('ok');
    expect(statusTone('failed')).toBe('bad');
    expect(statusTone('cancelled')).toBe('neutral');
    expect(statusTone('weird')).toBe('neutral');
    expect(statusBadge('in_progress')).toContain('badge-warn');
    expect(statusBadge('in_progress')).toContain('in_progress');
    expect(statusBadge('completed')).toContain('badge-ok');
    expect(decisionStatusBadge('pending')).toContain('badge-warn');
    expect(decisionStatusBadge('resolved')).toContain('badge-ok');
    expect(decisionStatusBadge('expired')).toContain('badge-bad');
  });
});

describe('ui token/base/contrast contracts', () => {
  it('keeps brand hex only in tokens.css and exposes contrast tokens', () => {
    const tokens = read('ui/tokens.css').toLowerCase();
    const styles = read('styles.css').toLowerCase();
    for (const color of ['#10201d', '#f6ede1', '#e4572e', '#f2a93b']) expect(tokens).toContain(color);
    for (const color of ['#10201d', '#f6ede1', '#e4572e', '#f2a93b']) expect(styles).not.toContain(color);
    expect(tokens).toContain('--color-on-action: #10201d');
    expect(tokens).toContain('--color-focus-ring: #f2a93b');
    expect(read('ui/controls.css')).toContain('color: var(--color-on-action)');
    expect(read('ui/base.css')).toContain(':focus-visible');
    expect(read('ui/base.css')).toContain('prefers-reduced-motion');
  });
});
