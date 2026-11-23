/** UI-65 决策控制面 IPC 频道；preload/main/renderer 共用，避免字符串漂移。 */
export const DECISIONS_LIST_ALL_CHANNEL = 'chorus:decisions:listAll';
export const DECISIONS_RESOLVE_CHANNEL = 'chorus:decisions:resolve';
export const DECISIONS_UPDATE_CHANNEL = 'chorus:decisions:update';
/** task-256：resolved+未落地拍板更正（仅当前 workspace 在线可写）。 */
export const DECISIONS_AMEND_CHANNEL = 'chorus:decisions:amend';
/** D-139：用户显式确认证据已重审。 */
export const DECISIONS_REVIEW_ACK_CHANNEL = 'chorus:decisions:review-ack';
/** D-138：证据文件重绑后的刷新事件（不是“团队已执行”证明）。 */
export { EVIDENCE_REBOUND_CHANNEL, EVIDENCE_REVIEW_REQUIRED_CHANNEL } from '../../contracts/decision/evidence-channels.js';
