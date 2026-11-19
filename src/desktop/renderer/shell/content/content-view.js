/** UI-30 tab 内容工厂：按 tab 类型挂载只读内容；缓存由 tabs-view 按 pane/tab key 管理。 */
import { mountFileContent } from './file-content.js';
import { mountAgentDetailContent } from './agent-detail-content.js';
import { mountAgentUnavailableContent, mountLeadConversationContent } from './conversation-content.js';

export function mountTabContent(tab, { workspace = {} } = {}) {
  if (!tab) return null;
  if (tab.kind === 'file') return mountFileContent(tab);
  if (tab.kind === 'agent') return mountAgentDetailContent(tab, { workspace });
  if (tab.kind === 'conversation') {
    return tab.agentId === 'lead' ? mountLeadConversationContent(tab) : mountAgentUnavailableContent(tab);
  }
  return null;
}
