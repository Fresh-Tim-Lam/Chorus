import { describe, expect, it } from 'vitest';
import {
  applyActivity,
  applyTrigger,
  createPageFromTab,
  createSceneArchive,
  emptyMainState,
  openPage,
  peekScene,
  putScene,
  trigger,
} from '../../src/desktop/renderer/shell/main-state/index.js';

const agent = (agentId = 'workspace-agent') => ({ type: 'agent', agentId, workspaceId: 'chorus', title: agentId });
const architecture = (workspaceId = 'chorus') => ({ type: 'architecture', workspaceId, title: 'Agent Architecture' });
const file = (path = 'README.md') => ({ type: 'file', workspaceId: 'chorus', path, title: path });

function singleAgent() {
  return openPage(emptyMainState(), agent()).state;
}

function singleArchitecture() {
  return openPage(emptyMainState(), architecture()).state;
}

function dual(leftType, rightType, activeSide = 'left') {
  return {
    kind: 'dual',
    left: createPageFromTab(leftType),
    right: createPageFromTab(rightType, 'background'),
    activeSide,
    transition: null,
  };
}

describe('UI-41 Trigger Engine', () => {
  it('Activity never triggers a page and keeps the AgentPage unchanged', () => {
    const state = singleAgent();
    const result = applyTrigger(state, { intent: 'activity', activity: 'architecture' });
    expect(result.status).toBe('no-op');
    expect(result.sidebarOnly).toBe(true);
    expect(result.state).toBe(state);
    expect(result.state.page.type).toBe('agent');
    const direct = applyActivity(state, 'workspace');
    expect(direct.status).toBe('no-op');
    expect(direct.state).toBe(state);
  });

  it('AgentPage then sidebar Architecture creates the other page and preserves AgentPage', () => {
    const state = singleAgent();
    const result = applyTrigger(state, { intent: 'sidebar-to-page', targetView: architecture() }, { canFitDual: true });
    expect(result.status).toBe('created-other');
    expect(result.state.kind).toBe('dual');
    expect(result.state.left.type).toBe('agent');
    expect(result.state.left.tabs.map((tab) => tab.id)).toEqual(['agent:workspace-agent']);
    expect(result.state.right.type).toBe('architecture');
    expect(result.state.activeSide).toBe('right');
  });

  it('AgentPage + sidebar Architecture is narrow/no-op when Dual cannot fit', () => {
    const state = singleAgent();
    const result = applyTrigger(state, { intent: 'sidebar-to-page', targetView: architecture() }, { canFitDual: false });
    expect(result.status).toBe('narrow');
    expect(result.state).toBe(state);
    expect(result.state.kind).toBe('single');
    expect(result.state.page.type).toBe('agent');
  });

  it('Architecture node opens Agent on the other side and never replaces Architecture', () => {
    const state = singleArchitecture();
    const result = applyTrigger(state, { intent: 'architecture-to-agent', targetView: agent('worker-1') }, { canFitDual: true });
    expect(result.status).toBe('created-other');
    expect(result.state.left.type).toBe('architecture');
    expect(result.state.left.tabs.map((tab) => tab.id)).toEqual(['architecture:chorus']);
    expect(result.state.right.type).toBe('agent');
    expect(result.state.right.tabs.map((tab) => tab.id)).toEqual(['agent:worker-1']);
  });

  it('Agent file reference opens File on the other side and preserves AgentPage', () => {
    const state = singleAgent();
    const result = applyTrigger(state, { intent: 'agent-to-file', targetView: file('README.md') }, { canFitDual: true });
    expect(result.status).toBe('created-other');
    expect(result.state.left.type).toBe('agent');
    expect(result.state.left.tabs.map((tab) => tab.id)).toEqual(['agent:workspace-agent']);
    expect(result.state.right.type).toBe('file');
    expect(result.state.right.tabs.map((tab) => tab.id)).toEqual(['file:chorus:README.md']);
  });

  it('does not open a second page for directed triggers when the viewport is narrow', () => {
    const state = singleAgent();
    const result = applyTrigger(state, { intent: 'agent-to-file', targetView: file('README.md') }, { canFitDual: false });
    expect(result.status).toBe('narrow');
    expect(result.state).toBe(state);
  });

  it('rejects unknown intents, invalid payloads and wrong directions as no-op', () => {
    const agentState = singleAgent();
    const architectureState = singleArchitecture();
    for (const payload of [null, {}, [], { intent: 'unknown', targetView: agent() }, { intent: 'architecture-to-agent' }]) {
      const result = applyTrigger(agentState, payload, { canFitDual: true });
      expect(result.status).toBe('no-op');
      expect(result.state).toBe(agentState);
    }
    const wrongSource = applyTrigger(agentState, { intent: 'architecture-to-agent', targetView: agent('other') }, { canFitDual: true });
    expect(wrongSource.status).toBe('no-op');
    expect(wrongSource.reason).toBe('source-type-mismatch');
    const wrongDirection = applyTrigger(architectureState, { intent: 'agent-to-file', targetView: file() }, { canFitDual: true });
    expect(wrongDirection.status).toBe('no-op');
    const wrongTarget = applyTrigger(architectureState, { intent: 'architecture-to-agent', targetView: file() }, { canFitDual: true });
    expect(wrongTarget.status).toBe('no-op');
    expect(wrongTarget.reason).toBe('target-type-mismatch');
    const invalidTargets = [
      { type: 'file', path: 'README.md' },
      { type: 'file', workspaceId: 'chorus', path: '' },
      { type: 'agent', agentId: '' },
      { type: 'architecture', workspaceId: '' },
      { type: 'unknown', id: 'unknown:1' },
    ];
    for (const targetView of invalidTargets) {
      const state = singleAgent();
      const result = applyTrigger(state, { intent: 'sidebar-to-page', targetView }, { canFitDual: true });
      expect(result.status).toBe('no-op');
      expect(result.state).toBe(state);
    }
  });

  it('opens via sidebar from Empty', () => {
    const result = applyTrigger(emptyMainState(), { intent: 'sidebar-to-page', targetView: agent('lead') });
    expect(result.status).toBe('opened');
    expect(result.state.kind).toBe('single');
    expect(result.state.page.type).toBe('agent');
    expect(result.state.page.tabs.map((tab) => tab.id)).toEqual(['agent:lead']);
  });

  it('focuses an existing same-type tab and blocks at 10 tabs', () => {
    let state = singleAgent();
    const focused = applyTrigger(state, { intent: 'sidebar-to-page', targetView: agent('workspace-agent') });
    expect(focused.status).toBe('focused');
    expect(focused.state.page.tabs).toHaveLength(1);
    for (let index = 0; index < 10; index += 1) state = applyTrigger(state, { intent: 'sidebar-to-page', targetView: agent(`a${index}`) }).state;
    expect(state.page.tabs).toHaveLength(10);
    const blocked = applyTrigger(state, { intent: 'sidebar-to-page', targetView: agent('overflow') });
    expect(blocked.status).toBe('blocked');
    expect(blocked.reason).toBe('limit');
    expect(blocked.state).toBe(state);
  });

  it('adds/focuses same-type target on the other side of Dual', () => {
    const state = dual(architecture(), agent(), 'left');
    const result = applyTrigger(state, { intent: 'architecture-to-agent', targetView: agent('worker-1') });
    expect(result.status).toBe('opened');
    expect(result.state.kind).toBe('dual');
    expect(result.state.left.tabs.map((tab) => tab.id)).toEqual(['architecture:chorus']);
    expect(result.state.right.tabs.map((tab) => tab.id)).toEqual(['agent:workspace-agent', 'agent:worker-1']);
    expect(result.state.activeSide).toBe('right');
  });

  it('saves the target scene before starting Dual cross-type replacement', () => {
    const state = dual(agent(), architecture(), 'left');
    const archive = createSceneArchive();
    const result = applyTrigger(state, { intent: 'agent-to-file', targetView: file('README.md') }, { archive });
    expect(result.status).toBe('replaced');
    expect(result.saved).toBe(true);
    expect(result.state.kind).toBe('dual');
    expect(result.state.left.type).toBe('agent');
    expect(result.state.left.tabs.map((tab) => tab.id)).toEqual(['agent:workspace-agent']);
    expect(result.state.right.status).toBe('cooling');
    expect(result.state.right.type).toBe('architecture');
    expect(result.state.transition.phase).toBe('cooling');
    expect(peekScene(result.archive, 'architecture', 'chorus')).not.toBeNull();
    const blocked = applyTrigger(result.state, { intent: 'agent-to-file', targetView: file('other.md') });
    expect(blocked.status).toBe('blocked');
    expect(blocked.reason).toBe('transition');
    expect(blocked.state).toBe(result.state);
  });

  it('restores a target scene with restoring/loading and consumes archive', () => {
    let archive = createSceneArchive();
    archive = putScene(archive, {
      pageType: 'file',
      identity: 'chorus:README.md',
      tabIds: ['file:chorus:README.md'],
      activeTabId: 'file:chorus:README.md',
      draft: 'restored draft',
    }).archive;
    const result = applyTrigger(singleAgent(), { intent: 'agent-to-file', targetView: file('README.md') }, { archive, canFitDual: true });
    expect(result.status).toBe('created-other');
    expect(result.restored).toBe(true);
    expect(result.archive.entries).toHaveLength(0);
    expect(result.state.right.status).toBe('restoring');
    expect(result.state.right.type).toBe('file');
    expect(result.state.right.scene.draft).toBe('restored draft');
    expect(result.state.left.type).toBe('agent');
  });

  it('does not allow a non-active side to be the source', () => {
    const state = dual(agent(), architecture(), 'left');
    const result = applyTrigger(state, { intent: 'agent-to-file', targetView: file(), sourceSide: 'right' });
    expect(result.status).toBe('no-op');
    expect(result.reason).toBe('source-not-active');
    expect(result.state).toBe(state);
  });

  it('returns focused when the same identity already exists in the target page', () => {
    const state = dual(architecture(), agent(), 'left');
    const result = applyTrigger(state, { intent: 'architecture-to-agent', targetView: agent('workspace-agent') });
    expect(result.status).toBe('focused');
    expect(result.state.right.tabs).toHaveLength(1);
    expect(result.state.right.activeTabId).toBe('agent:workspace-agent');
  });

  it('exposes intent graph/target type validation helpers', () => {
    expect(applyTrigger(singleAgent(), { intent: 'architecture-to-agent', targetView: agent() }).reason).toBe('source-type-mismatch');
    const state = trigger(singleArchitecture(), { targetView: agent('worker-1') }, { canFitDual: true }).state;
    expect(state.kind).toBe('dual');
  });
});
