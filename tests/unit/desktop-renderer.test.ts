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
const apiJs = read('api.js');
const viewsJs = read('views.js');
const commandViewJs = read('command-view.js');
const runtimeUiJs = read('runtime-ui.js');
const decisionsViewJs = read('decisions-view.js');
const decisionsUiJs = read('decisions-ui.js');
const filesScreenJs = read('files-screen.js');
const filesWorkbenchJs = read('files-workbench.js');
const filesModelJs = read('ui/files-model.js');
const filesNavigationJs = read('ui/files-navigation.js');
const filesTreeJs = read('ui/files-tree.js');
const filesViewerJs = read('ui/files-viewer.js');
const filesCss = read('ui/files.css');
const devAnnotatorJs = read('dev-annotator.js');
const devAnnotatorModelJs = read('ui/dev-annotator-model.js');
const devAnnotatorStyleJs = read('ui/dev-annotator-style.js');
const devAnnotatorTemplateJs = read('ui/dev-annotator-template.js');
const devAnnotatorDragJs = read('ui/dev-annotator-drag.js');
const sessionsViewJs = read('sessions-view.js');
const renderUtilsJs = read('render-utils.js');
const stylesCss = read('styles.css');
const tokensCss = read('ui/tokens.css');
const baseCss = read('ui/base.css');
const controlsCss = read('ui/controls.css');
const panelsCss = read('ui/panels.css');
const uiHtmlJs = read('ui/html.js');
const uiPrimitivesJs = read('ui/primitives.js');
const uiFeedbackJs = read('ui/feedback.js');
const uiPanelsJs = read('ui/panels.js');
const uiStatusJs = read('ui/status.js');
const uiIconsJs = read('ui/icons.js');
const uiLayoutJs = read('ui/layout.js');
const uiLayoutUiJs = read('ui/layout-ui.js');
const layoutCss = read('ui/layout.css');
const decisionsCss = read('ui/decisions.css');
const daemonMainTs = readFileSync(path.join(repoRoot, 'src', 'daemon', 'main.ts'), 'utf8');
const startupCheckSrc = readFileSync(path.join(repoRoot, 'src', 'desktop', 'app', 'startup-check.ts'), 'utf8');

const UI_FILES = ['ui/tokens.css', 'ui/base.css', 'ui/controls.css', 'ui/panels.css', 'ui/layout.css', 'ui/decisions.css', 'ui/files.css', 'ui/sessions.css', 'ui/html.js', 'ui/primitives.js', 'ui/feedback.js', 'ui/panels.js', 'ui/status.js', 'ui/icons.js', 'ui/layout.js', 'ui/layout-ui.js', 'ui/files-model.js', 'ui/files-navigation.js', 'ui/files-tree.js', 'ui/files-viewer.js', 'ui/dev-annotator-model.js', 'ui/dev-annotator-style.js', 'ui/dev-annotator-template.js', 'ui/dev-annotator-drag.js', 'ui/README.md'];
const RENDERER_FILES = ['index.html', 'styles.css', 'app.js', 'api.js', 'views.js', 'command-view.js', 'runtime-ui.js', 'decisions-view.js', 'decisions-ui.js', 'files-screen.js', 'files-workbench.js', 'sessions-model.js', 'sessions-view.js', 'sessions-ui.js', 'dev-annotator.js', 'render-utils.js', ...UI_FILES, 'README.md'];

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

  it('keeps exactly six [data-nav] buttons with the expected labels', () => {
    const navs = [...indexHtml.matchAll(/data-nav="([a-z]+)"/g)].map((match) => match[1]);
    expect(navs).toEqual(['workspace', 'decisions', 'team', 'tasks', 'sessions', 'timeline']);
    for (const label of ['Workspace', 'Decisions', 'Team', 'Tasks', 'Sessions', 'Timeline']) {
      expect(indexHtml).toContain(`>${label}</span>`);
    }
    expect(indexHtml).toContain('data-testid="nav-sessions"');
    expect(indexHtml).toContain('data-nav-icon="nav-command"');
    expect(indexHtml).not.toContain('data-nav="command"');
    expect(indexHtml).toContain('data-decisions-badge');
    expect(startupCheckSrc).toContain('navCount: Array.isArray(probe.navLabels) && probe.navLabels.length === 6');
    expect(startupCheckSrc).toContain("'Decisions'");
    expect(appJs).toContain('window.__CHORUS_RENDERER_READY__ = true');
    expect(appJs).toContain('document.documentElement.dataset.shellReady');
  });
});

