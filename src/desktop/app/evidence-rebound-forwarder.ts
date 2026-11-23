/** D-138：把 daemon 内 emitted 的证据重绑事件转发到所有 renderer。 */
import { BrowserWindow } from 'electron';
import { onEvidenceRebound, onEvidenceReviewRequired } from '../../daemon/decisions/evidence-rebind.js';
import { EVIDENCE_REBOUND_CHANNEL, EVIDENCE_REVIEW_REQUIRED_CHANNEL } from '../control-plane/decisions-channels.js';

export function installEvidenceReboundForwarder(): () => void {
  const offRebound = onEvidenceRebound((payload) => {
    for (const window of BrowserWindow.getAllWindows()) {
      if (!window.isDestroyed()) window.webContents.send(EVIDENCE_REBOUND_CHANNEL, payload);
    }
  });
  const offReview = onEvidenceReviewRequired((payload) => {
    for (const window of BrowserWindow.getAllWindows()) {
      if (!window.isDestroyed()) window.webContents.send(EVIDENCE_REVIEW_REQUIRED_CHANNEL, payload);
    }
  });
  return () => { offRebound(); offReview(); };
}
