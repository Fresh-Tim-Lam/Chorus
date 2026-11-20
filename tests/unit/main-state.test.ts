import { describe, expect, it } from 'vitest';
import {
  activePage,
  activeTabOfState,
  activateSide,
  advanceTransition,
  canFitDual,
  closeTab,
  createPageFromTab,
  createSceneArchive,
  emptyMainState,
  mainStateFromLegacy,
  MAX_TABS_PER_PAGE,
  openPage,
  peekScene,
  putScene,
  sanitizeScene,
  sceneFromPage,
  sceneKeyFor,
  takeScene,
  transition,
  trigger,
  updatePageScene,
} from '../../src/desktop/renderer/shell/main-state/index.js';
import { actions as legacyActions, createShellStore } from '../../src/desktop/renderer/shell/state/index.js';

const agent = (agentId = 'workspace-agent') => ({ type: 'agent', agentId, workspaceId: 'chorus', title: agentId });
const architecture = (workspaceId = 'chorus') => ({ type: 'architecture', workspaceId, title: 'Agent Architecture' });
const file = (path = 'README.md') => ({ type: 'file', workspaceId: 'chorus', path, title: path });

function singleAgent() {
  return openPage(emptyMainState(), agent()).state;
}

describe('UI-40 MainState core', () => {
  it('opens Empty into Single and keeps page tabs homogeneous', () => {
    const state = singleAgent();
    expect(state.kind).toBe('single');
    expect(activePage(state).type).toBe('agent');
    expect(activeTabOfState(state).id).toBe('agent:workspace-agent');
    expect(activePage(state).tabs.every((tab) => tab.type === 'agent')).toBe(true);
    const dual = openPage(state, architecture(), { canFitDual: true }).state;
    expect(dual.kind).toBe('dual');
    expect(dual.left.type).toBe('agent');
    expect(dual.right.type).toBe('architecture');
  });

  it('adds/focuses same-type tabs within the source page and enforces 10', () => {
    let state = singleAgent();
    state = trigger(state, { targetView: agent('worker-1') }).state;
    expect(state.kind).toBe('single');
    expect(activePage(state).tabs.map((tab) => tab.id)).toEqual(['agent:workspace-agent', 'agent:worker-1']);
    expect(activePage(state).activeTabId).toBe('agent:worker-1');
    state = trigger(state, { targetView: agent('worker-1') }).state;
    expect(activePage(state).tabs).toHaveLength(2);
    for (let index = 2; index < MAX_TABS_PER_PAGE; index += 1) state = trigger(state, { targetView: agent(`worker-${index}`) }).state;
    expect(activePage(state).tabs).toHaveLength(MAX_TABS_PER_PAGE);
    const limited = trigger(state, { targetView: agent('overflow') });
    expect(limited.status).toBe('limit');
    expect(limited.state).toBe(state);
  });

  it('keeps AgentPage when AgentPage then Architecture trigger creates the other Page (Activity/sidebar root scenario)', () => {
    const before = singleAgent();
    expect(Object.prototype.hasOwnProperty.call(before, 'activeRegion')).toBe(false);
    const result = trigger(before, { targetView: architecture() }, { canFitDual: true });
    const state = result.state;
    expect(result.status).toBe('dual');
    expect(state.kind).toBe('dual');
    expect(state.left.type).toBe('agent');
    expect(state.left.tabs.map((tab) => tab.id)).toEqual(before.page.tabs.map((tab) => tab.id));
    expect(state.right.type).toBe('architecture');
    expect(state.activeSide).toBe('right');
    expect(state.left).not.toBe(before.page);
    expect(state.left.type).not.toBe('architecture');
  });

  it('is a no-op when Single cannot fit Dual; source is never replaced', () => {
    const before = singleAgent();
    const result = trigger(before, { targetView: architecture() }, { canFitDual: false });
    expect(result.status).toBe('cannot-fit');
    expect(result.state.kind).toBe('single');
    expect(result.state.page.type).toBe('agent');
    expect(result.state.page.tabs.map((tab) => tab.id)).toEqual(['agent:workspace-agent']);
    expect(canFitDual(899)).toBe(false);
    expect(canFitDual(900)).toBe(true);
  });

  it('targets the other side for Dual same-type and replaces only the target on cross-type', () => {
    const dual = trigger(singleAgent(), { targetView: architecture() }, { canFitDual: true }).state;
    const explicitDual = {
      kind: 'dual',
      left: createPageFromTab(agent('left-agent')),
      right: createPageFromTab(agent('right-agent'), 'background'),
      activeSide: 'left',
      transition: null,
    };
    const sameType = trigger(explicitDual, { targetView: agent('added-agent'), sourceSide: 'left' });
    expect(sameType.state.kind).toBe('dual');
    expect(sameType.state.left.tabs.map((tab) => tab.id)).toEqual(['agent:left-agent']);
    expect(sameType.state.right.tabs.map((tab) => tab.id)).toEqual(['agent:right-agent', 'agent:added-agent']);
    expect(sameType.state.activeSide).toBe('right');
    expect(sameType.state.transition).toBeNull();
    expect(dual.kind).toBe('dual');
    const archive = createSceneArchive();
    const cooling = trigger(dual, { targetView: file('README.md'), sourceSide: 'left' }, { archive });
    expect(cooling.status).toBe('cooling');
    expect(cooling.state.transition.phase).toBe('cooling');
    expect(cooling.state.left.type).toBe('agent');
    expect(cooling.state.left.tabs.map((tab) => tab.id)).toEqual(['agent:workspace-agent']);
    expect(cooling.state.right.status).toBe('cooling');
    expect(cooling.state.right.type).toBe('architecture');
    expect(cooling.state.left.status).toBe('active');
    expect(cooling.state.activeSide).toBe('left');
    expect(cooling.archive.entries).toHaveLength(0);

    const blocked = trigger(cooling.state, { targetView: agent('other') }, { canFitDual: true });
    expect(blocked.status).toBe('transitioning');
    expect(blocked.state).toBe(cooling.state);
    expect(transition(cooling.state).status).toBe('transitioning');
    expect(transition(cooling.state).state).toBe(cooling.state);
    expect(closeTab(cooling.state, 'architecture:chorus', { side: 'right' }).status).toBe('transitioning');
    expect(activateSide(cooling.state, 'left').status).toBe('transitioning');

    const saved = advanceTransition(cooling.state, { archive: cooling.archive });
    expect(saved.status).toBe('saved');
    expect(saved.state.right.status).toBe('saved');
    expect(saved.archive.entries).toHaveLength(1);
    expect(saved.archive.entries[0].scene.identity).toBe('chorus');
    expect(sceneKeyFor(saved.archive.entries[0].scene)).toBe('chorus.pageScene.v1:architecture:chorus');
    const exiting = advanceTransition(saved.state, { archive: saved.archive });
    expect(exiting.status).toBe('exiting');
    expect(exiting.state.right.status).toBe('exiting');
    const replaced = advanceTransition(exiting.state, { archive: exiting.archive });
    expect(replaced.status).toBe('replaced');
    expect(replaced.state.transition).toBeNull();
    expect(replaced.state.left.type).toBe('agent');
    expect(replaced.state.left.tabs.map((tab) => tab.id)).toEqual(['agent:workspace-agent']);
    expect(replaced.state.right.type).toBe('file');
    expect(replaced.state.right.tabs.map((tab) => tab.id)).toEqual(['file:chorus:README.md']);
    expect(replaced.state.left.status).toBe('background');
    expect(replaced.state.activeSide).toBe('right');
  });

  it('activates sides and closes pages/tabs without mixing page types', () => {
    let state = trigger(singleAgent(), { targetView: architecture() }, { canFitDual: true }).state;
    state = activateSide(state, 'left').state;
    expect(state.activeSide).toBe('left');
    expect(state.left.status).toBe('active');
    expect(state.right.status).toBe('background');
    const closedTarget = closeTab(state, 'architecture:chorus', { side: 'right' }).state;
    expect(closedTarget.kind).toBe('single');
    expect(closedTarget.page.type).toBe('agent');
    expect(closedTarget.page.status).toBe('active');
    const empty = closeTab(closedTarget, 'agent:workspace-agent').state;
    expect(empty.kind).toBe('empty');
  });

  it('keeps neighboring tab active on non-last close', () => {
    let state = singleAgent();
    state = trigger(state, { targetView: agent('worker-1') }).state;
    const closed = closeTab(state, 'agent:workspace-agent');
    expect(closed.status).toBe('closed');
    expect(closed.state.page.tabs.map((tab) => tab.id)).toEqual(['agent:worker-1']);
    expect(closed.state.page.activeTabId).toBe('agent:worker-1');
  });

  it('updates only serializable page scene fields', () => {
    let state = singleAgent();
    state = updatePageScene(state, null, { draft: 'unsent draft', scrollByTab: { 'agent:workspace-agent': 42 }, selectedNodeId: 'lead' }).state;
    expect(activePage(state).scene.draft).toBe('unsent draft');
    expect(activePage(state).scene.scrollByTab['agent:workspace-agent']).toEqual({ main: 42 });
    expect(activePage(state).scene.selectedNodeId).toBe('lead');
  });

  it('builds scenes containing only UI state and drops render data', () => {
    const page = createPageFromTab(file('README.md'));
    page.scene = {
      ...page.scene,
      draft: 'draft',
      content: 'SECRET_FILE_CONTENT',
      html: '<div>secret</div>',
      apiResponse: { data: 'SECRET_API' },
      commandResult: 'SECRET_RESULT',
      dom: { node: true },
    };
    const scene = sceneFromPage(page);
    expect(scene.draft).toBe('draft');
    expect(scene).not.toHaveProperty('content');
    expect(scene).not.toHaveProperty('html');
    expect(scene).not.toHaveProperty('apiResponse');
    expect(scene).not.toHaveProperty('commandResult');
    expect(JSON.stringify(scene)).not.toContain('SECRET');
    const sanitized = sanitizeScene({ ...scene, content: 'x', response: { y: 1 } });
    expect(sanitized).not.toHaveProperty('content');
    expect(sanitized).not.toHaveProperty('response');
    const nested = sanitizeScene({
      pageType: 'file',
      identity: 'chorus:README.md',
      tabIds: ['file:chorus:README.md'],
      activeTabId: 'file:chorus:README.md',
      scrollByTab: { 'file:chorus:README.md': { content: 'secret' } },
      selection: { kind: 'file', id: 'README.md', content: 'secret' },
      popover: { nodeId: 'lead', content: 'secret', anchor: 'node', pinned: false },
    });
    expect(nested.scrollByTab).toEqual({});
    expect(nested.selection).toEqual({ kind: 'file', id: 'README.md' });
    expect(nested.popover).toEqual({ nodeId: 'lead', anchor: 'node', pinned: false });
  });

  it('saves scenes in an 8-entry LRU and consumes on restore', () => {
    let archive = createSceneArchive();
    for (let index = 0; index < 9; index += 1) {
      archive = putScene(archive, {
        pageType: 'file',
        identity: `chorus:${index}.md`,
        tabIds: [`file:chorus:${index}.md`],
        activeTabId: `file:chorus:${index}.md`,
        scrollByTab: { [`file:chorus:${index}.md`]: index },
      }).archive;
    }
    expect(archive.entries).toHaveLength(8);
    expect(peekScene(archive, 'file', 'chorus:0.md')).toBeNull();
    expect(peekScene(archive, 'file', 'chorus:8.md')).not.toBeNull();
    const consumed = takeScene(archive, 'file', 'chorus:1.md');
    expect(consumed.status).toBe('consumed');
    expect(consumed.scene.scrollByTab['file:chorus:1.md']).toEqual({ main: 1 });
    expect(consumed.archive.entries).toHaveLength(7);
    expect(peekScene(consumed.archive, 'file', 'chorus:1.md')).toBeNull();
    expect(takeScene(consumed.archive, 'file', 'chorus:1.md').status).toBe('miss');
  });

  it('rejects scenes over 8KB', () => {
    const archive = createSceneArchive();
    const tooLarge = putScene(archive, {
      pageType: 'file',
      identity: 'chorus:big.md',
      tabIds: ['file:chorus:big.md'],
      activeTabId: 'file:chorus:big.md',
      draft: 'x'.repeat(9000),
    });
    expect(tooLarge.status).toBe('too-large');
    expect(tooLarge.archive.entries).toHaveLength(0);
  });

  it('evicts oldest scenes when the total byte budget is exceeded', () => {
    let archive = createSceneArchive({ maxTotalBytes: 800, maxSceneBytes: 700 });
    for (let index = 0; index < 3; index += 1) {
      archive = putScene(archive, {
        pageType: 'file',
        identity: `chorus:${index}.md`,
        tabIds: [`file:chorus:${index}.md`],
        activeTabId: `file:chorus:${index}.md`,
        draft: 'x'.repeat(250),
      }).archive;
    }
    expect(archive.entries.length).toBeLessThan(3);
    expect(archive.totalBytes).toBeLessThanOrEqual(800);
    expect(peekScene(archive, 'file', 'chorus:0.md')).toBeNull();
    expect(peekScene(archive, 'file', 'chorus:2.md')).not.toBeNull();
  });

  it('restores a scene as restoring and consumes it from memory', () => {
    let archive = createSceneArchive();
    archive = putScene(archive, {
      pageType: 'agent',
      identity: 'workspace-agent',
      tabIds: ['agent:workspace-agent', 'agent:worker-1'],
      activeTabId: 'agent:worker-1',
      scrollByTab: { 'agent:worker-1': 77 },
      draft: 'restored draft',
    }).archive;
    const opened = openPage(emptyMainState(), agent('workspace-agent'), { archive });
    expect(opened.status).toBe('opened');
    expect(opened.state.page.status).toBe('restoring');
    expect(opened.state.page.tabs.map((tab) => tab.id)).toEqual(['agent:workspace-agent', 'agent:worker-1']);
    expect(opened.state.page.activeTabId).toBe('agent:worker-1');
    expect(opened.state.page.scene.draft).toBe('restored draft');
    expect(opened.archive.entries).toHaveLength(0);
  });

  it('maps legacy regions into MainState without losing page types', () => {
    const legacy = {
      A: { id: 'A', type: 'agent', tabs: [{ id: 'agent:lead', kind: 'agent', agentId: 'lead', title: 'Lead', workspaceId: 'chorus' }], activeTabId: 'agent:lead' },
      B: { id: 'B', type: 'architecture', tabs: [{ id: 'architecture:chorus', kind: 'architecture', workspaceId: 'chorus', title: 'Agent Architecture' }], activeTabId: 'architecture:chorus' },
    };
    const state = mainStateFromLegacy(legacy, 'A');
    expect(state.kind).toBe('dual');
    expect(state.left.type).toBe('agent');
    expect(state.right.type).toBe('architecture');
    expect(state.activeSide).toBe('left');
  });

  it('keeps existing ShellState UI working while exposing a MainState mirror', () => {
    const store = createShellStore({ workspaceId: 'chorus', workspaceName: 'Chorus' });
    store.dispatch(legacyActions.openView({ kind: 'agent', agentId: 'workspace-agent', title: 'workspace-agent', workspaceId: 'chorus' }));
    const legacy = store.getState();
    expect(legacy.regions.A.type).toBe('agent');
    expect(legacy.mainState.kind).toBe('single');
    expect(legacy.mainState.page.type).toBe('agent');
    expect(legacy.mainState.page.tabs.map((tab) => tab.id)).toEqual(['agent:workspace-agent']);
    expect(Object.prototype.hasOwnProperty.call(legacy.mainState, 'activeRegion')).toBe(false);
  });
});

