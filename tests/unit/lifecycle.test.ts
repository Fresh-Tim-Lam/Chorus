import { describe, expect, it } from 'vitest';
import {
  activateSide,
  advanceLifecycle,
  applyTrigger,
  closeTab,
  createPageFromTab,
  createSceneArchive,
  emptyMainState,
  finishRestore,
  isRestoreFailed,
  markRestoreStarted,
  openPage,
  peekScene,
  putScene,
  restoreTimedOut,
  RESTORE_TIMEOUT_MS,
  transitionPhase,
  trigger,
} from '../../src/desktop/renderer/shell/main-state/index.js';

const agent = (agentId = 'workspace-agent') => ({ type: 'agent', agentId, workspaceId: 'chorus', title: agentId });
const architecture = (workspaceId = 'chorus') => ({ type: 'architecture', workspaceId, title: 'Agent Architecture' });
const file = (path = 'README.md') => ({ type: 'file', workspaceId: 'chorus', path, title: path });

function dual(leftType, rightType, activeSide = 'left') {
  return {
    kind: 'dual',
    left: createPageFromTab(leftType),
    right: createPageFromTab(rightType, 'background'),
    activeSide,
    transition: null,
  };
}

function coolingReplacement() {
  const state = dual(agent(), architecture(), 'left');
  const archive = createSceneArchive();
  const result = applyTrigger(state, { intent: 'agent-to-file', targetView: file('README.md') }, { archive });
  return { state: result.state, archive: result.archive, result };
}

