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
const startupCheckTs = readFileSync(path.join(repoRoot, 'src', 'desktop', 'app', 'startup-check.ts'), 'utf8');

describe('UI-25 minimal shell', () => {
  it('keeps two activity entries, Agent/Files sidebar tabs and no legacy nav/footer', () => {
    expect(indexHtml).toContain('<title>Chorus</title>');
    const activities = [...indexHtml.matchAll(/data-activity="([a-z]+)"/g)].map((match) => match[1]);
    expect(activities).toEqual(['workspace', 'architecture']);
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
    expect(shellJs).toContain('从左侧选择 Agent 或文件');
    expect(shellJs).toContain('data-testid="empty-state"');
    expect(shellJs).toContain('data-testid="architecture-page"');
    expect(indexHtml).toContain('data-testid="split-toggle"');
    expect(shellCss).toContain('.activity-bar');
    expect(shellCss).toContain('.workspace-sidebar');
  });

  it('uses the minimal shell smoke checks and keeps shell-ready state', () => {
    expect([...indexHtml.matchAll(/data-nav="([a-z]+)"/g)]).toEqual([]);
    expect([...indexHtml.matchAll(/data-activity="([a-z]+)"/g)]).toHaveLength(2);
    expect(indexHtml).not.toContain('data-nav-icon');
    expect(indexHtml).toContain('data-testid="activity-workspace"');
    expect(indexHtml).toContain('data-testid="activity-architecture"');
    expect(startupCheckTs).toContain('activityCount: probe.activityLabels.length === 2');
    expect(startupCheckTs).toContain('noLegacyNav: probe.legacyNavCount === 0');
    expect(startupCheckTs).not.toContain('navCount:');
    expect(shellJs).toContain('window.__CHORUS_RENDERER_READY__ = true');
    expect(shellJs).toContain('document.documentElement.dataset.shellReady');
    expect(shellJs).toContain('data-sidebar-tab');
    expect(shellJs).toContain('data-tab-close');
    expect(shellJs).toContain('history.replaceState');
  });
});
