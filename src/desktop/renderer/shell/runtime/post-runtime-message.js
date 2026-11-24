/** D-156：运行时消息提交的唯一入口；所有 UI 只传文本与 actor。 */
import { api } from '../../api.js';

export async function postRuntimeMessage({ text = '', actor = 'user' } = {}) {
  const trimmed = typeof text === 'string' ? text.trim() : '';
  if (!trimmed) return { ok: false, code: 'empty-runtime-message', detail: '消息不能为空' };
  return api.postRuntimeMessage(trimmed, actor);
}
