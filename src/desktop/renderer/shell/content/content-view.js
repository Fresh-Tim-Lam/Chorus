/** UI-30/31 tab 内容工厂：agent 详情 / workspace 架构 / file 只读；缓存由 tabs-view 按 pane/tab key 管理。 */
import { mountFileContent } from './file-content.js';
import { mountAgentDetailContent } from './agent-detail-content.js';

export function mountTabContent(tab, { workspace = {} } = {}) {
  if (!tab) return null;
  if (tab.kind === 'file') return mountFileContent(tab);
  if (tab.kind === 'agent') return mountAgentDetailContent(tab, { workspace });
  return null;
}
