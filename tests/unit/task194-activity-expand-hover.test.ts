import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file) => readFileSync(path.join(repoRoot, 'src', 'desktop', 'renderer', file), 'utf8');
const index = read('index.html');
const shell = read('shell/shell.js');
const css = read('shell/shell.css');
const tokens = read('ui/tokens.css');
const tooltip = read('ui/tooltip/tooltip.js');
const toggle = read('shell/sidebar-toggle.js');
const contractCss = read('shell/surface/contract.css');

describe('task-194 UI-69 Activity 点击展开 + hover 状态', () => {
  it('collapsed 时任意 Activity 点击先 activitySelect 再 sidebarToggle；forced 不展开仅 toast', () => {
    expect(shell).toContain('function setActivity(mode, { fromClick = false } = {})');
    expect(shell).toContain('wasCollapsed = sidebarToggle?.isCollapsed()');
    expect(shell).toContain('forced = sidebarToggle?.isForced()');
    expect(shell).toContain('store.dispatch(actions.activitySelect(mode))');
    expect(shell).toContain("store.dispatch(actions.sidebarToggle())");
    expect(shell).toContain('窄窗自动折叠；放大窗口后可展开左栏');
    expect(shell).toContain('setActivity(button.dataset.activity, { fromClick: true })');
    expect(shell).not.toContain('openItem({ kind: \'decision\'');
  });

  it('Activity 按钮全部移除原生 title，改 data-tooltip；toggle 仍无 title', () => {
    const nav = index.match(/<nav class="activity-bar"[\s\S]*?<\/nav>/)?.[0] ?? '';
    expect((nav.match(/title=/g) ?? []).length).toBe(0);
    for (const [activity, label] of [['workspace', 'Workspace'], ['decisions', '拍板'], ['architecture', 'Agent Architecture'], ['data', '数据'], ['model', '模型'], ['intent', 'Intent Contract']]) {
      const button = nav.match(new RegExp(`<button[\\s\\S]*?data-activity="${activity}"[\\s\\S]*?>`))?.[0] ?? '';
      expect(button).toContain(`aria-label="${label}"`);
      expect(button).toContain(`data-tooltip="${label}"`);
    }
    expect(nav).toContain('data-activity-sidebar-toggle');
    expect(nav).toContain('data-tooltip="折叠左栏"');
    expect(tooltip).toContain('data-tooltip');
    expect(tooltip).toContain("addEventListener('focusin'");
    expect(toggle).toContain('mountTooltips()');
  });

  it('状态 token：hover .10 / active .14 / selected amber .14 / disabled .45 / badge danger+on-action', () => {
    expect(tokens).toContain('--state-hover-bg: rgba(246, 237, 225, 0.10)');
    expect(tokens).toContain('--state-hover-fg: var(--color-text-primary)');
    expect(tokens).toContain('--state-active-bg: rgba(246, 237, 225, 0.14)');
    expect(tokens).toContain('--state-selected-bg: rgba(242, 169, 59, 0.14)');
    expect(tokens).toContain('--state-selected-fg: var(--color-highlight)');
    expect(tokens).toContain('--state-selected-indicator: var(--color-highlight)');
    expect(tokens).toContain('--state-disabled-opacity: 0.45');
    expect(tokens).toContain('--activity-badge-bg: var(--color-danger)');
    expect(tokens).toContain('--activity-badge-fg: var(--color-on-action)');
  });

  it('hover 只在 hover:hover 且排除 selected/disabled；selected 琥珀底+左 2px；badge 选中深底环', () => {
    expect(css).toContain('@media (hover: hover)');
    expect(css).toContain('.activity-button:hover:not([aria-disabled="true"]):not(:disabled):not(.is-active)');
    expect(css).toContain('background: var(--state-hover-bg)');
    expect(css).toContain('color: var(--state-selected-fg)');
    expect(css).toContain('background: var(--state-selected-bg)');
    expect(css).toContain('background: var(--state-selected-indicator)');
    expect(css).toContain('left: -4px');
    expect(css).toContain('width: 2px');
    expect(css).toContain('.activity-button.is-active .activity-badge');
    expect(css).toContain('box-shadow: 0 0 0 2px var(--color-bg-deep)');
    expect(css).toContain('background: var(--activity-badge-bg)');
    expect(css).toContain('color: var(--activity-badge-fg)');
    expect(css).not.toMatch(/\.activity-button:hover[^{]*\{[^}]*transform/s);
    expect(contractCss).not.toContain('.activity-badge');
  });
});
