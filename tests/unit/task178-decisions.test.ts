import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  activePage,
  activeTabOf,
  closeTab,
  createPageFromTab,
  emptyMainState,
  normalizePageTab,
  pageIdentityOf,
  pageTabId,
  trigger,
} from '../../src/desktop/renderer/shell/main-state/index.js';
import { renderDecisionDetail } from '../../src/desktop/renderer/decisions-view.js';
import { composerMapping, errorCopy } from '../../src/desktop/renderer/shell/decisions/decision-page.js';

const testDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDir, '..', '..');
const read = (file) => readFileSync(path.join(repoRoot, 'src', 'desktop', 'renderer', file), 'utf8');
const index = read('index.html');
const page = read('shell/decisions/decision-page.js');
const sidebar = read('shell/decisions/decisions-sidebar.js');
const decision = (decisionId = 'D-0001') => ({ type: 'decision', workspaceId: 'chorus', decisionId, title: `${decisionId} · test` });
const agent = (agentId = 'lead') => ({ type: 'agent', agentId, workspaceId: 'chorus', title: agentId });
const file = (filePath = 'README.md') => ({ type: 'file', workspaceId: 'chorus', path: filePath, title: filePath });

describe('task-178 UI-64 拍板看板与 DecisionPage', () => {
  it('Activity 拍板在 Workspace 后、Architecture 前，共 6 项且带 badge/aria 容器', () => {
    const ids = [...index.matchAll(/data-activity="([^"]+)"/g)].map((match) => match[1]);
    expect(ids).toEqual(['workspace', 'decisions', 'architecture', 'data', 'model', 'intent']);
    expect(index).toContain('data-testid="activity-decisions"');
    expect(index).toContain('data-decisions-badge');
    expect(index).toContain('data-sidebar-decisions');
  });

  it('DecisionPage 是独立 PageType，singleton + 多 D tabs 与 page identity', () => {
    const tab = normalizePageTab(decision('D-0002'), 'chorus');
    expect(tab).toMatchObject({ type: 'decision', id: pageTabId.decision('chorus', 'D-0002'), decisionId: 'D-0002' });
    expect(pageIdentityOf(tab)).toBe('chorus');
    const first = trigger(emptyMainState(), { targetView: decision('D-0001') }, { singletonPages: true });
    expect(first.status).toBe('opened');
    const second = trigger(first.state, { targetView: decision('D-0002') }, { singletonPages: true });
    expect(second.status).toBe('opened');
    expect(activePage(second.state).type).toBe('decision');
    expect(activePage(second.state).tabs.map((item) => item.decisionId)).toEqual(['D-0001', 'D-0002']);
    expect(activeTabOf(activePage(second.state)).decisionId).toBe('D-0002');
    const focused = trigger(second.state, { targetView: decision('D-0001') }, { singletonPages: true });
    expect(focused.status).toBe('focused');
    expect(activeTabOf(activePage(focused.state)).decisionId).toBe('D-0001');
  });

  it('Single 异类型宽屏创建 Dual 并保留源；窄屏 no-op；Dual 两侧无 Decision 时只替换对侧', () => {
    const single = trigger(emptyMainState(), { targetView: agent('lead') }, { singletonPages: true }).state;
    const wide = trigger(single, { targetView: decision('D-0001') }, { singletonPages: true, canFitDual: true });
    expect(wide.status).toBe('dual');
    expect(wide.state.left.type).toBe('agent');
    expect(wide.state.right.type).toBe('decision');
    expect(wide.state.activeSide).toBe('right');
    const narrow = trigger(single, { targetView: decision('D-0001') }, { singletonPages: true, canFitDual: false });
    expect(narrow.status).toBe('cannot-fit');
    expect(narrow.state).toBe(single);
    const dual = { kind: 'dual', left: createPageFromTab(agent('lead')), right: createPageFromTab(file('README.md'), 'background'), activeSide: 'left', transition: null };
    const cooling = trigger(dual, { targetView: decision('D-0001'), sourceSide: 'left' }, { singletonPages: true, canFitDual: true });
    expect(cooling.status).toBe('cooling');
    expect(cooling.state.left.type).toBe('agent');
    expect(cooling.state.right.type).toBe('file');
    expect(cooling.state.transition.targetType).toBe('decision');
    expect(cooling.state.activeSide).toBe('left');
  });

  it('Dual 已有 DecisionPage 时聚焦该侧；关闭最后 tab 移除页面', () => {
    const single = trigger(emptyMainState(), { targetView: decision('D-0001') }, { singletonPages: true }).state;
    const dual = trigger(single, { targetView: agent('lead') }, { singletonPages: true, canFitDual: true }).state;
    expect(dual.kind).toBe('dual');
    const focus = trigger(dual, { targetView: decision('D-0002'), sourceSide: 'right' }, { singletonPages: true });
    expect(focus.state.kind).toBe('dual');
    expect(focus.state.left.type).toBe('decision');
    expect(focus.state.left.tabs.map((item) => item.decisionId)).toContain('D-0002');
    const closed = closeTab({ kind: 'single', page: focus.state.left }, focus.state.left.tabs[0].id);
    expect(closed.state.kind === 'empty' || closed.status === 'closed').toBe(true);
  });

  it('单提交 composer：无独立 action 按钮，三态映射与 disabled', () => {
    expect(page).toContain('data-decision-composer');
    expect(page.match(/data-testid="decision-submit"/g)?.length).toBe(1);
    expect(page).not.toContain('data-decision-action');
    expect(page).not.toContain('确认选择');
    expect(page).toContain("action: 'choose'");
    expect(page).toContain("action: 'approve'");
    expect(page).toContain("action: 'request_changes'");
    expect(page).not.toContain("action: 'reject'");
    expect(page).toContain('request_changes（不会发送 reject）');
    expect(page).toContain('disabled aria-disabled="true"');
    expect(page).toContain('Ctrl/Cmd+Enter');
    expect(page).toContain('decision-compose-error');
    expect(page).not.toContain('showModal');
    expect(page).not.toContain('decision-confirm-dialog');
    expect(page).not.toContain('确认选择');
    expect(page).toContain('selectedOption');
    expect(page).toContain('__approve__');
    expect(page).toContain('optionId');
    expect(sidebar).toContain('最多打开 10 个 D-xxxx 页签');
    expect(sidebar).toContain('request_changes');
  });

  it('v0.12 composer 三态映射：选项→choose/approve，文本→request_changes，空→disabled', () => {
    const choose = { kind: 'choose', options: [{ id: 'A', label: '方案 A' }, { id: 'B', label: '方案 B' }] };
    expect(composerMapping(choose, '', '')).toMatchObject({ action: null });
    expect(composerMapping(choose, '', '  拒绝 B，需补证据  ')).toMatchObject({ action: 'request_changes', note: '拒绝 B，需补证据' });
    expect(composerMapping(choose, 'A', '')).toMatchObject({ action: 'choose', optionId: 'A' });
    expect(composerMapping({ kind: 'approve' }, '__approve__', '同意')).toMatchObject({ action: 'approve', note: '同意' });
    expect(composerMapping({ kind: 'approve' }, '__approve__', '')).not.toHaveProperty('optionId');
    expect(composerMapping(choose, 'B', '拒绝其它').action).toBe('choose');
    expect(composerMapping(choose, '', '拒绝').action).toBe('request_changes');
  });

  it('失败映射 409/410/403 明确提示，不伪造 resolved', () => {
    expect(errorCopy({ status: 409 })).toContain('已处理');
    expect(errorCopy({ status: 410 })).toContain('已过期');
    expect(errorCopy({ status: 403 })).toContain('只有用户');
    expect(errorCopy({ status: 500, message: 'boom' })).toContain('拍板失败');
  });

  it('legacy detail 渲染可关闭旧 action 行，DecisionPage 使用 actions:false', () => {
    const fake = { id: 'D-0001', title: 'x', summary: 's', kind: 'choose', status: 'pending', blocking: false, revision: 1, options: [{ id: 'A', label: 'A' }] };
    expect(renderDecisionDetail(fake)).toContain('data-decision-action');
    expect(renderDecisionDetail(fake, { actions: false })).not.toContain('data-decision-action');
    expect(page).toContain('renderDecisionDetail(decision, { actions: false })');
  });
});
