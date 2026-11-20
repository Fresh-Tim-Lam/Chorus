/** UI-35 tab 内容工厂：agent 详情+session / file 只读（architecture 由 tabs-view 挂载）。 */
import { mountFileContent } from './file-content.js';
import { mountAgentDetailContent } from './agent-detail-content.js';

export function mountTabContent(tab, { workspace = {}, onOpenFile = () => undefined } = {}) {
  if (!tab) return null;
  if (tab.kind === 'file') return mountFileContent(tab);
  if (tab.kind === 'agent') return mountAgentDetailContent(tab, { workspace, onOpenFile });
  return null;
}
