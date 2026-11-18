import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const testDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDir, '..', '..');
const rendererDir = path.join(repoRoot, 'src', 'desktop', 'renderer');
const read = (file: string): string => readFileSync(path.join(rendererDir, file), 'utf8');

const indexHtml = read('index.html');
const appJs = read('app.js');
const apiJs = read('api.js');
const viewsJs = read('views.js');
const stylesCss = read('styles.css');

const RENDERER_FILES = ['index.html', 'styles.css', 'app.js', 'api.js', 'views.js', 'README.md'];

describe('S1 smoke invariants in the shell skeleton', () => {
  it('keeps brand icon, shell footer, workspace label and port placeholder', () => {
    expect(indexHtml).toContain('<title>Chorus</title>');
    expect(indexHtml).toContain('data-testid="brand-icon"');
    expect(indexHtml).toContain('/assets/chorus-mark-dark-256.png');
    expect(indexHtml).toContain('data-testid="shell-footer"');
    expect(indexHtml).toContain('Electron dev shell · localhost:__CHORUS_PORT__');
    expect(indexHtml).toContain('localhost:__CHORUS_PORT__');
    expect(indexHtml).toContain('MVP 常驻工作区 chorus');
    expect(indexHtml).toContain('window.__CHORUS_STATE__ = __CHORUS_STATE_JSON__;');
    expect(indexHtml).toContain('<script type="module" src="/app.js"></script>');
  });

  it('keeps exactly five [data-nav] buttons with the expected labels', () => {
    const navs = [...indexHtml.matchAll(/data-nav="([a-z]+)"/g)].map((match) => match[1]);
    expect(navs).toEqual(['workspace', 'team', 'tasks', 'command', 'timeline']);
    for (const label of ['Workspace', 'Team', 'Tasks', 'Command', 'Timeline']) {
      expect(indexHtml).toContain(`>${label}</button>`);
    }
    expect(appJs).toContain('window.__CHORUS_RENDERER_READY__ = true');
    expect(appJs).toContain('document.documentElement.dataset.shellReady');
  });
});

describe('five-screen hash routing and API usage', () => {
  it('defines all five hash routes', () => {
    for (const route of ['#/workspace', '#/team', '#/tasks', '#/command', '#/timeline']) {
      expect(indexHtml).toContain(`data-route="${route}"`);
    }
    expect(appJs).toContain('dataset.route');
    expect(appJs).toContain("addEventListener('hashchange'");
    expect(indexHtml).toContain('data-testid="screen-root"');
  });

  it('consumes the daemon APIs from src/daemon/README.md', () => {
    for (const endpoint of ['/api/workspace', '/api/tasks', '/api/team', '/api/timeline', '/api/commands']) {
      expect(apiJs, endpoint).toContain(endpoint);
    }
    expect(apiJs).toContain('/api/tasks/${encodeURIComponent(id)}');
    expect(apiJs).toContain("method: 'POST'");
    expect(apiJs).toContain('content-type');
  });
});

describe('screen content and three states', () => {
  it('renders every screen with data and empty/loading/error states', () => {
    for (const screenId of ['workspace', 'team', 'tasks', 'command', 'timeline']) {
      expect(viewsJs).toContain(`data-screen="${screenId}"`);
    }
    expect(viewsJs).toContain('export function renderWorkspaceScreen');
    expect(viewsJs).toContain('export function renderTeamScreen');
    expect(viewsJs).toContain('export function renderTasksScreen');
    expect(viewsJs).toContain('export function renderCommandScreen');
    expect(viewsJs).toContain('export function renderTimelineScreen');
    expect(viewsJs).toContain('export function loadingState');
    expect(viewsJs).toContain('export function errorState');
    expect(viewsJs).toContain('export function emptyState');
    expect(viewsJs).toContain('data-testid="loading-state"');
    expect(viewsJs).toContain('data-testid="error-state"');
    expect(viewsJs).toContain('data-testid="empty-state"');
    expect(viewsJs).toContain('data-testid="task-list"');
    expect(viewsJs).toContain('data-testid="task-detail"');
    expect(appJs).toContain('loadingState(');
    expect(appJs).toContain('errorState(');
  });

  it('shows the S3-3a single-Lead read-only dispatch UI and command form on the Command screen', () => {
    expect(viewsJs).toContain('S3-3a：单 Lead 只读 session 真实派发');
    expect(viewsJs).toContain('只读 runtime');
    expect(viewsJs).toContain('写操作会被拦截');
    expect(viewsJs).toContain('不会自动执行');
    expect(viewsJs).toContain('不建 6 角色');
    expect(viewsJs).toContain('派发到 Lead');
    expect(viewsJs).toContain('data-dispatch-command=');
    expect(viewsJs).toContain('重试');
    expect(viewsJs).toContain('data-retry-command=');
    expect(viewsJs).toContain('resumed');
    expect(appJs).toContain('data-retry-command');
    expect(viewsJs).toContain('command-result');
    expect(viewsJs).toContain('data-testid="command-note"');
    expect(viewsJs).toContain('data-testid="command-input"');
    expect(viewsJs).toContain('data-testid="command-actor"');
    expect(viewsJs).toContain('data-testid="command-submit"');
    expect(appJs).toContain('api.postCommand');
    expect(appJs).toContain('api.dispatchCommand');
    expect(appJs).toContain('pollDispatchResult');
    expect(apiJs).toContain('/dispatch');
    expect(viewsJs).toContain('C-####');
  });

  it('supports task status filters and team S3 empty state', () => {
    expect(viewsJs).toContain('data-task-filter=');
    for (const filter of ['all', 'ready', 'in_progress', 'completed']) {
      expect(viewsJs).toContain(filter);
    }
    expect(viewsJs).toContain('S3 迁移后出现');
    expect(viewsJs).toContain('taskTeams');
  });
});

describe('branding and file hygiene', () => {
  it('has no DSH references in any renderer file', () => {
    for (const file of RENDERER_FILES) {
      const content = read(file);
      expect(content, file).not.toMatch(/dsh|deepseek/i);
    }
  });

  it('keeps the design palette in styles.css', () => {
    for (const color of ['#10201d', '#f6ede1', '#e4572e', '#f2a93b']) {
      expect(stylesCss.toLowerCase()).toContain(color);
    }
  });

  it('uses only relative ES module imports and no external URLs', () => {
    const imports = [...appJs.matchAll(/from\s+'([^']+)'/g)].map((match) => match[1]);
    expect(imports.length).toBeGreaterThan(0);
    for (const specifier of imports) expect(specifier.startsWith('./'), specifier).toBe(true);
    for (const file of ['app.js', 'api.js', 'views.js']) {
      expect(read(file), file).not.toMatch(/https?:\/\//);
      expect(read(file), file).not.toMatch(/require\(/);
    }
  });

  it('keeps renderer source files within the line limit and exists as files', () => {
    const files = readdirSync(rendererDir);
    for (const file of ['index.html', 'styles.css', 'app.js', 'api.js', 'views.js']) {
      expect(files, file).toContain(file);
      expect(read(file).split(/\r?\n/).length, file).toBeLessThanOrEqual(300);
    }
  });
});
