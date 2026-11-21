import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sidebarToggleState } from '../../src/desktop/renderer/shell/sidebar-toggle.js';
import { renderDecisionDetail } from '../../src/desktop/renderer/decisions-view.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file) => readFileSync(path.join(repoRoot, 'src', 'desktop', 'renderer', file), 'utf8');
const index = read('index.html');
const shell = read('shell/shell.js');
const toggle = read('shell/sidebar-toggle.js');
const tooltip = read('ui/tooltip/tooltip.js');
const css = read('shell/shell.css');
const decisionsCss = read('ui/decisions.css');
const agentPage = read('shell/content/agent-detail-content.js');
const decision = {
  id: 'D-0001',
  title: '证据',
  summary: 's',
  kind: 'choose',
  status: 'pending',
  blocking: false,
  revision: 1,
  options: [],
  evidence: [{ label: '方案文档', path: 'docs/architecture/a.md' }],
};

describe('task-192 UI-68 Activity 展缩 + 证据链接复用', () => {
  it('toggle 是 activity-bar 第一子节点、在 Workspace 前，带 divider/aria/id，无 data-activity/title', () => {
    const nav = index.match(/<nav class="activity-bar"[\s\S]*?<\/nav>/)?.[0] ?? '';
    const firstButton = nav.match(/<button[\s\S]*?>/)?.[0] ?? '';
    expect(firstButton).toContain('class="activity-button activity-sidebar-toggle"');
    expect(firstButton).toContain('data-activity-sidebar-toggle');
    expect(firstButton).toContain('data-testid="activity-sidebar-toggle"');
    expect(firstButton).toContain('aria-controls="workspace-sidebar"');
    expect(firstButton).toContain('aria-expanded="true"');
    expect(firstButton).toContain('data-tooltip="折叠左栏"');
    expect(firstButton).not.toContain('data-activity=');
    expect(firstButton).not.toContain('title=');
    expect(nav.indexOf('activity-sidebar-toggle')).toBeLessThan(nav.indexOf('data-activity="workspace"'));
    expect(nav).toContain('class="activity-divider"');
    expect(index).toContain('id="workspace-sidebar"');
  });

  it('sidebarToggleState：expanded/collapsed/forced 的 aria/文案/effective 状态', () => {
    expect(sidebarToggleState(false, false)).toEqual({ collapsed: false, expanded: true, forced: false, label: '折叠左栏' });
    expect(sidebarToggleState(true, false)).toEqual({ collapsed: true, expanded: false, forced: false, label: '展开左栏' });
    expect(sidebarToggleState(false, true)).toEqual({ collapsed: true, expanded: false, forced: true, label: '窄窗自动折叠' });
    expect(sidebarToggleState(true, true)).toEqual({ collapsed: true, expanded: false, forced: true, label: '窄窗自动折叠' });
  });

  it('toggle 接 store/sidebarToggle，窄窗 899 forced no-op；不接旧 layout/无 localStorage/title', () => {
    expect(toggle).toContain("SIDEBAR_FORCED_MEDIA = '(max-width: 899px)'");
    expect(toggle).toContain("icon('layout-collapse', 20)");
    expect(toggle).toContain("setAttribute('aria-expanded'");
    expect(toggle).toContain("setAttribute('aria-disabled'");
    expect(toggle).toContain("setAttribute('data-tooltip'");
    expect(toggle).toContain('queueMicrotask');
    expect(toggle).not.toContain('localStorage');
    expect(toggle).not.toContain('data-sidebar-toggle');
    expect(shell).toContain('mountSidebarToggle');
    expect(shell).toContain('actions.sidebarToggle()');
    expect(shell).toContain('sidebarToggle?.render()');
    expect(shell).not.toContain('main-sidebar-toggle');
    expect(shell).not.toContain('body.is-sidebar-collapsed');
    expect(css).toContain('.activity-sidebar-toggle');
    expect(css).toContain('width: 36px');
    expect(css).toContain('height: 36px');
    expect(css).toContain('rotate(180deg)');
    expect(css).toContain('.activity-divider');
    expect(css).toContain('[aria-disabled="true"]');
  });

  it('共享 tooltip：data-tooltip hover/focus，无原生 title 依赖', () => {
    expect(tooltip).toContain('data-tooltip');
    expect(tooltip).toContain("addEventListener('pointerover'");
    expect(tooltip).toContain("addEventListener('focusin'");
    expect(tooltip).toContain("setAttribute('aria-describedby'");
    expect(css).toContain('.c-tooltip');
    expect(tooltip).not.toContain('title =');
  });

  it('证据复用 AgentPage 文件组件：icon/text/tooltip，无旧 anchor/title/双行 path', () => {
    const html = renderDecisionDetail(decision, { actions: false, showOptions: true, workspaceId: 'chorus' });
    expect(html).toContain('class="agent-file-list decision-evidence-files"');
    expect(html).toContain('class="agent-file-link"');
    expect(html).toContain('data-decision-evidence-path="docs/architecture/a.md"');
    expect(html).toContain('data-decision-evidence-workspace="chorus"');
    expect(html).toContain('data-tooltip="docs/architecture/a.md"');
    expect(html).toContain('agent-file-link-icon');
    expect(html).toContain('agent-file-link-text');
    expect(html).not.toContain('href="docs/architecture/a.md"');
    expect(html).not.toContain('title="docs/architecture/a.md"');
    expect(html).not.toContain('class="decision-evidence-path"');
    expect(html).not.toContain('class="decision-evidence"');
    expect(decisionsCss).not.toContain('.decision-evidence a');
    expect(decisionsCss).not.toContain('.decision-evidence-path');
    expect(css).toContain('.agent-file-link-icon');
    expect(css).toContain('.agent-file-link-text');
    expect(css).toContain('text-overflow: ellipsis');
    expect(agentPage).toContain('data-tooltip="${escapeHtml(file)}"');
    expect(agentPage).toContain('class="agent-file-link-icon"');
    expect(agentPage).toContain('class="agent-file-link-text"');
  });
});
