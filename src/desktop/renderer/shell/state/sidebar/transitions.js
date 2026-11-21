/** UI-57 v0.9 Activity/Sidebar 迁移：Contract ⇔ intent、previous 恢复、A6、sidebar.owner 同步。 */
import { activityId, copySidebar, normalizeSidebar, setSidebarView, switchSidebar } from './owner.js';

const pages = () => ({ kind: 'pages', returnTo: null });

export function openContractState(state, contractId = 'mainstate-ia-v07') {
  if (state.surface?.kind === 'contract') return null;
  const previousSidebar = copySidebar(normalizeSidebar(state.sidebar, state.activity));
  const sidebar = setSidebarView(switchSidebar(previousSidebar, state.activity, 'intent'), { contractId });
  return {
    ...state,
    activity: 'intent',
    sidebar,
    surface: { kind: 'contract', returnTo: state.mainState, contractId, previousActivity: state.activity, previousSidebar },
    previousActivity: state.activity,
    previousSidebar,
    returnTo: state.mainState,
  };
}

export function closeContractState(state) {
  if (state.surface?.kind !== 'contract' && state.activity !== 'intent') return null;
  const previousActivity = activityId(state.previousActivity ?? state.surface?.previousActivity ?? 'workspace');
  const previousSidebar = copySidebar(state.previousSidebar ?? state.surface?.previousSidebar ?? normalizeSidebar(state.sidebar, previousActivity));
  const next = {
    ...state,
    activity: previousActivity,
    sidebar: normalizeSidebar(previousSidebar, previousActivity),
    mainState: state.returnTo ?? state.surface?.returnTo ?? state.mainState,
    surface: pages(),
  };
  delete next.previousActivity;
  delete next.previousSidebar;
  delete next.returnTo;
  return next;
}

function selectPagesActivity(state, target) {
  const sidebar = switchSidebar(state.sidebar, state.activity, target);
  return { ...state, activity: target, sidebar };
}

/** 返回 {status,state}；null 表示不做 v0.9 处理。 */
export function reduceActivityState(state, action) {
  if (state.uiV09 !== true) return null;
  const target = activityId(action.activity);
  const contract = state.surface?.kind === 'contract';
  if (target === 'intent') {
    if (contract) return { status: 'contract-open', state };
    const opened = openContractState(state);
    return opened ? { status: 'opened', state: opened } : null;
  }
  if (contract) {
    const closed = closeContractState(state);
    if (!closed) return null;
    if (target === closed.activity) return { status: 'applied', state: closed };
    return { status: 'applied', state: selectPagesActivity(closed, target) };
  }
  if (target === state.activity) return { status: 'applied', state };
  return { status: 'applied', state: selectPagesActivity(state, target) };
}
