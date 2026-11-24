/** UI-57 v0.9 Activity/Sidebar 所有权纯函数：每个 Activity 一份可序列化 view，不共享、不串台。 */
export const ACTIVITY_IDS = Object.freeze(['workspace', 'decisions', 'architecture', 'data', 'model', 'intent']);
const DEFAULT_VIEWS = Object.freeze({
  workspace: { tab: 'agent' },
  decisions: { filter: 'all', selectedId: '', scrollTop: 0 },
  architecture: {},
  data: {},
  model: {},
  intent: {},
});

export function activityId(value) {
  return ACTIVITY_IDS.includes(value) ? value : 'workspace';
}

function clone(value) {
  return value && typeof value === 'object' ? JSON.parse(JSON.stringify(value)) : {};
}

function defaultViews() {
  return Object.fromEntries(ACTIVITY_IDS.map((activity) => [activity, clone(DEFAULT_VIEWS[activity])]));
}

function viewTab(view) {
  return view?.tab === 'files' || view?.tab === 'tasks' ? view.tab : 'agent';
}

export function createSidebarState() {
  return { owner: 'workspace', tab: 'agent', collapsed: false, view: { tab: 'agent' }, views: defaultViews() };
}

/** 兼容旧 {collapsed,tab} 状态；当前 view 归属 sidebar.owner，owner 强制等于 activity。 */
export function normalizeSidebar(sidebar, activity) {
  const views = defaultViews();
  const source = sidebar && typeof sidebar === 'object' ? sidebar : {};
  if (source.views && typeof source.views === 'object') {
    for (const id of ACTIVITY_IDS) if (source.views[id] && typeof source.views[id] === 'object') views[id] = { ...views[id], ...clone(source.views[id]) };
  }
  const owner = activityId(source.owner ?? 'workspace');
  const legacyView = source.view && typeof source.view === 'object' ? clone(source.view) : {};
  if (owner === 'workspace' && typeof source.tab === 'string') legacyView.tab = source.tab === 'files' ? 'files' : 'agent';
  views[owner] = { ...views[owner], ...legacyView };
  const target = activityId(activity);
  const view = clone(views[target]);
  return { owner: target, tab: target === 'workspace' ? viewTab(view) : 'agent', collapsed: Boolean(source.collapsed), view, views };
}

/** 切 Activity：先保存旧 owner 的当前 view，再加载目标 Activity 自己的 view/default。 */
export function switchSidebar(sidebar, fromActivity, toActivity) {
  const base = normalizeSidebar(sidebar, fromActivity);
  const from = activityId(fromActivity);
  const to = activityId(toActivity);
  const views = { ...base.views, [from]: clone(base.view) };
  const view = clone(views[to] ?? DEFAULT_VIEWS[to]);
  return { owner: to, tab: to === 'workspace' ? viewTab(view) : 'agent', collapsed: base.collapsed, view, views: { ...views, [to]: view } };
}

export function setSidebarView(sidebar, patch) {
  const base = normalizeSidebar(sidebar, sidebar?.owner);
  const view = { ...clone(base.view), ...clone(patch) };
  const next = { ...base, view, tab: base.owner === 'workspace' ? viewTab(view) : base.tab, views: { ...base.views, [base.owner]: view } };
  return next;
}

export function setSidebarTab(sidebar, tab) {
  return setSidebarView(sidebar, { tab: tab === 'files' ? 'files' : 'agent' });
}

export function copySidebar(sidebar) {
  return clone(sidebar);
}
