/** UI-35/43 tab 内容工厂：agent 详情+session / file 只读；支持恢复 ready/error 回调。 */
import { mountFileContent } from './file-content.js';
import { mountAgentDetailContent } from './agent-detail-content.js';
import { mountDecisionPage } from '../decisions/decision-page.js';

export function mountTabContent(tab, { workspace = {}, onOpenFile = () => undefined, onReady = () => undefined, onError = () => undefined, detail = 'overview', onDetailChange = () => undefined } = {}) {
  if (!tab) return null;
  if (tab.kind === 'file') return mountFileContent(tab, { workspace, onOpenFile, onReady, onError });
  if (tab.kind === 'agent') return mountAgentDetailContent(tab, { workspace, onOpenFile, onReady, onError, detail, onDetailChange });
  if (tab.kind === 'decision') return mountDecisionPage(tab, { workspace, onOpenFile, onReady, onError });
  return null;
}
