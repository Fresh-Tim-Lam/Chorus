import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { actions, createShellStore } from '../../src/desktop/renderer/shell/state/index.js';

const testDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDir, '..', '..');
const rendererDir = path.join(repoRoot, 'src', 'desktop', 'renderer');
const read = (file) => readFileSync(path.join(rendererDir, file), 'utf8');
const indexHtml = read('index.html');
const shellJs = read('shell/shell.js');
const shellCss = read('shell/shell.css');
const startupCheckTs = readFileSync(path.join(repoRoot, 'src', 'desktop', 'app', 'startup-check.ts'), 'utf8');

const activityOrder = [...indexHtml.matchAll(/data-activity="([a-z]+)"/g)].map((match) => match[1]);
const dataPanel = indexHtml.slice(indexHtml.indexOf('data-sidebar-data'), indexHtml.indexOf('data-sidebar-model'));
const modelPanel = indexHtml.slice(indexHtml.indexOf('data-sidebar-model'), indexHtml.indexOf('class="sidebar-tabs"'));

function shell() {
  const store = createShellStore({ workspaceId: 'chorus', workspaceName: 'Chorus', uiV07: true, singletonPages: true });
  store.dispatch(actions.pageEnable());
  store.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: { kind: 'agent', id: 'agent:lead', agentId: 'lead', workspaceId: 'chorus', title: 'Lead' } }));
  return store;
}

describe('UI-53 Activity 数据/模型占位', () => {
  it('keeps Activity order WS | AR | data | model | IC', () => {
    expect(activityOrder).toEqual(['workspace', 'decisions', 'architecture', 'data', 'model', 'intent']);
    const contractIndex = indexHtml.indexOf('data-surface-contract');
    const modelIndex = indexHtml.indexOf('data-activity="model"');
    expect(contractIndex).toBeGreaterThan(modelIndex);
  });

  it('renders data placeholder with only 暂无内容/未规划', () => {
    expect(indexHtml).toContain('data-sidebar-data');
    expect(indexHtml).toContain('data-testid="sidebar-data-empty"');
    expect(dataPanel).toContain('暂无内容');
    expect(dataPanel).toContain('未规划');
    expect(dataPanel).not.toMatch(/\d+%/);
  });

  it('renders model placeholder as 未接入 with setting/token boundary and no fake statistics', () => {
    expect(indexHtml).toContain('data-sidebar-model');
    expect(indexHtml).toContain('data-testid="sidebar-model-empty"');
    expect(modelPanel).toContain('未接入');
    expect(modelPanel).toContain('设置模型');
    expect(modelPanel).toContain('统计 token');
    expect(modelPanel).toContain('不展示统计');
    expect(modelPanel).not.toMatch(/\d+\s*(tokens?|%)/i);
  });

  it('does not show always-on text labels in Activity buttons', () => {
    const buttons = [...indexHtml.matchAll(/<button[\s\S]*?<\/button>/g)].map((match) => match[0]).filter((markup) => markup.includes('data-activity=') && !markup.includes('data-surface-contract'));
    expect(buttons).toHaveLength(5);
    for (const button of buttons) expect(button).not.toMatch(/>\s*(Workspace|Agent Architecture|数据|模型)\s*</);
    expect(indexHtml).toContain('aria-label="数据"');
    expect(indexHtml).toContain('aria-label="模型"');
  });

  it('Activity 只切 sidebar：不触发/替换主区 Page', () => {
    const store = shell();
    const before = JSON.stringify({ main: store.getState().mainState, surface: store.getState().surface });
    for (const activity of ['data', 'model', 'architecture', 'workspace']) {
      store.dispatch(actions.activitySelect(activity));
      expect(store.getState().activity).toBe(activity);
      expect(JSON.stringify({ main: store.getState().mainState, surface: store.getState().surface })).toBe(before);
    }
  });

  it('normalizes unknown Activity to workspace', () => {
    const store = shell();
    store.dispatch(actions.activitySelect('data'));
    store.dispatch(actions.activitySelect('unknown'));
    expect(store.getState().activity).toBe('workspace');
  });

  it('wires only Activity state and sidebar visibility, never a Page trigger', () => {
    expect(shellJs).toContain('setActivity(button.dataset.activity, { fromClick: true })');
    expect(shellJs).toContain("if (dataPanel) dataPanel.hidden = activity !== 'data'");
    expect(shellJs).toContain("if (modelPanel) modelPanel.hidden = activity !== 'model'");
    expect(shellJs).not.toContain("setActivity(button.dataset.activity === 'architecture'");
    expect(shellCss).toContain('.sidebar-placeholder-empty');
  });

  it('smoke expects six Activity icons and data/model labels', () => {
    expect(startupCheckTs).toContain('activityCount: probe.activityLabels.length === 6');
    expect(startupCheckTs).toContain(".every((label) => probe.activityLabels.includes(label))");
    expect(startupCheckTs).toContain("probe.activityLabels.some((label) => label.startsWith('\\u62cd\\u677f'))");
    expect(startupCheckTs).toContain("'\\u6570\\u636e'");
    expect(startupCheckTs).toContain("'\\u6a21\\u578b'");
    expect(startupCheckTs).toContain("'Intent Contract'");
  });
});