describe('six-screen hash routing and API usage', () => {
  it('defines all six hash routes with Sessions replacing Command', () => {
    for (const route of ['#/workspace', '#/decisions', '#/team', '#/tasks', '#/sessions', '#/timeline']) {
      expect(indexHtml).toContain(`data-route="${route}"`);
    }
    expect(appJs).toContain("id === 'command'");
    expect(appJs).toContain("'#/sessions'");
    expect(appJs).toContain('replaceState');
    expect(appJs).toContain('dataset.route');
    expect(appJs).toContain("addEventListener('hashchange'");
    expect(indexHtml).toContain('data-testid="screen-root"');
  });

  it('consumes the daemon APIs from src/daemon/README.md', () => {
    for (const endpoint of ['/api/workspace', '/api/workspace/tree', '/api/workspace/file', '/api/tasks', '/api/team', '/api/timeline', '/api/commands', '/api/runtime/messages', '/api/runtime/queue', '/api/decisions']) {
      expect(apiJs, endpoint).toContain(endpoint);
    }
    expect(apiJs).toContain('/api/tasks/${encodeURIComponent(id)}');
    expect(apiJs).toContain("method: 'POST'");
    expect(apiJs).toContain('content-type');
  });
});

describe('screen content and three states', () => {
  it('renders every screen with data and empty/loading/error states', () => {
    for (const screenId of ['workspace', 'decisions', 'team', 'tasks', 'timeline']) {
      const source = screenId === 'decisions' ? decisionsViewJs : viewsJs;
      expect(source).toContain(`data-screen="${screenId}"`);
    }
    expect(sessionsViewJs).toContain('data-screen="sessions"');
    expect(viewsJs).toContain('export function renderWorkspaceScreen');
    expect(viewsJs).toContain('export function renderTeamScreen');
    expect(viewsJs).toContain('export function renderTasksScreen');
    expect(commandViewJs).toContain('export function renderCommandScreen');
    expect(sessionsViewJs).toContain('export function renderSessionsScreen');
    expect(viewsJs).toContain('export function renderTimelineScreen');
    expect(viewsJs).toContain('export function loadingState');
    expect(viewsJs).toContain('export function errorState');
    expect(viewsJs).toContain('export function emptyState');
    expect(uiFeedbackJs).toContain("testid: 'loading-state'");
    expect(uiFeedbackJs).toContain("testid = 'error-state'");
    expect(uiFeedbackJs).toContain("testid: 'empty-state'");
    expect(viewsJs).toContain("testid: 'task-list'");
    expect(viewsJs).toContain("testid: 'task-detail'");
    expect(appJs).toContain('loadingState(');
    expect(appJs).toContain('errorState(');
  });

  it('integrates the icon manifest and P0 layout/decisions styles', () => {
    expect(uiIconsJs).toContain('nav-decisions');
    expect(uiIconsJs).toContain('action-approve');
    expect(uiIconsJs).toContain('folder-open');
    expect(uiIconsJs).toContain('chevron-right');
    expect(uiIconsJs).toContain('file-markdown');
    expect(uiIconsJs).toContain('currentColor');
    expect(uiLayoutJs).toContain('LAYOUT_STORAGE_KEY');
    expect(uiLayoutJs).toContain('chorus.layout.v1');
    expect(uiLayoutUiJs).toContain('data-resizer');
    expect(uiLayoutUiJs).toContain('is-sidebar-collapsed');
    expect(layoutCss).toContain('c-resizer');
    expect(decisionsCss).toContain('decision-detail');
    expect(indexHtml).toContain('/ui/layout.css');
    expect(indexHtml).toContain('/ui/decisions.css');
    expect(indexHtml).toContain('data-resizer="sidebar"');
    expect(uiLayoutUiJs).toContain("event.key === 'ArrowLeft'");
    expect(uiLayoutUiJs).toContain("event.key === 'Home'");
    expect(uiLayoutUiJs).toContain("event.key === 'End'");
    expect(uiLayoutUiJs).toContain('aria-valuenow');
    expect(indexHtml).toContain('data-sidebar-toggle');
    expect(indexHtml).toContain('data-layout-reset');
  });

  it('shows the S3-3c runtime send UI, queue state and legacy fallback on the Command screen', () => {
    expect(commandViewJs).toContain('S3-3c：发送到运行时');
    expect(commandViewJs).toContain('只读 runtime');
    expect(commandViewJs).toContain('写操作会被拦截');
    expect(commandViewJs).toContain('不会自动执行');
    expect(commandViewJs).toContain('不建 6 角色');
    expect(commandViewJs).toContain('派发到 Lead');
    expect(commandViewJs).toContain('data-dispatch-command');
    expect(commandViewJs).toContain('重试');
    expect(commandViewJs).toContain('data-retry-command');
    expect(commandViewJs).toContain('resumed');
    expect(appJs).toContain('data-retry-command');
    expect(commandViewJs).toContain('command-result');
    expect(commandViewJs).toContain('data-testid="command-note"');
    expect(commandViewJs).toContain("testid: 'command-input'");
    expect(commandViewJs).toContain("testid: 'command-actor'");
    expect(commandViewJs).toContain("testid: 'command-submit'");
    expect(commandViewJs).toContain("testid: 'runtime-submit'");
    expect(commandViewJs).toContain('data-testid="runtime-queue"');
    expect(commandViewJs).toContain('data-slow-review');
    expect(commandViewJs).toContain('慢 leader');
    expect(commandViewJs).toContain('已审查');
    expect(commandViewJs).toContain('有异议');
    expect(commandViewJs).toContain('未触发');
    expect(commandViewJs).toContain('data-command-channel');
    expect(commandViewJs).toContain('route');
    expect(commandViewJs).toContain('data-truncated');
    expect(runtimeUiJs).toContain('api.postCommand');
    expect(runtimeUiJs).toContain('api.dispatchCommand');
    expect(runtimeUiJs).toContain('pollDispatchResult');
    expect(runtimeUiJs).toContain('api.postRuntimeMessage');
    expect(runtimeUiJs).toContain('api.getRuntimeQueue');
    expect(runtimeUiJs).toContain('refreshRuntimeQueue');
    // 队列接收后不能 await 结果轮询：否则“发送到运行时”按钮会一直禁用，无法继续排队。
    expect(runtimeUiJs).toContain('void pollDispatchResult(result.commandId)');
    expect(appJs).toContain('submitRuntimeMessage');
    expect(apiJs).toContain('/dispatch');
    expect(commandViewJs).toContain('C-####');
    expect(commandViewJs).toContain('单 worker');
    expect(commandViewJs).toContain('失败不自动重试');
  });

  it('moves Decision Inbox to an independent screen and keeps Command compact', () => {
    expect(commandViewJs).toContain('data-decisions-panel');
    expect(commandViewJs).toContain('data-decisions-entry-count');
    expect(commandViewJs).toContain('href="#/decisions"');
    expect(decisionsViewJs).toContain('data-screen="decisions"');
    expect(decisionsViewJs).toContain("testid: 'decisions-panel'");
    expect(decisionsViewJs).toContain('data-testid="decisions-empty"');
    expect(decisionsViewJs).toContain('data-testid="decision-detail"');
    expect(decisionsViewJs).toContain('data-testid="decision-history"');
    expect(decisionsViewJs).toContain('data-decision-action');
    expect(decisionsViewJs).toContain('decision-risk');
    expect(decisionsViewJs).toContain('decision-evidence');
    expect(decisionsViewJs).toContain('decision-history');
    expect(decisionsViewJs).toContain('批准');
    expect(decisionsViewJs).toContain('拒绝');
    expect(decisionsViewJs).toContain('要求修改');
    expect(decisionsViewJs).toContain('resolution.note');
    expect(decisionsUiJs).toContain('api.resolveDecision');
    expect(decisionsUiJs).toContain("actor: 'user'");
    expect(decisionsUiJs).toContain('confirmIrreversible');
    expect(decisionsUiJs).toContain('syncDecisionsBadge');
    expect(appJs).toContain('refreshDecisionsBadge');
    expect(appJs).toContain('handleDecisionAction');
    expect(appJs).toContain("id: 'decisions'");
    expect(apiJs).toContain('/api/decisions');
  });

  it('provides the Workspace Files A-lite workbench, read-only tree and viewer', () => {
    expect(appJs).toContain('mountFilesScreen');
    expect(appJs).toContain("screen.param === 'files'");
    expect(filesScreenJs).toContain('data-testid="workspace-files"');
    expect(filesScreenJs).toContain('data-testid="files-mode-switch"');
    expect(filesWorkbenchJs).toContain('data-testid="files-explorer"');
    expect(filesWorkbenchJs).toContain('data-testid="file-viewer"');
    expect(filesWorkbenchJs).toContain('data-resizer="files"');
    expect(filesWorkbenchJs).toContain('data-testid="file-tabs"');
    expect(filesWorkbenchJs).toContain('data-testid="file-breadcrumb"');
    expect(filesWorkbenchJs).toContain('data-breadcrumb-path');
    expect(filesWorkbenchJs).toContain('data-tab-path');
    expect(filesWorkbenchJs).toContain('data-close-tab');
    expect(filesWorkbenchJs).toContain('data-testid="file-history-back"');
    expect(filesWorkbenchJs).toContain('data-testid="file-editor-mode"');
    expect(filesWorkbenchJs).toContain('data-file-mode="preview"');
    expect(filesWorkbenchJs).toContain('data-file-mode="source"');
    expect(filesWorkbenchJs).toContain('event.altKey');
    expect(filesWorkbenchJs).toContain("event.key === 'ArrowLeft'");
    expect(filesNavigationJs).toContain('MAX_FILE_TABS = 10');
    expect(filesNavigationJs).toContain('createHistory');
    expect(filesNavigationJs).toContain('breadcrumbSegments');
    expect(filesNavigationJs).toContain('normalizeEditorMode');
    expect(filesTreeJs).toContain('getWorkspaceTree');
    expect(filesTreeJs).toContain('fileIconName');
    expect(filesTreeJs).toContain('selectPath');
    expect(filesTreeJs).toContain("'folder-open'");
    expect(filesTreeJs).toContain("'chevron-right'");
    expect(filesTreeJs).toContain("'chevron-down'");
    expect(filesTreeJs).toContain('role="treeitem"');
    expect(filesTreeJs).toContain('data-testid="file-tree-truncated"');
    expect(filesViewerJs).toContain("const DOCUMENT_MODULE_URL = '/document/index.js'");
    expect(filesViewerJs).toContain('compileDocument(data.content');
    expect(filesViewerJs).toContain('sourceMap.blocks');
    expect(filesViewerJs).toContain('data-doc-ranges');
    expect(filesViewerJs).toContain('data-src-start');
    expect(filesViewerJs).toContain('data-src-end');
    expect(filesViewerJs).toContain('escapeHtml');
    expect(filesViewerJs).toContain('file-too-large');
    expect(filesViewerJs).toContain('file-binary');
    expect(filesViewerJs).toContain('file-loading');
    expect(filesViewerJs).toContain('file-empty');
    expect(filesModelJs).toContain('MARKDOWN_PREVIEW_LIMIT');
    expect(filesModelJs).toContain('file-markdown');
    expect(filesModelJs).toContain('file-code');
    expect(filesModelJs).toContain('file-binary');
    expect(filesModelJs).toContain('mapFileError');
    expect(filesCss).toContain('c-files-main');
    expect(filesCss).not.toContain('height: min(72vh');
    expect(filesCss).toContain('c-files-editor-body');
    expect(apiJs).toContain('getWorkspaceTree');
    expect(apiJs).toContain('getWorkspaceFile');
    expect(viewsJs).toContain('files-mode-switch');
    expect(indexHtml).toContain('/ui/files.css');
    expect(indexHtml).not.toMatch(/<input[^>]*type="file"/);
    expect(appJs).not.toContain('mountDocumentPreview');
    expect(filesWorkbenchJs).not.toContain('contenteditable');
    expect(filesWorkbenchJs).not.toContain('data-dirty');
    expect(filesWorkbenchJs).not.toContain('data-save');
    expect(filesWorkbenchJs).not.toContain('<textarea');
    expect(filesViewerJs).not.toContain('contenteditable');
    expect(filesViewerJs).not.toContain('<textarea');
    expect(filesViewerJs).not.toContain('onclick');
  });

  it('ships a dev-only shadow-DOM annotator with automatic saving and no export button', () => {
    expect(indexHtml).toContain("import('/dev-annotator.js')");
    expect(indexHtml).toContain('__CHORUS_STATE__?.dev === true');
    expect(daemonMainTs).toContain('dev: true');
    expect(devAnnotatorJs).toContain('attachShadow');
    expect(devAnnotatorJs).toContain("event.code === 'KeyA'");
    expect(devAnnotatorJs).toContain('ANNOTATIONS_API');
    expect(devAnnotatorJs).toContain('localStorage');
    expect(devAnnotatorJs).toContain('doFlush');
    expect(devAnnotatorJs).toContain("method: 'POST'");
    expect(devAnnotatorJs).toContain("method: 'PATCH'");
    expect(devAnnotatorJs).toContain('copySelector');
    expect(devAnnotatorJs).not.toContain('data-action="export"');
    expect(devAnnotatorTemplateJs).not.toContain('导出');
    expect(devAnnotatorTemplateJs).not.toContain('JSONL');
    expect(devAnnotatorModelJs).toContain('buildSelector');
    expect(devAnnotatorModelJs).toContain('OUTBOX_KEY');
    expect(devAnnotatorModelJs).toContain('mergeAnnotations');
    expect(devAnnotatorModelJs).toContain("ANNOTATIONS_API = '/api/dev/annotations'");
    expect(devAnnotatorStyleJs).toContain('position: fixed');
    expect(devAnnotatorTemplateJs).toContain('Dev 批注');
    expect(devAnnotatorTemplateJs).toContain('Alt+Shift+A');
    expect(devAnnotatorTemplateJs).not.toContain('导出');
    expect(devAnnotatorDragJs).toContain('pointerdown');
  });

  it('supports task status filters and team S3 empty state', () => {
    expect(viewsJs).toContain('data-task-filter');
    for (const filter of ['all', 'ready', 'in_progress', 'completed']) {
      expect(viewsJs).toContain(filter);
    }
    expect(viewsJs).toContain('S3 迁移后出现');
    expect(viewsJs).toContain('taskTeams');
  });

  it('migrates Workspace/Team/Tasks/Timeline to the ui factories', () => {
    expect(viewsJs).toContain("from './ui/primitives.js'");
    expect(viewsJs).toContain("from './ui/feedback.js'");
    expect(viewsJs).toContain("from './ui/panels.js'");
    expect(viewsJs).toContain("from './ui/status.js'");
    expect(viewsJs).not.toContain('<button class="btn');
    expect(uiPrimitivesJs).toContain('export function button');
    expect(uiPrimitivesJs).toContain('export function badge');
    expect(uiPanelsJs).toContain('export function panel');
    expect(uiPanelsJs).toContain('export function listRow');
    expect(uiStatusJs).toContain('statusTone');
    expect(indexHtml).toContain('/ui/tokens.css');
    expect(indexHtml).toContain('/ui/base.css');
    expect(indexHtml.indexOf('/ui/tokens.css')).toBeLessThan(indexHtml.indexOf('/styles.css'));
  });
});

