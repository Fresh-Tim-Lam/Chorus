/** D-138：证据重绑 IPC/renderer 事件频道；daemon 与 desktop 共用，避免 daemon → desktop 依赖环。 */
export const EVIDENCE_REBOUND_CHANNEL = 'chorus:evidence-rebound';
/** D-139：证据变化导致消费方必须重审；不是重审完成证明。 */
export const EVIDENCE_REVIEW_REQUIRED_CHANNEL = 'chorus:evidence-review-required';