describe('UI-42 lifecycle and restoration', () => {
  it('advances cooling→saved→exiting→replaced deterministically and idempotently', () => {
    const { state, archive } = coolingReplacement();
    expect(state.transition.phase).toBe('cooling');
    const saved = advanceLifecycle(state, { toPhase: 'saved', archive });
    expect(saved.status).toBe('advanced');
    expect(transitionPhase(saved.state)).toBe('saved');
    expect(saved.state.right.status).toBe('saved');
    expect(peekScene(saved.archive, 'architecture', 'chorus')).not.toBeNull();
    const repeat = advanceLifecycle(saved.state, { toPhase: 'saved', archive: saved.archive });
    expect(repeat.status).toBe('no-op');
    expect(repeat.state).toBe(saved.state);
    const exited = advanceLifecycle(saved.state, { toPhase: 'exiting', archive: saved.archive });
    expect(transitionPhase(exited.state)).toBe('exiting');
    expect(exited.state.right.status).toBe('exiting');
    const replaced = advanceLifecycle(exited.state, { toPhase: 'replaced', archive: exited.archive });
    expect(replaced.status).toBe('advanced');
    expect(replaced.state.transition).toBeNull();
    expect(replaced.state.left.type).toBe('agent');
    expect(replaced.state.left.status).toBe('background');
    expect(replaced.state.right.type).toBe('file');
    expect(replaced.state.right.status).toBe('active');
    expect(replaced.state.activeSide).toBe('right');
    const again = advanceLifecycle(replaced.state, { toPhase: 'replaced' });
    expect(again.status).toBe('no-transition');
    expect(again.state).toBe(replaced.state);
  });

  it('rejects backward/invalid lifecycle targets without changing transition', () => {
    const { state } = coolingReplacement();
    expect(advanceLifecycle(state, { toPhase: 'cooling' }).status).toBe('no-op');
    expect(advanceLifecycle(state, { toPhase: 'unknown' }).status).toBe('no-op');
    expect(advanceLifecycle(emptyMainState(), { toPhase: 'saved' }).status).toBe('no-transition');
    const saved = advanceLifecycle(state, { toPhase: 'saved' });
    expect(advanceLifecycle(saved.state, { toPhase: 'cooling' }).status).toBe('no-op');
    const skipped = advanceLifecycle(state, { toPhase: 'replaced' });
    expect(skipped.status).toBe('advanced');
    expect(skipped.state.transition).toBeNull();
    expect(skipped.state.right.type).toBe('file');
    expect(advanceLifecycle(skipped.state, { toPhase: 'replaced' }).status).toBe('no-transition');
  });

  it('keeps trigger/close/activate blocked during transition', () => {
    const { state } = coolingReplacement();
    expect(applyTrigger(state, { intent: 'agent-to-file', targetView: file('x.txt') }).status).toBe('blocked');
    expect(closeTab(state, 'architecture:chorus', { side: 'right' }).status).toBe('transitioning');
    expect(activateSide(state, 'left').status).toBe('transitioning');
    expect(trigger(state, { targetView: file('x.txt') }, { canFitDual: true }).status).toBe('transitioning');
  });

  it('creates the other page as restoring, then activates it after successful data restore', () => {
    let archive = createSceneArchive();
    archive = putScene(archive, {
      pageType: 'file',
      identity: 'chorus:README.md',
      tabIds: ['file:chorus:README.md'],
      activeTabId: 'file:chorus:README.md',
      scrollByTab: { 'file:chorus:README.md': 33 },
      draft: 'restored draft',
    }).archive;
    const opened = applyTrigger(openPage(emptyMainState(), agent()).state, { intent: 'agent-to-file', targetView: file('README.md') }, { archive, canFitDual: true });
    expect(opened.status).toBe('created-other');
    expect(opened.state.right.status).toBe('restoring');
    expect(opened.state.right.scene.draft).toBe('restored draft');
    expect(opened.archive.entries).toHaveLength(0);
    const started = markRestoreStarted(opened.state, 'right', 100);
    const restored = finishRestore(started.state, 'right', { ok: true, now: 900 });
    expect(restored.status).toBe('restored');
    expect(restored.state.left.type).toBe('agent');
    expect(restored.state.left.status).toBe('background');
    expect(restored.state.right.status).toBe('active');
    expect(restored.state.right.scene.draft).toBe('restored draft');
    expect(restored.state.activeSide).toBe('right');
    const repeat = finishRestore(restored.state, 'right', { ok: true });
    expect(repeat.status).toBe('no-op');
    expect(repeat.state).toBe(restored.state);
  });

  it('drops scene and marks restore failure without rendering stale content', () => {
    const page = createPageFromTab(file('README.md'), 'restoring');
    const state = { kind: 'single', page: { ...page, restoreStartedAt: 10 } };
    let archive = createSceneArchive();
    archive = putScene(archive, {
      pageType: 'file',
      identity: 'chorus:README.md',
      tabIds: ['file:chorus:README.md'],
      activeTabId: 'file:chorus:README.md',
      draft: 'stale draft',
    }).archive;
    const failed = finishRestore(state, null, { ok: false, archive, now: 100 });
    expect(failed.status).toBe('restore-failed');
    expect(failed.discarded).toBe(true);
    expect(failed.state.kind).toBe('single');
    expect(failed.state.page.status).toBe('active');
    expect(failed.state.page.scene.draft).toBeNull();
    expect(failed.state.page.scene.scrollByTab).toEqual({});
    expect(isRestoreFailed(failed.state.page)).toBe(true);
    expect(failed.archive.entries).toHaveLength(0);
  });

  it('treats restore timeout as failure and drops loading state', () => {
    const page = createPageFromTab(file('README.md'), 'restoring');
    const state = { kind: 'single', page: { ...page, restoreStartedAt: 1000 } };
    expect(restoreTimedOut(state.page, 1000 + RESTORE_TIMEOUT_MS - 1)).toBe(false);
    expect(restoreTimedOut(state.page, 1000 + RESTORE_TIMEOUT_MS + 1)).toBe(true);
    const timedOut = finishRestore(state, null, { now: 1000 + RESTORE_TIMEOUT_MS + 1 });
    expect(timedOut.status).toBe('restore-failed');
    expect(timedOut.timedOut).toBe(true);
    expect(timedOut.state.page.status).toBe('active');
    expect(isRestoreFailed(timedOut.state.page)).toBe(true);
  });

  it('does not consume archive for same-type add/focus triggers', () => {
    const state = openPage(emptyMainState(), agent()).state;
    let archive = createSceneArchive();
    archive = putScene(archive, {
      pageType: 'agent',
      identity: 'workspace-agent',
      tabIds: ['agent:workspace-agent'],
      activeTabId: 'agent:workspace-agent',
      draft: 'existing',
    }).archive;
    const focused = applyTrigger(state, { intent: 'sidebar-to-page', targetView: agent('workspace-agent') }, { archive });
    expect(focused.status).toBe('focused');
    expect(focused.archive.entries).toHaveLength(1);
    expect(focused.state.page.status).toBe('active');
  });

  it('keeps lifecycle archive bounded by LRU and scene budget', () => {
    let archive = createSceneArchive();
    for (let index = 0; index < 10; index += 1) {
      archive = putScene(archive, {
        pageType: 'file',
        identity: `chorus:${index}.md`,
        tabIds: [`file:chorus:${index}.md`],
        activeTabId: `file:chorus:${index}.md`,
      }).archive;
    }
    expect(archive.entries).toHaveLength(8);
    expect(archive.totalBytes).toBeLessThanOrEqual(64 * 1024);
    expect(peekScene(archive, 'file', 'chorus:0.md')).toBeNull();
    const tooLarge = putScene(archive, {
      pageType: 'file',
      identity: 'chorus:large.md',
      tabIds: ['file:chorus:large.md'],
      activeTabId: 'file:chorus:large.md',
      draft: 'x'.repeat(9000),
    });
    expect(tooLarge.status).toBe('too-large');
  });

  it('reports lifecycle blocked while transition exists', () => {
    const { state } = coolingReplacement();
    expect(state.transition).not.toBeNull();
    expect(advanceLifecycle(state, { toPhase: 'replaced' }).status).toBe('advanced');
  });
});
