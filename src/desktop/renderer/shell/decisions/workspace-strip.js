/** UI-65：拍板左栏工作区条与两轴计数（纯数据/HTML fragment，DOM 状态由 decisions-sidebar 持有）。 */
import { escapeHtml } from '../../render-utils.js';
import { isTestDecision } from '../../../../contracts/decision/category-runtime.ts';

export const ALL_WORKSPACES = 'all';
const STATUS_ORDER = { online: 0, offline: 1, unreadable: 2, conflict: 3 };

export function matchesStatus(decision, filter) {
  if (filter === 'test') return isTestDecision(decision);
  if (filter === 'review') return !isTestDecision(decision) && decision.evidenceReviewState === 're-review';
  if (isTestDecision(decision)) return false;
  if (filter === 'resolved') return decision.status !== 'pending';
  if (decision.status !== 'pending') return false;
  if (filter === 'blocking') return decision.blocking === true;
  if (filter === 'later') return decision.blocking !== true;
  return true;
}

export function countItems(items, workspaceKey, filter) {
  return items.filter((item) => item.workspaceKey === workspaceKey && matchesStatus(item.decision, filter)).length;
}

export function totalCount(items, filter) {
  return items.filter((item) => matchesStatus(item.decision, filter)).length;
}

export function orderedWorkspaces(workspaces, activeWorkspaceId) {
  return [...workspaces].sort((left, right) => {
    const active = Number(right.workspaceId === activeWorkspaceId) - Number(left.workspaceId === activeWorkspaceId);
    if (active !== 0) return active;
    const status = (STATUS_ORDER[left.daemonStatus] ?? 9) - (STATUS_ORDER[right.daemonStatus] ?? 9);
    if (status !== 0) return status;
    return left.workspaceName.localeCompare(right.workspaceName) || left.workspaceKey.localeCompare(right.workspaceKey);
  });
}

function workspaceStateLabel(workspace) {
  if (workspace.daemonStatus === 'unreadable') return '工作区不可读';
  if (workspace.daemonStatus === 'conflict') return '工作区 ID 冲突';
  if (workspace.daemonStatus === 'online') return '在线';
  return '离线';
}

function countLabel(value) { return value === null ? '—' : String(value); }

export function workspaceStripMarkup({ workspaces = [], items = [], filter = 'all', selectedKey = ALL_WORKSPACES, activeWorkspaceId = '' }) {
  const allCount = totalCount(items, filter);
  const allButton = `<button class="decision-workspace is-all${selectedKey === ALL_WORKSPACES ? ' is-selected' : ''}" type="button" data-decision-workspace="${ALL_WORKSPACES}" aria-pressed="${selectedKey === ALL_WORKSPACES}" tabindex="${selectedKey === ALL_WORKSPACES ? '0' : '-1'}" aria-label="全部工作区，${allCount} 条" title="全部工作区"><span class="decision-workspace-name">全部</span><span class="decision-workspace-count" aria-hidden="true">${allCount}</span></button>`;
  const buttons = orderedWorkspaces(workspaces, activeWorkspaceId).map((workspace) => {
    const selected = selectedKey === workspace.workspaceKey;
    const count = workspace.readable && workspace.daemonStatus !== 'conflict' ? countItems(items, workspace.workspaceKey, filter) : null;
    const active = workspace.workspaceId === activeWorkspaceId;
    const state = workspaceStateLabel(workspace);
    const disabled = workspace.daemonStatus === 'unreadable' || workspace.daemonStatus === 'conflict';
    const label = `${workspace.workspaceName}，${active ? '当前工作区，' : ''}${state}，${count === null ? '计数不可用' : `${count} 条`}`;
    return `<button class="decision-workspace is-${workspace.daemonStatus}${selected ? ' is-selected' : ''}${active ? ' is-active' : ''}" type="button" data-decision-workspace="${escapeHtml(workspace.workspaceKey)}" data-workspace-id="${escapeHtml(workspace.workspaceId)}" data-status="${workspace.daemonStatus}" data-testid="decision-workspace-${escapeHtml(workspace.workspaceKey)}" aria-pressed="${selected}" aria-disabled="${disabled}" tabindex="${selected ? '0' : '-1'}" aria-label="${escapeHtml(label)}" title="${escapeHtml(workspace.workspaceName)}"><span class="decision-workspace-dot" aria-hidden="true"></span><span class="decision-workspace-name">${escapeHtml(workspace.workspaceName)}</span><span class="decision-workspace-count" aria-hidden="true">${countLabel(count)}</span>${active ? '<span class="decision-workspace-active" aria-hidden="true">active</span>' : ''}</button>`;
  }).join('');
  return `<div class="sidebar-decision-workspaces" data-decision-workspaces data-wheel-x role="toolbar" aria-orientation="horizontal" aria-label="工作区筛选">${allButton}${buttons}</div><p class="decision-workspace-message" data-decision-workspace-message role="status" aria-live="polite"></p>`;
}

export function workspaceStatusMessage(workspace) {
  if (!workspace) return '';
  if (workspace.daemonStatus === 'unreadable') return `工作区「${workspace.workspaceName}」不可读，无法显示拍板。`;
  if (workspace.daemonStatus === 'conflict') return `工作区「${workspace.workspaceName}」的 workspaceId 与其他 root 冲突，不合并、不可拍板。`;
  if (workspace.daemonStatus === 'offline') return `工作区「${workspace.workspaceName}」离线，可看拍板但不可提交。`;
  return '';
}
