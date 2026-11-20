/** UI-43 tabs 页面运行时：scene 捕获/恢复、restoring ready、replacement 驱动；不直接操作 DOM 内容。 */
import { actions } from '../state/index.js';

export function createPageRuntime({ store, contentElements, getState, render, refitArchitecture = () => undefined, onToast = () => undefined }) {
  let transitionTimer = null;

  const sideForRegion = (regionId) => (regionId === 'B' ? 'right' : 'left');
  const pageForRegion = (state, regionId) => {
    const main = state.mainState;
    if (!main) return null;
    if (main.kind === 'single') return regionId === 'A' ? main.page : null;
    if (main.kind === 'dual') return regionId === 'A' ? main.left : main.right;
    return null;
  };
  const isRestoringRegion = (state, regionId) => pageForRegion(state, regionId)?.status === 'restoring';
  const scrollerFor = (regionId) => {
    const content = contentElements[regionId];
    if (!content) return null;
    return content.querySelector('[data-testid="file-code"]') ?? content.querySelector('.agent-detail-content') ?? content.querySelector('.content-pane');
  };
  const applyScene = (regionId, tab) => {
    const page = pageForRegion(getState(), regionId);
    const scene = page?.scene;
    if (!scene) return;
    const scroller = scrollerFor(regionId);
    const scrollTop = scene.scrollByTab?.[tab.id];
    if (scroller && typeof scrollTop === 'number') scroller.scrollTop = scrollTop;
    const content = contentElements[regionId];
    const input = content?.querySelector('[data-testid="lead-composer-input"]');
    if (input && typeof scene.draft === 'string') input.value = scene.draft;
  };
  const captureScene = (regionId) => {
    const page = pageForRegion(getState(), regionId);
    if (!page) return;
    const scroller = scrollerFor(regionId);
    const content = contentElements[regionId];
    const input = content?.querySelector('[data-testid="lead-composer-input"]');
    const patch = {};
    if (scroller) patch.scrollByTab = { ...(page.scene?.scrollByTab ?? {}), [page.activeTabId]: scroller.scrollTop };
    if (input) patch.draft = input.value;
    if (Object.keys(patch).length) store.dispatch(actions.pageUpdateScene(sideForRegion(regionId), patch));
  };
  const captureTargetScene = () => {
    const main = getState().mainState;
    if (main?.kind !== 'dual') return;
    captureScene(main.activeSide === 'left' ? 'B' : 'A');
  };
  const handleContentReady = (regionId, tab, ok) => {
    if (!isRestoringRegion(getState(), regionId)) return;
    const result = store.dispatch(actions.pageFinishRestore(sideForRegion(regionId), { ok, now: Date.now() }));
    if (result.status === 'restored') applyScene(regionId, tab);
    render();
    refitArchitecture();
  };
  const driveTransition = () => {
    if (transitionTimer) return;
    const phases = ['saved', 'exiting', 'replaced'];
    let index = 0;
    const step = () => {
      const phase = phases[index];
      index += 1;
      if (!phase) { transitionTimer = null; return; }
      store.dispatch(actions.pageAdvance(phase, Date.now()));
      render();
      refitArchitecture();
      if (index >= phases.length) { transitionTimer = null; return; }
      transitionTimer = window.setTimeout(step, 140);
    };
    transitionTimer = window.setTimeout(step, 80);
  };
  const handleTriggerResult = (result) => {
    if (!result) return;
    if (result.status === 'blocked') {
      onToast(result.reason === 'limit' ? '每个分页面最多 10 个页签，请先关闭页签' : '当前正在切换分页面，请稍候');
    } else if (result.status === 'narrow') onToast('窗口过窄，无法再开一个分页面');
    else if (result.status === 'invalid' || result.status === 'no-op') onToast('无法打开该页签');
    else if (result.status === 'replaced') { onToast('正在切换分页面…'); driveTransition(); }
  };
  return {
    sideForRegion,
    pageForRegion,
    isRestoringRegion,
    captureScene,
    captureTargetScene,
    applyScene,
    handleContentReady,
    handleTriggerResult,
    driveTransition,
  };
}
