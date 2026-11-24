/**
 * D-160 最小任务执行入口：Workspace 侧栏 Tasks tab。
 * 只消费 api.getTasks/getRoles/runTask/scheduleTasks，不复制执行器逻辑。
 */
import { api } from '../../api.js';
import { escapeHtml } from '../../render-utils.js';

const LIMIT = 20;

export function mountTasksSidebar(host) {
  if (!host) return null;
  let tasks = [];
  let roles = [];
  let busy = false;
  host.dataset.testid = 'task-runner-sidebar';
  host.innerHTML = `<div class="task-runner">
    <div class="task-runner-toolbar">
      <button class="c-button c-button--secondary" type="button" data-task-refresh data-testid="task-refresh">刷新</button>
      <button class="c-button c-button--primary" type="button" data-task-schedule data-testid="task-schedule">调度 ready</button>
    </div>
    <label class="c-field task-runner-role"><span>执行角色</span><select data-task-role data-testid="task-role"><option value="">按任务写域自动选择</option></select></label>
    <div class="task-runner-list" data-task-list data-testid="task-list"></div>
    <p class="task-runner-message muted" data-task-message data-testid="task-message" role="status" aria-live="polite"></p>
  </div>`;
  const list = host.querySelector('[data-task-list]');
  const roleSelect = host.querySelector('[data-task-role]');
  const message = host.querySelector('[data-task-message]');
  const setMessage = (text, tone = 'neutral') => { message.textContent = text; message.dataset.tone = tone; };
  const statusLabel = (task) => ({ ready: '待执行', in_progress: '执行中', completed: '已完成' })[task.status] ?? String(task.status ?? '');

  function render() {
    roleSelect.innerHTML = `<option value="">按任务写域自动选择</option>${roles.map((role) => `<option value="${escapeHtml(role.id)}">${escapeHtml(role.name || role.id)} · ${escapeHtml(role.domain)}</option>`).join('')}`;
    const rows = tasks.slice(0, LIMIT);
    list.innerHTML = rows.length === 0
      ? '<div class="task-runner-empty muted" data-testid="task-empty">暂无任务</div>'
      : rows.map((task) => `<div class="task-runner-row" data-task-id="${escapeHtml(String(task.id))}" data-status="${escapeHtml(statusLabel(task))}">
          <div class="task-runner-row-head"><strong>${escapeHtml(String(task.title ?? task.id))}</strong><span class="muted">${escapeHtml(statusLabel(task))}</span></div>
          <div class="muted">${escapeHtml(String(task.id))} · ${escapeHtml(String(task.assigneeRole ?? task.ownerId ?? '未指定角色'))}</div>
          ${task.status === 'ready' ? `<button class="c-button c-button--secondary" type="button" data-task-run="${escapeHtml(String(task.id))}" data-testid="task-run-${escapeHtml(String(task.id))}">执行</button>` : ''}
        </div>`).join('');
  }

  async function refresh() {
    if (busy) return;
    busy = true;
    try {
      const [taskData, roleData] = await Promise.all([api.getTasks(), api.getRoles()]);
      tasks = Array.isArray(taskData) ? taskData : (Array.isArray(taskData?.tasks) ? taskData.tasks : []);
      roles = Array.isArray(roleData) ? roleData : [];
      render();
      setMessage(`已加载 ${tasks.length} 个任务`, 'ok');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '任务加载失败', 'error');
    } finally { busy = false; }
  }

  async function run(taskId, explicitRole) {
    const roleId = explicitRole || roleSelect.value;
    if (!roleId) { setMessage('请先在“执行角色”中选择角色，或用批量调度按写域自动选择', 'warn'); return; }
    try {
      const result = await api.runTask(taskId, { roleId });
      setMessage(result?.ok ? `${taskId} 已完成（${roleId}）` : (result?.detail ?? `${taskId} 执行失败`), result?.ok ? 'ok' : 'error');
      await refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : '执行失败', 'error'); }
  }

  async function schedule() {
    try {
      const result = await api.scheduleTasks({ limit: 5 });
      const items = Array.isArray(result?.results) ? result.results : [];
      const done = items.filter((item) => item?.ok).length;
      setMessage(`调度 ${items.length} 个，完成 ${done} 个${done < items.length ? '；失败项仍可见' : ''}`, done === items.length ? 'ok' : 'warn');
      await refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : '调度失败', 'error'); }
  }

  host.addEventListener('click', (event) => {
    const button = event.target instanceof Element ? event.target.closest('button') : null;
    if (!button) return;
    if (button.hasAttribute('data-task-refresh')) void refresh();
    else if (button.hasAttribute('data-task-schedule')) void schedule();
    else {
      const taskId = button.getAttribute('data-task-run');
      if (taskId) void run(taskId, '');
    }
  });
  void refresh();
  return { refresh, render };
}
