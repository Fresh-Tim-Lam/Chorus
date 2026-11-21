import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const testDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDir, '..', '..');
const rendererDir = path.join(repoRoot, 'src', 'desktop', 'renderer');
const read = (file: string): string => readFileSync(path.join(rendererDir, file), 'utf8');
const indexHtml = read('index.html');
const appJs = read('app.js');
const shellJs = read('shell/shell.js');
const shellCss = read('shell/shell.css');
const tabsViewJs = read('shell/tabs-view.js');
const tabModelJs = read('shell/tab-model.js');
const architecturePageJs = read('shell/architecture/architecture-page.js');
const architectureCatalogJs = read('shell/architecture/architecture-catalog.js');
const agentCatalogJs = read('shell/agent-catalog.js');
const agentListJs = read('shell/agent-list.js');
const startupCheckTs = readFileSync(path.join(repoRoot, 'src', 'desktop', 'app', 'startup-check.ts'), 'utf8');

describe('UI-25 minimal shell', () => {
  it('keeps six activity entries, Agent/Files sidebar tabs and no legacy nav/footer', () => {
    expect(indexHtml).toContain('<title>Chorus</title>');
    const activities = [...indexHtml.matchAll(/data-activity="([a-z]+)"/g)].map((match) => match[1]);
    expect(activities).toEqual(['workspace', 'decisions', 'architecture', 'data', 'model', 'intent']);
    expect(indexHtml).toContain('aria-label="Workspace"');
    expect(indexHtml).toContain('aria-label="Agent Architecture"');
    expect(indexHtml).toContain('data-sidebar-tab="agent"');
    expect(indexHtml).toContain('data-sidebar-tab="files"');
    expect(indexHtml).not.toContain('data-nav="');
    expect(indexHtml).not.toContain('data-testid="brand-icon"');
    expect(indexHtml).not.toContain('data-testid="shell-footer"');
    expect(indexHtml).toContain('window.__CHORUS_STATE__ = __CHORUS_STATE_JSON__;');
    expect(indexHtml).toContain('<script type="module" src="/app.js"></script>');
    expect(appJs).toContain("import './shell/shell.js'");
    expect(tabsViewJs).toContain('从左侧选择 Agent 或文件');
    expect(tabsViewJs).toContain('data-testid="empty-state"');
    expect(architecturePageJs).toContain('data-testid="architecture-page"');
    expect(indexHtml).not.toContain('data-testid="split-toggle"');
    expect(indexHtml).not.toContain('data-testid="close-pane"');
    expect(shellCss).toContain('.activity-bar');
    expect(shellCss).toContain('.workspace-sidebar');
  });

  it('uses the minimal shell smoke checks and keeps shell-ready state', () => {
    expect([...indexHtml.matchAll(/data-nav="([a-z]+)"/g)]).toEqual([]);
    expect([...indexHtml.matchAll(/data-activity="([a-z]+)"/g)]).toHaveLength(6);
    expect(indexHtml).not.toContain('data-nav-icon');
    expect(indexHtml).toContain('data-testid="activity-workspace"');
    expect(indexHtml).toContain('data-testid="activity-decisions"');
    expect(indexHtml).toContain('data-testid="activity-architecture"');
    expect(indexHtml).toContain('data-testid="activity-data"');
    expect(indexHtml).toContain('data-testid="activity-model"');
    expect(startupCheckTs).toContain('activityCount: probe.activityLabels.length === 6');
    expect(startupCheckTs).toContain('noLegacyNav: probe.legacyNavCount === 0');
    expect(startupCheckTs).not.toContain('navCount:');
    expect(shellJs).toContain('window.__CHORUS_RENDERER_READY__ = true');
    expect(shellJs).toContain('document.documentElement.dataset.shellReady');
    expect(shellJs).toContain('data-sidebar-tab');
    expect(tabsViewJs).toContain('data-tab-close');
    expect(tabsViewJs).toContain('mountTabContextMenu');
    expect(tabsViewJs).toContain('pageCloseOtherTabs');
    expect(tabsViewJs).toContain('pageCloseRightTabs');
    expect(tabModelJs).toContain('MAX_TABS_PER_PANE = 10');
    expect(tabModelJs).toContain('ARCHITECTURE_ID');
    expect(shellJs).toContain('history.replaceState');
  });

  it('renders declared Agent groups without pretending team API or live status', () => {
    expect(agentCatalogJs).toContain("AGENT_SOURCE = 'declared'");
    expect(agentCatalogJs).toContain("status: 'declared'");
    expect(agentCatalogJs).toContain("scope: 'shared'");
    expect(agentCatalogJs).toContain("scope: 'workspace'");
    expect(agentCatalogJs).toContain('上层共享 Agent · 全族');
    expect(agentCatalogJs).toContain('当前工作区 ·');
    expect(agentCatalogJs).not.toMatch(/api\.getTeam|fetch\(|from '\.\.\/api\.js'/);
    expect(agentListJs).not.toMatch(/api\.getTeam|fetch\(/);
    expect(agentListJs).toContain('agent-status-dot is-declared');
    expect(agentListJs).toContain('ws:');
    expect(agentListJs).not.toMatch(/online|running/i);
    expect(shellJs).toContain('agent-list-host');
    expect(indexHtml).toContain('data-testid="agent-list-host"');
    expect(shellJs).toContain('mountAgentList');
  });

  it('reuses the files tree in the sidebar and exposes open-tab hooks only', () => {
    expect(shellJs).toContain("from '../ui/files-tree.js'");
    expect(shellJs).toContain('mountFileTree');
    expect(shellJs).toContain('ensureFileTree');
    expect(shellJs).toContain('onFileSelect');
    expect(shellJs).toContain('workspaceId: getState().fileTree.workspaceId');
    expect(agentListJs).toContain('agent:${agent.id}');
    expect(shellJs).toContain('chorus:open-tab');
    expect(shellJs).toContain('window.__CHORUS_SHELL__');
    expect(indexHtml).toContain('data-testid="sidebar-file-tree"');
    expect(agentListJs).toContain('agent-list-loading');
    expect(agentListJs).toContain('agent-list-error');
    expect(agentListJs).toContain('agent-group-empty');
    expect(agentListJs).toContain("event.key === 'ArrowDown'");
    expect(agentListJs).toContain("event.key === 'Enter'");
  });

  it('redirects every legacy hash and falls back to workspace without mounting old screens', () => {
    expect(shellJs).toContain("split(/[?#]/)[0]");
    expect(shellJs).toContain("first === 'files' || (first === 'workspace' && second === 'files')");
    expect(shellJs).toContain("first === 'sessions' || first === 'command'");
    expect(shellJs).toContain("LEGACY_RETIRED = new Set(['tasks', 'team', 'timeline'])");
    expect(shellJs).toContain("first === 'architecture'");
    expect(shellJs).toContain('sidebarTab: getState().sidebar.tab');
    expect(shellJs).toContain("showToast('旧页面已下线（P1 重新接入）')");
    expect(appJs).not.toMatch(/views\.js|command-view\.js|files-screen\.js|sessions-view\.js/);
    expect(indexHtml).not.toContain('data-screen=');
    expect(indexHtml).not.toContain('data-nav=');
    expect(indexHtml).not.toContain('data-testid="shell-footer"');
    expect(indexHtml).toContain('/ui/decisions.css');
    expect(indexHtml).not.toContain('/ui/sessions.css');
  });
});