describe('branding and file hygiene', () => {
  it('has no DSH references in any renderer file', () => {
    for (const file of RENDERER_FILES) {
      const content = read(file);
      expect(content, file).not.toMatch(/dsh|deepseek/i);
    }
  });

  it('keeps the design palette in ui/tokens.css only', () => {
    for (const color of ['#10201d', '#f6ede1', '#e4572e', '#f2a93b']) {
      expect(tokensCss.toLowerCase()).toContain(color);
      expect(stylesCss.toLowerCase()).not.toContain(color);
    }
    expect(tokensCss).toContain('--color-on-action: #10201d');
    expect(tokensCss).toContain('--color-focus-ring: #f2a93b');
    expect(controlsCss).toContain('color: var(--color-on-action)');
    expect(baseCss).toContain(':focus-visible');
    expect(baseCss).toContain('prefers-reduced-motion');
  });

  it('uses only relative ES module imports and no external URLs', () => {
    const imports = [...appJs.matchAll(/from\s+'([^']+)'/g)].map((match) => match[1]);
    expect(imports.length).toBeGreaterThan(0);
    for (const specifier of imports) expect(specifier.startsWith('./'), specifier).toBe(true);
    for (const file of ['app.js', 'api.js', 'views.js', 'command-view.js', 'runtime-ui.js', 'decisions-view.js', 'decisions-ui.js', 'files-screen.js', 'files-workbench.js', 'render-utils.js', 'ui/html.js', 'ui/primitives.js', 'ui/feedback.js', 'ui/panels.js', 'ui/status.js', 'ui/files-model.js', 'ui/files-navigation.js', 'ui/files-tree.js', 'ui/files-viewer.js']) {
      const content = read(file);
      expect(content, file).not.toMatch(/https?:\/\//);
      expect(content, file).not.toMatch(/require\(/);
      for (const specifier of [...content.matchAll(/from\s+'([^']+)'/g)].map((match) => match[1])) {
        expect(specifier.startsWith('.'), `${file}:${specifier}`).toBe(true);
      }
    }
    expect(renderUtilsJs).toContain('escapeHtml');
    expect(uiHtmlJs).toContain('export function escapeHtml');
    expect(uiPrimitivesJs).toContain('export function button');
    expect(uiFeedbackJs).toContain('export function loadingState');
    expect(uiPanelsJs).toContain('export function panel');
  });

  it('keeps renderer source files within the line limit and exists as files', () => {
    for (const file of ['index.html', 'styles.css', 'app.js', 'api.js', 'views.js', 'command-view.js', 'runtime-ui.js', 'decisions-view.js', 'decisions-ui.js', 'files-screen.js', 'files-workbench.js', 'render-utils.js', ...UI_FILES]) {
      const content = read(file);
      expect(content.length, file).toBeGreaterThan(0);
      expect(content.split(/\r?\n/).length, file).toBeLessThanOrEqual(300);
    }
    expect(controlsCss.length).toBeGreaterThan(0);
    expect(panelsCss.length).toBeGreaterThan(0);
  });
});
